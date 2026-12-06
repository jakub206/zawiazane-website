import { useState, type FormEvent } from "react";
import type { AdminOrder, Product } from "../types";

export type AdminOrderStatus =
  | "OCZEKIWANIE_NA_PLATNOSC"
  | "W_REALIZACJI"
  | "WYSLANE"
  | "ODRZUCONE";

export type AdminOrderUpdate = {
  status: AdminOrderStatus;
  customerName: string | null;
  customerSurname: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  deliveryMethod: "HOME_DELIVERY" | "PARCEL_LOCKER";
  shippingStreet: string | null;
  shippingPostalCode: string | null;
  shippingCity: string | null;
  parcelLockerCode: string | null;
  items: Array<{ productId: number; quantity: number }>;
};

type AdminOrderEditDialogProps = {
  order: AdminOrder;
  products: Product[];
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (data: AdminOrderUpdate) => Promise<void>;
};

const orderStatuses: Array<{ value: AdminOrderStatus; label: string }> = [
  { value: "OCZEKIWANIE_NA_PLATNOSC", label: "Oczekuje na płatność" },
  { value: "W_REALIZACJI", label: "W realizacji" },
  { value: "WYSLANE", label: "Wysłane" },
  { value: "ODRZUCONE", label: "Odrzucone" },
];

