import { useEffect, useMemo, useState } from "react";
import type {
  Product,
  CartItem,
  AuthUser,
  CheckoutDetails,
  UpdateProfileInput,
  UserOrder,
} from "./types";
import "./App.css";
import { HomePage } from "./pages/HomePage";
import { AboutPage } from "./pages/AboutPage";
import { ContactPage } from "./pages/ContactPage";
import { CartPage } from "./pages/CartPage";
import { AdminPage } from "./pages/AdminPage";
import { LoginDialog } from "./components/LoginDialog";
import logo from "./photos/logo.png";

type Page = "home" | "about" | "contact" | "cart";
const CART_STORAGE_KEY = "zawiazane-cart";

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null) {
    return false;
  }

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

function isUserOrder(value: unknown): value is UserOrder {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const order = value as Record<string, unknown>;
  return (
    typeof order.id === "number" &&
    typeof order.amount === "number" &&
    typeof order.status === "string" &&
    (order.deliveryMethod === "HOME_DELIVERY" ||
      order.deliveryMethod === "PARCEL_LOCKER") &&
    (typeof order.shippingStreet === "string" ||
      order.shippingStreet === null) &&
    (typeof order.shippingPostalCode === "string" ||
      order.shippingPostalCode === null) &&
    (typeof order.shippingCity === "string" || order.shippingCity === null) &&
    (typeof order.parcelLockerCode === "string" ||
      order.parcelLockerCode === null) &&
    Array.isArray(order.items) &&
    order.items.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        typeof item.id === "number" &&
        "quantity" in item &&
        typeof item.quantity === "number" &&
        "price" in item &&
        typeof item.price === "number" &&
        "product" in item &&
        typeof item.product === "object" &&
        item.product !== null &&
        "name" in item.product &&
        typeof item.product.name === "string",
    )
  );
}

function getProductStockFromOrder(value: unknown) {
  const stockById = new Map<number, number>();
  if (
    typeof value !== "object" ||
    value === null ||
    !("items" in value) ||
    !Array.isArray(value.items)
  ) {
    return stockById;
  }

  for (const item of value.items) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("product" in item) ||
      typeof item.product !== "object" ||
      item.product === null ||
      !("id" in item.product) ||
      !("quantity" in item.product) ||
      typeof item.product.id !== "number" ||
      typeof item.product.quantity !== "number"
    ) {
      continue;
    }

    stockById.set(item.product.id, item.product.quantity);
  }

  return stockById;
}

function getApiErrorMessage(payload: unknown, fallback: string) {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("message" in payload)
  ) {
    return fallback;
  }

  const { message } = payload;
  if (typeof message === "string") {
    return message;
  }
  if (Array.isArray(message)) {
    return message
      .filter((item): item is string => typeof item === "string")
      .join(" ");
  }

  return fallback;
}

