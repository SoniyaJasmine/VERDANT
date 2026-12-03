
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.hashers import make_password, check_password
from django.core.mail import send_mail
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import User, EmailOTP
from .serializers import (
    RegisterSerializer,
    EmailLoginSerializer,
    UserSerializer,
)


# TEMPORARY DEMO ACCESS RESTRICTION
def is_allowed_customer_email(email):
    allowed_email = getattr(settings, "DEMO_CUSTOMER_EMAIL", "")
    return bool(allowed_email) and email.strip().lower() == allowed_email


def is_admin_user(email):
    user = User.objects.filter(email__iexact=email).first()
    return bool(user and (user.is_staff or user.is_superuser))


def send_otp(user, purpose):
    EmailOTP.objects.filter(
        user=user,
        purpose=purpose,
        is_used=False
    ).update(is_used=True)

    otp = f"{secrets.randbelow(1000000):06d}"

    EmailOTP.objects.create(
        user=user,
        otp_hash=make_password(otp),
        purpose=purpose,
        expires_at=EmailOTP.expiry_time()
    )

    subject = (
        "Verify your VERDANT account"
        if purpose == "registration"
        else "VERDANT password reset"
    )

    message = (
        f"Your VERDANT verification code is {otp}.\n"
        "This code expires in 10 minutes. Do not share it with anyone."
    )

    send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
        fail_silently=False
    )


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip().lower()

        if not is_allowed_customer_email(email):
            return Response(
                {"error": "Registration is temporarily restricted."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        try:
            send_otp(user, "registration")
        except Exception:
            user.delete()
            return Response(
                {"error": "Unable to send verification email. Please try again."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        return Response(
            {"message": "Registration successful. Check your email for the OTP."},
            status=status.HTTP_201_CREATED
        )


class VerifyOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip().lower()
        otp = request.data.get("otp", "").strip()

        if not email or not otp:
            return Response(
                {"error": "Email and OTP are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not is_allowed_customer_email(email):
            return Response(
                {"error": "This registration is not allowed."},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response(
                {"error": "Invalid email or OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        record = EmailOTP.objects.filter(
            user=user,
            purpose="registration",
            is_used=False,
            expires_at__gt=timezone.now()
        ).order_by("-created_at").first()

        if not record or not check_password(otp, record.otp_hash):
            return Response(
                {"error": "Invalid or expired OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        record.is_used = True
        record.save(update_fields=["is_used"])

        user.is_email_verified = True
        user.is_active = True
        user.save(update_fields=["is_email_verified", "is_active"])

        return Response({
            "message": "Email verified successfully. You can now log in."
        })


class ResendOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip().lower()

        if not is_allowed_customer_email(email):
            return Response(
                {"error": "This registration is not allowed."},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            user = User.objects.get(
                email__iexact=email,
                is_active=False
            )
        except User.DoesNotExist:
            return Response(
                {"error": "Account not found or already verified."},
                status=status.HTTP_400_BAD_REQUEST
            )

        recent = EmailOTP.objects.filter(
            user=user,
            purpose="registration",
            created_at__gte=timezone.now() - timedelta(seconds=60)
        ).exists()

        if recent:
            return Response(
                {"error": "Please wait 60 seconds before requesting another OTP."},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        try:
            send_otp(user, "registration")
        except Exception:
            return Response(
                {"error": "Unable to send OTP. Please try again."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        return Response({"message": "A new OTP has been sent."})


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]
    serializer_class = EmailLoginSerializer

    def post(self, request, *args, **kwargs):
        email = request.data.get("email", "").strip().lower()

        # Keep existing staff and superuser login working.
        if is_admin_user(email):
            return super().post(request, *args, **kwargs)

        if not is_allowed_customer_email(email):
            return Response(
                {"error": "Customer login is temporarily restricted."},
                status=status.HTTP_403_FORBIDDEN
            )

        return super().post(request, *args, **kwargs)


class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip().lower()

        if not is_allowed_customer_email(email):
            return Response(
                {"error": "This account is not available."},
                status=status.HTTP_403_FORBIDDEN
            )

        user = User.objects.filter(
            email__iexact=email,
            is_active=True,
            is_email_verified=True
        ).first()

        if user:
            try:
                send_otp(user, "password_reset")
            except Exception:
                return Response(
                    {"error": "Unable to send email. Please try again."},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )

        return Response({
            "message": "If the account exists, a password reset OTP has been sent."
        })


class ResetPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip().lower()
        otp = request.data.get("otp", "").strip()
        password = request.data.get("new_password", "")

        if not email or not otp or len(password) < 8:
            return Response(
                {"error": "Provide email, OTP and a password of at least 8 characters."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not is_allowed_customer_email(email):
            return Response(
                {"error": "This account is not available."},
                status=status.HTTP_403_FORBIDDEN
            )

        user = User.objects.filter(email__iexact=email).first()

        if not user:
            return Response(
                {"error": "Invalid or expired OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        record = EmailOTP.objects.filter(
            user=user,
            purpose="password_reset",
            is_used=False,
            expires_at__gt=timezone.now()
        ).order_by("-created_at").first()

        if not record or not check_password(otp, record.otp_hash):
            return Response(
                {"error": "Invalid or expired OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(password)
        user.save(update_fields=["password"])

        record.is_used = True
        record.save(update_fields=["is_used"])

        return Response({
            "message": "Password reset successfully. Please log in."
        })


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(
            request.user,
            data=request.data,
            partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)
  