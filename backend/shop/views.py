import uuid
from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.contrib.auth import authenticate, login, logout, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from rest_framework import serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from .authentication import AuthThrottle
from .models import Product, Variant, Cart, CartItem, Order
from .serializers import ProductSerializer, VariantSerializer, CartItemInput, QuantityInput, OrderInput, OrderSerializer
from .services import get_cart, cart_data, owned_orders, create_order, release_order, merge_guest_cart

@ensure_csrf_cookie
def csrf(request):
    return JsonResponse({"detail": "CSRF cookie set."})

class ProductsView(APIView):
    def get(self, request, slug=None):
        products = Product.objects.filter(active=True).prefetch_related("variants")
        if slug: return Response(ProductSerializer(get_object_or_404(products, slug=slug)).data)
        return Response(ProductSerializer(products, many=True).data)

class VariantsView(APIView):
    def get(self, request, slug):
        product = get_object_or_404(Product, slug=slug, active=True)
        return Response(VariantSerializer(product.variants.all(), many=True).data)

class CartView(APIView):
    def get(self, request): return Response(cart_data(get_cart(request)))

class CartItemsView(APIView):
    @transaction.atomic
    def post(self, request):
        data = CartItemInput(data=request.data); data.is_valid(raise_exception=True)
        variant = get_object_or_404(Variant.objects.select_related("product"), pk=data.validated_data["variant"], product__active=True)
        cart = Cart.objects.select_for_update().get(pk=get_cart(request).pk)
        item = cart.items.filter(variant=variant).first()
        quantity = data.validated_data["quantity"] + (item.quantity if item else 0)
        if not variant.available or quantity > min(10, variant.stock):
            raise ValidationError({"detail": "This quantity is unavailable. Choose up to 10, subject to demo stock."})
        if item:
            item.quantity = quantity; item.save(update_fields=["quantity"])
        else: CartItem.objects.create(cart=cart, variant=variant, quantity=quantity)
        return Response(cart_data(cart), status=201)

class CartItemView(APIView):
    @transaction.atomic
    def patch(self, request, item_id):
        data = QuantityInput(data=request.data); data.is_valid(raise_exception=True)
        cart = Cart.objects.select_for_update().get(pk=get_cart(request).pk)
        item = get_object_or_404(cart.items.select_related("variant__product"), pk=item_id)
        quantity = data.validated_data["quantity"]
        if not item.variant.available or not item.variant.product.active or quantity > item.variant.stock:
            raise ValidationError({"detail": "This quantity is unavailable."})
        item.quantity = quantity; item.save(update_fields=["quantity"])
        return Response(cart_data(cart))
    @transaction.atomic
    def delete(self, request, item_id):
        cart = Cart.objects.select_for_update().get(pk=get_cart(request).pk)
        get_object_or_404(cart.items, pk=item_id).delete()
        return Response(cart_data(cart))

class OrdersView(APIView):
    def get(self, request, order_id=None):
        orders = owned_orders(request).prefetch_related("items")
        if order_id: return Response(OrderSerializer(get_object_or_404(orders, pk=order_id)).data)
        return Response(OrderSerializer(orders[:100], many=True).data)
    def post(self, request):
        data = OrderInput(data=request.data); data.is_valid(raise_exception=True)
        order = create_order(request, data.validated_data)
        return Response(OrderSerializer(order).data, status=201)

class CancelOrderView(APIView):
    def post(self, request, order_id):
        order = get_object_or_404(owned_orders(request), pk=order_id)
        return Response(OrderSerializer(release_order(order)).data)

class CheckoutConfigView(APIView):
    def get(self, request):
        return Response({"demo": settings.DEMO_CHECKOUT, "payments_configured": bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET), "live_ordering_enabled": settings.LIVE_COMMERCE_ENABLED and not settings.DEMO_CHECKOUT and bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET) and settings.SHIPPING_MINOR.isdigit(), "country": "IN", "shipping_minor": int(settings.SHIPPING_MINOR) if settings.SHIPPING_MINOR.isdigit() else None})

class Credentials(serializers.Serializer):
    email = serializers.EmailField(max_length=150)
    password = serializers.CharField(max_length=128, trim_whitespace=False)

class CustomerView(APIView):
    def get(self, request):
        return Response({"authenticated": request.user.is_authenticated, "email": request.user.email if request.user.is_authenticated else None})

class LoginView(APIView):
    throttle_classes = [AuthThrottle]
    def post(self, request):
        data = Credentials(data=request.data); data.is_valid(raise_exception=True)
        email = data.validated_data["email"].lower()
        user = authenticate(request, username=email, password=data.validated_data["password"])
        if not user: raise ValidationError({"detail": "Email or password is incorrect."})
        key = request.session.get("commerce_owner")
        login(request, user)
        merge_guest_cart(user, key)
        return Response({"authenticated": True, "email": user.email})

class RegisterView(APIView):
    throttle_classes = [AuthThrottle]
    def post(self, request):
        data = Credentials(data=request.data); data.is_valid(raise_exception=True)
        email = data.validated_data["email"].lower()
        User = get_user_model()
        if User.objects.filter(username=email).exists(): raise ValidationError({"detail": "An account could not be created with these details. Try signing in or resetting your password."})
        user = User(username=email, email=email)
        try: validate_password(data.validated_data["password"], user)
        except DjangoValidationError as error: raise ValidationError({"password": error.messages})
        user.set_password(data.validated_data["password"]); user.save()
        key = request.session.get("commerce_owner")
        login(request, user)
        merge_guest_cart(user, key)
        return Response({"authenticated": True, "email": user.email}, status=201)

class LogoutView(APIView):
    def post(self, request):
        logout(request)
        return Response({"authenticated": False})

class PasswordResetView(APIView):
    throttle_classes = [AuthThrottle]
    def post(self, request):
        email = serializers.EmailField().run_validation(request.data.get("email"))
        for user in get_user_model().objects.filter(email__iexact=email, is_active=True):
            if not user.has_usable_password(): continue
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            send_mail("Reset your AURA ONE password", f"Reset your password: {settings.FRONTEND_ORIGIN}/account/reset?uid={uid}&token={token}", settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)
        return Response({"detail": "If an account exists, password reset instructions have been sent. Development email uses the configured mail backend."})

class PasswordConfirmView(APIView):
    throttle_classes = [AuthThrottle]
    def post(self, request):
        try:
            user = get_user_model().objects.get(pk=force_str(urlsafe_base64_decode(str(request.data.get("uid", "")))))
        except (ValueError, TypeError, OverflowError, get_user_model().DoesNotExist):
            raise ValidationError({"detail": "This reset link is invalid or expired."})
        if not default_token_generator.check_token(user, str(request.data.get("token", ""))): raise ValidationError({"detail": "This reset link is invalid or expired."})
        password = serializers.CharField(max_length=128, trim_whitespace=False).run_validation(request.data.get("password"))
        try: validate_password(password, user)
        except DjangoValidationError as error: raise ValidationError({"password": error.messages})
        user.set_password(password); user.save()
        return Response({"detail": "Password updated. You can now sign in."})
