
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api";
import { money } from "../utils/format";

const steps = [
  "Order Placed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered"
];

function normalizeStatus(status) {
  return (status || "").toLowerCase().replaceAll("_", " ").trim();
}

function getStatusMessage(status) {
  const messages = {
    "order placed": "Your order has been successfully placed.",
    pending: "Your order has been received and is awaiting confirmation.",
    confirmed: "Your order has been confirmed.",
    processing: "Our team is preparing your plants for dispatch.",
    shipped: "Your plants are on their way!",
    "out for delivery": "Your order is out for delivery.",
    delivered: "Your plants have reached their new home!",
    cancelled: "This order has been cancelled.",
    failed: "Payment was unsuccessful. Please check your payment status."
  };

  return messages[normalizeStatus(status)] ||
    "Your order status will be updated soon.";
}

async function loadRazorpay() {
  if (window.Razorpay) return true;

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function OrderDetail() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryBusy, setRetryBusy] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");

  async function fetchOrder() {
    const response = await api.get(`orders/${id}/`);
    setOrder(response.data);
    return response.data;
  }

  useEffect(() => {
    let active = true;

    async function loadOrder() {
      try {
        const response = await api.get(`orders/${id}/`);
        if (active) setOrder(response.data);
      } catch (err) {
        console.error("Order detail error:", err);
        if (active) {
          setError(
            err.response?.data?.detail ||
            "Unable to load this order. Please try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrder();

    return () => {
      active = false;
    };
  }, [id]);

  async function retryPayment() {
    if (retryBusy || !order) return;

    setRetryBusy(true);
    setPaymentMessage("");

    try {
      // First refresh the order to avoid paying an already-paid order.
      const latestOrder = await fetchOrder();

      if (latestOrder.payment_status === "Paid") {
        setPaymentMessage("This order has already been paid.");
        setRetryBusy(false);
        return;
      }

      if (normalizeStatus(latestOrder.status) === "cancelled") {
        setPaymentMessage("This order has been cancelled.");
        setRetryBusy(false);
        return;
      }

      const loaded = await loadRazorpay();

      if (!loaded) {
        throw new Error("Unable to load Razorpay. Please try again.");
      }

      const paymentResponse = await api.post("payments/create/", {
        order_id: latestOrder.id
      });

      const payment = paymentResponse.data;

      const options = {
        key: payment.key,
        amount: payment.amount,
        currency: payment.currency,
        name: "VERDANT",
        description: `Payment for order ${payment.order_number}`,
        order_id: payment.razorpay_order_id,

        prefill: {
          name: payment.customer_name,
          email: payment.customer_email,
          contact: payment.customer_phone
        },

        handler: async function (response) {
          setPaymentMessage("Verifying your payment securely...");

          try {
            await api.post("payments/verify/", {
              payment_record_id: payment.payment_record_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });

            await fetchOrder();
            setPaymentMessage("Payment successful! Your order is paid.");
          } catch (err) {
            console.error("Payment verification error:", err);

            // Check whether payment was completed despite a network error.
            try {
              const refreshedOrder = await fetchOrder();

              if (refreshedOrder.payment_status === "Paid") {
                setPaymentMessage("Payment successful! Your order is paid.");
              } else {
                setPaymentMessage(
                  "We couldn't confirm your payment. Please don't pay again until you check your payment status or contact support."
                );
              }
            } catch {
              setPaymentMessage(
                "Payment verification could not be confirmed. Please contact support before trying again."
              );
            }
          } finally {
            setRetryBusy(false);
          }
        },

        modal: {
          ondismiss: () => {
            setRetryBusy(false);
            setPaymentMessage(
              "Payment window closed. Your order is still unpaid. You can try again."
            );
          }
        },

        theme: {
          color: "#174B50"
        }
      };

      const checkout = new window.Razorpay(options);

      checkout.on("payment.failed", (response) => {
        setRetryBusy(false);
        setPaymentMessage(
          response?.error?.description ||
          "Payment was not completed. You can try again."
        );
      });

      checkout.open();

    } catch (err) {
      console.error("Retry payment error:", err);

      setPaymentMessage(
        err.response?.data?.error ||
        err.message ||
        "Unable to start payment. Please try again."
      );

      setRetryBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="verdant-order-detail">
        <div className="order-detail-loading">
          <div className="shop-spinner"></div>
          <p>Loading your order...</p>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="verdant-order-detail">
        <div className="order-detail-error">
          <h2>Order unavailable</h2>
          <p>{error || "We couldn't find this order."}</p>
          <Link to="/orders">Back to My Orders</Link>
        </div>
      </main>
    );
  }

  const status = normalizeStatus(order.status);
  const isCancelled = status === "cancelled";
  const isFailed = status === "failed";
  const isPaid = order.payment_status === "Paid";

  const canRetryPayment =
    order.payment_method === "RAZORPAY" &&
    !isPaid &&
    !isCancelled;

  const current = status === "pending"
    ? 0
    : status === "confirmed"
      ? 1
      : steps.findIndex((step) => normalizeStatus(step) === status);

  const activeStep = current < 0 ? 0 : current;

  return (
    <main className="verdant-order-detail">

      <div className="order-detail-top">
        <Link to="/orders" className="order-back-link">
          ← Back to My Orders
        </Link>

        <span className="eyebrow">YOUR VERDANT JOURNEY</span>
        <h1>Order Details</h1>
        <p>Thank you for choosing VERDANT.</p>
      </div>

      {/* ORDER HEADER */}
      <section className="order-detail-card">
        <div className="order-detail-header">
          <div>
            <span className="order-detail-label">ORDER NUMBER</span>
            <h2>{order.order_number}</h2>
            <p>
              Placed on{" "}
              {new Date(order.created_at).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short"
              })}
            </p>
          </div>

          <span className={`order-detail-status ${isCancelled ? "cancelled" : isFailed ? "failed" : "normal"}`}>
            {order.status?.replaceAll("_", " ")}
          </span>
        </div>

        <div className="order-detail-message">
          <span>{isCancelled || isFailed ? "!" : "🌱"}</span>
          <p>{getStatusMessage(order.status)}</p>
        </div>
      </section>

      {/* TRACKING */}
      <section className="order-detail-card">
        <div className="order-detail-section-title">
          <span className="eyebrow">DELIVERY PROGRESS</span>
          <h2>Track Your Order</h2>
        </div>

        {isCancelled || isFailed ? (
          <p className="tracking-special-message">
            {isCancelled
              ? "This order was cancelled. Please contact our team if you need assistance."
              : "This order has a failed status. Please check the payment details or contact support."}
          </p>
        ) : (
          <div className="verdant-tracking">
            {steps.map((step, index) => {
              const completed = index <= activeStep;

              return (
                <div
                  className={`verdant-tracking-step ${completed ? "completed" : ""}`}
                  key={step}
                >
                  <div className="tracking-marker">
                    {completed ? "✓" : index + 1}
                  </div>

                  <div className="tracking-step-text">
                    <strong>{step}</strong>
                    {index === activeStep && (
                      <small>Current status</small>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* DELIVERY INFORMATION */}
      <section className="order-detail-card">
        <div className="order-detail-section-title">
          <span className="eyebrow">DELIVERY INFORMATION</span>
          <h2>Where it's going</h2>
        </div>

        <div className="order-delivery-info">
          <div className="delivery-info-icon">⌂</div>
          <div>
            <h3>{order.full_name}</h3>
            <p>{order.phone}</p>
            <p>{order.address_line}</p>
            <p>{order.city}, {order.state} - {order.postal_code}</p>
          </div>
        </div>
      </section>

      {/* ORDER ITEMS */}
      <section className="order-detail-card">
        <div className="order-detail-section-title">
          <span className="eyebrow">YOUR SELECTION</span>
          <h2>Items Ordered</h2>
        </div>

        <div className="order-detail-items">
          {(order.items || []).map((item) => (
            <div className="order-detail-item" key={item.id}>
              <div>
                <h3>{item.product_name}</h3>
                <p>Quantity: {item.quantity}</p>
              </div>

              <strong>{money(item.line_total)}</strong>
            </div>
          ))}
        </div>

        <div className="order-detail-total">
          <span>Total Amount</span>
          <strong>{money(order.total_amount)}</strong>
        </div>
      </section>

      {/* PAYMENT INFORMATION */}
      <section className="order-detail-card">
        <div className="order-detail-section-title">
          <span className="eyebrow">PAYMENT INFORMATION</span>
          <h2>Payment Details</h2>
        </div>

        <div className="payment-detail-row">
          <span>Payment Method</span>
          <strong>{order.payment_method}</strong>
        </div>

        <div className="payment-detail-row">
          <span>Payment Status</span>
          <strong className={`payment-status ${normalizeStatus(order.payment_status)}`}>
            {order.payment_status || "Pending"}
          </strong>
        </div>

        {canRetryPayment && (
          <div className="retry-payment-area">
            <p>
              Your payment is still pending. Complete your payment to confirm
              your order.
            </p>

            <button
              type="button"
              className="checkout-submit-button"
              onClick={retryPayment}
              disabled={retryBusy}
            >
              {retryBusy ? "Processing..." : "Pay Now / Retry Payment"}
            </button>

            {paymentMessage && (
              <p className="checkout-error" role="alert">
                {paymentMessage}
              </p>
            )}
          </div>
        )}

        {isPaid && (
          <p className="payment-success-message">
            ✓ Payment completed successfully.
          </p>
        )}
      </section>

      <div className="order-detail-footer">
        <p>Thank you for bringing a little more green into your world.</p>
        <Link to="/shop">Continue Shopping →</Link>
      </div>

    </main>
  );
}
