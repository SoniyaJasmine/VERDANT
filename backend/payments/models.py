
from django.db import models
from orders.models import Order


class Payment(models.Model):
    STATUS_CHOICES = [
        ("Created", "Created"),
        ("Paid", "Paid"),
        ("Failed", "Failed"),
    ]

    order = models.OneToOneField(
        Order, on_delete=models.CASCADE, related_name="payment"
    )
    razorpay_order_id = models.CharField(
        max_length=100, unique=True, null=True, blank=True
    )
    razorpay_payment_id = models.CharField(
        max_length=100, unique=True, null=True, blank=True
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default="INR")
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="Created"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.order.order_number} - {self.status}"
