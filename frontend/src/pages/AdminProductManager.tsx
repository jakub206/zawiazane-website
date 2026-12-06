import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { AdminProduct } from "../types";

type ProductDraft = {
  name: string;
  price: string;
  quantity: string;
  description: string;
  imageUrl: string;
};

type ProductSortOrder =
  | "newest"
  | "name"
  | "price-asc"
  | "price-desc"
  | "stock";

const emptyDraft: ProductDraft = {
  name: "",
  price: "",
  quantity: "",
  description: "",
  imageUrl: "",
};

function getApiErrorMessage(payload: unknown, fallback: string) {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("message" in payload)
  ) {
    return fallback;
  }

  const { message } = payload;
  if (typeof message === "string") return message;
  if (Array.isArray(message)) {
    return message
      .filter((item): item is string => typeof item === "string")
      .join(" ");
  }
  return fallback;
}

function isAdminProduct(value: unknown): value is AdminProduct {
  if (typeof value !== "object" || value === null) return false;
  const product = value as Record<string, unknown>;
  return (
    typeof product.id === "number" &&
    typeof product.name === "string" &&
    typeof product.price === "number" &&
    typeof product.quantity === "number" &&
    typeof product.description === "string" &&
    typeof product.imageUrl === "string" &&
    typeof product.isActive === "boolean"
  );
}

