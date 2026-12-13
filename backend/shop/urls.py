from django.urls import path
from . import views, payments
urlpatterns = [
    path("products/", views.ProductsView.as_view()),
    path("products/<slug:slug>/", views.ProductsView.as_view()),
    path("products/<slug:slug>/variants/", views.VariantsView.as_view()),
    path("cart/", views.CartView.as_view()),
    path("cart/items/", views.CartItemsView.as_view()),
    path("cart/items/<int:item_id>/", views.CartItemView.as_view()),
    path("orders/", views.OrdersView.as_view()),
    path("orders/<uuid:order_id>/", views.OrdersView.as_view()),
    path("orders/<uuid:order_id>/cancel/", views.CancelOrderView.as_view()),
    path("checkout/config/", views.CheckoutConfigView.as_view()),
    path("payments/create/", payments.PaymentCreateView.as_view()),
    path("payments/verify/", payments.PaymentVerifyView.as_view()),
    path("payments/webhook/", payments.PaymentWebhookView.as_view()),
    path("auth/csrf/", views.csrf),
    path("auth/me/", views.CustomerView.as_view()),
    path("auth/login/", views.LoginView.as_view()),
    path("auth/register/", views.RegisterView.as_view()),
    path("auth/logout/", views.LogoutView.as_view()),
    path("auth/password-reset/", views.PasswordResetView.as_view()),
    path("auth/password-reset/confirm/", views.PasswordConfirmView.as_view()),
]
