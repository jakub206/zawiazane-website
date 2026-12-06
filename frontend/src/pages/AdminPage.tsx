import { useEffect, useState, type FormEvent } from "react";
import type { AdminOrder, AuthUser, Product } from "../types";
import logo from "../photos/logo.png";
import {
  AdminOrderEditDialog,
  type AdminOrderStatus,
  type AdminOrderUpdate,
} from "./AdminOrderEditDialog";
import { AdminProductManager } from "./AdminProductManager";

type OrderFilters = {
  search: string;
  status: string;
  deliveryMethod: string;
};

const orderStatuses: Array<{ value: AdminOrderStatus; label: string }> = [
  { value: "OCZEKIWANIE_NA_PLATNOSC", label: "Oczekuje na płatność" },
  { value: "W_REALIZACJI", label: "W realizacji" },
  { value: "WYSLANE", label: "Wysłane" },
  { value: "ODRZUCONE", label: "Odrzucone" },
];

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

function isAdminUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null) return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === "number" &&
    typeof user.name === "string" &&
    typeof user.surname === "string" &&
    typeof user.email === "string" &&
    (typeof user.phone === "string" || user.phone === null) &&
    (user.role === "CUSTOMER" || user.role === "ADMIN")
  );
}

function isAdminOrder(value: unknown): value is AdminOrder {
  if (typeof value !== "object" || value === null) return false;
  const order = value as Record<string, unknown>;
  const nullableString = (field: unknown) =>
    typeof field === "string" || field === null;

  return (
    typeof order.id === "number" &&
    typeof order.amount === "number" &&
    typeof order.status === "string" &&
    (order.deliveryMethod === "HOME_DELIVERY" ||
      order.deliveryMethod === "PARCEL_LOCKER") &&
    nullableString(order.customerName) &&
    nullableString(order.customerSurname) &&
    nullableString(order.customerEmail) &&
    nullableString(order.customerPhone) &&
    nullableString(order.shippingStreet) &&
    nullableString(order.shippingPostalCode) &&
    nullableString(order.shippingCity) &&
    nullableString(order.parcelLockerCode) &&
    (order.user === null ||
      (typeof order.user === "object" &&
        order.user !== null &&
        "id" in order.user &&
        typeof order.user.id === "number" &&
        "name" in order.user &&
        typeof order.user.name === "string" &&
        "surname" in order.user &&
        typeof order.user.surname === "string" &&
        "email" in order.user &&
        typeof order.user.email === "string")) &&
    Array.isArray(order.items) &&
    order.items.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        typeof item.id === "number" &&
        "productId" in item &&
        typeof item.productId === "number" &&
        "quantity" in item &&
        typeof item.quantity === "number" &&
        "price" in item &&
        typeof item.price === "number" &&
        "product" in item &&
        typeof item.product === "object" &&
        item.product !== null &&
        "name" in item.product &&
        typeof item.product.name === "string" &&
        "quantity" in item.product &&
        typeof item.product.quantity === "number" &&
        "price" in item.product &&
        typeof item.product.price === "number",
    )
  );
}

function isProduct(value: unknown): value is Product {
  if (typeof value !== "object" || value === null) return false;
  const product = value as Record<string, unknown>;
  return (
    typeof product.id === "number" &&
    typeof product.name === "string" &&
    typeof product.price === "number" &&
    typeof product.quantity === "number" &&
    (typeof product.description === "string" ||
      product.description === null) &&
    (typeof product.imageUrl === "string" || product.imageUrl === null)
  );
}

function getStatusLabel(status: string) {
  return (
    orderStatuses.find((option) => option.value === status)?.label ?? status
  );
}

