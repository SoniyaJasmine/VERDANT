
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { money, getItems } from "../utils/format";

function getStatusClass(status) {
  const value = (status || "").toLowerCase().replaceAll("_", " ");

  if (value === "delivered") return "delivered";
  if (value === "cancelled" || value === "failed") return "cancelled";
  if (value === "shipped" || value === "out for delivery") return "shipped";
  if (value === "processing" || value === "confirmed") return "processing";

  return "placed";
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api.get("orders/")
      .then((response) => {
        if (active) setOrders(getItems(response.data));
      })
      .catch((err) => {
        console.error("Orders loading error:", err);
        if (active) {
          setError(
            err.response?.data?.detail ||
            "Unable to load your orders. Please try again."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="verdant-orders-page">
        <div className="orders-loading">
          <div className="shop-spinner"></div>
          <p>Loading your orders...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="verdant-orders-page">

      <header className="orders-heading">
        <span className="eyebrow">YOUR VERDANT JOURNEY</span>
        <h1>My Orders</h1>
        <p>Every plant has a new home. Keep track of your purchases here.</p>
      </header>

      {error && <div className="orders-error">{error}</div>}

      {!error && orders.length > 0 && (
        <>
          <div className="orders-count">
            {orders.length} {orders.length === 1 ? "Order" : "Orders"}
          </div>

          <div className="orders-list">
            {orders.map((order) => (
              <Link
                className="verdant-order-card"
                key={order.id}
                to={`/orders/${order.id}`}
              >
                <div className="order-card-main">
                  <div className="order-leaf-icon">🌿</div>

                  <div className="order-card-info">
                    <span className="order-number-label">ORDER NUMBER</span>
                    <h3>{order.order_number}</h3>
                    <p>
                      Placed on{" "}
                      {new Date(order.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric"
                      })}
                    </p>
                  </div>
                </div>

                <div className="order-card-right">
                  <strong>{money(order.total_amount)}</strong>

                  <span className={`order-status status-${getStatusClass(order.status)}`}>
                    {(order.status || "Placed").replaceAll("_", " ")}
                  </span>

                  <span className="order-view-link">
                    View order <span>→</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      {!error && orders.length === 0 && (
        <div className="orders-empty">
          <div className="orders-empty-icon">🪴</div>
          <h2>Your plant journey starts here</h2>
          <p>You haven't placed any orders yet. Find something green for your space.</p>
          <Link to="/shop" className="orders-shop-button">
            Explore the collection →
          </Link>
        </div>
      )}

    </main>
  );
}
