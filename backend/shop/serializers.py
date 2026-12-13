from rest_framework import serializers
from .models import Product, Variant, Order, OrderItem

def minor(value): return int(value * 100)

class VariantSerializer(serializers.ModelSerializer):
    price_minor = serializers.SerializerMethodField()
    def get_price_minor(self, obj): return minor(obj.price)
    class Meta:
        model = Variant
        fields = ["id", "name", "color", "price_minor", "available", "stock"]

class ProductSerializer(serializers.ModelSerializer):
    variants = VariantSerializer(many=True)
    class Meta:
        model = Product
        fields = ["id", "name", "slug", "description", "currency", "images", "is_development", "dimensions", "materials", "included", "shipping", "returns", "variants"]

class CartItemInput(serializers.Serializer):
    variant = serializers.SlugField()
    quantity = serializers.IntegerField(min_value=1, max_value=10)
    customization = serializers.DictField(required=False, default=dict)
    def validate_customization(self, value):
        if value: raise serializers.ValidationError("This concept has no configurable accessories.")
        return value

class QuantityInput(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1, max_value=10)

class AddressInput(serializers.Serializer):
    line1 = serializers.CharField(max_length=200)
    line2 = serializers.CharField(max_length=200, required=False, allow_blank=True)
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    postal_code = serializers.RegexField(r"^\d{6}$", error_messages={"invalid": "Enter a six-digit Indian postal code."})
    country = serializers.ChoiceField(choices=["IN"])

class OrderInput(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    shipping_address = AddressInput()
    idempotency_key = serializers.UUIDField()
    demo = serializers.BooleanField(default=False)

class OrderItemSerializer(serializers.ModelSerializer):
    unit_price_minor = serializers.SerializerMethodField()
    def get_unit_price_minor(self, obj): return minor(obj.unit_price)
    class Meta:
        model = OrderItem
        fields = ["name", "variant_name", "quantity", "unit_price_minor", "customization"]

class OrderSerializer(serializers.ModelSerializer):
    total_minor = serializers.SerializerMethodField()
    subtotal_minor = serializers.SerializerMethodField()
    shipping_minor = serializers.SerializerMethodField()
    items = OrderItemSerializer(many=True)
    def get_total_minor(self, obj): return minor(obj.total)
    def get_subtotal_minor(self, obj): return minor(obj.subtotal)
    def get_shipping_minor(self, obj): return minor(obj.shipping)
    class Meta:
        model = Order
        fields = ["id", "status", "payment_status", "total_minor", "subtotal_minor", "shipping_minor", "currency", "is_development", "items", "created_at", "reserved_until"]
