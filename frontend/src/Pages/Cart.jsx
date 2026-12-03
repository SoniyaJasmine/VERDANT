
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { money } from "../utils/format";

export default function Cart({ refreshCart }) {
  const [cart, setCart] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  async function load() {
    try {
      const response = await api.get("cart/");
      setCart(response.data);
    } catch (error) {
      console.error("Cart loading error:", error);
      setMessage("Unable to load your cart. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function update(id, quantity) {
    if (quantity < 1) return;

    setUpdating(id);
    setMessage("");

    try {
      await api.patch(`cart/items/${id}/`, { quantity });
      await load();
      await refreshCart();
    } catch (error) {
      setMessage(
        error.response?.data?.error ||
        "Could not update quantity. Please check available stock."
      );
    } finally {
      setUpdating(null);
    }
  }

  async function remove(id) {
    setUpdating(id);
    setMessage("");

    try {
      await api.delete(`cart/items/${id}/`);
      await load();
      await refreshCart();
    } catch (error) {
      setMessage(
        error.response?.data?.error || "Could not remove this plant."
      );
    } finally {
      setUpdating(null);
    }
  }

  if (!localStorage.getItem("verdant_access")) {
    return (
      <main className="verdant-cart-page">
        <div className="cart-empty-state">
          <span>🌿</span>
          <h1>Your cart awaits</h1>
          <p>Please log in to view and manage your shopping cart.</p>
          <Link to="/login" className="cart-primary-button">
            Login to Continue
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="verdant-cart-page">
        <div className="cart-loading">
          <div className="shop-spinner"></div>
          <p>Loading your green collection...</p>
        </div>
      </main>
    );
  }

  const items = cart?.items || [];

  return (
    <main className="verdant-cart-page">

      <div className="cart-heading">
        <span className="eyebrow">YOUR VERDANT COLLECTION</span>
        <h1>Shopping Cart</h1>
        <p>Beautiful plants, on their way to your home.</p>
      </div>

      {message && (
        <div className="cart-message">
          {message}
        </div>
      )}

      {!items.length ? (
        <div className="cart-empty-state">
          <span>🪴</span>
          <h2>Your cart is looking a little empty</h2>
          <p>Discover plants that bring life and beauty into your space.</p>
          <Link to="/shop" className="cart-primary-button">
            Explore Plants
          </Link>
        </div>
      ) : (
        <div className="cart-layout">

          {/* CART ITEMS */}
          <section className="cart-items-section">
            <div className="cart-items-heading">
              <h2>Your Plants</h2>
              <span>{items.length} items</span>
            </div>

            {items.map((item) => (
              <article className="verdant-cart-item" key={item.id}>

                <Link to={`/product/${item.product_id || item.product}`}>
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.product_name}
                      className="cart-product-image"
                    />
                  ) : (
                    <div className="cart-product-placeholder">🌿</div>
                  )}
                </Link>

                <div className="cart-product-info">
                  <h3>{item.product_name}</h3>
                  <p>{money(item.price)} each</p>
                  <small>
                    {item.stock > 0
                      ? `${item.stock} available`
                      : "Out of stock"}
                  </small>

                  <button
                    className="cart-remove-link"
                    onClick={() => remove(item.id)}
                    disabled={updating === item.id}
                  >
                    Remove
                  </button>
                </div>

                <div className="cart-item-actions">
                  <div className="cart-quantity">
                    <button
                      onClick={() => update(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1 || updating === item.id}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      onClick={() => update(item.id, item.quantity + 1)}
                      disabled={
                        item.quantity >= item.stock ||
                        updating === item.id
                      }
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <strong>
                    {money(Number(item.price) * item.quantity)}
                  </strong>

                  {updating === item.id && (
                    <small>Updating...</small>
                  )}
                </div>

              </article>
            ))}

            <Link to="/shop" className="cart-continue-link">
              ← Continue Shopping
            </Link>
          </section>

          {/* ORDER SUMMARY */}
          <aside className="cart-summary">
            <span className="eyebrow">YOUR ORDER</span>
            <h2>Order Summary</h2>

            <div className="cart-summary-row">
              <span>Items</span>
              <span>
                {items.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            </div>

            <div className="cart-summary-row">
              <span>Subtotal</span>
              <strong>{money(cart.subtotal)}</strong>
            </div>

            <div className="cart-summary-row">
              <span>Delivery</span>
              <span>Calculated at checkout</span>
            </div>

            <div className="cart-summary-total">
              <span>Total</span>
              <strong>{money(cart.subtotal)}</strong>
            </div>

            <Link to="/checkout" className="cart-checkout-button">
              Proceed to Checkout →
            </Link>

            <p className="cart-summary-note">
              🌱 Thank you for choosing a greener lifestyle.
            </p>
          </aside>

        </div>
      )}
    </main>
  );
}
