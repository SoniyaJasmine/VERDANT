from decimal import Decimal

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from cart.models import Cart, CartItem
from .utils import get_coupon_discount


class ValidateCouponView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        code = request.data.get("code", "").strip()

        if not code:
            return Response(
                {"error": "Please enter a coupon code."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            cart = Cart.objects.get(user=request.user)
            items = CartItem.objects.select_related("product").filter(
                cart=cart
            )

            if not items.exists():
                return Response(
                    {"error": "Your cart is empty."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            subtotal = sum(
                (item.product.price * item.quantity for item in items),
                Decimal("0.00")
            )

            coupon, discount = get_coupon_discount(code, subtotal)

            return Response({
                "code": coupon.code,
                "subtotal": str(subtotal),
                "discount_amount": str(discount),
                "total_after_discount": str(subtotal - discount),
                "message": "Coupon applied successfully."
            })

        except Cart.DoesNotExist:
            return Response(
                {"error": "Your cart is empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )