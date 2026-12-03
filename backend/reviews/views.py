
from django.db import IntegrityError, transaction
from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework import status

from products.models import Product
from orders.models import OrderItem
from .models import Review
from .serializers import ReviewSerializer


class ProductReviewListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, product_id):
        product = get_object_or_404(Product, pk=product_id)

        reviews = Review.objects.filter(
            product=product,
            is_approved=True
        ).select_related("user")

        summary = reviews.aggregate(
            average_rating=Avg("rating"),
            total_reviews=Count("id")
        )

        authenticated = request.user.is_authenticated
        already_reviewed = False
        eligible = False

        if authenticated:
            already_reviewed = Review.objects.filter(
                product=product,
                user=request.user
            ).exists()

            eligible = OrderItem.objects.filter(
                product=product,
                order__user=request.user,
                order__status="Delivered"
            ).exists()

        can_review = (
            authenticated
            and eligible
            and not already_reviewed
        )

        if not authenticated:
            message = "Please log in to check your review eligibility."
        elif already_reviewed:
            message = "You have already reviewed this plant."
        elif not eligible:
            message = "Only customers who purchased and received this plant can review it."
        else:
            message = "You are eligible to review this plant."

        return Response({
            "average_rating": round(summary["average_rating"] or 0, 1),
            "total_reviews": summary["total_reviews"],
            "reviews": ReviewSerializer(reviews, many=True).data,
            "is_authenticated": authenticated,
            "eligible_to_review": eligible,
            "already_reviewed": already_reviewed,
            "can_review": can_review,
            "eligibility_message": message
        })


class ProductReviewCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, product_id):
        product = get_object_or_404(Product, pk=product_id)

        eligible = OrderItem.objects.filter(
            product=product,
            order__user=request.user,
            order__status="Delivered"
        ).exists()

        if not eligible:
            return Response(
                {"error": "You can review this plant only after it has been delivered to you."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            with transaction.atomic():
                review = serializer.save(
                    product=product,
                    user=request.user
                )
        except IntegrityError:
            return Response(
                {"error": "You have already reviewed this plant."},
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_201_CREATED
        )
