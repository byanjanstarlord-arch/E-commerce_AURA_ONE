from django.core.management.base import BaseCommand
from django.utils import timezone
from shop.models import Order
from shop.services import release_order
from rest_framework.exceptions import ValidationError

class Command(BaseCommand):
    help = "Release expired unpaid reservations. Run every minute in production."
    def handle(self, *args, **options):
        count = 0
        for order in Order.objects.filter(status="pending_payment", reserved_until__lt=timezone.now(), stock_released=False).exclude(payment_status__in=["paid", "refund_pending", "refunded"]):
            try:
                release_order(order, status="expired"); count += 1
            except ValidationError:
                # A concurrent capture can settle a selected order before this lock.
                continue
        self.stdout.write(f"Released {count} expired reservations.")
