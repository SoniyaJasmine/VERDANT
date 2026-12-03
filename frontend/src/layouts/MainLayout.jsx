import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

export default function MainLayout({ children, user, logout, cartCount }) {
  return (
    <>
      <Navbar user={user} logout={logout} cartCount={cartCount} />
      {children}
      <Footer />
    </>
  );
}
