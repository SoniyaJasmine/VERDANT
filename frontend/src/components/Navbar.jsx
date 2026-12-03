import image from "../assets/logo.jpeg";
import { Link, NavLink } from "react-router-dom";
import { useSiteSettings } from "../context/SiteSettingsContext";
import Notifications from "./Notifications";

const defaultLinks = [
  { label: "Home", url: "/" },
  { label: "Shop", url: "/shop" },
  { label: "About", url: "/about" },
  { label: "Contact", url: "/contact" }
];

export default function Navbar({ user, logout, cartCount }) {
  const { settings } = useSiteSettings();

  const links =
    settings.navigation_links?.length > 0
      ? settings.navigation_links.filter(
          (item) => item.is_active !== false
        )
      : defaultLinks;

  return (
    <header className="header verdant-header">
      <Link to="/" className="brand verdant-brand" aria-label="VERDANT Home">
        <img src={image} alt="VERDANT" className="brand-image" />
        <span className="brand-name">VERDANT</span>
        <span className="brand-tagline">A LITTLE CLOSER TO NATURE</span>
      </Link>

      <nav className="verdant-nav" aria-label="Main navigation">
        {links.map((item, index) => (
          <NavLink
            key={`${item.url}-${index}`}
            to={item.url || "/"}
            end={item.url === "/"}
            className={({ isActive }) =>
              `verdant-nav-link${isActive ? " active" : ""}`
            }
          >
            {item.label}
          </NavLink>
        ))}

        {user && (
          <NavLink
            to="/orders"
            className={({ isActive }) =>
              `verdant-nav-link${isActive ? " active" : ""}`
            }
          >
            My Orders
          </NavLink>
        )}

        <NavLink
          to="/cart"
          className={({ isActive }) =>
            `verdant-nav-link cart-nav-link${isActive ? " active" : ""}`
          }
        >
          Cart <span className="cart-count">{cartCount}</span>
        </NavLink>

        {user && (
          <div className="nav-notification">
            <Notifications />
          </div>
        )}

        {user ? (
          <>
            <NavLink
              to="/account"
              className={({ isActive }) =>
                `verdant-nav-link${isActive ? " active" : ""}`
              }
            >
              Account
            </NavLink>

            <button className="nav-button" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <NavLink
            to="/login"
            className={({ isActive }) =>
              `verdant-nav-link login-nav-link${isActive ? " active" : ""}`
            }
          >
            Login
          </NavLink>
        )}
      </nav>
    </header>
  );
}