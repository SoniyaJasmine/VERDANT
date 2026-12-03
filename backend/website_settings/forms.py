
from django import forms
from .models import WebsiteSettings


class WebsiteSettingsForm(forms.ModelForm):

    site_name = forms.CharField(required=False, initial="VERDANT")
    logo_text = forms.CharField(required=False)
    logo_image = forms.ImageField(required=False)

    hero_eyebrow = forms.CharField(required=False)
    hero_title = forms.CharField(required=False)
    hero_highlight = forms.CharField(required=False)
    hero_description = forms.CharField(
        required=False,
        widget=forms.Textarea(attrs={"rows": 3})
    )
    hero_button_text = forms.CharField(required=False)
    hero_button_link = forms.CharField(required=False)
    hero_image = forms.ImageField(required=False)

    promo_banner_enabled = forms.BooleanField(required=False)
    promo_banner_eyebrow = forms.CharField(required=False)
    promo_banner_title = forms.CharField(required=False)
    promo_banner_description = forms.CharField(
        required=False,
        widget=forms.Textarea(attrs={"rows": 3})
    )
    promo_banner_button_text = forms.CharField(required=False)
    promo_banner_button_link = forms.CharField(required=False)
    promo_banner_image = forms.ImageField(required=False)

    home_categories_eyebrow = forms.CharField(required=False)
    home_categories_title = forms.CharField(required=False)
    home_featured_eyebrow = forms.CharField(required=False)
    home_featured_title = forms.CharField(required=False)

    home_care_enabled = forms.BooleanField(required=False)
    home_care_eyebrow = forms.CharField(required=False)
    home_care_title = forms.CharField(required=False)
    home_care_button_text = forms.CharField(required=False)
    home_care_button_link = forms.CharField(required=False)

    footer_tagline = forms.CharField(
        required=False,
        initial="Bring nature home. Create your own green sanctuary."
    )
    footer_copyright = forms.CharField(
        required=False,
        initial="All rights reserved."
    )

    newsletter_title = forms.CharField(
        required=False,
        initial="A little more green in your inbox."
    )
    newsletter_description = forms.CharField(
        required=False,
        initial="Subscribe for plant care tips, new arrivals and special offers.",
        widget=forms.Textarea(attrs={"rows": 2})
    )

    contact_title = forms.CharField(required=False, initial="Get in Touch")
    contact_intro = forms.CharField(
        required=False,
        widget=forms.Textarea(attrs={"rows": 3})
    )
    contact_email = forms.EmailField(
        required=False,
        initial="support@verdant.example"
    )
    contact_phone = forms.CharField(
        required=False,
        initial="+91 98765 43210"
    )
    contact_address = forms.CharField(
        required=False,
        initial="12, Green Avenue, Chennai, Tamil Nadu, India - 600001"
    )
    contact_whatsapp = forms.CharField(required=False)

    about_title = forms.CharField(required=False)
    about_content = forms.CharField(
            required=False,
            widget=forms.Textarea(attrs={"rows": 5})
        )

    privacy_title = forms.CharField(required=False)
    privacy_content = forms.CharField(
        required=False,
        widget=forms.Textarea(attrs={"rows": 8})
    )
    terms_title = forms.CharField(required=False)
    terms_content = forms.CharField(
        required=False,
        widget=forms.Textarea(attrs={"rows": 8})
    )

    navigation_links = forms.JSONField(
        required=False,
        widget=forms.Textarea(attrs={"rows": 5}),
        help_text='Example: [{"label":"Home","url":"/","is_active":true}]'
    )

    social_links = forms.JSONField(
        required=False,
        initial=[
            {
                "label": "Instagram",
                "url": "https://www.instagram.com/",
                "is_active": True
            },
            {
                "label": "Facebook",
                "url": "https://www.facebook.com/",
                "is_active": True
            },
            {
                "label": "Pinterest",
                "url": "https://www.pinterest.com/",
                "is_active": True
            },
            {
                "label": "YouTube",
                "url": "https://www.youtube.com/",
                "is_active": True
            }
        ],
        widget=forms.Textarea(attrs={"rows": 8}),
        help_text="Edit the social platform links and visibility here."
    )

    class Meta:
        model = WebsiteSettings
        fields = []

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        current = (
            self.instance.settings
            if self.instance and self.instance.pk
            else {}
        )

        for field_name in self.fields:
            if field_name in current:
                self.fields[field_name].initial = current[field_name]

    def save(self, commit=True):
        instance = super().save(commit=False)

        current_settings = instance.settings or {}

        image_fields = {
            "logo_image",
            "hero_image",
            "promo_banner_image",
        }

        # Save normal fields inside JSON settings
        for field_name in self.fields:
            if field_name in image_fields:
                continue

            value = self.cleaned_data.get(field_name)

            if value is not None:
                current_settings[field_name] = value

        instance.settings = current_settings

        # Save uploaded images to their ImageField model fields
        for image_field in image_fields:
            uploaded_image = self.cleaned_data.get(image_field)

            if uploaded_image:
                setattr(instance, image_field, uploaded_image)

        if commit:
            instance.save()

        return instance
