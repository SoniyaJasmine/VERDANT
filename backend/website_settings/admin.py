
from django.contrib import admin
from .models import WebsiteSettings
from .forms import WebsiteSettingsForm


@admin.register(WebsiteSettings)
class WebsiteSettingsAdmin(admin.ModelAdmin):
    form = WebsiteSettingsForm

    fieldsets = (
        ("Brand & Logo", {
            "fields": ("site_name", "logo_text", "logo_image")
        }),
        ("Homepage Hero", {
            "fields": (
                "hero_eyebrow",
                "hero_title",
                "hero_highlight",
                "hero_description",
                "hero_button_text",
                "hero_button_link",
                "hero_image",
            )
        }),
        ("Promotional Banner", {
            "fields": (
                "promo_banner_enabled",
                "promo_banner_eyebrow",
                "promo_banner_title",
                "promo_banner_description",
                "promo_banner_image",
                "promo_banner_button_text",
                "promo_banner_button_link",
            )
        }),
        ("Homepage Sections", {
            "fields": (
                "home_categories_eyebrow",
                "home_categories_title",
                "home_featured_eyebrow",
                "home_featured_title",
                "home_care_enabled",
                "home_care_eyebrow",
                "home_care_title",
                "home_care_button_text",
                "home_care_button_link",
            )
        }),
        ("Navigation Menu", {
            "fields": ("navigation_links",)
        }),
        ("Contact Information", {
            "fields": (
                "contact_title",
                "contact_intro",
                "contact_email",
                "contact_phone",
                "contact_address",
                "contact_whatsapp",
            )
        }),
        ("About Us", {
            "fields": ("about_title", "about_content")
        }),
        ("Privacy Policy", {
            "fields": ("privacy_title", "privacy_content")
        }),
        ("Terms & Conditions", {
            "fields": ("terms_title", "terms_content")
        }),
        ("Footer & Newsletter", {
            "fields": (
                "footer_tagline",
                "footer_copyright",
                "social_links",
                "newsletter_title",
                "newsletter_description",
            )
        }),
        ("System Information", {
            "fields": ("updated_at",)
        }),
    )

    readonly_fields = ("updated_at",)

    def has_add_permission(self, request):
        return not WebsiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False
