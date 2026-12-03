
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { money } from "../utils/format";
import "./ProductDetails.css";

export default function ProductDetails({ addToCart }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [reviewData, setReviewData] = useState({
    average_rating: 0,
    total_reviews: 0,
    reviews: [],
    is_authenticated: false,
    eligible_to_review: false,
    already_reviewed: false,
    can_review: false,
    eligibility_message: ""
  });

  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewError, setReviewError] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");

  async function fetchReviews() {
    setReviewsLoading(true);
    setReviewError("");

    try {
      const response = await api.get(`reviews/products/${id}/`);
      setReviewData(response.data);
    } catch (err) {
      console.error("Reviews error:", err);
      setReviewError("Unable to load customer reviews.");
    } finally {
      setReviewsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    setLoading(true);
    setProduct(null);
    setQuantity(1);
    setError("");
    setReviewMessage("");
    setComment("");
    setRating(5);

    api.get(`products/${id}/`)
      .then((response) => {
        if (active) setProduct(response.data);
      })
      .catch((err) => {
        console.error("Product details error:", err);
        if (active) {
          setError("We couldn't find this plant. It may have been removed.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    async function loadReviews() {
      try {
        const response = await api.get(`reviews/products/${id}/`);
        if (active) setReviewData(response.data);
      } catch (err) {
        console.error("Reviews error:", err);
        if (active) setReviewError("Unable to load customer reviews.");
      } finally {
        if (active) setReviewsLoading(false);
      }
    }

    setReviewsLoading(true);
    setReviewError("");
    loadReviews();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="verdant-detail-state">
        <div className="shop-spinner"></div>
        <p>Preparing your plant details...</p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="verdant-detail-state">
        <span>🌱</span>
        <h2>Plant not found</h2>
        <p>{error}</p>
        <Link to="/shop" className="detail-back-button">
          Explore Plants
        </Link>
      </main>
    );
  }

  const stock = Math.max(0, Number(product.stock) || 0);
  const available = stock > 0;
  const price = Number(product.price) || 0;
  const originalPrice = Number(product.original_price) || 0;
  const hasDiscount = originalPrice > price;

  const discount = hasDiscount
    ? Math.round(((originalPrice - price) / originalPrice) * 100)
    : 0;

  const handleAddToCart = () => {
    if (!available || quantity > stock) return;

    for (let i = 0; i < quantity; i++) {
      addToCart(product.id);
    }
  };

  async function handleReviewSubmit(event) {
    event.preventDefault();

    if (!reviewData.can_review || submittingReview) return;

    if (!comment.trim()) {
      setReviewMessage("Please write a comment before submitting.");
      return;
    }

    setSubmittingReview(true);
    setReviewMessage("");

    try {
      await api.post(`reviews/products/${id}/create/`, {
        rating,
        comment: comment.trim()
      });

      setComment("");
      setRating(5);
      setReviewMessage("Thank you! Your review has been submitted.");

      await fetchReviews();
    } catch (err) {
      const data = err.response?.data;
      const message =
        data?.error ||
        data?.detail ||
        data?.comment?.[0] ||
        data?.rating?.[0] ||
        "Unable to submit your review. Please try again.";

      setReviewMessage(message);
      await fetchReviews();
    } finally {
      setSubmittingReview(false);
    }
  }

  function formatReviewDate(date) {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  return (
    <main className="verdant-detail-page">

      <div className="detail-breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/shop">Shop</Link>
        <span>/</span>
        <span>{product.name}</span>
      </div>

      <section className="verdant-detail-layout">

        <div className="detail-visual">
          <div className="detail-image-frame">
            {product.main_image ? (
              <img
                src={product.main_image}
                alt={product.name}
                className="detail-product-image"
              />
            ) : (
              <div className="detail-product-placeholder">🌿</div>
            )}

            {hasDiscount && (
              <span className="detail-discount-badge">
                {discount}% OFF
              </span>
            )}
          </div>

          <p className="detail-image-caption">
            <span>✦</span> A little more green, a little more life.
          </p>
        </div>

        <div className="detail-info-panel">

          <span className="eyebrow">
            {product.category_name || "THE VERDANT COLLECTION"}
          </span>

          <h1>{product.name}</h1>

          <div className="detail-price-row">
            <span className="detail-current-price">
              {money(product.price)}
            </span>

            {hasDiscount && (
              <del>{money(product.original_price)}</del>
            )}
          </div>

          {hasDiscount && (
            <p className="detail-savings">
              You save {money(originalPrice - price)} on this plant.
            </p>
          )}

          <div className="detail-divider"></div>

          <p className="detail-description">
            {product.description ||
              "Bring natural beauty and freshness into your space with this beautiful plant."}
          </p>

          <div className={`detail-stock ${available ? "in-stock" : "out-stock"}`}>
            <span className="stock-dot"></span>
            {available ? `${stock} available in stock` : "Currently out of stock"}
          </div>

          <div className="detail-specs">
            <h3>Plant Details & Care</h3>

            <div className="detail-spec-row">
              <span>Plant height</span>
              <strong>{product.plant_height || "Not specified"}</strong>
            </div>

            <div className="detail-spec-row">
              <span>Pot size</span>
              <strong>{product.pot_size || "Not specified"}</strong>
            </div>

            <div className="detail-spec-row">
              <span>Sunlight</span>
              <strong>{product.sunlight || "Not specified"}</strong>
            </div>

            <div className="detail-spec-row">
              <span>Watering</span>
              <strong>{product.watering || "Not specified"}</strong>
            </div>

            <div className="detail-spec-row">
              <span>Maintenance</span>
              <strong>{product.maintenance || "Not specified"}</strong>
            </div>
          </div>

          {available && (
            <div className="detail-purchase-row">
              <div className="detail-quantity">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  −
                </button>

                <span>{quantity}</span>

                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                  disabled={quantity >= stock}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <span className="detail-total">
                Total: <strong>{money(price * quantity)}</strong>
              </span>
            </div>
          )}

          <button
            type="button"
            className="detail-add-button"
            disabled={!available}
            onClick={handleAddToCart}
          >
            {available ? "Add to Cart" : "Out of Stock"}
          </button>

          <Link to="/shop" className="detail-continue-link">
            ← Continue Shopping
          </Link>

          <div className="detail-trust-note">
            <span>🌱</span>
            <p>Thoughtfully selected plants to make your space feel alive.</p>
          </div>
        </div>
      </section>

      {/* CUSTOMER REVIEWS */}
      <section className="verdant-reviews-section">

        <div className="reviews-heading">
          <span className="eyebrow">REAL CUSTOMER EXPERIENCES</span>
          <h2>What Plant Lovers Say</h2>
          <p>Honest thoughts from customers who have welcomed our plants home.</p>
        </div>

        <div className="reviews-summary">
          <div className="reviews-average">
            <strong>{Number(reviewData.average_rating || 0).toFixed(1)}</strong>
            <div className="review-stars">
              {"★".repeat(Math.round(reviewData.average_rating || 0))}
              {"☆".repeat(5 - Math.round(reviewData.average_rating || 0))}
            </div>
            <span>
              {reviewData.total_reviews} customer review
              {reviewData.total_reviews === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        {/* REVIEW FORM / ELIGIBILITY */}
        <div className="review-form-area">
          <h3>Share Your Experience</h3>

          {reviewData.can_review ? (
            <form className="verdant-review-form" onSubmit={handleReviewSubmit}>
              <label>Your rating</label>

              <div className="review-rating-picker">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    className={star <= rating ? "selected" : ""}
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label htmlFor="review-comment">Your review</label>
              <textarea
                id="review-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Tell us about your plant and your experience..."
                maxLength={1000}
                rows={5}
                required
              />

              <div className="review-character-count">
                {comment.length}/1000 characters
              </div>

              <button
                type="submit"
                className="review-submit-button"
                disabled={submittingReview}
              >
                {submittingReview ? "Submitting..." : "Submit Review"}
              </button>

              {reviewMessage && (
                <p className="review-feedback">{reviewMessage}</p>
              )}
            </form>
          ) : (
            <div className="review-eligibility-message">
              <span>🌿</span>
              <p>
                {reviewData.eligibility_message ||
                  "Only customers who have received this plant can submit a review."}
              </p>

              {!reviewData.is_authenticated && (
                <button
                  type="button"
                  onClick={() =>
                    navigate("/login", {
                      state: { from: location.pathname }
                    })
                  }
                >
                  Log in
                </button>
              )}
            </div>
          )}
        </div>

        {/* REVIEW LIST */}
        <div className="customer-review-list">
          <h3>Customer Reviews</h3>

          {reviewsLoading ? (
            <p className="reviews-empty">Loading reviews...</p>
          ) : reviewError ? (
            <p className="reviews-empty">{reviewError}</p>
          ) : reviewData.reviews.length === 0 ? (
            <p className="reviews-empty">
              No reviews yet. Be the first eligible customer to share your experience!
            </p>
          ) : (
            reviewData.reviews.map((review) => (
              <article className="customer-review-card" key={review.id}>
                <div className="customer-review-top">
                  <div>
                    <strong>{review.customer_name}</strong>
                    <div className="customer-review-stars">
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </div>
                  </div>

                  <time>{formatReviewDate(review.created_at)}</time>
                </div>

                <p>{review.comment}</p>
              </article>
            ))
          )}
        </div>

      </section>
    </main>
  );
}
