import { useEffect, useMemo, useRef, useState } from "react";
import type { CartItem, Product } from "../types";

type HomePageProps = {
  products: Product[];
  cartItems: CartItem[];
  loading: boolean;
  error: string | null;
  addToCart: (product: Product) => void;
};

function getStockLabel(quantity: number) {
  return quantity > 0 ? `Pozostało ${quantity} szt.` : "Brak w magazynie";
}

function ProductImage({
  product,
  index,
}: {
  product: Product;
  index: number;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const isSoldOut = product.quantity <= 0;
  const hasProductImage =
    product.imageUrl &&
    !imageFailed &&
    !product.imageUrl.includes("placehold.co");

  if (!hasProductImage) {
    return (
      <div
        className={`image-frame image-frame-${index % 4} image-frame-fallback`}
        role="img"
        aria-label={product.name}
      >
        <span className="image-orbit image-orbit-one" />
        <span className="image-orbit image-orbit-two" />
        <span className="image-flower" aria-hidden="true">
          ✿
        </span>
        <svg className="image-knot" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 50C32 25 12 31 12 46c0 15 21 22 38 4Zm0 0c18-25 38-19 38-4 0 15-21 22-38 4Zm0 0C32 75 12 69 12 54c0-15 21-22 38-4Zm0 0c18 25 38 19 38 4 0-15-21-22-38-4Z"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="50" r="3" fill="currentColor" />
        </svg>
        {isSoldOut && (
          <span className="product-stock-badge">Wyprzedane</span>
        )}
      </div>
    );
  }

  return (
    <div className={`image-frame image-frame-${index % 4}`}>
      <img
        src={product.imageUrl}
        alt={product.name}
        onError={() => setImageFailed(true)}
      />
      {isSoldOut && <span className="product-stock-badge">Wyprzedane</span>}
    </div>
  );
}

export function HomePage({
  products,
  cartItems,
  loading,
  error,
  addToCart,
}: HomePageProps) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortOrder, setSortOrder] = useState<
    "default" | "price-asc" | "price-desc" | "name"
  >("default");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const minPrice = minPriceInput === "" ? null : Number(minPriceInput);
  const maxPrice = maxPriceInput === "" ? null : Number(maxPriceInput);
  const hasNegativePrice =
    (minPrice !== null && minPrice < 0) ||
    (maxPrice !== null && maxPrice < 0);
  const hasInvalidPriceRange =
    minPrice !== null && maxPrice !== null && minPrice > maxPrice;
  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    minPriceInput !== "" ||
    maxPriceInput !== "" ||
    onlyAvailable ||
    sortOrder !== "default";
  const selectedProductCartQuantity = selectedProduct
    ? (cartItems.find((item) => item.id === selectedProduct.id)?.quantity ?? 0)
    : 0;

  const filteredProducts = useMemo(() => {
    if (hasNegativePrice || hasInvalidPriceRange) {
      return [];
    }

    const normalizedQuery = searchQuery.trim().toLocaleLowerCase("pl");
    const result = products.filter((product) => {
      const matchesQuery =
        !normalizedQuery ||
        `${product.name} ${product.description ?? ""}`
          .toLocaleLowerCase("pl")
          .includes(normalizedQuery);
      const matchesMinPrice =
        minPrice === null ||
        !Number.isFinite(minPrice) ||
        product.price >= minPrice;
      const matchesMaxPrice =
        maxPrice === null ||
        !Number.isFinite(maxPrice) ||
        product.price <= maxPrice;
      const matchesAvailability = !onlyAvailable || product.quantity > 0;

      return (
        matchesQuery &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesAvailability
      );
    });

    if (sortOrder === "price-asc") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortOrder === "price-desc") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortOrder === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name, "pl"));
    }

    return result;
  }, [
    hasInvalidPriceRange,
    hasNegativePrice,
    maxPrice,
    minPrice,
    onlyAvailable,
    products,
    searchQuery,
    sortOrder,
  ]);

  const resetFilters = () => {
    setSearchQuery("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setOnlyAvailable(false);
    setSortOrder("default");
  };

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (selectedProduct && !dialog.open) {
      dialog.showModal();
    } else if (!selectedProduct && dialog.open) {
      dialog.close();
    }
  }, [selectedProduct]);

  return (
    <main className="page-content">
      <section className="products-section" id="produkty">
        {!loading && !error && products.length > 0 && (
          <div className="product-search" role="search">
            <label
              htmlFor="product-search-input"
              className="product-search-icon"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle
                  cx="10.5"
                  cy="10.5"
                  r="5.5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="m14.7 14.7 4 4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            </label>
            <input
              id="product-search-input"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Szukaj produktów..."
              autoComplete="off"
            />
            {searchQuery && (
              <button
                type="button"
                className="product-search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="Wyczyść wyszukiwanie"
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="product-filters" aria-label="Filtry produktów">
            <label className="product-filter-price">
              <span>Cena od</span>
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={minPriceInput}
                onChange={(event) => setMinPriceInput(event.target.value)}
                aria-label="Cena od"
              />
              <span>zł</span>
            </label>
            <label className="product-filter-price">
              <span>Cena do</span>
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={maxPriceInput}
                onChange={(event) => setMaxPriceInput(event.target.value)}
                aria-label="Cena do"
              />
              <span>zł</span>
            </label>
            <label className="product-filter-availability">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(event) => setOnlyAvailable(event.target.checked)}
              />
              <span>Dostępne</span>
            </label>
            <label className="product-filter-sort">
              <span>Sortuj</span>
              <select
                value={sortOrder}
                onChange={(event) =>
                  setSortOrder(
                    event.target.value as
                      | "default"
                      | "price-asc"
                      | "price-desc"
                      | "name",
                  )
                }
                aria-label="Sortuj produkty"
              >
                <option value="default">Domyślnie</option>
                <option value="price-asc">Cena: rosnąco</option>
                <option value="price-desc">Cena: malejąco</option>
                <option value="name">Nazwa A–Z</option>
              </select>
            </label>
            <button
              type="button"
              className="product-filter-reset"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
            >
              Wyczyść filtry
            </button>
            {(hasNegativePrice || hasInvalidPriceRange) && (
              <p className="product-filter-error" role="alert">
                {hasNegativePrice
                  ? "Cena nie może być ujemna."
                  : "Cena od nie może być wyższa niż cena do."}
              </p>
            )}
          </div>
        )}

        <div className="section-header">
          <div>
            <span className="section-kicker">
              Oferta sklepu
            </span>
            <h1>
              Wszystkie <span>produkty</span>
              <i aria-hidden="true">.</i>
            </h1>
            <p>Sprawdź produkty dostępne w naszym sklepie.</p>
          </div>
        </div>

        {loading ? (
          <div className="status-box" role="status">
            <span className="loading-mark" aria-hidden="true">
              ✳
            </span>
            <span>Przygotowujemy kolekcję...</span>
          </div>
        ) : error ? (
          <div className="status-box error" role="alert">
            <span className="status-icon" aria-hidden="true">
              !
            </span>
            <span>{error}</span>
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              ✳
            </span>
            <h2>Tu zaraz pojawią się małe cuda</h2>
            <p>Pracujemy nad kolekcją. Zajrzyj do nas ponownie już wkrótce!</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="empty-state search-empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              ♡
            </span>
            <h2>Nie znaleźliśmy takich produktów</h2>
            <p>
              Zmień zapytanie lub kryteria filtrowania, albo{" "}
              <button type="button" onClick={resetFilters}>
                wyczyść wszystkie filtry
              </button>
              .
            </p>
          </div>
        ) : (
          <div className="products-grid">
            {filteredProducts.map((product, index) => {
              const cartQuantity =
                cartItems.find((item) => item.id === product.id)?.quantity ?? 0;
              const reachedStockLimit = cartQuantity >= product.quantity;

              return (
                <article
                  key={product.id}
                  className={`product-card product-card-${index % 4}`}
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                <button
                  type="button"
                  className="product-details-trigger"
                  onClick={() => setSelectedProduct(product)}
                  aria-label={`Zobacz szczegóły produktu: ${product.name}`}
                >
                  <ProductImage product={product} index={index} />
                  <span className="product-content">
                    <span className="product-title">{product.name}</span>
                    <span className="product-details-hint">
                      Zobacz szczegóły <span aria-hidden="true">↗</span>
                    </span>
                  </span>
                </button>
                <div className="card-footer">
                  <span className="price-wrap">
                    <span className="price-caption">Cena</span>
                    <span className="price">
                      {Number(product.price).toFixed(2)}{" "}
                      <span className="price-currency">zł</span>
                    </span>
                    <span
                      className={`product-stock-count${product.quantity <= 0 ? " is-out-of-stock" : ""}`}
                    >
                      {getStockLabel(product.quantity)}
                    </span>
                  </span>
                  {product.quantity <= 0 ? (
                    <button
                      type="button"
                      className="card-footer-sold-out-button"
                      disabled
                      aria-label={`${product.name} — wyprzedane`}
                    >
                      <span className="cart-button-label">Wyprzedane</span>
                    </button>
                  ) : reachedStockLimit ? (
                    <button
                      type="button"
                      className="card-footer-sold-out-button"
                      disabled
                      aria-label={`${product.name} — maksymalna ilość w koszyku`}
                    >
                      <span className="cart-button-label">Limit w koszyku</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="card-footer-add-button"
                      onClick={() => addToCart(product)}
                      aria-label={`Dodaj ${product.name} do koszyka`}
                    >
                      <span className="cart-button-icon" aria-hidden="true">
                        <svg viewBox="0 0 12 12" fill="none">
                          <path
                            d="M6 1v10M1 6h10"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      </span>
                      <span className="cart-button-label">Do koszyka</span>
                    </button>
                  )}
                </div>
              </article>
              );
            })}
          </div>
        )}
      </section>

      <dialog
        ref={dialogRef}
        className="product-dialog"
        aria-labelledby="product-dialog-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            setSelectedProduct(null);
          }
        }}
        onCancel={(event) => {
          event.preventDefault();
          setSelectedProduct(null);
        }}
        onClose={() => setSelectedProduct(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setSelectedProduct(null);
          }
        }}
      >
        {selectedProduct && (
          <div className="product-dialog-content">
            <button
              type="button"
              className="product-dialog-close"
              onClick={() => setSelectedProduct(null)}
              aria-label="Zamknij szczegóły produktu"
              autoFocus
            >
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15" />
              </svg>
            </button>
            <div className="product-dialog-image">
              <ProductImage
                product={selectedProduct}
                index={selectedProduct.id}
              />
            </div>
            <div className="product-dialog-info">
              <h2 id="product-dialog-title">{selectedProduct.name}</h2>
              <p className="product-dialog-description">
                {selectedProduct.description || "Wyjątkowy drobiazg na co dzień."}
              </p>
              <p
                className={`product-dialog-stock${selectedProduct.quantity <= 0 ? " is-out-of-stock" : ""}`}
                role="status"
              >
                {getStockLabel(selectedProduct.quantity)}
                {selectedProductCartQuantity > 0 &&
                  ` · W koszyku: ${selectedProductCartQuantity}`}
              </p>
              <div className="product-dialog-divider" />
              <div className="product-dialog-purchase">
                <span className="price-wrap">
                  <span className="price-caption">Cena</span>
                  <span className="price">
                    {Number(selectedProduct.price).toFixed(2)}{" "}
                    <span className="price-currency">zł</span>
                  </span>
                </span>
                <button
                  type="button"
                  className="product-dialog-add"
                  disabled={
                    selectedProduct.quantity <= 0 ||
                    selectedProductCartQuantity >= selectedProduct.quantity
                  }
                  onClick={() => {
                    addToCart(selectedProduct);
                    setSelectedProduct(null);
                  }}
                >
                  {selectedProduct.quantity > 0 && (
                    <span className="cart-button-icon" aria-hidden="true">
                      <svg viewBox="0 0 12 12" fill="none">
                        <path
                          d="M6 1v10M1 6h10"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  )}
                  <span className="cart-button-label">
                    {selectedProduct.quantity <= 0
                      ? "Wyprzedane"
                      : selectedProductCartQuantity >= selectedProduct.quantity
                        ? "Limit w koszyku"
                      : "Dodaj do koszyka"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </main>
  );
}
