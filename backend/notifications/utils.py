
from django.conf import settings
from django.core.mail import send_mail


def send_order_notification(order, subject, message):
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[order.user.email],
            fail_silently=False
        )
    except Exception as error:
        print("Order email error:", error)
