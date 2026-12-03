
from django.db import models
from django.utils.text import slugify


class Product(models.Model):
    MAINTENANCE_CHOICES = [
        ("Easy", "Easy"),
        ("Moderate", "Moderate"),
        ("High", "High"),
    ]

    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    category = models.ForeignKey(
        "categories.Category",
        on_delete=models.PROTECT,
        related_name="products"
    )
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )

    plant_height = models.CharField(max_length=100, blank=True)
    pot_size = models.CharField(max_length=100, blank=True)
    sunlight = models.CharField(max_length=150, blank=True)
    watering = models.CharField(max_length=150, blank=True)
    maintenance = models.CharField(
        max_length=20, choices=MAINTENANCE_CHOICES, default="Easy"
    )

    stock = models.PositiveIntegerField(default=0)
    main_image = models.ImageField(upload_to="products/")
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name)
            slug = base_slug
            count = 1
            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{count}"
                count += 1
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def discount_percentage(self):
        if self.original_price and self.original_price > self.price:
            return round(
                (self.original_price - self.price) / self.original_price * 100
            )
        return 0

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="images"
    )
    image = models.ImageField(upload_to="products/gallery/")
    alt_text = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Image - {self.product.name}"
