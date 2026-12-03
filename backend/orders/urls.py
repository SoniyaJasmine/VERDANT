
from django.urls import path
from .views import (
    CheckoutView,
    OrderListView,
    OrderDetailView,
    AdminOrderStatusView,
)

urlpatterns = [
    path("checkout/", CheckoutView.as_view(), name="checkout"),
    path("", OrderListView.as_view(), name="orders"),
    path("<int:order_id>/", OrderDetailView.as_view(), name="order-detail"),
    path("<int:order_id>/status/", AdminOrderStatusView.as_view(),
         name="admin-order-status"),
]
