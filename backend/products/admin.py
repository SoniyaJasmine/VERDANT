
from django.contrib import admin
from .models import Product, ProductImage


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 2


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name", "category", "price", "stock",
        "is_featured", "is_active"
    )
    list_filter = (
        "category", "maintenance", "is_featured", "is_active"
    )
    search_fields = ("name", "description")
    list_editable = ("price", "stock", "is_featured", "is_active")
    inlines = [ProductImageInline]


@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ("product", "alt_text", "created_at")
    search_fields = ("product__name",)
