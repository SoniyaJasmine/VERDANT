
import { Link } from "react-router-dom";
import { money } from "../utils/format";

export default function ProductCard({ product, addToCart }) {
  return (
    <article className="product-card">
      <Link to={`/product/${product.id}`}>
        <div className="product-image-wrap">
          {product.main_image ? (
            <img src={product.main_image} alt={product.name} />
          ) : (
            <div className="image-placeholder">🌿</div>
          )}
        </div>

        <div className="product-info">
          <small>{product.category_name || "Plants"}</small>
          <h3>{product.name}</h3>
          <p>{money(product.price)}</p>

          {Number(product.original_price) > Number(product.price) && (
            <del>{money(product.original_price)}</del>
          )}
        </div>
      </Link>

      <button
        className="primary-button"
        disabled={!product.stock}
        onClick={() => addToCart(product.id)}
      >
        {product.stock ? "Add to Cart" : "Out of Stock"}
      </button>
    </article>
  );
}
