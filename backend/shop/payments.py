import hashlib
import json
import razorpay
from requests.exceptions import RequestException
from django.conf import settings
from django.db import transaction, IntegrityError
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from .models import Order, PaymentEvent
from .services import owned_orders, reserve_gateway_order, confirm_payment
from .serializers import OrderSerializer

def gateway():
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise ValidationError({"detail": "Payments are not configured. No charge has been made."})
    return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET), timeout=12)

def owned_order(request):
    from uuid import UUID
    try: order_id = UUID(str(request.data.get("order_id", "")))
    except ValueError: raise ValidationError({"detail": "A valid order identifier is required."})
    return get_object_or_404(owned_orders(request), pk=order_id)

class PaymentCreateView(APIView):
    @transaction.atomic
    def post(self, request):
        order = owned_order(request)
        order = Order.objects.select_for_update().get(pk=order.pk)
        if order.status != "pending_payment": raise ValidationError({"detail": "This order cannot initiate a payment."})
        client = gateway()
        if order.is_development and not settings.RAZORPAY_KEY_ID.startswith("rzp_test_"):
            raise ValidationError({"detail": "Development orders require Razorpay test credentials."})
        order = reserve_gateway_order(order)
        if not order.gateway_order_id:
            try:
                response = client.order.create({"amount": int(order.total * 100), "currency": order.currency, "receipt": str(order.id), "notes": {"aura_order": str(order.id)}})
            except (razorpay.errors.Error, RequestException):
                return Response({"detail": "The payment provider is unavailable. No payment was confirmed."}, status=502)
            order.gateway_order_id = response["id"]
            order.payment_status = "initiated"
            order.save(update_fields=["gateway_order_id", "payment_status", "updated_at"])
        return Response({"key_id": settings.RAZORPAY_KEY_ID, "gateway_order_id": order.gateway_order_id, "amount": int(order.total * 100), "currency": order.currency, "order_id": str(order.id)})

class PaymentVerifyView(APIView):
    def post(self, request):
        order = owned_order(request)
        if not order.gateway_order_id or request.data.get("razorpay_order_id") != order.gateway_order_id:
            raise ValidationError({"detail": "The payment order does not match."})
        client = gateway()
        payment_id = str(request.data.get("razorpay_payment_id", ""))
        try:
            client.utility.verify_payment_signature({"razorpay_order_id": order.gateway_order_id, "razorpay_payment_id": payment_id, "razorpay_signature": str(request.data.get("razorpay_signature", ""))})
        except razorpay.errors.SignatureVerificationError:
            raise ValidationError({"detail": "Payment verification failed."})
        try: payment = client.payment.fetch(payment_id)
        except (razorpay.errors.Error, RequestException): return Response({"detail": "The provider could not confirm this payment yet. Check your order status before retrying."}, status=502)
        if payment.get("order_id") != order.gateway_order_id: raise ValidationError({"detail": "The captured payment belongs to a different order."})
        if payment.get("status") != "captured": return Response({"detail": "Payment is pending capture.", "payment_status": "pending"}, status=202)
        return Response(OrderSerializer(confirm_payment(order, payment_id, payment.get("amount"), payment.get("currency"))).data)

class PaymentWebhookView(APIView):
    authentication_classes = []
    throttle_classes = []
    def post(self, request):
        if not settings.RAZORPAY_WEBHOOK_SECRET:
            return Response({"detail": "Webhook verification is not configured."}, status=503)
        raw = request.body
        try:
            # Verification is over the exact raw bytes, before JSON parsing.
            razorpay.Utility(None).verify_webhook_signature(raw.decode("utf-8"), request.headers.get("X-Razorpay-Signature", ""), settings.RAZORPAY_WEBHOOK_SECRET)
            payload = json.loads(raw)
        except (razorpay.errors.SignatureVerificationError, UnicodeDecodeError, json.JSONDecodeError):
            return Response({"detail": "Invalid webhook signature or payload."}, status=400)
        if not isinstance(payload, dict): return Response({"detail": "Invalid webhook payload."}, status=400)
        kind = payload.get("event", "")
        if kind not in ["payment.captured", "payment.failed", "refund.created", "refund.processed"]:
            return Response({"received": True, "ignored": True})
        try:
            entity_key = "refund" if kind.startswith("refund.") else "payment"
            entity = payload["payload"][entity_key]["entity"]
            if entity_key == "refund": order = Order.objects.get(gateway_payment_id=entity["payment_id"])
            else: order = Order.objects.get(gateway_order_id=entity["order_id"])
        except (KeyError, TypeError, Order.DoesNotExist):
            return Response({"detail": "The webhook order is unknown."}, status=400)
        event_id = request.headers.get("X-Razorpay-Event-Id") or hashlib.sha256(raw).hexdigest()
        if len(event_id) > 150: return Response({"detail": "Invalid event identifier."}, status=400)
        try:
            with transaction.atomic():
                order = Order.objects.select_for_update().get(pk=order.pk)
                if PaymentEvent.objects.filter(event_id=event_id).exists(): return Response({"received": True, "duplicate": True})
                if kind == "payment.captured":
                    if entity.get("status") != "captured": raise ValidationError({"detail": "The payment is not captured."})
                    confirm_payment(order, entity["id"], entity["amount"], entity["currency"])
                elif kind == "payment.failed" and order.payment_status not in ["paid", "refund_pending", "refunded", "cancelled"]:
                    order.payment_status = "failed"; order.save(update_fields=["payment_status", "updated_at"])
                elif kind.startswith("refund."):
                    if entity.get("amount") != int(order.total * 100): raise ValidationError({"detail": "Partial refunds require manual reconciliation."})
                    if order.payment_status not in ["paid", "refund_pending", "refunded"]: raise ValidationError({"detail": "The original payment has not been confirmed."})
                    if kind == "refund.processed" and entity.get("status") != "processed": raise ValidationError({"detail": "The refund has not completed."})
                    if order.payment_status != "refunded":
                        order.payment_status = "refunded" if kind == "refund.processed" else "refund_pending"
                        order.save(update_fields=["payment_status", "updated_at"])
                PaymentEvent.objects.create(event_id=event_id, order=order, kind=kind)
        except IntegrityError:
            if PaymentEvent.objects.filter(event_id=event_id).exists():
                return Response({"received": True, "duplicate": True})
            return Response({"detail": "This payment event requires reconciliation."}, status=409)
        except KeyError:
            return Response({"detail": "The webhook payload is incomplete."}, status=400)
        return Response({"received": True})