export function AdminProductManager() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState<
    "all" | "active" | "archived"
  >("all");
  const [stockFilter, setStockFilter] = useState<
    "all" | "available" | "out-of-stock"
  >("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortOrder, setSortOrder] = useState<ProductSortOrder>("newest");
  const [formOpen, setFormOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [updatingProductId, setUpdatingProductId] = useState<number | null>(
    null,
  );

  useEffect(() => {
    const controller = new AbortController();

    const loadProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/admin/products", {
          credentials: "include",
          signal: controller.signal,
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getApiErrorMessage(payload, "Nie udało się pobrać produktów."),
          );
        }
        if (!Array.isArray(payload) || !payload.every(isAdminProduct)) {
          throw new Error("Serwer zwrócił nieprawidłową listę produktów.");
        }
        setProducts(payload);
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Nie udało się pobrać produktów.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadProducts();
    return () => controller.abort();
  }, []);

  const hasInvalidPriceRange =
    minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice);
  const hasActiveFilters =
    search.trim() !== "" ||
    visibilityFilter !== "all" ||
    stockFilter !== "all" ||
    minPrice !== "" ||
    maxPrice !== "" ||
    sortOrder !== "newest";

  const visibleProducts = useMemo(() => {
    if (hasInvalidPriceRange) return [];

    const normalizedSearch = search.trim().toLocaleLowerCase("pl");
    const min = minPrice === "" ? null : Number(minPrice);
    const max = maxPrice === "" ? null : Number(maxPrice);
    const filtered = products.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        `${product.id} ${product.name} ${product.description}`
          .toLocaleLowerCase("pl")
          .includes(normalizedSearch);
      const matchesVisibility =
        visibilityFilter === "all" ||
        (visibilityFilter === "active" && product.isActive) ||
        (visibilityFilter === "archived" && !product.isActive);
      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "available" && product.quantity > 0) ||
        (stockFilter === "out-of-stock" && product.quantity === 0);

      return (
        matchesSearch &&
        matchesVisibility &&
        matchesStock &&
        (min === null || product.price >= min) &&
        (max === null || product.price <= max)
      );
    });

    if (sortOrder === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name, "pl"));
    } else if (sortOrder === "price-asc") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortOrder === "price-desc") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (sortOrder === "stock") {
      filtered.sort((a, b) => a.quantity - b.quantity);
    }

    return filtered;
  }, [
    hasInvalidPriceRange,
    maxPrice,
    minPrice,
    products,
    search,
    sortOrder,
    stockFilter,
    visibilityFilter,
  ]);

  const resetFilters = () => {
    setSearch("");
    setVisibilityFilter("all");
    setStockFilter("all");
    setMinPrice("");
    setMaxPrice("");
    setSortOrder("newest");
  };

  const startCreate = () => {
    setEditingProductId(null);
    setDraft(emptyDraft);
    setFormOpen(true);
    setError(null);
  };

  const startEdit = (product: AdminProduct) => {
    setEditingProductId(product.id);
    setDraft({
      name: product.name,
      price: String(product.price),
      quantity: String(product.quantity),
      description: product.description,
      imageUrl: product.imageUrl,
    });
    setFormOpen(true);
    setError(null);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingProductId(null);
    setDraft(emptyDraft);
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const body = {
      name: draft.name.trim(),
      price: Number(draft.price),
      quantity: Number(draft.quantity),
      description: draft.description.trim() || null,
      imageUrl: draft.imageUrl.trim() || null,
    };

    try {
      const response = await fetch(
        editingProductId === null
          ? "/admin/products"
          : `/admin/products/${editingProductId}`,
        {
          method: editingProductId === null ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(body),
        },
      );
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(payload, "Nie udało się zapisać produktu."),
        );
      }
      if (!isAdminProduct(payload)) {
        throw new Error("Serwer zwrócił nieprawidłowy produkt.");
      }

      setProducts((current) =>
        editingProductId === null
          ? [payload, ...current]
          : current.map((product) =>
              product.id === payload.id ? payload : product,
            ),
      );
      closeForm();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Nie udało się zapisać produktu.",
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleProductAvailability = async (product: AdminProduct) => {
    if (
      product.isActive &&
      !window.confirm(
        `Usunąć „${product.name}” z oferty sklepu? Produkt zostanie zachowany w historii zamówień.`,
      )
    ) {
      return;
    }

    setUpdatingProductId(product.id);
    setError(null);
    try {
      const response = await fetch(
        `/admin/products/${product.id}`,
        product.isActive
          ? { method: "DELETE", credentials: "include" }
          : {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ isActive: true }),
            },
      );
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            payload,
            product.isActive
              ? "Nie udało się usunąć produktu z oferty."
              : "Nie udało się przywrócić produktu.",
          ),
        );
      }
      if (!isAdminProduct(payload)) {
        throw new Error("Serwer zwrócił nieprawidłowy produkt.");
      }

      setProducts((current) =>
        current.map((item) => (item.id === payload.id ? payload : item)),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Nie udało się zmienić dostępności produktu.",
      );
    } finally {
      setUpdatingProductId(null);
    }
  };

  const activeCount = products.filter((product) => product.isActive).length;

  return (
    <section className="admin-products" aria-labelledby="admin-products-title">
      <div className="admin-products-toolbar">
        <div>
          <span className="admin-eyebrow">Katalog sklepu</span>
          <h1 id="admin-products-title">Produkty</h1>
          <p>Dodawaj produkty, aktualizuj ceny i stany magazynowe.</p>
        </div>
        <div className="admin-products-toolbar-actions">
          <div className="admin-order-count">
            <strong>{activeCount}</strong>
            <span>aktywnych produktów</span>
          </div>
          <button
            type="button"
            className="admin-primary-button"
            onClick={formOpen ? closeForm : startCreate}
          >
            {formOpen ? "Zamknij formularz" : "＋ Dodaj produkt"}
          </button>
        </div>
      </div>

      {formOpen && (
        <form className="admin-product-form-card" onSubmit={saveProduct}>
          <div className="admin-product-form-heading">
            <div>
              <span className="admin-eyebrow">
                {editingProductId === null ? "Nowa pozycja" : "Edycja produktu"}
              </span>
              <h2>
                {editingProductId === null ? "Dodaj produkt" : "Zaktualizuj produkt"}
              </h2>
            </div>
            <button
              type="button"
              className="admin-icon-button"
              onClick={closeForm}
              aria-label="Zamknij formularz"
            >
              ×
            </button>
          </div>

          <div className="admin-product-form-grid">
            <label>
              <span>Nazwa produktu</span>
              <input
                autoFocus
                required
                maxLength={120}
                value={draft.name}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="np. Torebka ręcznie robiona"
              />
            </label>
            <label>
              <span>Cena (zł)</span>
              <input
                type="number"
                required
                min="0"
                max="10000000"
                step="0.01"
                inputMode="decimal"
                value={draft.price}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, price: event.target.value }))
                }
                placeholder="0,00"
              />
            </label>
            <label>
              <span>Liczba sztuk</span>
              <input
                type="number"
                required
                min="0"
                step="1"
                inputMode="numeric"
                value={draft.quantity}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    quantity: event.target.value,
                  }))
                }
                placeholder="0"
              />
            </label>
            <label className="admin-product-form-wide">
              <span>Opis</span>
              <textarea
                rows={3}
                maxLength={2000}
                value={draft.description}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Krótki opis produktu"
              />
            </label>
            <label className="admin-product-form-wide">
              <span>Adres zdjęcia (opcjonalnie)</span>
              <input
                type="url"
                maxLength={2000}
                value={draft.imageUrl}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    imageUrl: event.target.value,
                  }))
                }
                placeholder="https://..."
              />
            </label>
          </div>

          {error && <p className="admin-error" role="alert">{error}</p>}
          <div className="admin-product-form-actions">
            <button
              type="button"
              className="admin-secondary-button"
              onClick={closeForm}
              disabled={saving}
            >
              Anuluj
            </button>
            <button
              type="submit"
              className="admin-primary-button"
              disabled={saving}
            >
              {saving ? "Zapisywanie..." : "Zapisz produkt"}
            </button>
          </div>
        </form>
      )}

      {error && !formOpen && <p className="admin-error" role="alert">{error}</p>}

      <div className="admin-products-list-toolbar">
        <h2>Lista produktów</h2>
      </div>
      <div className="admin-product-filters">
        <label className="admin-product-search">
          <span>Szukaj</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nazwa, opis lub numer"
          />
        </label>
        <label>
          <span>Widoczność</span>
          <select
            value={visibilityFilter}
            onChange={(event) =>
              setVisibilityFilter(
                event.target.value as typeof visibilityFilter,
              )
            }
          >
            <option value="all">Wszystkie produkty</option>
            <option value="active">W sprzedaży</option>
            <option value="archived">Usunięte z oferty</option>
          </select>
        </label>
        <label>
          <span>Stan magazynowy</span>
          <select
            value={stockFilter}
            onChange={(event) =>
              setStockFilter(event.target.value as typeof stockFilter)
            }
          >
            <option value="all">Każdy stan</option>
            <option value="available">Dostępne</option>
            <option value="out-of-stock">Brak w magazynie</option>
          </select>
        </label>
        <label>
          <span>Cena od (zł)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
          />
        </label>
        <label>
          <span>Cena do (zł)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
          />
        </label>
        <label>
          <span>Sortuj</span>
          <select
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(event.target.value as ProductSortOrder)
            }
          >
            <option value="newest">Najnowsze</option>
            <option value="name">Nazwa A–Z</option>
            <option value="price-asc">Cena rosnąco</option>
            <option value="price-desc">Cena malejąco</option>
            <option value="stock">Stan magazynowy</option>
          </select>
        </label>
        <button
          type="button"
          className="admin-secondary-button admin-product-filter-reset"
          onClick={resetFilters}
          disabled={!hasActiveFilters}
        >
          Wyczyść
        </button>
      </div>

      {hasInvalidPriceRange && (
        <p className="admin-error" role="alert">
          Cena od nie może być wyższa niż cena do.
        </p>
      )}

      {loading ? (
        <section className="admin-state-card" role="status">
          Ładuję produkty...
        </section>
      ) : visibleProducts.length === 0 ? (
        <section className="admin-state-card">
          <h2>
            {hasActiveFilters
              ? "Nie znaleziono produktów"
              : "Brak produktów"}
          </h2>
          <p>
            {hasActiveFilters
              ? "Zmień kryteria filtrowania lub wyczyść filtry."
              : "Dodaj pierwszy produkt, aby pojawił się w sklepie."}
          </p>
        </section>
      ) : (
        <div className="admin-product-list">
          {visibleProducts.map((product) => (
            <article className="admin-product-card" key={product.id}>
              <div className="admin-product-thumbnail">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt="" loading="lazy" />
                ) : (
                  <span aria-hidden="true">z</span>
                )}
              </div>
              <div className="admin-product-main">
                <div className="admin-product-name-row">
                  <h3>{product.name}</h3>
                  <span
                    className={`admin-product-state${product.isActive ? " is-active" : ""}`}
                  >
                    {product.isActive ? "W sprzedaży" : "Usunięty z oferty"}
                  </span>
                </div>
                <p>{product.description || "Brak opisu"}</p>
                <div className="admin-product-meta">
                  <strong>{product.price.toFixed(2)} zł</strong>
                  <span>
                    {product.quantity > 0
                      ? `${product.quantity} szt. w magazynie`
                      : "Brak w magazynie"}
                  </span>
                </div>
              </div>
              <div className="admin-product-actions">
                <button
                  type="button"
                  className="admin-secondary-button"
                  onClick={() => startEdit(product)}
                >
                  Edytuj
                </button>
                <button
                  type="button"
                  className={
                    product.isActive
                      ? "admin-danger-button"
                      : "admin-secondary-button"
                  }
                  onClick={() => void toggleProductAvailability(product)}
                  disabled={updatingProductId === product.id}
                >
                  {updatingProductId === product.id
                    ? "Zapisywanie..."
                    : product.isActive
                      ? "Usuń z oferty"
                      : "Przywróć"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