function ShopApp() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (!savedCart) {
        return [];
      }

      const parsedCart: unknown = JSON.parse(savedCart);
      if (!Array.isArray(parsedCart)) {
        return [];
      }

      return parsedCart.filter(
        (item): item is CartItem =>
          typeof item === "object" &&
          item !== null &&
          typeof item.id === "number" &&
          typeof item.name === "string" &&
          typeof item.price === "number" &&
          typeof item.description === "string" &&
          typeof item.imageUrl === "string" &&
          typeof item.quantity === "number" &&
          item.quantity > 0,
      );
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>("home");
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [loginDialogOpen, setLoginDialogOpen] = useState(false);
  const [authActionLoading, setAuthActionLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userOrders, setUserOrders] = useState<UserOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Koszyk nadal działa dla bieżącej sesji, gdy przeglądarka blokuje storage.
    }
  }, [cart]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await fetch("/products");

        if (!response.ok) {
          throw new Error("Nie udało się pobrać produktów");
        }

        const data: Product[] = await response.json();
        setProducts(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Wystąpił błąd");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    let active = true;

    const fetchCurrentUser = async () => {
      try {
        const response = await fetch("/auth/me", { credentials: "include" });
        if (response.status === 401) {
          return;
        }
        if (!response.ok) {
          throw new Error("Nie udało się sprawdzić sesji logowania.");
        }

        const user: unknown = await response.json();
        if (!isAuthUser(user)) {
          throw new Error("Serwer zwrócił nieprawidłowe dane konta.");
        }
        if (active) {
          setAuthUser(user);
        }
      } catch (err) {
        if (active) {
          setAuthError(
            err instanceof Error
              ? err.message
              : "Nie udało się sprawdzić sesji logowania.",
          );
        }
      }
    };

    fetchCurrentUser();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authUser) {
      return;
    }

    let active = true;
    const controller = new AbortController();
    const fetchOrders = async () => {
      setOrdersLoading(true);
      setOrdersError(null);

      try {
        const response = await fetch("/orders/my", {
          credentials: "include",
          signal: controller.signal,
        });
        const payload: unknown = await response.json();

        if (!response.ok) {
          throw new Error(
            getApiErrorMessage(
              payload,
              "Nie udało się pobrać historii zamówień.",
            ),
          );
        }

        if (!Array.isArray(payload) || !payload.every(isUserOrder)) {
          throw new Error("Serwer zwrócił nieprawidłową historię zamówień.");
        }

        if (active) {
          setUserOrders(payload);
        }
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setOrdersError(
            err instanceof Error
              ? err.message
              : "Nie udało się pobrać historii zamówień.",
          );
        }
      } finally {
        if (active) {
          setOrdersLoading(false);
        }
      }
    };

    void fetchOrders();
    return () => {
      active = false;
      controller.abort();
    };
  }, [authUser, ordersRefreshKey]);

  const handleLogin = async (email: string, password: string) => {
    setAuthActionLoading(true);
    setAuthError(null);

    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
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
        !isAuthUser(payload.user)
      ) {
        throw new Error("Serwer zwrócił nieprawidłowe dane konta.");
      }

      setAuthUser(payload.user);
      setLoginDialogOpen(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Nie udało się zalogować.",
      );
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handleRegister = async (data: {
    email: string;
    password: string;
    name: string;
    surname: string;
    phone: string;
  }) => {
    setAuthActionLoading(true);
    setAuthError(null);

    try {
      const response = await fetch("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(payload, "Nie udało się utworzyć konta."),
        );
      }

      if (
        typeof payload !== "object" ||
        payload === null ||
        !("user" in payload) ||
        !isAuthUser(payload.user)
      ) {
        throw new Error("Serwer zwrócił nieprawidłowe dane konta.");
      }

      setAuthUser(payload.user);
      setLoginDialogOpen(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Nie udało się utworzyć konta.",
      );
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handleUpdateProfile = async (data: UpdateProfileInput) => {
    setAuthActionLoading(true);
    setAuthError(null);

    try {
      const response = await fetch("/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(payload, "Nie udało się zapisać danych konta."),
        );
      }

      if (
        typeof payload !== "object" ||
        payload === null ||
        !("user" in payload) ||
        !isAuthUser(payload.user)
      ) {
        throw new Error("Serwer zwrócił nieprawidłowe dane konta.");
      }

      setAuthUser(payload.user);
      return true;
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Nie udało się zapisać danych konta.",
      );
      return false;
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handleLogout = async () => {
    setAuthActionLoading(true);
    setAuthError(null);

    try {
      const response = await fetch("/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Nie udało się wylogować.");
      }

      setAuthUser(null);
      setUserOrders([]);
      setOrdersError(null);
      setOrdersLoading(false);
      setLoginDialogOpen(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Nie udało się wylogować.",
      );
    } finally {
      setAuthActionLoading(false);
    }
  };

  const addToCart = (product: Product) => {
    if (product.quantity <= 0) {
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          return prev;
        }

        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const changeCartQuantity = (productId: number, quantity: number) => {
    const availableQuantity =
      products.find((product) => product.id === productId)?.quantity ?? 0;
    const maximumQuantity = Math.max(availableQuantity, 1);

    setCart((prev) =>
      prev.map((item) =>
        item.id === productId
          ? {
              ...item,
              quantity: Math.max(1, Math.min(quantity, maximumQuantity)),
            }
          : item,
      ),
    );
  };

  const getAvailableQuantity = (productId: number) =>
    products.find((product) => product.id === productId)?.quantity ?? 0;

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const handlePlaceOrder = async (customer: CheckoutDetails) => {
    const response = await fetch("/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
        userId: authUser?.id,
        customer,
      }),
    });
    const payload: unknown = await response.json();

    if (!response.ok) {
      throw new Error(
        getApiErrorMessage(payload, "Nie udało się złożyć zamówienia."),
      );
    }

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("id" in payload) ||
      typeof payload.id !== "number" ||
      !("amount" in payload) ||
      typeof payload.amount !== "number" ||
      !Number.isFinite(payload.amount) ||
      payload.amount < 0
    ) {
      throw new Error("Serwer zwrócił nieprawidłowe potwierdzenie zamówienia.");
    }

    const stockById = getProductStockFromOrder(payload);
    if (stockById.size > 0) {
      setProducts((currentProducts) =>
        currentProducts.map((product) => {
          const quantity = stockById.get(product.id);
          return quantity === undefined ? product : { ...product, quantity };
        }),
      );
    }

    setCart([]);
    if (authUser) {
      setOrdersRefreshKey((current) => current + 1);
    }
    return { id: payload.id, amount: payload.amount };
  };

  const renderPage = () => {
    if (currentPage === "about") {
      return <AboutPage />;
    }

    if (currentPage === "contact") {
      return <ContactPage />;
    }

    if (currentPage === "cart") {
      return (
        <CartPage
          items={cart}
          total={cartTotal}
          user={authUser}
          onContinueShopping={() => setCurrentPage("home")}
          onChangeQuantity={changeCartQuantity}
          getAvailableQuantity={getAvailableQuantity}
          onRemove={removeFromCart}
          onPlaceOrder={handlePlaceOrder}
        />
      );
    }

    return (
      <HomePage
        products={products}
        cartItems={cart}
        loading={loading}
        error={error}
        addToCart={addToCart}
      />
    );
  };

  return (
    <>
      <header className="topbar">
        <button
          type="button"
          className="brand-wrap"
          onClick={() => setCurrentPage("home")}
          aria-label="zawiązane — strona główna"
        >
          <img className="brand-logo" src={logo} alt="" />
        </button>

        <nav className="main-nav" aria-label="Nawigacja główna">
          {(
            [
              ["home", "Sklep"],
              ["about", "Nasza historia"],
              ["contact", "Kontakt"],
            ] as const
          ).map(([page, label]) => (
            <button
              key={page}
              type="button"
              className={`nav-button${currentPage === page ? " is-active" : ""}`}
              onClick={() => setCurrentPage(page)}
              aria-current={currentPage === page ? "page" : undefined}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="login-trigger"
            onClick={() => {
              setAuthError(null);
              setLoginDialogOpen(true);
            }}
            aria-label={authUser ? "Otwórz konto" : "Zaloguj się"}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle
                cx="12"
                cy="8"
                r="3.3"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M5.5 20c.5-3.5 2.8-5.3 6.5-5.3s6 1.8 6.5 5.3"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span>{authUser ? authUser.name : "Zaloguj się"}</span>
          </button>
          <button
            type="button"
            className={`cart-summary${currentPage === "cart" ? " is-active" : ""}`}
            onClick={() => setCurrentPage("cart")}
            aria-label={`Otwórz koszyk, ${cart.reduce((sum, item) => sum + item.quantity, 0)} produktów`}
            aria-current={currentPage === "cart" ? "page" : undefined}
          >
            <span className="cart-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M3.5 4.5h2l2.1 10.1a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 1.9-1.5l1.2-6.2H7"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="10" cy="19.3" r="1.2" fill="currentColor" />
                <circle cx="17.2" cy="19.3" r="1.2" fill="currentColor" />
              </svg>
            </span>
            <span className="cart-copy">
              <span className="cart-label">Koszyk</span>
              <span className="cart-total">
                {cart.length === 0
                  ? "Jeszcze pusty"
                  : `${cartTotal.toFixed(2)} zł`}
              </span>
            </span>
            <span className="cart-count">
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          </button>
        </div>
      </header>

      <div className="app-shell">
        {renderPage()}

        <footer className="site-footer">
          <button
            type="button"
            className="footer-brand"
            onClick={() => setCurrentPage("home")}
          >
            <span className="footer-brand-name">zawiązane</span>
            <span>Sklep internetowy</span>
          </button>
          <span className="footer-note">© 2026 zawiązane</span>
        </footer>
        <LoginDialog
          open={loginDialogOpen}
          user={authUser}
          orders={userOrders}
          ordersLoading={ordersLoading}
          ordersError={ordersError}
          loading={authActionLoading}
          error={authError}
          onClose={() => setLoginDialogOpen(false)}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onUpdateProfile={handleUpdateProfile}
          onLogout={handleLogout}
        />
      </div>
    </>
  );
}

function App() {
  const isAdminHost = window.location.hostname
    .toLowerCase()
    .startsWith("admin.");
  const isAdminPath =
    window.location.pathname === "/admin" ||
    window.location.pathname.startsWith("/admin/");

  return isAdminHost || isAdminPath ? <AdminPage /> : <ShopApp />;
}

export default App;
