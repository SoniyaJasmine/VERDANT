from decimal import Decimal, ROUND_HALF_UP

from django.utils import timezone

from .models import Coupon


def get_coupon_discount(code, subtotal, lock=False):
    code = (code or "").strip().upper()

    if not code:
        return None, Decimal("0.00")

    queryset = Coupon.objects

    if lock:
        queryset = queryset.select_for_update()

    try:
        coupon = queryset.get(code__iexact=code)
    except Coupon.DoesNotExist:
        raise ValueError("Invalid coupon code.")

    now = timezone.now()

    if not coupon.is_active:
        raise ValueError("This coupon is inactive.")

    if now < coupon.valid_from or now > coupon.valid_until:
        raise ValueError("This coupon has expired or is not active yet.")

    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        raise ValueError("This coupon usage limit has been reached.")

    if subtotal < coupon.min_order_amount:
        raise ValueError(
            f"Minimum order amount for this coupon is ₹{coupon.min_order_amount}."
        )

    if coupon.discount_type == "PERCENTAGE":
        discount = subtotal * coupon.discount_value / Decimal("100")
    else:
        discount = coupon.discount_value

    if coupon.max_discount_amount is not None:
        discount = min(discount, coupon.max_discount_amount)

    discount = min(discount, subtotal)
    discount = discount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    return coupon, discount