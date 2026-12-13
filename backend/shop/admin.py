from django.contrib import admin
from .models import Product, Variant, Cart, CartItem, Order, OrderItem, PaymentEvent

class VariantInline(admin.TabularInline):
    model = Variant
    extra = 0
@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "active", "is_development", "currency"]
    inlines = [VariantInline]

class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    can_delete = False
    readonly_fields = ["variant", "name", "variant_name", "quantity", "unit_price", "customization"]
    def has_add_permission(self, request, obj=None): return False
@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["id", "status", "payment_status", "total", "currency", "is_development", "created_at"]
    list_filter = ["status", "payment_status", "is_development"]
    readonly_fields = [f.name for f in Order._meta.fields]
    inlines = [OrderItemInline]
    def has_add_permission(self, request): return False
    def has_delete_permission(self, request, obj=None): return False

@admin.register(PaymentEvent)
class PaymentEventAdmin(admin.ModelAdmin):
    list_display = ["event_id", "kind", "order", "received_at"]
    readonly_fields = ["event_id", "kind", "order", "received_at"]
    def has_add_permission(self, request): return False
    def has_delete_permission(self, request, obj=None): return False
