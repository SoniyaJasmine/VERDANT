
import { Link } from "react-router-dom";
import { money } from "../utils/format";

export default function ShopProductCard({ product, addToCart }) {
  return (
    <article className="shop-product-card">
      <Link
        to={`/product/${product.id}`}
        className="shop-product-link"
        aria-label={`View ${product.name}`}
      >
        <div className="shop-product-image">
          {product.main_image ? (
            <img src={product.main_image} alt={product.name} />
          ) : (
            <div className="image-placeholder">🌿</div>
          )}

          <div className="shop-product-overlay">
            <span className="shop-product-category">
              {product.category_name || "Plants"}
            </span>

            <span className="shop-product-leaf">✦</span>

            <div className="shop-product-reveal-content">
              <h3>{product.name}</h3>

              <div className="shop-product-price">
                <strong>{money(product.price)}</strong>

                {Number(product.original_price) > Number(product.price) && (
                  <del>{money(product.original_price)}</del>
                )}
              </div>

              <span className="shop-view-details">
                Explore plant <span>↗</span>
              </span>
            </div>
          </div>
        </div>
      </Link>

      <button
        type="button"
        className="shop-product-cart"
        disabled={!product.stock}
        onClick={() => addToCart(product.id)}
      >
        {product.stock ? "Add to Cart" : "Out of Stock"}
      </button>
    </article>
  );
}
