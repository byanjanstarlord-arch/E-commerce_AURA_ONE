import uuid
from datetime import timedelta
from decimal import Decimal
from django.conf import settings
from django.db import transaction
from django.db.models import F, Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError, PermissionDenied
from .models import Cart, CartItem, Order, OrderItem, Variant

def guest_key(request):
    if "commerce_owner" not in request.session:
        request.session["commerce_owner"] = str(uuid.uuid4())
    return request.session["commerce_owner"]

def get_cart(request):
    if request.user.is_authenticated:
        return Cart.objects.get_or_create(user=request.user)[0]
    return Cart.objects.get_or_create(guest_key=guest_key(request))[0]

def owned_orders(request):
    if request.user.is_authenticated:
        return Order.objects.filter(user=request.user)
    return Order.objects.filter(guest_key=guest_key(request), user__isnull=True)

def cart_data(cart):
    items = list(cart.items.select_related("variant__product").order_by("id"))
    return {"items": [{"id": item.id, "variant": item.variant_id, "variant_name": item.variant.name, "color": item.variant.color, "quantity": item.quantity, "unit_price_minor": int(item.variant.price * 100), "total_minor": int(item.variant.price * item.quantity * 100), "customization": item.customization} for item in items], "subtotal_minor": sum(int(i.variant.price * i.quantity * 100) for i in items), "currency": items[0].variant.product.currency if items else "INR", "count": sum(i.quantity for i in items)}

@transaction.atomic
def merge_guest_cart(user, key):
    if not key: return
    account, _ = Cart.objects.get_or_create(user=user)
    account = Cart.objects.select_for_update().get(pk=account.pk)
    guest = Cart.objects.filter(guest_key=key).first()
    if guest:
        for item in guest.items.select_related("variant"):
            target, created = CartItem.objects.get_or_create(cart=account, variant=item.variant, defaults={"quantity": min(item.quantity, item.variant.stock, 10) or 1})
            if not created:
                target.quantity = min(10, target.quantity + item.quantity)
                target.save(update_fields=["quantity"])
        guest.delete()
    Order.objects.filter(guest_key=key, user__isnull=True).update(user=user, guest_key=None)

@transaction.atomic
def create_order(request, data):
    cart = Cart.objects.select_for_update().get(pk=get_cart(request).pk)
    existing = Order.objects.filter(idempotency_key=data["idempotency_key"]).first()
    if existing:
        if not owned_orders(request).filter(pk=existing.pk).exists():
            raise PermissionDenied("This checkout identifier is unavailable.")
        return existing
    items = list(cart.items.select_related("variant__product").order_by("variant_id"))
    if not items: raise ValidationError({"detail": "Your bag is empty."})
    demo = data["demo"]
    if demo and not settings.DEMO_CHECKOUT:
        raise ValidationError({"detail": "Demo checkout is disabled."})
    if not demo:
        if settings.DEMO_CHECKOUT or not settings.LIVE_COMMERCE_ENABLED or not settings.RAZORPAY_KEY_ID:
            raise ValidationError({"detail": "Payments are not configured. Use demo checkout."})
        if any(i.variant.product.is_development for i in items) and not settings.RAZORPAY_KEY_ID.startswith("rzp_test_"):
            raise ValidationError({"detail": "Concept products cannot be purchased with live payments."})
        if not settings.SHIPPING_MINOR.isdigit():
            raise ValidationError({"detail": "Shipping charges have not been configured."})
    currencies = {i.variant.product.currency for i in items}
    if len(currencies) != 1: raise ValidationError({"detail": "Mixed currencies cannot share an order."})
    for item in items:
        variant = Variant.objects.select_for_update().get(pk=item.variant_id)
        if not variant.available or not item.variant.product.active or variant.stock < item.quantity:
            raise ValidationError({"detail": f"{variant.name} is no longer available in that quantity."})
        item.variant = variant
    subtotal = sum((i.variant.price * i.quantity for i in items), Decimal("0.00"))
    shipping = Decimal(settings.SHIPPING_MINOR) / 100 if not demo else Decimal("0.00")
    order = Order.objects.create(user=request.user if request.user.is_authenticated else None, guest_key=None if request.user.is_authenticated else guest_key(request), idempotency_key=data["idempotency_key"], full_name=data["full_name"], email=data["email"], shipping_address=data["shipping_address"], currency=currencies.pop(), subtotal=subtotal, shipping=shipping, total=subtotal + shipping, is_development=demo or any(i.variant.product.is_development for i in items) or settings.RAZORPAY_KEY_ID.startswith("rzp_test_"), status="demo_recorded" if demo else "pending_payment", payment_status="not_charged" if demo else "pending", reserved_until=None)
    # Demo records exercise validation and snapshots without consuming real inventory.
    OrderItem.objects.bulk_create([OrderItem(order=order, variant=i.variant, name=i.variant.product.name, variant_name=i.variant.name, quantity=i.quantity, unit_price=i.variant.price, customization=i.customization) for i in items])
    if not demo: order = reserve_gateway_order(order)
    cart.items.all().delete()
    return order

@transaction.atomic
def reserve_gateway_order(order):
    """Reserve stock for a separately approved gateway order. Called by payment create.

    Public checkout intentionally cannot create live orders until policies are approved.
    This service is exercised with API test orders and PostgreSQL in deployment QA.
    """
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.reserved_until: return order
    if order.status != "pending_payment": raise ValidationError({"detail": "This order cannot reserve stock."})
    for item in order.items.select_related("variant").order_by("variant_id"):
        changed = Variant.objects.filter(pk=item.variant_id, stock__gte=item.quantity, available=True).update(stock=F("stock") - item.quantity)
        if not changed: raise ValidationError({"detail": "An item is no longer available."})
    order.reserved_until = timezone.now() + timedelta(minutes=20)
    order.save(update_fields=["reserved_until", "updated_at"])
    return order

@transaction.atomic
def release_order(order, status="cancelled"):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.payment_status in ["paid", "refund_pending", "refunded"]:
        raise ValidationError({"detail": "Paid orders require a refund review."})
    if order.status == "demo_recorded": raise ValidationError({"detail": "Demo records do not reserve stock."})
    if not order.stock_released and order.reserved_until:
        for item in order.items.order_by("variant_id"):
            Variant.objects.filter(pk=item.variant_id).update(stock=F("stock") + item.quantity)
        order.stock_released = True
    order.status = status
    order.payment_status = "cancelled"
    order.save(update_fields=["stock_released", "status", "payment_status", "updated_at"])
    return order

@transaction.atomic
def confirm_payment(order, payment_id, amount, currency):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if amount != int(order.total * 100) or currency != order.currency:
        raise ValidationError({"detail": "The captured payment does not match the order."})
    if order.payment_status in ["paid", "refund_pending", "refunded"]:
        if order.gateway_payment_id != payment_id: raise ValidationError({"detail": "A different payment was already recorded."})
        return order
    if order.stock_released or order.status in ["cancelled", "expired", "demo_recorded"]:
        raise ValidationError({"detail": "This payment requires manual reconciliation before fulfilment."})
    order.status = "confirmed"
    order.payment_status = "paid"
    order.gateway_payment_id = payment_id
    order.save(update_fields=["status", "payment_status", "gateway_payment_id", "updated_at"])
    return order
