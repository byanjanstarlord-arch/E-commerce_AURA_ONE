import uuid
from django.conf import settings
from django.db import models
from django.db.models import Q

class Product(models.Model):
    id = models.SlugField(primary_key=True)
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    description = models.TextField()
    currency = models.CharField(max_length=3, default="INR")
    images = models.JSONField(default=list, blank=True)
    active = models.BooleanField(default=True)
    is_development = models.BooleanField(default=True)
    dimensions = models.TextField(blank=True)
    materials = models.TextField(blank=True)
    included = models.TextField(blank=True)
    shipping = models.TextField(blank=True)
    returns = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    def __str__(self): return self.name

class Variant(models.Model):
    id = models.SlugField(primary_key=True)
    product = models.ForeignKey(Product, related_name="variants", on_delete=models.CASCADE)
    name = models.CharField(max_length=80)
    color = models.CharField(max_length=7)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    available = models.BooleanField(default=True)
    stock = models.PositiveIntegerField(default=0)
    customization_options = models.JSONField(default=dict, blank=True)
    class Meta:
        constraints = [models.CheckConstraint(condition=Q(price__gte=0), name="variant_nonnegative_price")]
    def __str__(self): return f"{self.product.name}: {self.name}"

class Cart(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.CASCADE)
    guest_key = models.UUIDField(null=True, unique=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        constraints = [models.CheckConstraint(condition=(Q(user__isnull=False, guest_key__isnull=True) | Q(user__isnull=True, guest_key__isnull=False)), name="cart_exactly_one_owner")]

class CartItem(models.Model):
    cart = models.ForeignKey(Cart, related_name="items", on_delete=models.CASCADE)
    variant = models.ForeignKey(Variant, on_delete=models.PROTECT)
    quantity = models.PositiveSmallIntegerField()
    customization = models.JSONField(default=dict, blank=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["cart", "variant"], name="cart_unique_variant"), models.CheckConstraint(condition=Q(quantity__gte=1, quantity__lte=10), name="cart_quantity_limits")]

class Order(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    guest_key = models.UUIDField(null=True, blank=True, db_index=True)
    idempotency_key = models.UUIDField(unique=True)
    email = models.EmailField()
    full_name = models.CharField(max_length=150)
    shipping_address = models.JSONField()
    currency = models.CharField(max_length=3)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)
    shipping = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=12, decimal_places=2)
    is_development = models.BooleanField(default=True)
    status = models.CharField(max_length=30, default="pending_payment")
    payment_status = models.CharField(max_length=30, default="pending")
    gateway_order_id = models.CharField(max_length=100, unique=True, null=True, blank=True)
    gateway_payment_id = models.CharField(max_length=100, unique=True, null=True, blank=True)
    reserved_until = models.DateTimeField(null=True, blank=True)
    stock_released = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        ordering = ["-created_at"]

class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name="items", on_delete=models.CASCADE)
    variant = models.ForeignKey(Variant, on_delete=models.PROTECT)
    name = models.CharField(max_length=100)
    variant_name = models.CharField(max_length=80)
    quantity = models.PositiveSmallIntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    customization = models.JSONField(default=dict)

class PaymentEvent(models.Model):
    event_id = models.CharField(max_length=150, unique=True)
    order = models.ForeignKey(Order, on_delete=models.PROTECT)
    kind = models.CharField(max_length=60)
    received_at = models.DateTimeField(auto_now_add=True)
