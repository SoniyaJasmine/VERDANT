
from urllib.request import Request, urlopen
from django.core.management.base import BaseCommand
from django.core.files.base import ContentFile
from products.models import Product


class Command(BaseCommand):
    help = "Download and assign individual plant images"

    def handle(self, *args, **options):
        images = {
            "Snake Plant": "https://images.unsplash.com/photo-1599009944997-3544a939813c?auto=format&fit=crop&w=900&q=85",
            "Monstera Deliciosa": "https://images.unsplash.com/photo-1750341005643-e79d6ec30979?auto=format&fit=crop&w=900&q=85",
            "Peace Lily": "https://images.unsplash.com/photo-1759422714268-0805b53525b7?auto=format&fit=crop&w=900&q=85",
            "Golden Pothos": "https://images.unsplash.com/photo-1534726955665-2cb2d145f2ad?auto=format&fit=crop&w=900&q=85",
            "Aloe Vera": "https://images.unsplash.com/photo-1490370946242-34092dbf29f8?auto=format&fit=crop&w=900&q=85",
            "Jade Plant": "https://images.unsplash.com/photo-1751109291987-ac66890353dd?auto=format&fit=crop&w=900&q=85",
            "Areca Palm": "https://images.unsplash.com/photo-1709215992319-e10ecbbe3c98?auto=format&fit=crop&w=900&q=85",
            "ZZ Plant": "https://images.unsplash.com/photo-1632207691143-643e2a9a9361?auto=format&fit=crop&w=900&q=85",
        }

        for name, image_url in images.items():
            try:
                product = Product.objects.get(name=name)

                request = Request(
                    image_url,
                    headers={"User-Agent": "Mozilla/5.0"}
                )

                with urlopen(request, timeout=30) as response:
                    image_data = response.read()

                filename = name.lower().replace(" ", "-") + ".jpg"

                product.main_image.save(
                    filename,
                    ContentFile(image_data),
                    save=True
                )

                self.stdout.write(
                    self.style.SUCCESS(f"Updated: {name}")
                )

            except Product.DoesNotExist:
                self.stdout.write(
                    self.style.WARNING(f"Product not found: {name}")
                )

            except Exception as error:
                self.stdout.write(
                    self.style.ERROR(f"{name}: {error}")
                )
