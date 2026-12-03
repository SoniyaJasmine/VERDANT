
from decimal import Decimal

import razorpay
import hashlib
import hmac

from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from orders.models import Order
from .models import Payment


def get_razorpay_client():
    key_id = getattr(settings, "RAZORPAY_KEY_ID", "")
    key_secret = getattr(settings, "RAZORPAY_KEY_SECRET", "")

    if not key_id or not key_secret:
        return None

    return razorpay.Client(auth=(key_id, key_secret))


class CreatePaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")

        order = get_object_or_404(
            Order,
            id=order_id,
            user=request.user
        )

        if order.payment_method != "RAZORPAY":
            return Response(
                {"error": "This order is not a Razorpay order."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if order.payment_status == "Paid":
            return Response(
                {"error": "This order has already been paid."},
                status=status.HTTP_400_BAD_REQUEST
            )

        client = get_razorpay_client()

        if not client:
            return Response(
                {"error": "Razorpay keys are not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        payment, created = Payment.objects.get_or_create(
            order=order,
            defaults={"amount": order.total_amount}
        )

        if payment.status == "Paid":
            return Response(
                {"error": "Payment is already completed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if order.status == "Cancelled":
            return Response(
                {"error": "This order has been cancelled. Payment is not allowed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if payment.amount != order.total_amount:
            return Response(
                {"error": "Payment amount does not match the order total."},
                status=status.HTTP_409_CONFLICT
            )

        if not payment.razorpay_order_id:
            try:
                amount_paise = int(
                    Decimal(str(order.total_amount)) * Decimal("100")
                )

                razorpay_order = client.order.create({
                    "amount": amount_paise,
                    "currency": payment.currency,
                    "receipt": order.order_number,
                    "notes": {
                        "order_number": order.order_number,
                        "customer_email": request.user.email
                    }
                })

                payment.razorpay_order_id = razorpay_order["id"]
                payment.save(update_fields=[
                    "razorpay_order_id",
                    "updated_at"
                ])

            except Exception:
                return Response(
                    {"error": "Unable to create Razorpay payment order."},
                    status=status.HTTP_502_BAD_GATEWAY
                )

        return Response({
            "key": settings.RAZORPAY_KEY_ID,
            "razorpay_order_id": payment.razorpay_order_id,
            "payment_record_id": payment.id,
            "amount": int(
                Decimal(str(payment.amount)) * Decimal("100")
            ),
            "currency": payment.currency,
            "order_number": order.order_number,
            "customer_name": order.full_name,
            "customer_email": request.user.email,
            "customer_phone": order.phone
        })


class VerifyPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        record_id = request.data.get("payment_record_id")
        razorpay_order_id = request.data.get("razorpay_order_id")
        razorpay_payment_id = request.data.get("razorpay_payment_id")
        razorpay_signature = request.data.get("razorpay_signature")

        if not all([
            record_id,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        ]):
            return Response(
                {"error": "Payment verification details are incomplete."},
                status=status.HTTP_400_BAD_REQUEST
            )

        payment = get_object_or_404(
            Payment.objects.select_related("order"),
            id=record_id,
            order__user=request.user
        )

        if payment.status == "Paid":
            return Response({
                "message": "Payment already verified.",
                "order_number": payment.order.order_number,
                "payment_status": "Paid"
            })

        if payment.razorpay_order_id != razorpay_order_id:
            return Response(
                {"error": "Invalid Razorpay order."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if payment.amount != payment.order.total_amount:
            return Response(
                {"error": "Payment amount does not match the order total."},
                status=status.HTTP_400_BAD_REQUEST
            )

        client = get_razorpay_client()

        if not client:
            return Response(
                {"error": "Razorpay keys are not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        try:
            client.utility.verify_payment_signature({
                "razorpay_order_id": razorpay_order_id,
                "razorpay_payment_id": razorpay_payment_id,
                "razorpay_signature": razorpay_signature
            })

            # Verify the actual payment details directly with Razorpay.
            razorpay_payment = client.payment.fetch(razorpay_payment_id)

        except Exception:
            # Do not mark a payment Failed just because submitted
            # verification details are invalid.
            return Response(
                {"error": "Payment verification failed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        expected_amount = int(
            Decimal(str(payment.amount)) * Decimal("100")
        )

        if (
            razorpay_payment.get("order_id") != razorpay_order_id
            or razorpay_payment.get("amount") != expected_amount
            or razorpay_payment.get("currency") != payment.currency
        ):
            return Response(
                {"error": "Payment details do not match the order."},
                status=status.HTTP_400_BAD_REQUEST
            )

        razorpay_status = razorpay_payment.get("status")

        if razorpay_status == "failed":
            with transaction.atomic():
                payment = Payment.objects.select_for_update().get(
                    id=record_id,
                    order__user=request.user
                )
                order = Order.objects.select_for_update().get(
                    id=payment.order_id
                )

                if payment.status != "Paid":
                    payment.status = "Failed"
                    payment.save(update_fields=["status", "updated_at"])

                    if order.payment_status != "Paid":
                        order.payment_status = "Failed"
                        order.save(update_fields=[
                            "payment_status", "updated_at"
                        ])

            return Response(
                {"error": "Razorpay reports that this payment failed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if razorpay_status != "captured":
            return Response(
                {
                    "error": "Payment has not been captured yet.",
                    "payment_status": razorpay_status
                },
                status=status.HTTP_409_CONFLICT
            )

        with transaction.atomic():
            payment = Payment.objects.select_for_update().get(
                id=record_id,
                order__user=request.user
            )

            if payment.status != "Paid":
                payment.status = "Paid"
                payment.razorpay_payment_id = razorpay_payment_id
                payment.save(update_fields=[
                    "status",
                    "razorpay_payment_id",
                    "updated_at"
                ])

                order = Order.objects.select_for_update().get(
                    id=payment.order_id
                )
                order.payment_status = "Paid"
                order.save(update_fields=[
                    "payment_status",
                    "updated_at"
                ])

        return Response({
            "message": "Payment verified successfully.",
            "order_number": payment.order.order_number,
            "payment_status": "Paid"
        })


class RazorpayWebhookView(APIView):
    permission_classes = []

    def post(self, request):
        webhook_secret = getattr(
            settings, "RAZORPAY_WEBHOOK_SECRET", ""
        )

        if not webhook_secret:
            return Response(
                {"error": "Webhook secret is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        signature = request.headers.get("X-Razorpay-Signature", "")

        expected_signature = hmac.new(
            webhook_secret.encode("utf-8"),
            request.body,
            hashlib.sha256
        ).hexdigest()

        if not signature or not hmac.compare_digest(
            expected_signature, signature
        ):
            return Response(
                {"error": "Invalid webhook signature."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            payload = request.data
            event = payload.get("event")
            payment_data = payload["payload"]["payment"]["entity"]

            razorpay_order_id = payment_data.get("order_id")
            razorpay_payment_id = payment_data.get("id")

            if not razorpay_order_id or not razorpay_payment_id:
                return Response({"message": "Ignored."})

            if event not in ["payment.captured", "payment.failed"]:
                return Response({"message": "Event ignored."})

            with transaction.atomic():
                payment = Payment.objects.select_for_update().filter(
                    razorpay_order_id=razorpay_order_id
                ).first()

                if not payment:
                    return Response({"message": "Payment record not found."})

                order = Order.objects.select_for_update().get(
                    pk=payment.order_id
                )

                if event == "payment.captured":
                    expected_amount = int(
                        Decimal(str(payment.amount)) * Decimal("100")
                    )

                    if (
                        payment_data.get("amount") != expected_amount
                        or payment_data.get("currency") != payment.currency
                    ):
                        return Response(
                            {"error": "Payment amount or currency mismatch."},
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    if payment.status != "Paid":
                        payment.status = "Paid"
                        payment.razorpay_payment_id = razorpay_payment_id
                        payment.save(update_fields=[
                            "status",
                            "razorpay_payment_id",
                            "updated_at"
                        ])

                        order.payment_status = "Paid"
                        order.save(update_fields=[
                            "payment_status",
                            "updated_at"
                        ])

                elif event == "payment.failed":
                    if payment.status != "Paid":
                        payment.status = "Failed"
                        payment.save(update_fields=[
                            "status", "updated_at"
                        ])

                        if order.payment_status != "Paid":
                            order.payment_status = "Failed"
                            order.save(update_fields=[
                                "payment_status",
                                "updated_at"
                            ])

            return Response({"message": "Webhook processed."})

        except Exception:
            return Response(
                {"error": "Unable to process webhook."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
