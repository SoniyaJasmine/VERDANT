
import { useSiteSettings } from "../context/SiteSettingsContext";

export default function FloatingContact() {
  const { settings } = useSiteSettings();

  const whatsapp = settings.contact_whatsapp || "";
  const phone = settings.contact_phone || "";

  const whatsappNumber = whatsapp.replace(/\D/g, "");
  const phoneNumber = phone.replace(/[^\d+]/g, "");

  if (!whatsappNumber && !phoneNumber) return null;

  return (
    <div className="floating-contact">
      {whatsappNumber && (
        <a
          href={`https://wa.me/${whatsappNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          className="floating-contact-btn whatsapp-btn"
          aria-label="Chat with us on WhatsApp"
          title="Chat on WhatsApp"
        >
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path
              fill="currentColor"
              d="M16 3a12.8 12.8 0 0 0-11 19.3L3.3 29l6.9-1.8A13 13 0 1 0 16 3Zm0 23.5c-2 0-4-.5-5.7-1.6l-.4-.2-4.1 1.1 1.1-4-.3-.4A10.3 10.3 0 1 1 16 26.5Zm5.7-7.7c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.4 8.4 0 0 1-2.5-1.5 9.3 9.3 0 0 1-1.7-2.1c-.2-.3 0-.5.2-.7l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6-.7-1.8-1-2.4c-.2-.5-.5-.4-.7-.4h-.6c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4a12.2 12.2 0 0 0 4.8 4.2c.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2.1-1.4.3-.7.3-1.3.2-1.4s-.2-.2-.5-.3Z"
            />
          </svg>
        </a>
      )}

      {phoneNumber && (
        <a
          href={`tel:${phoneNumber}`}
          className="floating-contact-btn call-btn"
          aria-label="Call us"
          title="Call us"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11 11 0 0 0 3.4.5 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17.8 17.8 0 0 1 3 3a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .5 3.4 1 1 0 0 1-.2 1Z"
            />
          </svg>
        </a>
      )}
    </div>
  );
}
