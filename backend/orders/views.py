from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework import status

from cart.models import Cart, CartItem
from products.models import Product
from coupons.utils import get_coupon_discount

from .models import Order, OrderItem
from .serializers import OrderSerializer, CheckoutSerializer


class CheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            with transaction.atomic():
                cart = Cart.objects.get(user=request.user)
                cart_items = list(
                    CartItem.objects.select_related("product")
                    .filter(cart=cart)
                )

                if not cart_items:
                    return Response(
                        {"error": "Your cart is empty."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                product_ids = [item.product_id for item in cart_items]
                locked_products = {
                    p.id: p for p in Product.objects.select_for_update()
                    .filter(id__in=product_ids, is_active=True)
                }

                subtotal = Decimal("0.00")

                for item in cart_items:
                    product = locked_products.get(item.product_id)

                    if not product or not product.category.is_active:
                        return Response(
                            {"error": f"{item.product.name} is unavailable."},
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    if item.quantity > product.stock:
                        return Response(
                            {
                                "error": f"Only {product.stock} of "
                                         f"{product.name} are available."
                            },
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    subtotal += product.price * item.quantity

                coupon_code = data.get("coupon_code", "").strip().upper()
                coupon = None
                discount = Decimal("0.00")

                if coupon_code:
                    try:
                        coupon, discount = get_coupon_discount(
                            coupon_code, subtotal, lock=True
                        )
                    except ValueError as error:
                        return Response(
                            {"error": str(error)},
                            status=status.HTTP_400_BAD_REQUEST
                        )

                shipping = Decimal("0.00")
                total = subtotal + shipping - discount

                order = Order.objects.create(
                    user=request.user,
                    full_name=data["full_name"],
                    phone=data["phone"],
                    address_line=data["address_line"],
                    city=data["city"],
                    state=data["state"],
                    postal_code=data["postal_code"],
                    subtotal=subtotal,
                    shipping_charge=shipping,
                    coupon_code=coupon.code if coupon else "",
                    discount_amount=discount,
                    total_amount=total,
                    payment_method=data["payment_method"],
                    status="Order Placed",
                    payment_status="Pending"
                )

                for item in cart_items:
                    product = locked_products[item.product_id]

                    OrderItem.objects.create(
                        order=order,
                        product=product,
                        product_name=product.name,
                        unit_price=product.price,
                        quantity=item.quantity,
                        image=str(product.main_image)
                        if product.main_image else ""
                    )

                    product.stock -= item.quantity
                    product.save(update_fields=["stock"])

                if coupon:
                    coupon.used_count += 1
                    coupon.save(update_fields=["used_count"])

                CartItem.objects.filter(cart=cart).delete()

            return Response(
                OrderSerializer(order).data,
                status=status.HTTP_201_CREATED
            )

        except Cart.DoesNotExist:
            return Response(
                {"error": "Your cart is empty."},
                status=status.HTTP_400_BAD_REQUEST
            )


class OrderListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = Order.objects.prefetch_related("items").order_by("-created_at")

        if not request.user.is_staff:
            orders = orders.filter(user=request.user)

        return Response(OrderSerializer(orders, many=True).data)


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, order_id):
        order = get_object_or_404(
            Order.objects.prefetch_related("items"), pk=order_id
        )

        if not request.user.is_staff and order.user_id != request.user.id:
            return Response(
                {"error": "You are not allowed to view this order."},
                status=status.HTTP_403_FORBIDDEN
            )

        return Response(OrderSerializer(order).data)


class AdminOrderStatusView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, order_id):
        new_status = request.data.get("status")
        allowed = dict(Order.STATUS_CHOICES)

        if new_status not in allowed:
            return Response(
                {"error": "Invalid order status."},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update(),
                pk=order_id
            )

            if order.status == "Cancelled" and new_status != "Cancelled":
                return Response(
                    {"error": "A cancelled order cannot be reactivated."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if new_status == "Cancelled":
                if order.status not in ["Order Placed", "Processing"]:
                    return Response(
                        {
                            "error": "Only orders not yet shipped can be cancelled."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                for item in order.items.all():
                    if item.product_id:
                        product = Product.objects.select_for_update().filter(
                            pk=item.product_id
                        ).first()

                        if product:
                            product.stock += item.quantity
                            product.save(update_fields=["stock"])

            order.status = new_status
            order.save(update_fields=["status", "updated_at"])

        return Response(OrderSerializer(order).data)