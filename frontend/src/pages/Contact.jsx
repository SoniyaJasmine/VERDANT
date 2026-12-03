
import { useState } from "react";
import api from "../api";
import ContentPage from "./ContentPage";
import { useSiteSettings } from "../context/SiteSettingsContext";

export default function Contact() {
  const { settings } = useSiteSettings();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [result, setResult] = useState("");
  const [resultType, setResultType] = useState("");
  const [busy, setBusy] = useState(false);

  function handleChange(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setResult("");
    setResultType("");

    try {
      await api.post("enquiries/", form);

      setResult("Thank you! Your enquiry has been submitted successfully. Our team will get back to you soon.");
      setResultType("success");

      setForm({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      const data = error.response?.data;
      const errorMessage =
        typeof data === "object"
          ? Object.values(data).flat().join(" ")
          : "Enquiry submission failed. Please try again.";

      setResult(errorMessage || "Enquiry submission failed. Please try again.");
      setResultType("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ContentPage title={settings.contact_title || "Get in Touch"}>
      <div className="verdant-contact-page">
        <p className="contact-intro">
          {settings.contact_intro ||
            "Have a question about our plants or need help choosing the right one? We'd love to hear from you."}
        </p>

        <div className="contact-layout">
          <section className="contact-info-panel">
            <span className="eyebrow">WE ARE HERE TO HELP</span>
            <h2>Let's talk plants.</h2>
            <p>
              Reach out to us for product questions, plant care guidance,
              order assistance or anything else.
            </p>

            {settings.contact_email && (
              <div className="contact-info-item">
                <span className="contact-info-icon">✉</span>
                <div>
                  <small>Email us</small>
                  <a href={`mailto:${settings.contact_email}`}>
                    {settings.contact_email}
                  </a>
                </div>
              </div>
            )}

            {settings.contact_phone && (
              <div className="contact-info-item">
                <span className="contact-info-icon">☎</span>
                <div>
                  <small>Call us</small>
                  <a href={`tel:${settings.contact_phone}`}>
                    {settings.contact_phone}
                  </a>
                </div>
              </div>
            )}

            {settings.contact_address && (
              <div className="contact-info-item">
                <span className="contact-info-icon">⌖</span>
                <div>
                  <small>Visit us</small>
                  <p>{settings.contact_address}</p>
                </div>
              </div>
            )}

            {settings.contact_whatsapp && (
              <a
                className="contact-whatsapp"
                href={`https://wa.me/${String(settings.contact_whatsapp).replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Chat with us on WhatsApp →
              </a>
            )}
          </section>

          <form className="contact-form-card" onSubmit={submit}>
            <span className="eyebrow">SEND US A MESSAGE</span>
            <h2>How can we help?</h2>

            <div className="contact-form-grid">
              <label>
                Your name
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  required
                />
              </label>

              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                />
              </label>

              <label>
                Phone number
                <input
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Your phone number"
                />
              </label>

              <label>
                Subject
                <input
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  placeholder="What is this regarding?"
                  required
                />
              </label>
            </div>

            <label>
              Your message
              <textarea
                name="message"
                rows={5}
                value={form.message}
                onChange={handleChange}
                placeholder="Tell us how we can help..."
                required
              />
            </label>

            {result && (
              <p className={`contact-feedback ${resultType}`}>
                {result}
              </p>
            )}

            <button
              className="primary-button contact-submit"
              type="submit"
              disabled={busy}
            >
              {busy ? "Sending your message..." : "Send Message →"}
            </button>
          </form>
        </div>
      </div>
    </ContentPage>
  );
}

