
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework import status

from .models import WebsiteSettings
from .serializers import WebsiteSettingsSerializer

class PublicWebsiteSettingsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        obj = WebsiteSettings.get_settings()
        return Response(obj.settings)

class AdminWebsiteSettingsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        obj = WebsiteSettings.get_settings()
        serializer = WebsiteSettingsSerializer(obj)
        return Response(serializer.data)

    def patch(self, request):
        obj = WebsiteSettings.get_settings()

        incoming = request.data.get("settings", {})

        if not isinstance(incoming, dict):
            return Response(
                {"detail": "Settings must be a JSON object."},
                status=status.HTTP_400_BAD_REQUEST
            )

        updated = {**obj.settings, **incoming}
        serializer = WebsiteSettingsSerializer(
            obj,
            data={"settings": updated},
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)