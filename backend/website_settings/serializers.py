
from rest_framework import serializers
from .models import WebsiteSettings

class WebsiteSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = WebsiteSettings
        fields = ["settings", "updated_at"]
        read_only_fields = ["updated_at"]