export function AdminPage() {
  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);
  const [activeSection, setActiveSection] = useState<"orders" | "products">(
    "orders",
  );
  const [checkingSession, setCheckingSession] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [filters, setFilters] = useState<OrderFilters>({
    search: "",
    status: "",
    deliveryMethod: "",
  });
  const [activeFilters, setActiveFilters] = useState<OrderFilters>(filters);
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingOrder, setEditingOrder] = useState<AdminOrder | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [openingOrderId, setOpeningOrderId] = useState<number | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const response = await fetch("/auth/me", { credentials: "include" });
        if (response.status === 401) return;

        const payload: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getApiErrorMessage(payload, "Nie udało się sprawdzić sesji."),
          );
        }
        if (!isAdminUser(payload)) {
          throw new Error("Serwer zwrócił nieprawidłowe dane konta.");
        }

        if (active) {
          if (payload.role === "ADMIN") setAdminUser(payload);
          else setAccessDenied(true);
        }
      } catch (error) {
        if (active) {
          setLoginError(
            error instanceof Error
              ? error.message
              : "Nie udało się sprawdzić sesji.",
          );
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    };

    void checkSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!adminUser || activeSection !== "orders") return;

    let active = true;
    const controller = new AbortController();
    const loadOrders = async () => {
      setOrdersLoading(true);
      setOrdersError(null);
      const query = new URLSearchParams();
      if (activeFilters.search.trim()) {
        query.set("search", activeFilters.search.trim());
      }
      if (activeFilters.status) query.set("status", activeFilters.status);
      if (activeFilters.deliveryMethod) {
        query.set("deliveryMethod", activeFilters.deliveryMethod);
      }
      const suffix = query.size > 0 ? `?${query.toString()}` : "";

      try {
        const response = await fetch(`/admin/orders${suffix}`, {
          credentials: "include",
          signal: controller.signal,
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getApiErrorMessage(payload, "Nie udało się pobrać zamówień."),
          );
        }
        if (!Array.isArray(payload) || !payload.every(isAdminOrder)) {
          throw new Error("Serwer zwrócił nieprawidłowe zamówienia.");
        }
        if (active) setOrders(payload);
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setOrdersError(
            error instanceof Error
              ? error.message
              : "Nie udało się pobrać zamówień.",
          );
        }
      } finally {
        if (active) setOrdersLoading(false);
      }
    };

    void loadOrders();
    return () => {
      active = false;
      controller.abort();
    };
  }, [activeFilters, activeSection, adminUser, refreshKey]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginLoading(true);
    setLoginError(null);

    try {
      const response = await fetch("/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(payload, "Nie udało się zalogować."),
        );
      }
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("user" in payload) ||
        !isAdminUser(payload.user) ||
        payload.user.role !== "ADMIN"
      ) {
        throw new Error("To konto nie ma uprawnień administratora.");
      }

      setAdminUser(payload.user);
      setLoginPassword("");
    } catch (error) {
      setLoginError(
        error instanceof Error ? error.message : "Nie udało się zalogować.",
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      const response = await fetch("/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        const payload: unknown = await response.json();
        throw new Error(
          getApiErrorMessage(payload, "Nie udało się wylogować."),
        );
      }

      setAdminUser(null);
      setOrders([]);
      setAccessDenied(false);
      setLoginError(null);
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Nie udało się wylogować.",
      );
    }
  };

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActiveFilters({ ...filters });
  };

  const openEditor = async (order: AdminOrder) => {
    setOpeningOrderId(order.id);
    setPageError(null);

    try {
      if (products.length === 0) {
        const response = await fetch("/products");
        const payload: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getApiErrorMessage(payload, "Nie udało się pobrać produktów."),
          );
        }
        if (!Array.isArray(payload) || !payload.every(isProduct)) {
          throw new Error("Serwer zwrócił nieprawidłową listę produktów.");
        }
        setProducts(payload);
      }
      setEditingOrder(order);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Nie udało się otworzyć edycji zamówienia.",
      );
    } finally {
      setOpeningOrderId(null);
    }
  };

  const saveOrder = async (data: AdminOrderUpdate) => {
    if (!editingOrder) return;
    setSavingOrder(true);
    setPageError(null);

    try {
      const response = await fetch(`/admin/orders/${editingOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(payload, "Nie udało się zapisać zamówienia."),
        );
      }
      if (!isAdminOrder(payload)) {
        throw new Error("Serwer zwrócił nieprawidłowe zamówienie.");
      }

      setEditingOrder(null);
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Nie udało się zapisać zamówienia.",
      );
    } finally {
      setSavingOrder(false);
    }
  };

  const changeOrderStatus = async (
    order: AdminOrder,
    status: AdminOrderStatus,
  ) => {
    setUpdatingOrderId(order.id);
    setPageError(null);
    try {
      const response = await fetch(`/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(payload, "Nie udało się zmienić statusu."),
        );
      }
      if (!isAdminOrder(payload)) {
        throw new Error("Serwer zwrócił nieprawidłowe zamówienie.");
      }
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Nie udało się zmienić statusu.",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const deleteOrder = async (order: AdminOrder) => {
    if (
      !window.confirm(
        `Usunąć zamówienie #${order.id}? Stan produktów zostanie przywrócony.`,
      )
    ) {
      return;
    }

    setDeletingOrderId(order.id);
    setPageError(null);
    try {
      const response = await fetch(`/admin/orders/${order.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const payload: unknown = await response.json();
        throw new Error(
          getApiErrorMessage(payload, "Nie udało się usunąć zamówienia."),
        );
      }
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Nie udało się usunąć zamówienia.",
      );
    } finally {
      setDeletingOrderId(null);
    }
  };

  return (
    <div className="admin-app">
      <header className="admin-topbar">
        <a className="admin-brand" href="/">
          <img className="admin-brand-logo" src={logo} alt="" />
          <span>
            <small>panel administratora</small>
          </span>
        </a>
        <div className="admin-topbar-actions">
          {adminUser && <span>{adminUser.name} {adminUser.surname}</span>}
          {adminUser && (
            <button type="button" className="admin-logout" onClick={handleLogout}>
              Wyloguj
            </button>
          )}
          <a href="/">Sklep ↗</a>
        </div>
      </header>

      <main className="admin-main">
        {checkingSession ? (
          <section className="admin-state-card" role="status">
            Sprawdzam dostęp...
          </section>
        ) : accessDenied ? (
          <section className="admin-state-card">
            <span className="admin-eyebrow">Brak dostępu</span>
            <h1>To konto nie jest administratorem</h1>
            <p>Skontaktuj się z administratorem, aby uzyskać dostęp do panelu.</p>
            {pageError && <p className="admin-error" role="alert">{pageError}</p>}
            <button
              type="button"
              className="admin-primary-button"
              onClick={handleLogout}
            >
              Wyloguj się
            </button>
          </section>
        ) : !adminUser ? (
          <section className="admin-login-card">
            <span className="admin-eyebrow">Strefa administracyjna</span>
            <h1>Panel administratora</h1>
            <p>Zaloguj się, aby zarządzać zamówieniami.</p>
            <form className="admin-login-form" onSubmit={handleLogin}>
              <label>
                <span>E-mail</span>
                <input
                  type="email"
                  autoComplete="username"
                  value={loginEmail}
                  onChange={(event) => setLoginEmail(event.target.value)}
                  required
                />
              </label>
              <label>
                <span>Hasło</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                  required
                />
              </label>
              {loginError && (
                <p className="admin-error" role="alert">{loginError}</p>
              )}
              <button
                type="submit"
                className="admin-primary-button"
                disabled={loginLoading}
              >
                {loginLoading ? "Logowanie..." : "Zaloguj się"}
              </button>
            </form>
          </section>
        ) : (
          <>
            <nav className="admin-section-tabs" aria-label="Zarządzanie sklepem">
              <button
                type="button"
                className={`admin-section-tab${activeSection === "orders" ? " is-active" : ""}`}
                aria-pressed={activeSection === "orders"}
                onClick={() => setActiveSection("orders")}
              >
                Zamówienia
              </button>
              <button
                type="button"
                className={`admin-section-tab${activeSection === "products" ? " is-active" : ""}`}
                aria-pressed={activeSection === "products"}
                onClick={() => setActiveSection("products")}
              >
                Produkty
              </button>
            </nav>
            {activeSection === "products" ? (
              <AdminProductManager />
            ) : (
              <>
            <div className="admin-page-heading">
              <div>
                <span className="admin-eyebrow">Zarządzanie sklepem</span>
                <h1>Zamówienia</h1>
                <p>Przeglądaj, filtruj i aktualizuj zamówienia klientów.</p>
              </div>
              <div className="admin-order-count">
                <strong>{orders.length}</strong>
                <span>{orders.length === 1 ? "zamówienie" : "zamówień"}</span>
              </div>
            </div>

            <form className="admin-filters" onSubmit={applyFilters}>
              <label className="admin-search-field">
                <span>Szukaj</span>
                <input
                  value={filters.search}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      search: event.target.value,
                    }))
                  }
                  placeholder="Numer, klient, e-mail lub telefon"
                />
              </label>
              <label>
                <span>Status</span>
                <select
                  value={filters.status}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      status: event.target.value,
                    }))
                  }
                >
                  <option value="">Wszystkie statusy</option>
                  {orderStatuses.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Dostawa</span>
                <select
                  value={filters.deliveryMethod}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      deliveryMethod: event.target.value,
                    }))
                  }
                >
                  <option value="">Każdy sposób</option>
                  <option value="HOME_DELIVERY">Do domu</option>
                  <option value="PARCEL_LOCKER">Paczkomat</option>
                </select>
              </label>
              <button type="submit" className="admin-primary-button">
                Filtruj
              </button>
            </form>

            {pageError && <p className="admin-error" role="alert">{pageError}</p>}
            {ordersError && <p className="admin-error" role="alert">{ordersError}</p>}
            {ordersLoading ? (
              <section className="admin-state-card" role="status">
                Ładuję zamówienia...
              </section>
            ) : orders.length === 0 ? (
              <section className="admin-state-card">
                <h2>Brak zamówień</h2>
                <p>Zmień filtry lub poczekaj na nowe zamówienia.</p>
              </section>
            ) : (
              <section className="admin-order-list" aria-label="Lista zamówień">
                {orders.map((order) => (
                  <article className="admin-order-card" key={order.id}>
                    <div className="admin-order-card-heading">
                      <div>
                        <span className="admin-eyebrow">Zamówienie #{order.id}</span>
                        <h2>
                          {order.customerName ?? order.user?.name ?? "Klient"}{" "}
                          {order.customerSurname ?? order.user?.surname ?? ""}
                        </h2>
                        <p>
                          {order.customerEmail ?? order.user?.email ?? "Brak e-maila"}
                          {order.customerPhone ? ` · ${order.customerPhone}` : ""}
                        </p>
                      </div>
                      <strong className="admin-order-amount">
                        {Number(order.amount).toFixed(2)} zł
                      </strong>
                    </div>

                    <div className="admin-order-card-content">
                      <ul className="admin-order-items">
                        {order.items.map((item) => (
                          <li key={item.id}>
                            <span>{item.product.name} × {item.quantity}</span>
                            <span>
                              {(item.price * item.quantity).toFixed(2)} zł
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="admin-order-delivery">
                        <strong>
                          {order.deliveryMethod === "PARCEL_LOCKER"
                            ? "Paczkomat"
                            : "Dostawa do domu"}
                        </strong>
                        <span>
                          {order.deliveryMethod === "PARCEL_LOCKER"
                            ? `${order.parcelLockerCode ?? "Brak kodu"} · ${order.shippingCity ?? ""}`
                            : [
                                order.shippingStreet,
                                order.shippingPostalCode,
                                order.shippingCity,
                              ]
                                .filter(Boolean)
                                .join(", ") || "Brak adresu"}
                        </span>
                      </div>
                    </div>

                    <div className="admin-order-card-actions">
                      <label className="admin-inline-status">
                        <span>Status</span>
                        <select
                          value={order.status}
                          onChange={(event) =>
                            void changeOrderStatus(
                              order,
                              event.target.value as AdminOrderStatus,
                            )
                          }
                          disabled={
                            updatingOrderId === order.id ||
                            !orderStatuses.some(
                              (status) => status.value === order.status,
                            )
                          }
                        >
                          {orderStatuses.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                          {!orderStatuses.some(
                            (status) => status.value === order.status,
                          ) && (
                            <option value={order.status}>
                              {getStatusLabel(order.status)}
                            </option>
                          )}
                        </select>
                      </label>
                      <div className="admin-order-buttons">
                        <button
                          type="button"
                          className="admin-secondary-button"
                          onClick={() => void openEditor(order)}
                          disabled={
                            openingOrderId === order.id ||
                            savingOrder ||
                            deletingOrderId === order.id
                          }
                        >
                          {openingOrderId === order.id
                            ? "Otwieranie..."
                            : "Edytuj"}
                        </button>
                        <button
                          type="button"
                          className="admin-danger-button"
                          onClick={() => void deleteOrder(order)}
                          disabled={
                            deletingOrderId === order.id ||
                            savingOrder ||
                            updatingOrderId === order.id
                          }
                        >
                          {deletingOrderId === order.id
                            ? "Usuwanie..."
                            : "Usuń"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            )}
              </>
            )}
          </>
        )}
      </main>

      {editingOrder && (
        <AdminOrderEditDialog
          key={editingOrder.id}
          order={editingOrder}
          products={products}
          saving={savingOrder}
          error={pageError}
          onClose={() => {
            setEditingOrder(null);
            setPageError(null);
          }}
          onSave={saveOrder}
        />
      )}
    </div>
  );
}
