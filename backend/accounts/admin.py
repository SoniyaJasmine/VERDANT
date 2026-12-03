
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, EmailOTP


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    ordering = ("email",)
    list_display = (
        "email", "first_name", "last_name",
        "phone", "is_email_verified", "is_staff", "is_active"
    )
    search_fields = ("email", "first_name", "last_name", "phone")
    list_filter = ("is_email_verified", "is_staff", "is_active")

    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal Information", {
            "fields": ("first_name", "last_name", "phone")
        }),
        ("Permissions", {
            "fields": (
                "is_active", "is_email_verified", "is_staff",
                "is_superuser", "groups", "user_permissions"
            )
        }),
        ("Important Dates", {"fields": ("last_login", "date_joined")}),
    )

    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": (
                "email", "first_name", "last_name",
                "phone", "password1", "password2",
                "is_staff", "is_superuser"
            ),
        }),
    )


@admin.register(EmailOTP)
class EmailOTPAdmin(admin.ModelAdmin):
    list_display = ("user", "purpose", "expires_at", "is_used", "created_at")
    list_filter = ("purpose", "is_used")
    search_fields = ("user__email",)
