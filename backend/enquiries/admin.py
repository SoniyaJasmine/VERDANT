
from django.contrib import admin
from .models import Enquiry, NewsletterSubscriber


@admin.register(Enquiry)
class EnquiryAdmin(admin.ModelAdmin):
    list_display = (
        "name", "email", "phone", "subject", "status", "created_at"
    )
    list_filter = ("status", "created_at")
    search_fields = ("name", "email", "phone", "subject", "message")
    list_editable = ("status",)
    readonly_fields = ("created_at",)


@admin.register(NewsletterSubscriber)
class NewsletterSubscriberAdmin(admin.ModelAdmin):
    list_display = ("email", "is_active", "subscribed_at")
    list_filter = ("is_active", "subscribed_at")
    search_fields = ("email",)
    list_editable = ("is_active",)
    readonly_fields = ("email", "subscribed_at")
