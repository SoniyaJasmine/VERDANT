
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from products.models import Product
from .models import Cart, CartItem
from .serializers import CartSerializer, CartItemSerializer


class CartView(APIView):
    permission_classes = [IsAuthenticated]

    def get_cart(self, user):
        cart, created = Cart.objects.get_or_create(user=user)
        return cart

    def get(self, request):
        cart = self.get_cart(request.user)
        serializer = CartSerializer(
            cart,
            context={"request": request}
        )
        return Response(serializer.data)

    def post(self, request):
        product_id = request.data.get("product_id")
        quantity = request.data.get("quantity", 1)

        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            return Response(
                {"error": "Invalid quantity."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if quantity < 1:
            return Response(
                {"error": "Quantity must be at least 1."},
                status=status.HTTP_400_BAD_REQUEST
            )

        product = get_object_or_404(
            Product,
            pk=product_id,
            is_active=True,
            category__is_active=True
        )

        cart = self.get_cart(request.user)

        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            defaults={"quantity": quantity}
        )

        if not created:
            item.quantity += quantity

        if item.quantity > product.stock:
            if created:
                item.delete()

            return Response(
                {"error": f"Only {product.stock} items available."},
                status=status.HTTP_400_BAD_REQUEST
            )

        item.save()

        serializer = CartSerializer(
            cart,
            context={"request": request}
        )

        return Response(serializer.data, status=status.HTTP_200_OK)


class CartItemView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, item_id):
        item = get_object_or_404(
            CartItem,
            pk=item_id,
            cart__user=request.user
        )

        try:
            quantity = int(request.data.get("quantity"))
        except (TypeError, ValueError):
            return Response(
                {"error": "Enter a valid quantity."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if quantity < 1:
            return Response(
                {"error": "Quantity must be at least 1."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if quantity > item.product.stock:
            return Response(
                {"error": f"Only {item.product.stock} items available."},
                status=status.HTTP_400_BAD_REQUEST
            )

        item.quantity = quantity
        item.save()

        serializer = CartItemSerializer(
            item,
            context={"request": request}
        )

        return Response(serializer.data)

    def delete(self, request, item_id):
        item = get_object_or_404(
            CartItem,
            pk=item_id,
            cart__user=request.user
        )

        item.delete()

        return Response(
            {"message": "Item removed from cart."},
            status=status.HTTP_200_OK
        )
