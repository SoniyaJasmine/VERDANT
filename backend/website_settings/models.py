
from django.db import models


class WebsiteSettings(models.Model):
    settings = models.JSONField(default=dict, blank=True)

    logo_image = models.ImageField(
        upload_to="website/logo/",
        blank=True,
        null=True
    )

    hero_image = models.ImageField(
        upload_to="website/hero/",
        blank=True,
        null=True
    )

    promo_banner_image = models.ImageField(
        upload_to="website/banners/",
        blank=True,
        null=True
    )

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Website Settings"
        verbose_name_plural = "Website Settings"

    def __str__(self):
        return "VERDANT Website Settings"

    @classmethod
    def get_settings(cls):
        obj, created = cls.objects.get_or_create(
            pk=1,
            defaults={"settings": {}}
        )
        return obj
