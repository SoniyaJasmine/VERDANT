
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework import status

from .serializers import EnquirySerializer
from .models import NewsletterSubscriber
from rest_framework import serializers

class EnquiryCreateView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = EnquirySerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Your enquiry was submitted successfully."},
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class NewsletterSubscribeView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()

        validator = serializers.EmailField()

        try:
            email = validator.run_validation(email)
        except serializers.ValidationError:
            return Response(
                {"error": "Please enter a valid email address."},
                status=status.HTTP_400_BAD_REQUEST
            )

        subscriber, created = NewsletterSubscriber.objects.get_or_create(
            email=email
        )

        if not created and not subscriber.is_active:
            subscriber.is_active = True
            subscriber.save(update_fields=["is_active"])

        return Response(
            {
                "message": (
                    "Thank you for subscribing!"
                    if created
                    else "You're already subscribed. Thank you!"
                )
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )
