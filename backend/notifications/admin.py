
from django.contrib import admin
from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "title",
        "order",
        "is_read",
        "created_at",
    )
    list_filter = ("is_read", "created_at")
    search_fields = (
        "user__username",
        "user__email",
        "title",
        "message",
    )
    list_editable = ("is_read",)
    readonly_fields = ("created_at",)
    ordering = ("-created_at",)
