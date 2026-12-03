
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";
import { getItems } from "../utils/format";
import ShopProductCard from "../components/ShopProductCard";

export default function Shop({ addToCart }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(
    searchParams.get("category") || ""
  );
  const [ordering, setOrdering] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load categories and read the category from the URL
  useEffect(() => {
    api.get("categories/")
      .then((response) => setCategories(getItems(response.data)))
      .catch((err) => console.error("Category loading error:", err));
  }, []);

  // Keep the selected category synchronized with the URL
  useEffect(() => {
    setCategory(searchParams.get("category") || "");
  }, [searchParams]);

  // Load products whenever filters change
  useEffect(() => {
    const timer = setTimeout(() => {
      const params = {};

      if (search.trim()) params.search = search.trim();
      if (category) params["category__slug"] = category;
      if (ordering) params.ordering = ordering;

      setLoading(true);
      setError("");

      api.get("products/", { params })
        .then((response) => {
          setProducts(getItems(response.data));
        })
        .catch((err) => {
          console.error("Product loading error:", err);
          setError("Unable to load plants. Please try again.");
          setProducts([]);
        })
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [search, category, ordering]);

  // Update category filter and URL together
  const handleCategoryChange = (value) => {
    setCategory(value);

    if (value) {
      setSearchParams({ category: value });
    } else {
      setSearchParams({});
    }
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setOrdering("");
    setSearchParams({});
  };

  return (
    <main className="section page verdant-shop">

      {/* SHOP HEADER */}
      <section className="shop-hero">
        <span className="eyebrow">THE VERDANT COLLECTION</span>

        <h1>Find Your Perfect <em>Green Companion</em></h1>

        <p>
          Bring life into your space with our carefully selected
          collection of beautiful indoor plants.
        </p>

        <div className="shop-header-decoration">✦</div>
      </section>

      {/* FILTERS */}
      <section className="shop-toolbar">
        <div className="shop-search">
          <span>⌕</span>
          <input
            type="search"
            placeholder="Search plants by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search plants"
          />
        </div>

        <select
          value={category}
          onChange={(e) => handleCategoryChange(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="">All categories</option>

          {categories.map((item) => (
            <option key={item.id} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>

        <select
          value={ordering}
          onChange={(e) => setOrdering(e.target.value)}
          aria-label="Sort plants"
        >
          <option value="">Sort by</option>
          <option value="price">Price: Low to High</option>
          <option value="-price">Price: High to Low</option>
          <option value="name">Name: A to Z</option>
          <option value="-created_at">Newest First</option>
        </select>

        {(search || category || ordering) && (
          <button
            type="button"
            className="shop-clear-button"
            onClick={clearFilters}
          >
            Clear filters ×
          </button>
        )}
      </section>

      {/* RESULTS HEADING */}
      <div className="shop-results-heading">
        <div>
          <span className="eyebrow">EXPLORE NATURE</span>
          <h2>Our Plants</h2>
        </div>

        <span className="shop-result-count">
          {loading ? "Loading..." : `${products.length} plants found`}
        </span>
      </div>

      {/* PRODUCTS */}
      {loading ? (
        <div className="shop-loading">
          <span className="shop-spinner"></span>
          <p>Finding your green companions...</p>
        </div>
      ) : error ? (
        <div className="shop-empty">
          <span>🌿</span>
          <h3>Something went wrong</h3>
          <p>{error}</p>
          <button onClick={clearFilters}>Reset filters</button>
        </div>
      ) : products.length > 0 ? (
        <div className="product-grid shop-product-grid">
          {products.map((product) => (
            <ShopProductCard
              key={product.id}
              product={product}
              addToCart={addToCart}
            />
          ))}
        </div>
      ) : (
        <div className="shop-empty">
          <span>🌱</span>
          <h3>No plants found</h3>
          <p>Try another search or explore all our categories.</p>
          <button onClick={clearFilters}>View all plants</button>
        </div>
      )}

    </main>
  );
}
