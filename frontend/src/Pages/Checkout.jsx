
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import { money } from "../utils/format";

export default function Checkout({ refreshCart }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    address_line: "",
    city: "",
    state: "Tamil Nadu",
    postal_code: "",
    payment_method: "COD",
    coupon_code: ""
  });

  const [cart, setCart] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingCart, setLoadingCart] = useState(true);

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);

  useEffect(() => {
    api.get("cart/")
      .then((response) => setCart(response.data))
      .catch((error) => {
        console.error("Checkout cart error:", error);
        setMessage("Unable to load your cart.");
      })
      .finally(() => setLoadingCart(false));
  }, []);

  function change(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  }

  function changeCoupon(e) {
    setCouponCode(e.target.value);
    setAppliedCoupon(null);
    setCouponMessage("");
    setForm((previous) => ({
      ...previous,
      coupon_code: ""
    }));
  }

  async function applyCoupon() {
    if (!couponCode.trim()) {
      setCouponMessage("Please enter a coupon code.");
      return;
    }

    setCouponBusy(true);
    setCouponMessage("");

    try {
      const response = await api.post("coupons/validate/", {
        code: couponCode.trim()
      });

      setAppliedCoupon(response.data);

      setForm((previous) => ({
        ...previous,
        coupon_code: response.data.code
      }));

      setCouponCode(response.data.code);
      setCouponMessage(response.data.message);
    } catch (error) {
      setAppliedCoupon(null);
      setForm((previous) => ({
        ...previous,
        coupon_code: ""
      }));

      setCouponMessage(
        error.response?.data?.error ||
        "Unable to apply coupon. Please try again."
      );
    } finally {
      setCouponBusy(false);
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponMessage("Coupon removed.");

    setForm((previous) => ({
      ...previous,
      coupon_code: ""
    }));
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

  async function handlePaymentFailure(error) {
    setBusy(false);
    setMessage(
      error?.error?.description ||
      error?.description ||
      "Payment was not completed. You can try again."
    );
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;

    setMessage("");

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      setMessage("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!/^\d{6}$/.test(form.postal_code)) {
      setMessage("Enter a valid 6-digit PIN code.");
      return;
    }

    if (!cart?.items?.length) {
      setMessage("Your cart is empty. Please add plants before checkout.");
      return;
    }

    setBusy(true);

    try {
      const orderResponse = await api.post("orders/checkout/", form);
      const order = orderResponse.data;

      if (form.payment_method === "COD") {
        await refreshCart();
        navigate(`/orders/${order.id}`);
        return;
      }

      const loaded = await loadRazorpay();

      if (!loaded) {
        throw new Error("Unable to load Razorpay. Please try again.");
      }

      const paymentResponse = await api.post("payments/create/", {
        order_id: order.id
      });

      const payment = paymentResponse.data;

      const options = {
        key: payment.key,
        amount: payment.amount,
        currency: payment.currency,
        name: "VERDANT",
        description: `Order ${payment.order_number}`,
        order_id: payment.razorpay_order_id,

        prefill: {
          name: payment.customer_name,
          email: payment.customer_email,
          contact: payment.customer_phone
        },

        handler: async function (response) {
          setBusy(true);
          setMessage("Verifying your payment securely...");

          try {
            await api.post("payments/verify/", {
              payment_record_id: payment.payment_record_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });

            await refreshCart();
            navigate(`/orders/${order.id}`);
          } catch (error) {
            setMessage(
              error.response?.data?.error ||
              "Payment verification failed. Please contact support."
            );
            setBusy(false);
          }
        },

        modal: {
          ondismiss: () => {
            setBusy(false);
            setMessage(
              "Payment window closed. Your order may remain unpaid. You can retry payment from your order page if supported."
            );
          }
        },

        theme: {
          color: "#174B50"
        }
      };

      const checkout = new window.Razorpay(options);

      checkout.on("payment.failed", handlePaymentFailure);
      checkout.open();

    } catch (error) {
      console.error("Checkout error:", error);

      setMessage(
        error.response?.data?.error ||
        error.message ||
        "Checkout failed. Please try again."
      );

      setBusy(false);
    }
  }

  if (!localStorage.getItem("verdant_access")) {
    return (
      <main className="verdant-checkout-page">
        <div className="checkout-message-card">
          <h2>Please log in first</h2>
          <p>You need to log in before placing your order.</p>
          <Link to="/login" className="checkout-submit-button">
            Login
          </Link>
        </div>
      </main>
    );
  }

  if (loadingCart) {
    return (
      <main className="verdant-checkout-page checkout-loading">
        <div className="shop-spinner"></div>
        <p>Preparing your checkout...</p>
      </main>
    );
  }

  const items = cart?.items || [];
  const subtotal = Number(cart?.subtotal || 0);
  const discount = Number(appliedCoupon?.discount_amount || 0);
  const finalTotal = Math.max(0, subtotal - discount);

  return (
    <main className="verdant-checkout-page">

      <div className="checkout-heading">
        <span className="eyebrow">A GREENER HOME BEGINS HERE</span>
        <h1>Complete Your Order</h1>
        <p>Just a few details before your plants find their new home.</p>
      </div>

      <form className="verdant-checkout-layout" onSubmit={submit}>

        <section className="checkout-form-panel">

          <div className="checkout-section-heading">
            <span>01</span>
            <div>
              <h2>Delivery Information</h2>
              <p>Where should we deliver your plants?</p>
            </div>
          </div>

          <div className="checkout-fields">

            <label>
              Full Name *
              <input
                name="full_name"
                value={form.full_name}
                onChange={change}
                placeholder="Enter your full name"
                autoComplete="name"
                required
              />
            </label>

            <label>
              Phone Number *
              <input
                name="phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="[6-9][0-9]{9}"
                value={form.phone}
                onChange={change}
                placeholder="10-digit mobile number"
                autoComplete="tel"
                required
              />
            </label>

            <label className="checkout-full-field">
              Complete Address *
              <textarea
                name="address_line"
                value={form.address_line}
                onChange={change}
                placeholder="House number, street, area, landmark..."
                rows={3}
                autoComplete="street-address"
                required
              />
            </label>

            <label>
              City *
              <input
                name="city"
                value={form.city}
                onChange={change}
                placeholder="Enter city"
                autoComplete="address-level2"
                required
              />
            </label>

            <label>
              State *
              <input
                name="state"
                value={form.state}
                onChange={change}
                placeholder="Enter state"
                autoComplete="address-level1"
                required
              />
            </label>

            <label>
              PIN Code *
              <input
                name="postal_code"
                inputMode="numeric"
                maxLength={6}
                pattern="[0-9]{6}"
                value={form.postal_code}
                onChange={change}
                placeholder="6-digit PIN code"
                autoComplete="postal-code"
                required
              />
            </label>

          </div>

          <div className="checkout-divider"></div>

          <div className="checkout-section-heading">
            <span>02</span>
            <div>
              <h2>Payment Method</h2>
              <p>Choose how you would like to pay.</p>
            </div>
          </div>

          <div className="checkout-payment-options">

            <label className={`checkout-payment-option ${form.payment_method === "COD" ? "selected" : ""}`}>
              <input
                type="radio"
                name="payment_method"
                value="COD"
                checked={form.payment_method === "COD"}
                onChange={change}
              />
              <span className="checkout-payment-icon">💵</span>
              <span>
                <strong>Cash on Delivery</strong>
                <small>Pay when your order arrives.</small>
              </span>
            </label>

            <label className={`checkout-payment-option ${form.payment_method === "RAZORPAY" ? "selected" : ""}`}>
              <input
                type="radio"
                name="payment_method"
                value="RAZORPAY"
                checked={form.payment_method === "RAZORPAY"}
                onChange={change}
              />
              <span className="checkout-payment-icon">🔒</span>
              <span>
                <strong>Online Payment</strong>
                <small>Secure payment powered by Razorpay.</small>
              </span>
            </label>

          </div>

          {message && (
            <div className="checkout-error" role="alert">
              {message}
            </div>
          )}

          <button
            type="submit"
            className="checkout-submit-button"
            disabled={busy || !items.length}
          >
            {busy
              ? "Processing..."
              : form.payment_method === "COD"
                ? "Place Order →"
                : "Continue to Secure Payment →"}
          </button>

          <p className="checkout-secure-note">
            🔒 Your payment is processed securely.
          </p>

        </section>

        <aside className="checkout-summary-panel">

          <span className="eyebrow">YOUR SELECTION</span>
          <h2>Order Summary</h2>

          {items.length === 0 ? (
            <div className="checkout-empty-cart">
              <p>Your cart is empty.</p>
              <Link to="/shop">Explore plants</Link>
            </div>
          ) : (
            <>
              <div className="checkout-summary-items">
                {items.map((item) => (
                  <div className="checkout-summary-item" key={item.id}>
                    {item.image ? (
                      <img src={item.image} alt={item.product_name} />
                    ) : (
                      <div className="checkout-summary-placeholder">🌿</div>
                    )}

                    <div>
                      <strong>{item.product_name}</strong>
                      <small>Quantity: {item.quantity}</small>
                    </div>

                    <b>
                      {money(Number(item.price) * item.quantity)}
                    </b>
                  </div>
                ))}
              </div>

              <div className="checkout-coupon">
                <h3>Have a coupon?</h3>

                <div className="checkout-coupon-controls">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={changeCoupon}
                    placeholder="Enter coupon code"
                    disabled={couponBusy || busy || !!appliedCoupon}
                  />

                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={removeCoupon}
                      disabled={busy}
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={applyCoupon}
                      disabled={couponBusy || busy}
                    >
                      {couponBusy ? "Checking..." : "Apply"}
                    </button>
                  )}
                </div>

                {couponMessage && (
                  <p
                    className={`checkout-coupon-message ${
                      appliedCoupon ? "success" : "error"
                    }`}
                    role="status"
                  >
                    {couponMessage}
                  </p>
                )}
              </div>

              <div className="checkout-summary-total">
                <span>Subtotal</span>
                <strong>{money(subtotal)}</strong>
              </div>

              {appliedCoupon && (
                <div className="checkout-summary-total checkout-discount-row">
                  <span>Coupon discount ({appliedCoupon.code})</span>
                  <strong>-{money(discount)}</strong>
                </div>
              )}

              <div className="checkout-summary-total">
                <span>Delivery</span>
                <strong>Free</strong>
              </div>

              <div className="checkout-summary-total checkout-final-total">
                <span>Total</span>
                <strong>{money(finalTotal)}</strong>
              </div>

              <p className="checkout-delivery-note">
                Delivery charges, if applicable, will be calculated by the order system.
              </p>
            </>
          )}

          <div className="checkout-summary-footer">
            <span>VERDANT</span>
            <p>Grow a little happiness every day.</p>
          </div>

        </aside>

      </form>
    </main>
  );
}
