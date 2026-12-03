
from pathlib import Path
import shutil

from django.conf import settings
from django.core.management.base import BaseCommand
from products.models import Product
from categories.models import Category


class Command(BaseCommand):
    help = "Add sample VERDANT plants and categories"

    def handle(self, *args, **options):

        # Use the existing local hero image as a temporary placeholder.
        source_image = (
            Path(settings.BASE_DIR).parent
            / "frontend"
            / "src"
            / "assets"
            / "verdant-hero.png"
        )

        if not source_image.exists():
            self.stdout.write(
                self.style.ERROR(
                    f"Image not found: {source_image}"
                )
            )
            return

        media_folder = Path(settings.MEDIA_ROOT) / "products"
        media_folder.mkdir(parents=True, exist_ok=True)

        destination_image = media_folder / "seed-plant.png"
        shutil.copy2(source_image, destination_image)

        image_path = "products/seed-plant.png"

        # Create categories.
        category_data = [
            ("Indoor Plants", "Beautiful plants for indoor spaces."),
            ("Succulents", "Small and easy-care succulent plants."),
            ("Air Purifying Plants", "Green plants for a fresher home."),
        ]

        categories = {}

        for name, description in category_data:
            category, _ = Category.objects.get_or_create(
                name=name,
                defaults={
                    "description": description,
                    "is_active": True,
                },
            )

            if not category.is_active:
                category.is_active = True
                category.save()

            categories[name] = category

        # Create sample products.
        plants = [
            {
                "name": "Snake Plant",
                "category": "Indoor Plants",
                "description": "A stylish, low-maintenance indoor plant that brings natural beauty to your home.",
                "price": "499.00",
                "original_price": "699.00",
                "plant_height": "1–2 feet",
                "pot_size": "6 inches",
                "sunlight": "Indirect sunlight",
                "watering": "Once a week",
                "maintenance": "Easy",
                "stock": 15,
                "is_featured": True,
            },
            {
                "name": "Monstera Deliciosa",
                "category": "Indoor Plants",
                "description": "A tropical statement plant known for its beautiful split leaves.",
                "price": "899.00",
                "original_price": "1199.00",
                "plant_height": "2–3 feet",
                "pot_size": "8 inches",
                "sunlight": "Bright indirect sunlight",
                "watering": "Once a week",
                "maintenance": "Moderate",
                "stock": 10,
                "is_featured": True,
            },
            {
                "name": "Peace Lily",
                "category": "Air Purifying Plants",
                "description": "An elegant flowering indoor plant with beautiful green leaves.",
                "price": "599.00",
                "original_price": "799.00",
                "plant_height": "1–2 feet",
                "pot_size": "6 inches",
                "sunlight": "Low to medium indirect light",
                "watering": "Keep soil slightly moist",
                "maintenance": "Moderate",
                "stock": 12,
                "is_featured": True,
            },
            {
                "name": "Golden Pothos",
                "category": "Indoor Plants",
                "description": "A graceful trailing plant perfect for shelves and hanging planters.",
                "price": "349.00",
                "original_price": "449.00",
                "plant_height": "Trailing vine",
                "pot_size": "5 inches",
                "sunlight": "Indirect sunlight",
                "watering": "Twice a week",
                "maintenance": "Easy",
                "stock": 20,
                "is_featured": True,
            },
            {
                "name": "Aloe Vera",
                "category": "Succulents",
                "description": "A popular succulent with thick green leaves and minimal watering needs.",
                "price": "299.00",
                "original_price": "399.00",
                "plant_height": "8–12 inches",
                "pot_size": "5 inches",
                "sunlight": "Bright indirect sunlight",
                "watering": "Every 2–3 weeks",
                "maintenance": "Easy",
                "stock": 18,
                "is_featured": False,
            },
            {
                "name": "Jade Plant",
                "category": "Succulents",
                "description": "A charming succulent with thick rounded leaves, ideal for desks and windowsills.",
                "price": "399.00",
                "original_price": "549.00",
                "plant_height": "6–10 inches",
                "pot_size": "5 inches",
                "sunlight": "Bright sunlight",
                "watering": "Every 2 weeks",
                "maintenance": "Easy",
                "stock": 14,
                "is_featured": False,
            },
            {
                "name": "Areca Palm",
                "category": "Air Purifying Plants",
                "description": "A lush tropical palm that adds a refreshing touch to living rooms.",
                "price": "749.00",
                "original_price": "999.00",
                "plant_height": "2–3 feet",
                "pot_size": "8 inches",
                "sunlight": "Bright indirect sunlight",
                "watering": "Twice a week",
                "maintenance": "Moderate",
                "stock": 8,
                "is_featured": False,
            },
            {
                "name": "ZZ Plant",
                "category": "Indoor Plants",
                "description": "A resilient indoor plant with glossy leaves, suitable for beginners.",
                "price": "649.00",
                "original_price": "849.00",
                "plant_height": "1–2 feet",
                "pot_size": "6 inches",
                "sunlight": "Low to bright indirect light",
                "watering": "Every 2–3 weeks",
                "maintenance": "Easy",
                "stock": 11,
                "is_featured": False,
            },
        ]

        created_count = 0
        updated_count = 0

        for plant in plants:
            name = plant["name"]
            category_name = plant.pop("category")

            defaults = {
                **plant,
                "category": categories[category_name],
                "main_image": image_path,
                "is_active": True,
            }

            _, created = Product.objects.update_or_create(
                name=name,
                defaults=defaults,
            )

            if created:
                created_count += 1
            else:
                updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully added plants. "
                f"Created: {created_count}, Updated: {updated_count}"
            )
        )
