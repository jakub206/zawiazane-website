import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AuthUser, UpdateProfileInput, UserOrder } from "../types";

type LoginDialogProps = {
  open: boolean;
  user: AuthUser | null;
  orders: UserOrder[];
  ordersLoading: boolean;
  ordersError: string | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (data: {
    email: string;
    password: string;
    name: string;
    surname: string;
    phone: string;
  }) => Promise<void>;
  onUpdateProfile: (data: UpdateProfileInput) => Promise<boolean>;
  onLogout: () => Promise<void>;
};

export function LoginDialog({
  open,
  user,
  orders,
  ordersLoading,
  ordersError,
  loading,
  error,
  onClose,
  onLogin,
  onRegister,
  onUpdateProfile,
  onLogout,
}: LoginDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [editingProfile, setEditingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileError, setProfileError] = useState<string | null>(null);

  const orderStatusLabels: Record<string, string> = {
    OCZEKIWANIE_NA_PLATNOSC: "Oczekuje na płatność",
    W_REALIZACJI: "W realizacji",
    WYSLANE: "Wysłane",
    ODRZUCONE: "Odrzucone",
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      setMode("login");
      setEditingProfile(false);
      setChangingPassword(false);
      setEmail("");
      setPassword("");
      setName("");
      setSurname("");
      setPhone("");
      setCurrentPassword("");
      setNewPassword("");
      setProfileError(null);
    }
  }, [open]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === "login") {
      void onLogin(email.trim(), password);
    } else {
      void onRegister({
        email: email.trim(),
        password,
        name: name.trim(),
        surname: surname.trim(),
        phone: phone.trim(),
      });
    }
  };

  const startEditingProfile = () => {
    if (!user) {
      return;
    }

    setEmail(user.email);
    setName(user.name);
    setSurname(user.surname);
    setPhone(user.phone ?? "");
    setCurrentPassword("");
    setNewPassword("");
    setChangingPassword(false);
    setProfileError(null);
    setEditingProfile(true);
  };

  const handleProfileSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      return;
    }

    const data: UpdateProfileInput = {};
    const updatedEmail = email.trim();
    const updatedName = name.trim();
    const updatedSurname = surname.trim();
    const updatedPhone = phone.trim();

    if (
      updatedEmail &&
      updatedEmail.toLowerCase() !== user.email.toLowerCase()
    ) {
      data.email = updatedEmail;
    }
    if (updatedName && updatedName !== user.name) {
      data.name = updatedName;
    }
    if (updatedSurname && updatedSurname !== user.surname) {
      data.surname = updatedSurname;
    }
    if (updatedPhone && updatedPhone !== user.phone) {
      data.phone = updatedPhone;
    }

    if (changingPassword) {
      data.currentPassword = currentPassword;
      data.newPassword = newPassword;
    }

    if (Object.keys(data).length === 0) {
      setProfileError("Nie wprowadzono żadnych zmian.");
      return;
    }

    setProfileError(null);
    void onUpdateProfile(data).then((success) => {
      if (success) {
        setEditingProfile(false);
        setChangingPassword(false);
        setCurrentPassword("");
        setNewPassword("");
        setProfileError(null);
      }
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className="login-dialog"
      aria-labelledby="login-dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="login-dialog-content">
        <button
          type="button"
          className="product-dialog-close"
          onClick={onClose}
          aria-label="Zamknij okno logowania"
          autoFocus
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m5 5 10 10M15 5 5 15" />
          </svg>
        </button>
        <span className="section-kicker">
          <span className="section-kicker-sparkle" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          Twoje konto
        </span>
        <h2 id="login-dialog-title">
          {user
            ? "Witaj ponownie"
            : mode === "login"
              ? "Zaloguj się"
              : "Utwórz konto"}
        </h2>
        {user && editingProfile ? (
          <>
            <p className="login-dialog-description">
              Zmień tylko wybrane pola. Hasło zmienisz osobno, podając oba
              hasła.
            </p>
            <form className="login-form" onSubmit={handleProfileSubmit}>
              <label className="login-field">
                <span>Imię</span>
                <input
                  type="text"
                  name="given-name"
                  autoComplete="given-name"
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <label className="login-field">
                <span>Nazwisko</span>
                <input
                  type="text"
                  name="family-name"
                  autoComplete="family-name"
                  maxLength={100}
                  value={surname}
                  onChange={(event) => setSurname(event.target.value)}
                />
              </label>
              <label className="login-field">
                <span>E-mail</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              <label className="login-field">
                <span>Telefon</span>
                <input
                  type="tel"
                  name="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="123456789 lub +48123456789"
                  pattern="(?:\+48)?[0-9]{9}"
                  title="Podaj 9 cyfr, opcjonalnie z prefiksem +48."
                  maxLength={12}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </label>
              <button
                type="button"
                className="login-mode-switch"
                onClick={() => {
                  setChangingPassword((isChanging) => !isChanging);
                  setCurrentPassword("");
                  setNewPassword("");
                  setProfileError(null);
                }}
              >
                {changingPassword ? "Nie zmieniam hasła" : "Zmień hasło"}
              </button>
              {changingPassword && (
                <>
                  <label className="login-field">
                    <span>Aktualne hasło</span>
                    <input
                      type="password"
                      name="current-password"
                      autoComplete="current-password"
                      maxLength={72}
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
                      required
                    />
                  </label>
                  <label className="login-field">
                    <span>Nowe hasło</span>
                    <input
                      type="password"
                      name="new-password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      required
                    />
                  </label>
                </>
              )}
              {(error || profileError) && (
                <p className="login-dialog-error" role="alert">
                  {profileError ?? error}
                </p>
              )}
              <button
                type="submit"
                className="login-submit"
                disabled={loading}
              >
                {loading ? "Zapisywanie..." : "Zapisz zmiany"}
              </button>
            </form>
            <button
              type="button"
              className="login-mode-switch"
              onClick={() => {
                setEditingProfile(false);
                setChangingPassword(false);
                setProfileError(null);
              }}
              disabled={loading}
            >
              Anuluj
            </button>
          </>
        ) : user ? (
          <div className="login-account">
            <p>
              {user.name} {user.surname}
            </p>
            <span>{user.email}</span>
            <span>{user.phone ?? "Brak numeru telefonu"}</span>
            {error && (
              <p className="login-dialog-error" role="alert">
                {error}
              </p>
            )}
            <div className="account-actions">
              <button
                type="button"
                className="login-mode-switch"
                onClick={startEditingProfile}
              >
                Edytuj dane
              </button>
              <button
                type="button"
                className="login-submit"
                onClick={() => void onLogout()}
                disabled={loading}
              >
                {loading ? "Wylogowywanie..." : "Wyloguj się"}
              </button>
            </div>
            <section
              className="account-orders"
              aria-labelledby="account-orders-title"
            >
              <div className="account-orders-heading">
                <h3 id="account-orders-title">Moje zamówienia</h3>
                {!ordersLoading && !ordersError && (
                  <span>{orders.length}</span>
                )}
              </div>
              {ordersLoading ? (
                <p className="account-orders-message" role="status">
                  Ładuję Twoje zamówienia...
                </p>
              ) : ordersError ? (
                <p className="account-orders-error" role="alert">
                  {ordersError}
                </p>
              ) : orders.length === 0 ? (
                <p className="account-orders-message">
                  Nie masz jeszcze żadnych zamówień.
                </p>
              ) : (
                <div className="account-order-list">
                  {orders.map((order) => (
                    <article className="account-order-card" key={order.id}>
                      <div className="account-order-topline">
                        <strong>Zamówienie #{order.id}</strong>
                        <span className="account-order-status">
                          {orderStatusLabels[order.status] ?? order.status}
                        </span>
                      </div>
                      <ul>
                        {order.items.map((item) => (
                          <li key={item.id}>
                            <span>
                              {item.product.name} × {item.quantity}
                            </span>
                            <span>
                              {(item.price * item.quantity).toFixed(2)} zł
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="account-order-delivery">
                        {order.deliveryMethod === "PARCEL_LOCKER"
                          ? `Paczkomat ${order.parcelLockerCode ?? ""}${order.shippingCity ? ` · ${order.shippingCity}` : ""}`
                          : `Dostawa do domu · ${[
                              order.shippingStreet,
                              order.shippingPostalCode,
                              order.shippingCity,
                            ]
                              .filter(Boolean)
                              .join(", ")}`}
                      </div>
                      <div className="account-order-total">
                        <span>Razem</span>
                        <strong>{Number(order.amount).toFixed(2)} zł</strong>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <>
            <p className="login-dialog-description">
              {mode === "login"
                ? "Zaloguj się, używając adresu e-mail."
                : "Załóż konto, podając swoje dane."}
            </p>
            <form className="login-form" onSubmit={handleSubmit}>
              {mode === "register" && (
                <>
                  <label className="login-field">
                    <span>Imię</span>
                    <input
                      type="text"
                      name="given-name"
                      autoComplete="given-name"
                      maxLength={100}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </label>
                  <label className="login-field">
                    <span>Nazwisko</span>
                    <input
                      type="text"
                      name="family-name"
                      autoComplete="family-name"
                      maxLength={100}
                      value={surname}
                      onChange={(event) => setSurname(event.target.value)}
                      required
                    />
                  </label>
                </>
              )}
              <label className="login-field">
                <span>E-mail</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              {mode === "register" && (
                <label className="login-field">
                  <span>Telefon</span>
                  <input
                    type="tel"
                    name="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="123456789 lub +48123456789"
                    pattern="(?:\+48)?[0-9]{9}"
                    title="Podaj 9 cyfr, opcjonalnie z prefiksem +48."
                    maxLength={12}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    required
                  />
                </label>
              )}
              <label className="login-field">
                <span>Hasło</span>
                <input
                  type="password"
                  name="password"
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  minLength={mode === "register" ? 8 : undefined}
                  maxLength={mode === "register" ? 72 : undefined}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
              {error && (
                <p className="login-dialog-error" role="alert">
                  {error}
                </p>
              )}
              <button
                type="submit"
                className="login-submit"
                disabled={loading}
              >
                {loading
                  ? mode === "login"
                    ? "Logowanie..."
                    : "Tworzenie konta..."
                  : mode === "login"
                    ? "Zaloguj się"
                    : "Utwórz konto"}
              </button>
            </form>
            <button
              type="button"
              className="login-mode-switch"
              onClick={() =>
                setMode((currentMode) =>
                  currentMode === "login" ? "register" : "login",
                )
              }
            >
              {mode === "login"
                ? "Nie masz konta? Zarejestruj się"
                : "Masz już konto? Zaloguj się"}
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
