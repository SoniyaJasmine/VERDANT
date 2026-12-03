
from django.urls import path
from .views import ProductReviewListView, ProductReviewCreateView

urlpatterns = [
    path(
        "products/<int:product_id>/",
        ProductReviewListView.as_view(),
        name="product-reviews"
    ),
    path(
        "products/<int:product_id>/create/",
        ProductReviewCreateView.as_view(),
        name="create-product-review"
    ),
]
