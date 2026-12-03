
from django.urls import path
from .views import (
    PublicWebsiteSettingsView,
    AdminWebsiteSettingsView,
)

urlpatterns = [
    path("public/", PublicWebsiteSettingsView.as_view(), name="website-settings-public"),
    path("admin/", AdminWebsiteSettingsView.as_view(), name="website-settings-admin"),
]