
from rest_framework import serializers
from .models import Product, ProductImage

class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image", "alt_text"]

class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source="category.name", read_only=True
    )
    category_slug = serializers.CharField(
        source="category.slug", read_only=True
    )
    images = ProductImageSerializer(many=True, read_only=True)
    discount_percentage = serializers.IntegerField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "category", "category_name",
            "category_slug", "description", "price", "original_price",
            "discount_percentage", "plant_height", "pot_size",
            "sunlight", "watering", "maintenance", "stock",
            "main_image", "images", "is_featured", "is_active",
            "created_at", "updated_at"
        ]