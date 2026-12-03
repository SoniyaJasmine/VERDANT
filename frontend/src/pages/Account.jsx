
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

export default function Account() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    phone: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await api.get("accounts/profile/");
        setProfile(response.data);
        setForm({
          first_name: response.data.first_name || "",
          last_name: response.data.last_name || "",
          phone: response.data.phone || "",
        });
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Could not load your account. Please log in again."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await api.patch("accounts/profile/", form);
      setProfile(response.data);
      setMessage("Your profile has been updated successfully.");
    } catch (err) {
      const data = err.response?.data;
      setError(
        typeof data === "object"
          ? Object.values(data).flat().join(" ")
          : "Could not update your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="section page verdant-account-page">
        <p className="empty">Loading your account...</p>
      </main>
    );
  }

  if (error && !profile) {
    return (
      <main className="section page verdant-account-page">
        <h1>My Account</h1>
        <p className="account-error">{error}</p>
        <Link to="/login" className="primary-button">Login</Link>
      </main>
    );
  }

  return (
    <main className="section page verdant-account-page">
      <span className="eyebrow">YOUR PERSONAL SPACE</span>
      <h1>My Account</h1>
      <p className="account-intro">
        Manage your personal details and keep your delivery information up to date.
      </p>

      <div className="account-layout">
        <form className="account-profile-card" onSubmit={handleSubmit}>
          <h2>Personal Information</h2>

          <label>
            First name
            <input
              name="first_name"
              value={form.first_name}
              onChange={handleChange}
              placeholder="Enter your first name"
            />
          </label>

          <label>
            Last name
            <input
              name="last_name"
              value={form.last_name}
              onChange={handleChange}
              placeholder="Enter your last name"
            />
          </label>

          <label>
            Email address
            <input value={profile?.email || ""} disabled />
          </label>

          <label>
            Phone number
            <input
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
            />
          </label>

          <div className="account-verification">
            <span>Email verification</span>
            <strong className={profile?.is_email_verified ? "verified" : "not-verified"}>
              {profile?.is_email_verified ? "Verified" : "Not verified"}
            </strong>
          </div>

          {message && <p className="account-success">{message}</p>}
          {error && <p className="account-error">{error}</p>}

          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>

        <aside className="account-links-card">
          <h2>My Activities</h2>
          <Link to="/orders" className="account-link">
            <span>My Orders</span>
            <span>→</span>
          </Link>
          <Link to="/shop" className="account-link">
            <span>Continue Shopping</span>
            <span>→</span>
          </Link>
          <Link to="/contact" className="account-link">
            <span>Need Help?</span>
            <span>→</span>
          </Link>
        </aside>
      </div>
    </main>
  );
}
