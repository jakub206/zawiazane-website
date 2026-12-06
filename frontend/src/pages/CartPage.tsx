import { useState, type FormEvent } from "react";
import type { AuthUser, CartItem, CheckoutDetails } from "../types";

type CartPageProps = {
  items: CartItem[];
  total: number;
  user: AuthUser | null;
  onContinueShopping: () => void;
  onChangeQuantity: (productId: number, quantity: number) => void;
  getAvailableQuantity: (productId: number) => number;
  onRemove: (productId: number) => void;
  onPlaceOrder: (
    details: CheckoutDetails,
  ) => Promise<{ id: number; amount: number }>;
};

type OrderConfirmation = {
  id: number;
  amount: number;
  customerName: string;
  customerSurname: string;
};

const bankAccountNumber = "8934783264783426783246";

function getInitialCheckoutDetails(user: AuthUser | null): CheckoutDetails {
  return {
    name: user?.name ?? "",
    surname: user?.surname ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    deliveryMethod: "HOME_DELIVERY",
    street: "",
    postalCode: "",
    city: "",
    parcelLockerCode: "",
  };
}

export function CartPage({
  items,
  total,
  user,
  onContinueShopping,
  onChangeQuantity,
  getAvailableQuantity,
  onRemove,
  onPlaceOrder,
}: CartPageProps) {
  const [checkoutDetails, setCheckoutDetails] = useState(() =>
    getInitialCheckoutDetails(user),
  );
  const [hasEditedCheckoutDetails, setHasEditedCheckoutDetails] =
    useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderConfirmation, setOrderConfirmation] =
    useState<OrderConfirmation | null>(null);
  const visibleCheckoutDetails = hasEditedCheckoutDetails
    ? checkoutDetails
    : getInitialCheckoutDetails(user);

  const updateCheckoutField = (
    field: keyof CheckoutDetails,
    value: string,
  ) => {
    setCheckoutDetails((current) => ({
      ...(hasEditedCheckoutDetails
        ? current
        : getInitialCheckoutDetails(user)),
      [field]: value,
    }));
    setHasEditedCheckoutDetails(true);
  };

  const handlePlaceOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOrderError(null);
    setIsSubmittingOrder(true);

    try {
      const submittedDetails: CheckoutDetails = {
        name: visibleCheckoutDetails.name.trim(),
        surname: visibleCheckoutDetails.surname.trim(),
        email: visibleCheckoutDetails.email.trim(),
        phone: visibleCheckoutDetails.phone.trim(),
        deliveryMethod: visibleCheckoutDetails.deliveryMethod,
        street: visibleCheckoutDetails.street.trim(),
        postalCode: visibleCheckoutDetails.postalCode.trim(),
        city: visibleCheckoutDetails.city.trim(),
        parcelLockerCode: visibleCheckoutDetails.parcelLockerCode.trim(),
      };
      const createdOrder = await onPlaceOrder(submittedDetails);
      setOrderConfirmation({
        ...createdOrder,
        customerName: submittedDetails.name,
        customerSurname: submittedDetails.surname,
      });
    } catch (error) {
      setOrderError(
        error instanceof Error
          ? error.message
          : "Nie udało się złożyć zamówienia.",
      );
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const checkoutForm = (
    <form
      id="checkout-form"
      className="checkout-form"
      onSubmit={handlePlaceOrder}
    >
      <div className="checkout-form-heading">
        <h2>Dane do zamówienia</h2>
        {user && (
          <p>Dane kontaktowe zostały uzupełnione z Twojego konta.</p>
        )}
      </div>
      <div className="checkout-fields">
        <label>
          <span>Imię</span>
          <input
            name="name"
            autoComplete="given-name"
            value={visibleCheckoutDetails.name}
            onChange={(event) => updateCheckoutField("name", event.target.value)}
            required
          />
        </label>
        <label>
          <span>Nazwisko</span>
          <input
            name="surname"
            autoComplete="family-name"
            value={visibleCheckoutDetails.surname}
            onChange={(event) =>
              updateCheckoutField("surname", event.target.value)
            }
            required
          />
        </label>
        <label>
          <span>E-mail</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={visibleCheckoutDetails.email}
            onChange={(event) =>
              updateCheckoutField("email", event.target.value)
            }
            required
          />
        </label>
        <label>
          <span>Telefon</span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            pattern="(?:\+48)?[0-9]{9}"
            title="Podaj 9 cyfr, opcjonalnie z prefiksem +48."
            maxLength={12}
            value={visibleCheckoutDetails.phone}
            onChange={(event) =>
              updateCheckoutField("phone", event.target.value)
            }
            required
          />
        </label>
      </div>
      <fieldset className="delivery-options">
        <legend>Sposób dostawy</legend>
        <div className="delivery-option-list">
          <label
            className={`delivery-option-card${visibleCheckoutDetails.deliveryMethod === "HOME_DELIVERY" ? " is-selected" : ""}`}
          >
            <input
              type="radio"
              name="deliveryMethod"
              value="HOME_DELIVERY"
              checked={visibleCheckoutDetails.deliveryMethod === "HOME_DELIVERY"}
              onChange={() =>
                updateCheckoutField("deliveryMethod", "HOME_DELIVERY")
              }
            />
            <span className="delivery-option-icon" aria-hidden="true">⌂</span>
            <span className="delivery-option-copy">
              <strong>Do domu</strong>
              <small>Kurier dostarczy paczkę pod wskazany adres</small>
            </span>
            <span className="delivery-option-check" aria-hidden="true">✓</span>
          </label>
          <label
            className={`delivery-option-card${visibleCheckoutDetails.deliveryMethod === "PARCEL_LOCKER" ? " is-selected" : ""}`}
          >
            <input
              type="radio"
              name="deliveryMethod"
              value="PARCEL_LOCKER"
              checked={visibleCheckoutDetails.deliveryMethod === "PARCEL_LOCKER"}
              onChange={() =>
                updateCheckoutField("deliveryMethod", "PARCEL_LOCKER")
              }
            />
            <span className="delivery-option-icon" aria-hidden="true">▣</span>
            <span className="delivery-option-copy">
              <strong>Paczkomat</strong>
              <small>Odbierz przesyłkę w dogodnym dla siebie czasie</small>
            </span>
            <span className="delivery-option-check" aria-hidden="true">✓</span>
          </label>
        </div>
      </fieldset>
      <div className="delivery-fields">
        <div className="delivery-fields-heading">
          <h3>
            {visibleCheckoutDetails.deliveryMethod === "HOME_DELIVERY"
              ? "Adres dostawy"
              : "Paczkomat odbioru"}
          </h3>
          <p>
            {visibleCheckoutDetails.deliveryMethod === "HOME_DELIVERY"
              ? "Podaj adres, pod który kurier ma dostarczyć zamówienie."
              : "Wpisz kod paczkomatu i miejscowość, w której się znajduje."}
          </p>
        </div>
        {visibleCheckoutDetails.deliveryMethod === "HOME_DELIVERY" ? (
          <div className="checkout-fields">
            <label className="checkout-field-wide">
              <span>Ulica i numer domu / mieszkania</span>
              <input
                name="street"
                autoComplete="street-address"
                value={visibleCheckoutDetails.street}
                onChange={(event) =>
                  updateCheckoutField("street", event.target.value)
                }
                required
              />
            </label>
            <label>
              <span>Kod pocztowy</span>
              <input
                name="postalCode"
                autoComplete="postal-code"
                inputMode="numeric"
                pattern="[0-9]{2}-?[0-9]{3}"
                title="Podaj kod pocztowy w formacie 00-000."
                maxLength={6}
                value={visibleCheckoutDetails.postalCode}
                onChange={(event) =>
                  updateCheckoutField("postalCode", event.target.value)
                }
                required
              />
            </label>
            <label>
              <span>Miejscowość</span>
              <input
                name="city"
                autoComplete="address-level2"
                value={visibleCheckoutDetails.city}
                onChange={(event) =>
                  updateCheckoutField("city", event.target.value)
                }
                required
              />
            </label>
          </div>
        ) : (
          <div className="checkout-fields">
            <label>
              <span>Kod paczkomatu</span>
              <input
                name="parcelLockerCode"
                autoComplete="off"
                value={visibleCheckoutDetails.parcelLockerCode}
                onChange={(event) =>
                  updateCheckoutField("parcelLockerCode", event.target.value)
                }
                placeholder="np. WAW123M"
                required
              />
            </label>
            <label>
              <span>Miejscowość paczkomatu</span>
              <input
                name="city"
                autoComplete="address-level2"
                value={visibleCheckoutDetails.city}
                onChange={(event) =>
                  updateCheckoutField("city", event.target.value)
                }
                required
              />
            </label>
          </div>
        )}
      </div>
      {orderError && (
        <p className="checkout-error" role="alert">
          {orderError}
        </p>
      )}
    </form>
  );

  return (
    <main className="page-content cart-page">
      <div className="cart-page-heading">
        <span className="section-kicker">
          <span className="section-kicker-sparkle" aria-hidden="true">
            ♡
          </span>
          Twoje wybrane drobiazgi
        </span>
        <h1>Twój koszyk<span>.</span></h1>
        <p>Sprawdź zawartość koszyka i kontynuuj zakupy.</p>
      </div>

      {orderConfirmation !== null ? (
        <section className="cart-empty-state order-success-state" role="status">
          <span className="cart-empty-icon" aria-hidden="true">
            ✓
          </span>
          <h2>Dziękujemy za zamówienie!</h2>
          <p>Numer Twojego zamówienia: {orderConfirmation.id}.</p>
          <div className="payment-instructions">
            <p className="payment-instructions-intro">
              Zamówienie oczekuje na opłacenie przelewem. Prosimy opłacić:
            </p>
            <dl className="payment-details">
              <div>
                <dt>Kwota do zapłaty</dt>
                <dd>{orderConfirmation.amount.toFixed(2)} zł</dd>
              </div>
              <div>
                <dt>Numer konta</dt>
                <dd className="payment-account-number">
                  {bankAccountNumber}
                </dd>
              </div>
              <div>
                <dt>Wymagany tytuł przelewu</dt>
                <dd>
                  {orderConfirmation.customerName}{" "}
                  {orderConfirmation.customerSurname} - nr {orderConfirmation.id}
                </dd>
              </div>
            </dl>
            <p className="payment-instructions-note">
              Zamówienie przekażemy do realizacji po zaksięgowaniu wpłaty.
            </p>
          </div>
          <button
            type="button"
            className="cart-continue-button"
            onClick={onContinueShopping}
          >
            Wróć do sklepu <span aria-hidden="true">→</span>
          </button>
        </section>
      ) : items.length === 0 ? (
        <section className="cart-empty-state">
          <span className="cart-empty-icon" aria-hidden="true">
            ♡
          </span>
          <h2>Koszyk czeka na coś pięknego</h2>
          <p>Dodaj do niego produkty, które skradły Twoje serce.</p>
          <button
            type="button"
            className="cart-continue-button"
            onClick={onContinueShopping}
          >
            Wróć do sklepu <span aria-hidden="true">→</span>
          </button>
        </section>
      ) : (
        <div className="cart-layout">
          <section className="cart-items" aria-label="Produkty w koszyku">
            <button
              type="button"
              className="cart-back-link cart-items-back-link"
              onClick={onContinueShopping}
            >
              <span aria-hidden="true">←</span> Wróć do sklepu
            </button>

            <div className="cart-items-heading">
              <h2>Twoje produkty</h2>
              <span>
                {items.length}{" "}
                {items.length === 1
                  ? "pozycja"
                  : items.length < 5
                    ? "pozycje"
                    : "pozycji"}
              </span>
            </div>

            {items.map((item, index) => {
              const hasImage =
                item.imageUrl && !item.imageUrl.includes("placehold.co");
              const availableQuantity = getAvailableQuantity(item.id);

              return (
                <article className="cart-item" key={item.id}>
                  <div className={`cart-item-image image-frame-${index % 4}`}>
                    {hasImage ? (
                      <img src={item.imageUrl} alt="" />
                    ) : (
                      <span aria-hidden="true">✿</span>
                    )}
                  </div>

                  <div className="cart-item-details">
                    <h3>{item.name}</h3>
                    {item.description && <p>{item.description}</p>}
                    <span className="cart-item-unit-price">
                      {Number(item.price).toFixed(2)} zł / szt.
                    </span>
                    <span
                      className={`cart-item-stock${availableQuantity <= 0 ? " is-unavailable" : ""}`}
                    >
                      {availableQuantity > 0
                        ? `Dostępne: ${availableQuantity} szt.`
                        : "Brak w magazynie"}
                    </span>
                  </div>

                  <div className="cart-item-actions">
                    <div
                      className="quantity-control"
                      aria-label={`Ilość produktu ${item.name}`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onChangeQuantity(item.id, item.quantity - 1)
                        }
                        disabled={item.quantity <= 1}
                        aria-label={`Zmniejsz ilość: ${item.name}`}
                      >
                        −
                      </button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeQuantity(item.id, item.quantity + 1)
                        }
                        disabled={item.quantity >= availableQuantity}
                        aria-label={`Zwiększ ilość: ${item.name}`}
                      >
                        +
                      </button>
                    </div>
                    <strong>
                      {(Number(item.price) * item.quantity).toFixed(2)} zł
                    </strong>
                    <button
                      type="button"
                      className="cart-item-remove"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Usuń z koszyka: ${item.name}`}
                    >
                      Usuń
                    </button>
                  </div>
                </article>
              );
            })}

            {checkoutForm}
          </section>

          <aside className="cart-summary-card" aria-label="Podsumowanie koszyka">
            <span className="cart-summary-kicker">Prawie Twoje</span>
            <h2>Podsumowanie</h2>
            <div className="cart-summary-row">
              <span>Produkty</span>
              <span>
                {items.reduce((count, item) => count + item.quantity, 0)} szt.
              </span>
            </div>
            <div className="cart-summary-total">
              <span>Razem</span>
              <strong>{total.toFixed(2)} zł</strong>
            </div>
            <p className="cart-summary-note">
              Dziękujemy, że wybierasz rzeczy tworzone z sercem <span>♡</span>
            </p>
            <button
              type="submit"
              form="checkout-form"
              className="cart-continue-button checkout-submit-button"
              disabled={isSubmittingOrder}
            >
              {isSubmittingOrder ? "Składanie zamówienia..." : "Złóż zamówienie"}
            </button>
            <button
              type="button"
              className="cart-back-link checkout-back-link"
              onClick={onContinueShopping}
            >
              <span aria-hidden="true">←</span> Kontynuuj zakupy
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}
