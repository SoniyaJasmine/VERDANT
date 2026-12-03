
from django.db.models.signals import pre_save, post_save
from django.dispatch import receiver
from django.db import transaction

from orders.models import Order
from .models import Notification
from .utils import send_order_notification

@receiver(pre_save, sender=Order)
def remember_previous_order_values(sender, instance, **kwargs):
    if instance.pk:
        previous = sender.objects.filter(pk=instance.pk).values(
            "status", "payment_status"
        ).first()

        instance._previous_status = previous["status"] if previous else None
        instance._previous_payment_status = (
            previous["payment_status"] if previous else None
        )
    else:
        instance._previous_status = None
        instance._previous_payment_status = None

@receiver(post_save, sender=Order)
def send_order_notifications(sender, instance, created, **kwargs):

    customer_name = (
        getattr(instance, "full_name", None)
        or instance.user.get_full_name()
        or instance.user.username
    )

    events = []

    if created:
        events.append({
            "title": "Order placed successfully",
            "message": (
                f"Your order {instance.order_number} has been placed successfully."
            ),
            "subject": f"VERDANT Order Confirmation - {instance.order_number}",
            "email": (
                f"Hello {customer_name},\n\n"
                f"Thank you for shopping with VERDANT!\n"
                f"Your order {instance.order_number} has been placed.\n"
                f"Order amount: Rs. {instance.total_amount}\n"
                f"Payment method: {instance.payment_method}\n"
                f"Payment status: {instance.payment_status}\n"
                f"Order status: {instance.status}\n\n"
                "Thank you,\nVERDANT Team"
            )
        })

    else:
        previous_status = getattr(instance, "_previous_status", None)
        previous_payment = getattr(
            instance, "_previous_payment_status", None
        )

        if previous_status != instance.status:
            events.append({
                "title": "Order status updated",
                "message": (
                    f"Your order {instance.order_number} is now: {instance.status}."
                ),
                "subject": f"VERDANT Order Update - {instance.order_number}",
                "email": (
                    f"Hello {customer_name},\n\n"
                    f"Your order {instance.order_number} is now: "
                    f"{instance.status}.\n\n"
                    "Thank you,\nVERDANT Team"
                )
            })

        if previous_payment != instance.payment_status:
            if instance.payment_status == "Paid":
                title = "Payment successful"
                message = (
                    f"Payment for order {instance.order_number} "
                    "has been received successfully."
                )
                subject = (
                    f"VERDANT Payment Confirmation - {instance.order_number}"
                )
            else:
                title = "Payment status updated"
                message = (
                    f"Payment status for order {instance.order_number} "
                    f"is now {instance.payment_status}."
                )
                subject = f"VERDANT Payment Update - {instance.order_number}"

            events.append({
                "title": title,
                "message": message,
                "subject": subject,
                "email": (
                    f"Hello {customer_name},\n\n"
                    f"{message}\n"
                    f"Order amount: Rs. {instance.total_amount}\n\n"
                    "Thank you,\nVERDANT Team"
                )
            })

    if not events:
        return

    def create_notifications_and_send_emails():
        for event in events:
            Notification.objects.create(
                user=instance.user,
                order=instance,
                title=event["title"],
                message=event["message"]
            )

            send_order_notification(
                instance,
                event["subject"],
                event["email"]
            )

    transaction.on_commit(create_notifications_and_send_emails)