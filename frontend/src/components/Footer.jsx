
import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { useSiteSettings } from "../context/SiteSettingsContext";
import "./Footer.css";

const socialPlatforms = [
  {
    label: "Instagram",
    url: "https://www.instagram.com/",
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
      </>
    ),
  },
  {
    label: "Facebook",
    url: "https://www.facebook.com/",
    icon: (
      <path d="M14 21v-8h3l.5-4H14V7c0-1.2.4-2 2-2h2V1.4C17.3 1.2 16.3 1 15 1c-3.2 0-5 1.9-5 5.4V9H7v4h3v8h4Z" />
    ),
  },
  {
    label: "Pinterest",
    url: "https://www.pinterest.com/",
    icon: (
      <path d="M12 2a10 10 0 0 0-3.6 19.3c0-.8 0-1.8.2-2.7l1.3-5.5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.9-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.2-.9 3.5-.3 1 .5 1.8 1.5 1.8 1.8 0 3.1-2.3 3.1-5 0-2.1-1.4-3.7-4-3.7-2.9 0-4.7 2.2-4.7 4.6 0 .8.2 1.4.6 1.9.2.2.2.3.1.6l-.2.7c-.1.2-.3.3-.5.2-1.3-.5-1.9-1.8-1.9-3.3 0-2.5 2.1-5.5 6.4-5.5 3.4 0 5.7 2.5 5.7 5.2 0 3.6-2 6.3-5 6.3-1 0-2-.6-2.3-1.2l-.7 2.8c-.2.9-.7 1.8-1.1 2.5A10 10 0 1 0 12 2Z" />
    ),
  },
  {
    label: "YouTube",
    url: "https://www.youtube.com/",
    icon: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="4" />
        <path d="m10 9 5 3-5 3V9Z" fill="currentColor" stroke="none" />
      </>
    ),
  },
];

export default function Footer() {
  const { settings = {} } = useSiteSettings();

  const brand = settings.site_name || "VERDANT";

  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const socialLinks = (settings.social_links?.length
    ? settings.social_links
    : socialPlatforms
  ).filter((item) => item.is_active !== false);

  const contactEmail =
    settings.contact_email || "support@verdant.example";

  const contactPhone =
    settings.contact_phone || "+91 98765 43210";

  const contactAddress =
    settings.contact_address ||
    "12, Green Avenue, Chennai, Tamil Nadu, India - 600001";

  async function subscribe(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const response = await api.post("enquiries/newsletter/", {
        email: email.trim().toLowerCase(),
      });

      setMessage(response.data.message);
      setEmail("");
    } catch (error) {
      setMessage(
        error.response?.data?.error ||
        "Subscription failed. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <footer className="verdant-footer">
      <div className="footer-main">

        <div className="footer-brand">
          <h2>{brand}<span>.</span></h2>

          <p>
            {settings.footer_tagline ||
              "Bring nature home. Create your own green sanctuary."}
          </p>

          <div className="footer-social-section">
            <h3>Follow Us</h3>

            <div className="footer-socials">
              {socialLinks.map((item, index) => {
                const platform = socialPlatforms.find(
                  (social) =>
                    social.label.toLowerCase() ===
                    item.label?.toLowerCase()
                );

                return (
                  <a
                    key={index}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    title={item.label}
                  >
                    {platform ? (
                      <svg
                        viewBox="0 0 24 24"
                        width="21"
                        height="21"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        {platform.icon}
                      </svg>
                    ) : (
                      <span>{item.label}</span>
                    )}
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        <div className="footer-column">
          <h3>Explore</h3>
          <Link to="/shop">Shop Plants</Link>
          <Link to="/about">Our Story</Link>
          <Link to="/contact">Contact Us</Link>
          <Link to="/account">My Account</Link>
        </div>

        <div className="footer-column">
          <h3>Get in Touch</h3>

          {contactEmail && (
            <a href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>
          )}

          {contactPhone && (
            <a href={`tel:${contactPhone.replace(/[^\d+]/g, "")}`}>
              {contactPhone}
            </a>
          )}

          {contactAddress && (
            <span>{contactAddress}</span>
          )}

          {settings.contact_whatsapp && (
            <a
              href={`https://wa.me/${settings.contact_whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp Us
            </a>
          )}
        </div>

        <div className="footer-newsletter">
          <span className="footer-eyebrow">STAY CONNECTED</span>

          <h3>
            {settings.newsletter_title ||
              "A little more green in your inbox."}
          </h3>

          <p>
            {settings.newsletter_description ||
              "Subscribe for plant care tips, new arrivals and special offers."}
          </p>

          <form onSubmit={subscribe}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address"
              required
            />

            <button type="submit" disabled={busy}>
              {busy ? "Joining..." : "Subscribe"}
            </button>
          </form>

          {message && (
            <p className="newsletter-feedback" role="status">
              {message}
            </p>
          )}
        </div>

      </div>

      <div className="footer-bottom">
        <div className="footer-legal">
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms & Conditions</Link>
        </div>

        <small>
          © {new Date().getFullYear()} {brand}.{" "}
          {settings.footer_copyright || "All rights reserved."}
        </small>
      </div>
    </footer>
  );
}
