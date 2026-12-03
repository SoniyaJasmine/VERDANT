from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    line_total = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True
    )

    class Meta:
        model = OrderItem
        fields = [
            "id", "product", "product_name", "unit_price",
            "quantity", "image", "line_total"
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "order_number", "full_name", "phone",
            "address_line", "city", "state", "postal_code",
            "items", "subtotal", "shipping_charge",
            "coupon_code", "discount_amount", "total_amount",
            "payment_method", "payment_status", "status",
            "created_at", "updated_at"
        ]
        read_only_fields = fields


class CheckoutSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=20)
    address_line = serializers.CharField()
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    postal_code = serializers.CharField(max_length=15)
    payment_method = serializers.ChoiceField(
        choices=["COD", "RAZORPAY"]
    )
    coupon_code = serializers.CharField(
        max_length=30, required=False, allow_blank=True
    )