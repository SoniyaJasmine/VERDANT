
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import verdantHero from "../assets/verdant-hero.png";
import { getItems } from "../utils/format";
import ProductCard from "../components/ProductCard";
import { useSiteSettings } from "../context/SiteSettingsContext";

export default function Home({ addToCart }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const { settings } = useSiteSettings();

  const heroImage = settings.hero_image || verdantHero;

  useEffect(() => {
    api.get("products/")
      .then((response) => setProducts(getItems(response.data).slice(0, 8)))
      .catch((error) => console.error("Products loading error:", error));

    api.get("categories/")
      .then((response) => setCategories(getItems(response.data)))
      .catch((error) => console.error("Categories loading error:", error));
  }, []);

  return (
    <main className="verdant-home">

      {/* HERO SECTION */}
      <section className="hero hero-cms verdant-hero">
        <div className="hero-content verdant-hero-content">
          <span className="eyebrow">
            {settings.hero_eyebrow}
          </span>

          <h1>
            {settings.hero_title}
            <br />
            <em>{settings.hero_highlight}</em>
          </h1>

          <p>{settings.hero_description}</p>

          <Link
            to={settings.hero_button_link || "/shop"}
            className="primary-button verdant-button"
          >
            {settings.hero_button_text}
          </Link>
        </div>

        <div className="hero-art hero-cms-art verdant-hero-art">
          <img
            src={heroImage}
            alt="Beautiful indoor plants in a modern home"
            onError={(event) => {
              if (event.currentTarget.src !== verdantHero) {
                event.currentTarget.src = verdantHero;
              }
            }}
          />

          <span>GROW WITH NATURE</span>
        </div>
      </section>

      {/* PROMOTIONAL BANNER */}
      {settings.promo_banner_enabled !== false && (
        <section className="cms-promo-banner verdant-promo">
          {settings.promo_banner_image && (
            <img
              src={settings.promo_banner_image}
              alt="VERDANT promotion"
            />
          )}

          <div className="cms-promo-copy">
            <span className="eyebrow">
              {settings.promo_banner_eyebrow}
            </span>

            <h2>{settings.promo_banner_title}</h2>

            <p>{settings.promo_banner_description}</p>

            <Link
              to={settings.promo_banner_button_link || "/shop"}
              className="primary-button verdant-button"
            >
              {settings.promo_banner_button_text}
            </Link>
          </div>
        </section>
      )}

      {/* CATEGORIES */}
      <section className="section verdant-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              {settings.home_categories_eyebrow}
            </span>

            <h2>{settings.home_categories_title}</h2>
          </div>

          <Link to="/shop">View all plants →</Link>
        </div>

        <div className="category-grid verdant-category-gallery">
  {categories.map((category, index) => (
    <Link
      className={`category-card verdant-category-card ${
        index === 0 ? "category-featured" : "category-secondary"
      }`}
      key={category.id}
      to={`/shop?category=${category.slug}`}
    >
      {category.image ? (
        <img src={category.image} alt={category.name} />
      ) : (
        <div className="category-image-placeholder">🌿</div>
      )}

      <div className="category-card-overlay">
        <span className="category-card-kicker">
          {index === 0 ? "THE VERDANT EDIT" : "EXPLORE THE COLLECTION"}
        </span>

        <h3>{category.name}</h3>

        <span className="category-card-arrow">↗</span>
      </div>

      <span className="category-card-number">
        {String(index + 1).padStart(2, "0")}
      </span>
    </Link>
  ))}
</div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="section featured-section verdant-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              {settings.home_featured_eyebrow}
            </span>

            <h2>{settings.home_featured_title}</h2>
          </div>

          <Link to="/shop">Shop all →</Link>
        </div>

        <div className="product-grid botanical-product-grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              addToCart={addToCart}
            />
          ))}
        </div>

        {!products.length && (
          <p className="empty">
            Products will appear here when added in the admin panel.
          </p>
        )}
      </section>

      {/* PLANT CARE BANNER */}
      {settings.home_care_enabled !== false && (
  <section className="care-banner verdant-care-new">
    <div className="care-decoration care-circle-one"></div>
    <div className="care-decoration care-circle-two"></div>

    <div className="care-new-content">
      <span className="eyebrow">
        {settings.home_care_eyebrow || "A LITTLE GREEN KNOWLEDGE"}
      </span>

      <h2>
        {settings.home_care_title || "Good things grow with a little care."}
      </h2>

      <p>
        Every plant has its own rhythm. Learn the little things that
        help your green companions thrive, from watering to sunlight.
      </p>

      <Link
        to={settings.home_care_button_link || "/shop"}
        className="care-cta"
      >
        {settings.home_care_button_text || "Explore our plants"}
        <span>↗</span>
      </Link>
    </div>

    <div className="care-new-visual">
      <div className="care-visual-label">THE ART OF GROWING</div>

      <div className="care-plant">
        <span className="care-leaf leaf-one">✦</span>
        <span className="care-leaf leaf-two">✦</span>
        <span className="care-leaf leaf-three">✦</span>
        <span className="care-leaf leaf-four">✦</span>
        <span className="care-plant-symbol">🌿</span>
      </div>

      <div className="care-tips">
        <div className="care-tip">
          <span>01</span>
          <div>
            <strong>Right light</strong>
            <small>Find their happy place</small>
          </div>
          <span className="care-tip-icon">☀</span>
        </div>

        <div className="care-tip">
          <span>02</span>
          <div>
            <strong>Gentle watering</strong>
            <small>Keep the balance</small>
          </div>
          <span className="care-tip-icon">♧</span>
        </div>

        <div className="care-tip">
          <span>03</span>
          <div>
            <strong>Room to grow</strong>
            <small>Let nature flourish</small>
          </div>
          <span className="care-tip-icon">✧</span>
        </div>
      </div>
    </div>
  </section>
)}

    </main>
  );
}
