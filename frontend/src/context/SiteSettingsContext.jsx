
import { createContext, useContext, useEffect, useState } from "react";
import api from "../api";

const defaults = {
  site_name: "VERDANT",
  logo_text: "VERDANT",
  logo_image: "",

  hero_eyebrow: "A LITTLE MORE GREEN",
  hero_title: "Make room for",
  hero_highlight: "nature.",
  hero_description:
    "Thoughtfully selected plants to bring calm, beauty and life into your home.",
  hero_button_text: "Explore Plants",
  hero_button_link: "/shop",
  hero_image: "",

  promo_banner_enabled: true,
  promo_banner_eyebrow: "SPECIAL COLLECTION",
  promo_banner_title: "Bring home something beautiful",
  promo_banner_description: "Discover plants that make every space feel special.",
  promo_banner_image: "",
  promo_banner_button_text: "Explore Plants",
  promo_banner_button_link: "/shop",

  home_categories_eyebrow: "FIND YOUR GREEN",
  home_categories_title: "Shop by category",
  home_featured_eyebrow: "GREEN FAVOURITES",
  home_featured_title: "Plants you'll love",

  home_care_enabled: true,
  home_care_eyebrow: "GROW AT YOUR OWN PACE",
  home_care_title: "Every space deserves a little green.",
  home_care_button_text: "Find your plant",
  home_care_button_link: "/shop",

  footer_tagline: "Bring nature home. Grow a greener tomorrow.",
  footer_copyright: "All rights reserved.",

  about_title: "Rooted in nature",
  about_content: "VERDANT brings thoughtfully selected plants to your home.",

  contact_title: "Let's connect",
  contact_intro: "Have a question about a plant or an order? Send us a message.",
  contact_email: "",
  contact_phone: "",
  contact_address: "",
  contact_whatsapp: "",

  privacy_title: "Privacy Policy",
  privacy_content: "",
  terms_title: "Terms & Conditions",
  terms_content: "",

  navigation_links: [],
  social_links: []
};

const SiteSettingsContext = createContext({
  settings: defaults,
  loading: true,
  refreshSettings: async () => {}
});

export function SiteSettingsProvider({ children }) {
  const [settings, setSettings] = useState(defaults);
  const [loading, setLoading] = useState(true);

  async function refreshSettings() {
    try {
      const response = await api.get("website-settings/public/");
      setSettings({
        ...defaults,
        ...(response.data || {})
      });
    } catch (error) {
      console.info(
        "Website settings API is not available yet. Using default content."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshSettings();
  }, []);

  return (
    <SiteSettingsContext.Provider
      value={{ settings, loading, refreshSettings }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
