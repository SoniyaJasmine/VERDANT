import { useEffect, useState } from "react";
import { Link, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import api from "./api";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";
import About from "./pages/About";
import Shop from "./pages/Shop";
import ProductDetails from "./pages/ProductDetails";
import Auth from "./pages/Auth";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import Account from "./pages/Account";
import Contact from "./pages/Contact";
import ContentPage from "./pages/ContentPage";
import { SiteSettingsProvider, useSiteSettings } from "./context/SiteSettingsContext";
import FloatingContact from "./components/FloatingContact";
import "./App.css";

function Storefront() {
  const [user, setUser] = useState(!!localStorage.getItem("verdant_access"));
  const [cartCount, setCartCount] = useState(0);
  const navigate = useNavigate();
  const { settings } = useSiteSettings();
  const location = useLocation();

  async function refreshCart() {
    if (!localStorage.getItem("verdant_access")) {
      setCartCount(0);
      return;
    }
    try {
      const r = await api.get("cart/");
      setCartCount(r.data.total_items || 0);
    } catch {
      setCartCount(0);
    }
  }

  useEffect(() => { refreshCart(); }, [user]);

  async function addToCart(productId) {
    if (!localStorage.getItem("verdant_access")) {
    navigate("/login", {
        state: { from: location.pathname }
      });
      return;
    }
    try {
      await api.post("cart/", { product_id: productId, quantity: 1 });
      await refreshCart();
      alert("Plant added to your cart!");
    } catch (error) {
      alert(error.response?.data?.error || "Could not add this plant to your cart.");
    }
  }

  async function logout() {
    localStorage.removeItem("verdant_access");
    localStorage.removeItem("verdant_refresh");
    setUser(false);
    setCartCount(0);
    navigate("/");
  }

  async function loginComplete() {
    setUser(true);
    await refreshCart();
    navigate("/");
  }

  return (
    <MainLayout user={user} logout={logout} cartCount={cartCount}>
      <Routes>
        <Route path="/" element={<Home addToCart={addToCart} />} />
        <Route path="/shop" element={<Shop addToCart={addToCart} />} />
        <Route path="/product/:id" element={<ProductDetails addToCart={addToCart} />} />
        <Route path="/login" element={<Auth onLogin={loginComplete} />} />
        <Route path="/cart" element={<Cart refreshCart={refreshCart} />} />
        <Route path="/checkout" element={<Checkout refreshCart={refreshCart} />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/orders/:id" element={<OrderDetail />} />
        <Route path="/account" element={<Account />} />
        <Route path="/contact" element={<Contact />} />
        <Route
          path="/about"
          element={
            <About
              title={settings.about_title}
              content={settings.about_content}
            />
          }
        />
        <Route path="/privacy" element={<ContentPage title="Privacy Policy"><p>{settings.privacy_content}</p></ContentPage>} />
        <Route path="/terms" element={<ContentPage title="Terms & Conditions"><p>{settings.terms_content}</p></ContentPage>} />
        <Route path="*" element={<ContentPage title="Page not found"><Link to="/">Return home</Link></ContentPage>} />
      </Routes>

      <FloatingContact />
  
    </MainLayout>
  );
}

export default function App() {
  return (
    <SiteSettingsProvider>
      <Storefront />
    </SiteSettingsProvider>
  );
}
