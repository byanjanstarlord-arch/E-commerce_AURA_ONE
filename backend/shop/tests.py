import hashlib
import hmac
import json
import uuid
from decimal import Decimal
from datetime import timedelta
from unittest.mock import patch, MagicMock
from django.test import TestCase, override_settings
from django.core.management import call_command
from django.core.cache import cache
from django.core import mail
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode
from django.utils.encoding import force_bytes
from django.utils import timezone
from rest_framework.test import APIClient
from .models import Product, Variant, Order, OrderItem, PaymentEvent
from .services import reserve_gateway_order, release_order

ADDRESS = {"line1": "10 Sample Lane", "line2": "", "city": "Pune", "state": "Maharashtra", "postal_code": "411001", "country": "IN"}

@override_settings(DEBUG=True, EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class CommerceTests(TestCase):
    @classmethod
    def setUpTestData(cls): call_command("seed_development", verbosity=0)
    def setUp(self):
        cache.clear()
        self.client = APIClient()
    def add(self, client=None, variant="brushed-bronze", quantity=1, **extra):
        return (client or self.client).post("/api/v1/cart/items/", {"variant": variant, "quantity": quantity, **extra}, format="json")
    def order(self, client=None, **extra):
        return (client or self.client).post("/api/v1/orders/", {"full_name": "Sample Visitor", "email": "sample@example.test", "shipping_address": ADDRESS, "idempotency_key": str(uuid.uuid4()), "demo": True, **extra}, format="json")
    def test_catalog_and_variants(self):
        response = self.client.get("/api/v1/products/aura-one/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["is_development"])
        self.assertEqual(len(response.data["variants"]), 3)
        self.assertEqual(self.client.get("/api/v1/products/aura-one/variants/").status_code, 200)
    def test_inactive_products_are_not_sold(self):
        Product.objects.update(active=False)
        self.assertEqual(self.add().status_code, 404)
    def test_unknown_variant_rejected(self): self.assertEqual(self.add(variant="fake").status_code, 404)
    def test_quantity_validation(self):
        for number in [0, -1, 11, 1.5]: self.assertEqual(self.add(quantity=number).status_code, 400)
    def test_customization_validation(self): self.assertEqual(self.add(customization={"battery": True}).status_code, 400)
    def test_cart_totals_ignore_client_price(self):
        result = self.add(quantity=2, price_minor=1, total=1)
        self.assertEqual(result.data["subtotal_minor"], 3780000)
    def test_repeated_add_merges_variant(self):
        self.add(); result = self.add()
        self.assertEqual(len(result.data["items"]), 1)
        self.assertEqual(result.data["count"], 2)
    def test_quantity_update_and_remove(self):
        item_id = self.add().data["items"][0]["id"]
        response = self.client.patch(f"/api/v1/cart/items/{item_id}/", {"quantity": 3}, format="json")
        self.assertEqual(response.data["subtotal_minor"], 5670000)
        response = self.client.delete(f"/api/v1/cart/items/{item_id}/")
        self.assertEqual(response.data["count"], 0)
    def test_cart_persists_in_session(self):
        self.add()
        self.assertEqual(self.client.get("/api/v1/cart/").data["count"], 1)
    def test_guest_cannot_modify_another_cart(self):
        item_id = self.add().data["items"][0]["id"]
        stranger = APIClient()
        self.assertEqual(stranger.get("/api/v1/cart/").data["count"], 0)
        self.assertEqual(stranger.patch(f"/api/v1/cart/items/{item_id}/", {"quantity": 2}, format="json").status_code, 404)
    def test_inventory_validation(self):
        Variant.objects.filter(pk="brushed-bronze").update(stock=1)
        self.assertEqual(self.add(quantity=2).status_code, 400)
    def test_checkout_revalidates_stock(self):
        self.add(quantity=2)
        Variant.objects.filter(pk="brushed-bronze").update(stock=1)
        self.assertEqual(self.order().status_code, 400)
        self.assertEqual(Order.objects.count(), 0)
    def test_demo_order_is_never_paid(self):
        self.add(quantity=2)
        response = self.order(total_minor=1)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "demo_recorded")
        self.assertEqual(response.data["payment_status"], "not_charged")
        self.assertEqual(response.data["total_minor"], 3780000)
        self.assertEqual(self.client.get("/api/v1/cart/").data["count"], 0)
        self.assertEqual(Variant.objects.get(pk="brushed-bronze").stock, 20)
    def test_order_idempotency(self):
        self.add(); identifier = str(uuid.uuid4())
        first = self.order(idempotency_key=identifier)
        second = self.order(idempotency_key=identifier)
        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(Order.objects.count(), 1)
    def test_orders_are_isolated(self):
        self.add(); order = self.order().data
        self.assertEqual(APIClient().get(f"/api/v1/orders/{order['id']}/").status_code, 404)
        self.assertEqual(APIClient().get("/api/v1/orders/").data, [])
    def test_order_snapshot_survives_price_change(self):
        self.add(); order = self.order().data
        Variant.objects.filter(pk="brushed-bronze").update(price=Decimal("1.00"), name="Changed")
        result = self.client.get(f"/api/v1/orders/{order['id']}/").data
        self.assertEqual(result["items"][0]["unit_price_minor"], 1890000)
        self.assertEqual(result["items"][0]["variant_name"], "Brushed bronze")
    def test_empty_cart_cannot_order(self): self.assertEqual(self.order().status_code, 400)
    def test_address_validation(self):
        self.add(); self.assertEqual(self.order(shipping_address={**ADDRESS, "postal_code": "abc"}).status_code, 400)
    def test_unconfigured_live_order_rejected(self):
        self.add(); self.assertEqual(self.order(demo=False).status_code, 400)
    def test_registration_merges_guest_cart_and_orders(self):
        self.add(); self.order(); self.add(variant="obsidian")
        result = self.client.post("/api/v1/auth/register/", {"email": "visitor@example.test", "password": "Unique-Studio-Secret42!"}, format="json")
        self.assertEqual(result.status_code, 201)
        self.assertEqual(self.client.get("/api/v1/cart/").data["count"], 1)
        self.assertEqual(len(self.client.get("/api/v1/orders/").data), 1)
    def test_weak_password_rejected(self):
        result = self.client.post("/api/v1/auth/register/", {"email": "visitor@example.test", "password": "password"}, format="json")
        self.assertEqual(result.status_code, 400)
    def test_login_logout_and_account_isolation(self):
        user = get_user_model().objects.create_user(username="visitor@example.test", email="visitor@example.test", password="Unique-Studio-Secret42!")
        result = self.client.post("/api/v1/auth/login/", {"email": user.email, "password": "Unique-Studio-Secret42!"}, format="json")
        self.assertEqual(result.status_code, 200)
        self.add(); self.order()
        self.client.post("/api/v1/auth/logout/", {}, format="json")
        self.assertEqual(self.client.get("/api/v1/orders/").data, [])
    def test_password_recovery_generic_and_confirmation(self):
        user = get_user_model().objects.create_user(username="visitor@example.test", email="visitor@example.test", password="Unique-Studio-Secret42!")
        result = self.client.post("/api/v1/auth/password-reset/", {"email": user.email}, format="json")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        token = default_token_generator.make_token(user)
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        result = self.client.post("/api/v1/auth/password-reset/confirm/", {"uid": uid, "token": token, "password": "Different-Studio-Secret91!"}, format="json")
        self.assertEqual(result.status_code, 200)
        user.refresh_from_db(); self.assertTrue(user.check_password("Different-Studio-Secret91!"))
        self.assertEqual(self.client.post("/api/v1/auth/password-reset/confirm/", {"uid": uid, "token": token, "password": "New-Secret-Invalid91!"}, format="json").status_code, 400)
    def test_anonymous_writes_require_csrf(self):
        client = APIClient(enforce_csrf_checks=True)
        self.assertEqual(self.add(client=client).status_code, 403)
        client.get("/api/v1/auth/csrf/")
        client.credentials(HTTP_X_CSRFTOKEN=client.cookies["csrftoken"].value)
        self.assertEqual(self.add(client=client).status_code, 201)

@override_settings(DEBUG=True, DEMO_CHECKOUT=False, LIVE_COMMERCE_ENABLED=True, SHIPPING_MINOR="50000", RAZORPAY_KEY_ID="rzp_test_fixture", RAZORPAY_KEY_SECRET="test-only-secret", RAZORPAY_WEBHOOK_SECRET="test-webhook-secret")
class PaymentTests(TestCase):
    @classmethod
    def setUpTestData(cls): call_command("seed_development", verbosity=0)
    def setUp(self):
        cache.clear(); self.client = APIClient()
        self.client.post("/api/v1/cart/items/", {"variant": "brushed-bronze", "quantity": 2}, format="json")
        response = self.client.post("/api/v1/orders/", {"full_name": "Sample Visitor", "email": "sample@example.test", "shipping_address": ADDRESS, "idempotency_key": str(uuid.uuid4()), "demo": False}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.order = Order.objects.get(pk=response.data["id"])
    def attach_gateway(self):
        self.order.gateway_order_id = "order_fixture"; self.order.save(update_fields=["gateway_order_id"])
    def webhook(self, event="payment.captured", event_id="event_1", **overrides):
        self.attach_gateway()
        payload = {"event": event, "payload": {"payment": {"entity": {"id": "pay_fixture", "order_id": "order_fixture", "amount": int(self.order.total * 100), "currency": "INR", "status": "captured", **overrides}}}}
        raw = json.dumps(payload)
        signature = hmac.new(b"test-webhook-secret", raw.encode(), hashlib.sha256).hexdigest()
        return self.client.post("/api/v1/payments/webhook/", raw, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE=signature, HTTP_X_RAZORPAY_EVENT_ID=event_id)
    def test_stock_reservation_and_decimal_shipping(self):
        self.assertEqual(Variant.objects.get(pk="brushed-bronze").stock, 18)
        self.assertEqual(self.order.total, Decimal("38300.00"))
        reserve_gateway_order(self.order)
        self.assertEqual(Variant.objects.get(pk="brushed-bronze").stock, 18)
    def test_release_is_idempotent(self):
        release_order(self.order); release_order(self.order)
        self.assertEqual(Variant.objects.get(pk="brushed-bronze").stock, 20)
    def test_expiry_releases_stock(self):
        self.order.reserved_until = timezone.now() - timedelta(seconds=1); self.order.save()
        call_command("expire_orders", verbosity=0)
        self.order.refresh_from_db(); self.assertEqual(self.order.status, "expired")
        self.assertEqual(Variant.objects.get(pk="brushed-bronze").stock, 20)
    def test_gateway_creation_is_idempotent(self):
        with patch("shop.payments.gateway") as gateway:
            gateway.return_value.order.create.return_value = {"id": "order_fixture"}
            for _ in range(2):
                result = self.client.post("/api/v1/payments/create/", {"order_id": str(self.order.id)}, format="json")
                self.assertEqual(result.status_code, 200)
            self.assertEqual(gateway.return_value.order.create.call_count, 1)
    def test_invalid_signature_cannot_mark_paid(self):
        self.attach_gateway()
        result = self.client.post("/api/v1/payments/verify/", {"order_id": str(self.order.id), "razorpay_order_id": "order_fixture", "razorpay_payment_id": "pay_fixture", "razorpay_signature": "invalid"}, format="json")
        self.assertEqual(result.status_code, 400)
        self.order.refresh_from_db(); self.assertNotEqual(self.order.payment_status, "paid")
    def test_callback_verifies_signature_and_capture(self):
        self.attach_gateway()
        signature = hmac.new(b"test-only-secret", b"order_fixture|pay_fixture", hashlib.sha256).hexdigest()
        with patch("razorpay.resources.payment.Payment.fetch", return_value={"order_id": "order_fixture", "status": "captured", "amount": int(self.order.total * 100), "currency": "INR"}):
            result = self.client.post("/api/v1/payments/verify/", {"order_id": str(self.order.id), "razorpay_order_id": "order_fixture", "razorpay_payment_id": "pay_fixture", "razorpay_signature": signature}, format="json")
        self.assertEqual(result.status_code, 200, result.data)
        self.assertEqual(result.data["payment_status"], "paid")
    def test_webhook_signature_rejected(self):
        result = self.client.post("/api/v1/payments/webhook/", "{}", content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE="bad")
        self.assertEqual(result.status_code, 400)
    def test_duplicate_webhook_records_once(self):
        first = self.webhook(); second = self.webhook()
        self.assertEqual(first.status_code, 200, first.data)
        self.assertTrue(second.data["duplicate"])
        self.assertEqual(PaymentEvent.objects.count(), 1)
        self.order.refresh_from_db(); self.assertEqual(self.order.payment_status, "paid")
    def test_webhook_amount_mismatch_rejected(self):
        result = self.webhook(amount=1)
        self.assertEqual(result.status_code, 400)
        self.assertEqual(PaymentEvent.objects.count(), 0)
    def test_late_capture_cannot_confirm_released_order(self):
        release_order(self.order)
        self.assertEqual(self.webhook().status_code, 400)
    def test_failure_cannot_downgrade_paid_order(self):
        self.webhook()
        self.webhook(event="payment.failed", event_id="failure_late")
        self.order.refresh_from_db(); self.assertEqual(self.order.payment_status, "paid")
    def test_other_session_cannot_start_payment(self):
        result = APIClient().post("/api/v1/payments/create/", {"order_id": str(self.order.id)}, format="json")
        self.assertEqual(result.status_code, 404)

    def test_full_refund_and_late_capture_keep_refunded_status(self):
        self.webhook()
        raw = json.dumps({"event": "refund.processed", "payload": {"refund": {"entity": {"payment_id": "pay_fixture", "amount": int(self.order.total * 100), "status": "processed"}}}})
        signature = hmac.new(b"test-webhook-secret", raw.encode(), hashlib.sha256).hexdigest()
        response = self.client.post("/api/v1/payments/webhook/", raw, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE=signature, HTTP_X_RAZORPAY_EVENT_ID="refund_1")
        self.assertEqual(response.status_code, 200)
        self.webhook(event_id="captured_late_after_refund")
        self.order.refresh_from_db()
        self.assertEqual(self.order.payment_status, "refunded")

    def test_partial_refund_requires_reconciliation(self):
        self.webhook()
        raw = json.dumps({"event": "refund.processed", "payload": {"refund": {"entity": {"payment_id": "pay_fixture", "amount": 1, "status": "processed"}}}})
        signature = hmac.new(b"test-webhook-secret", raw.encode(), hashlib.sha256).hexdigest()
        response = self.client.post("/api/v1/payments/webhook/", raw, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE=signature)
        self.assertEqual(response.status_code, 400)
        self.order.refresh_from_db(); self.assertEqual(self.order.payment_status, "paid")

    def test_uncaptured_payment_remains_pending(self):
        self.attach_gateway()
        signature = hmac.new(b"test-only-secret", b"order_fixture|pay_fixture", hashlib.sha256).hexdigest()
        with patch("razorpay.resources.payment.Payment.fetch", return_value={"order_id": "order_fixture", "status": "authorized", "amount": int(self.order.total * 100), "currency": "INR"}):
            response = self.client.post("/api/v1/payments/verify/", {"order_id": str(self.order.id), "razorpay_order_id": "order_fixture", "razorpay_payment_id": "pay_fixture", "razorpay_signature": signature}, format="json")
        self.assertEqual(response.status_code, 202)
        self.order.refresh_from_db(); self.assertNotEqual(self.order.payment_status, "paid")

    def test_failed_reservation_rolls_back_all_lines(self):
        other = Variant.objects.get(pk="obsidian")
        other.stock = 0; other.save()
        OrderItem.objects.create(order=self.order, variant=other, name="AURA ONE", variant_name=other.name, quantity=1, unit_price=other.price)
        self.order.reserved_until = None; self.order.save(update_fields=["reserved_until"])
        from rest_framework.exceptions import ValidationError
        with self.assertRaises(ValidationError): reserve_gateway_order(self.order)
        self.assertEqual(Variant.objects.get(pk="brushed-bronze").stock, 18)


from django.test import TransactionTestCase, skipUnlessDBFeature
from django.db import close_old_connections
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

@skipUnlessDBFeature("has_select_for_update")
@override_settings(DEBUG=True)
class PostgreSQLConcurrencyTests(TransactionTestCase):
    def test_concurrent_orders_cannot_oversell_last_unit(self):
        call_command("seed_development", verbosity=0)
        variant = Variant.objects.get(pk="brushed-bronze")
        variant.stock = 1; variant.save()
        orders = []
        for _ in range(2):
            order = Order.objects.create(guest_key=uuid.uuid4(), idempotency_key=uuid.uuid4(), email="sample@example.test", full_name="Sample", shipping_address=ADDRESS, currency="INR", subtotal=variant.price, total=variant.price)
            OrderItem.objects.create(order=order, variant=variant, name="AURA ONE", variant_name=variant.name, quantity=1, unit_price=variant.price)
            orders.append(order)
        barrier = Barrier(2)
        def reserve(order_id):
            from rest_framework.exceptions import ValidationError
            close_old_connections()
            try:
                order = Order.objects.get(pk=order_id)
                barrier.wait(timeout=10)
                try:
                    reserve_gateway_order(order)
                    return True
                except ValidationError:
                    return False
            finally: close_old_connections()
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(reserve, [order.pk for order in orders]))
        self.assertEqual(sorted(results), [False, True])
        variant.refresh_from_db(); self.assertEqual(variant.stock, 0)
