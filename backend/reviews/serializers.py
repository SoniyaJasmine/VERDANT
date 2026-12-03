
from rest_framework import serializers
from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    customer_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            "id",
            "rating",
            "comment",
            "customer_name",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "customer_name",
            "created_at",
        ]

    def get_customer_name(self, obj):
        full_name = obj.user.get_full_name().strip()
        return full_name or obj.user.username
