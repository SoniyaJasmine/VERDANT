
from django.urls import path
from .views import EnquiryCreateView, NewsletterSubscribeView

urlpatterns = [
    path("", EnquiryCreateView.as_view(), name="create-enquiry"),
    path(
        "newsletter/",
        NewsletterSubscribeView.as_view(),
        name="newsletter-subscribe"
    ),
]