export function AdminOrderEditDialog({
  order,
  products,
  saving,
  error,
  onClose,
  onSave,
}: AdminOrderEditDialogProps) {
  const [status, setStatus] = useState<AdminOrderStatus>(
    order.status as AdminOrderStatus,
  );
  const [customerName, setCustomerName] = useState(order.customerName ?? "");
  const [customerSurname, setCustomerSurname] = useState(
    order.customerSurname ?? "",
  );
  const [customerEmail, setCustomerEmail] = useState(order.customerEmail ?? "");
  const [customerPhone, setCustomerPhone] = useState(order.customerPhone ?? "");
  const [deliveryMethod, setDeliveryMethod] = useState<
    "HOME_DELIVERY" | "PARCEL_LOCKER"
  >(order.deliveryMethod);
  const [shippingStreet, setShippingStreet] = useState(
    order.shippingStreet ?? "",
  );
  const [shippingPostalCode, setShippingPostalCode] = useState(
    order.shippingPostalCode ?? "",
  );
  const [shippingCity, setShippingCity] = useState(order.shippingCity ?? "");
  const [parcelLockerCode, setParcelLockerCode] = useState(
    order.parcelLockerCode ?? "",
  );
  const [items, setItems] = useState(
    order.items.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
    })),
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSave({
      status,
      customerName: customerName.trim() || null,
      customerSurname: customerSurname.trim() || null,
      customerEmail: customerEmail.trim() || null,
      customerPhone: customerPhone.trim() || null,
      deliveryMethod,
      shippingStreet:
        deliveryMethod === "HOME_DELIVERY"
          ? shippingStreet.trim() || null
          : null,
      shippingPostalCode:
        deliveryMethod === "HOME_DELIVERY"
          ? shippingPostalCode.trim() || null
          : null,
      shippingCity: shippingCity.trim() || null,
      parcelLockerCode:
        deliveryMethod === "PARCEL_LOCKER"
          ? parcelLockerCode.trim() || null
          : null,
      items,
    });
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        className="admin-edit-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-edit-title"
      >
        <div className="admin-edit-heading">
          <div>
            <span className="admin-eyebrow">Edycja zamówienia</span>
            <h2 id="admin-edit-title">Zamówienie #{order.id}</h2>
          </div>
          <button
            type="button"
            className="admin-icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Zamknij edycję"
          >
            ×
          </button>
        </div>

        <form className="admin-edit-form" onSubmit={handleSubmit}>
          <label>
            <span>Status</span>
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as AdminOrderStatus)
              }
            >
              {orderStatuses.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <div className="admin-edit-section">
            <h3>Dane klienta</h3>
            <div className="admin-edit-grid">
              <label>
                <span>Imię</span>
                <input
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  maxLength={100}
                />
              </label>
              <label>
                <span>Nazwisko</span>
                <input
                  value={customerSurname}
                  onChange={(event) => setCustomerSurname(event.target.value)}
                  maxLength={100}
                />
              </label>
              <label>
                <span>E-mail</span>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(event) => setCustomerEmail(event.target.value)}
                  maxLength={254}
                />
              </label>
              <label>
                <span>Telefon</span>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value)}
                  pattern="(?:\+48)?[0-9]{9}"
                  maxLength={12}
                />
              </label>
            </div>
          </div>

          <div className="admin-edit-section">
            <h3>Dostawa</h3>
            <label>
              <span>Sposób dostawy</span>
              <select
                value={deliveryMethod}
                onChange={(event) =>
                  setDeliveryMethod(
                    event.target.value as "HOME_DELIVERY" | "PARCEL_LOCKER",
                  )
                }
              >
                <option value="HOME_DELIVERY">Do domu</option>
                <option value="PARCEL_LOCKER">Paczkomat</option>
              </select>
            </label>
            <div className="admin-edit-grid">
              {deliveryMethod === "HOME_DELIVERY" ? (
                <>
                  <label className="admin-edit-field-wide">
                    <span>Ulica i numer</span>
                    <input
                      value={shippingStreet}
                      onChange={(event) =>
                        setShippingStreet(event.target.value)
                      }
                      maxLength={200}
                      required
                    />
                  </label>
                  <label>
                    <span>Kod pocztowy</span>
                    <input
                      value={shippingPostalCode}
                      onChange={(event) =>
                        setShippingPostalCode(event.target.value)
                      }
                      pattern="[0-9]{2}-?[0-9]{3}"
                      maxLength={6}
                      required
                    />
                  </label>
                </>
              ) : (
                <label>
                  <span>Kod paczkomatu</span>
                  <input
                    value={parcelLockerCode}
                    onChange={(event) =>
                      setParcelLockerCode(event.target.value)
                    }
                    maxLength={50}
                    required
                  />
                </label>
              )}
              <label>
                <span>Miejscowość</span>
                <input
                  value={shippingCity}
                  onChange={(event) => setShippingCity(event.target.value)}
                  maxLength={100}
                  required
                />
              </label>
            </div>
          </div>

          <div className="admin-edit-section">
            <div className="admin-edit-section-heading">
              <h3>Produkty i ilości</h3>
              <button
                type="button"
                className="admin-secondary-button"
                onClick={() => {
                  if (products[0]) {
                    setItems((current) => [
                      ...current,
                      { productId: products[0].id, quantity: 1 },
                    ]);
                  }
                }}
                disabled={products.length === 0}
              >
                Dodaj produkt
              </button>
            </div>
            <div className="admin-edit-items">
              {items.map((item, index) => (
                <div className="admin-edit-item" key={`${index}-${item.productId}`}>
                  <select
                    aria-label={`Produkt ${index + 1}`}
                    value={item.productId}
                    onChange={(event) =>
                      setItems((current) =>
                        current.map((currentItem, currentIndex) =>
                          currentIndex === index
                            ? {
                                ...currentItem,
                                productId: Number(event.target.value),
                              }
                            : currentItem,
                        ),
                      )
                    }
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} · {Number(product.price).toFixed(2)} zł
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={item.quantity}
                    aria-label={`Ilość produktu ${index + 1}`}
                    onChange={(event) =>
                      setItems((current) =>
                        current.map((currentItem, currentIndex) =>
                          currentIndex === index
                            ? {
                                ...currentItem,
                                quantity: Math.max(
                                  1,
                                  Number(event.target.value) || 1,
                                ),
                              }
                            : currentItem,
                        ),
                      )
                    }
                    required
                  />
                  <button
                    type="button"
                    className="admin-remove-item"
                    onClick={() =>
                      setItems((current) =>
                        current.filter((_, currentIndex) => currentIndex !== index),
                      )
                    }
                    disabled={items.length <= 1}
                    aria-label={`Usuń produkt ${index + 1}`}
                  >
                    Usuń
                  </button>
                </div>
              ))}
            </div>
            <p className="admin-edit-note">
              Przy zapisie stan magazynowy zostanie skorygowany o różnicę w
              ilościach.
            </p>
          </div>

          {error && (
            <p className="admin-error" role="alert">
              {error}
            </p>
          )}
          <div className="admin-edit-actions">
            <button
              type="button"
              className="admin-secondary-button"
              onClick={onClose}
              disabled={saving}
            >
              Anuluj
            </button>
            <button
              type="submit"
              className="admin-primary-button"
              disabled={saving}
            >
              {saving ? "Zapisywanie..." : "Zapisz zmiany"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
