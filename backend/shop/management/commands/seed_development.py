import json
from decimal import Decimal
from pathlib import Path
from django.core.management.base import BaseCommand, CommandError
from django.conf import settings
from django.db import transaction
from shop.models import Product, Variant

class Command(BaseCommand):
    help = "Load clearly labelled concept fixtures, without overwriting existing catalog or stock."
    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG: raise CommandError("Development seed is disabled outside DEBUG.")
        data = json.loads((Path(settings.BASE_DIR).parent / "shared" / "development-product.json").read_text())
        variants = data.pop("variants")
        product, created = Product.objects.get_or_create(id=data.pop("id"), defaults=data)
        for v in variants:
            identifier = v.pop("id")
            v["price"] = Decimal(v.pop("price_minor")) / 100
            Variant.objects.get_or_create(id=identifier, defaults={**v, "product": product})
        self.stdout.write(self.style.SUCCESS("Development catalog ready. Existing catalog values were preserved."))
