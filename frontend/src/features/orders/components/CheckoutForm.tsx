import { useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import type {
  CheckoutRequest,
  DeliveryAddress,
  PaymentMethod,
  SavedAddress,
} from "../types";

interface CheckoutFormProps {
  addresses: SavedAddress[];
  onSubmit: (data: CheckoutRequest) => void;
  isSubmitting: boolean;
  hasUnavailableItems?: boolean;
}

const emptyAddress: DeliveryAddress = {
  recipient: "",
  phone: "",
  address: "",
  city: "",
  district: "",
  ward: "",
};

export default function CheckoutForm({
  addresses,
  onSubmit,
  isSubmitting,
  hasUnavailableItems = false,
}: CheckoutFormProps) {
  const { t } = useLanguage();
  const defaultAddress = addresses.find((address) => address.isDefault);

  const [useNewAddress, setUseNewAddress] = useState(addresses.length === 0);
  const [selectedAddressId, setSelectedAddressId] = useState(
    defaultAddress?.id || addresses[0]?.id || "",
  );
  const [address, setAddress] = useState<DeliveryAddress>(emptyAddress);
  const [saveAddress, setSaveAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");

  function handleAddressChange(field: keyof DeliveryAddress, value: string) {
    setAddress((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (useNewAddress) {
      onSubmit({
        paymentMethod,
        address,
        saveAddress,
      });
    } else {
      onSubmit({
        paymentMethod,
        addressId: selectedAddressId,
      });
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset className="min-w-0 space-y-8" disabled={isSubmitting}>
        {/* Delivery address */}
        <section>
          <h2 className="mb-4 text-lg font-semibold">
            {t.checkout.deliveryInfo}
          </h2>

          {addresses.length > 0 && (
            <div className="mb-6 space-y-3">
              {addresses.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer gap-3 border border-line p-4 has-checked:border-brand has-checked:bg-surface"
                >
                  <input
                    type="radio"
                    name="address"
                    checked={!useNewAddress && selectedAddressId === item.id}
                    onChange={() => {
                      setSelectedAddressId(item.id);
                      setUseNewAddress(false);
                    }}
                  />

                  <div className="text-sm">
                    <p className="font-medium">
                      {item.recipient} · {item.phone}
                    </p>
                    <p className="text-neutral-500">
                      {[item.address, item.ward, item.district, item.city]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    {item.isDefault && (
                      <span className="text-xs text-neutral-500">
                        {t.checkout.defaultAddress}
                      </span>
                    )}
                  </div>
                </label>
              ))}

              <button
                type="button"
                onClick={() => setUseNewAddress(true)}
                className="text-sm underline"
              >
                {t.checkout.useNewAddress}
              </button>
            </div>
          )}

          {useNewAddress && (
            <div className="space-y-4">
              <div>
                <label htmlFor="shipping-recipient" className="mb-1 block text-sm">
                  {t.checkout.recipientName}
                </label>
                <input id="shipping-recipient"
                  required
                  value={address.recipient}
                  onChange={(e) =>
                    handleAddressChange("recipient", e.target.value)
                  }
                  className="w-full border border-neutral-300 p-3"
                  placeholder={t.checkout.recipientPlaceholder}
                />
              </div>

              <div>
                <label htmlFor="shipping-phone" className="mb-1 block text-sm">
                  {t.checkout.phoneNumber}
                </label>
                <input id="shipping-phone"
                  required
                  type="tel"
                  value={address.phone}
                  onChange={(e) => handleAddressChange("phone", e.target.value)}
                  className="w-full border border-neutral-300 p-3"
                  placeholder={t.checkout.phonePlaceholder}
                />
              </div>

              <div>
                <label htmlFor="shipping-address" className="mb-1 block text-sm">
                  {t.checkout.streetAddress}
                </label>
                <input id="shipping-address"
                  required
                  value={address.address}
                  onChange={(e) => handleAddressChange("address", e.target.value)}
                  className="w-full border border-neutral-300 p-3"
                  placeholder={t.checkout.streetPlaceholder}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="shipping-city" className="mb-1 block text-sm">
                    {t.checkout.cityProvince}
                  </label>
                  <input id="shipping-city"
                    required
                    value={address.city}
                    onChange={(e) => handleAddressChange("city", e.target.value)}
                    className="w-full border border-neutral-300 p-3"
                  />
                </div>

                <div>
                  <label htmlFor="shipping-district" className="mb-1 block text-sm">
                    {t.checkout.district}
                  </label>
                  <input id="shipping-district"
                    required
                    value={address.district}
                    onChange={(e) =>
                      handleAddressChange("district", e.target.value)
                    }
                    className="w-full border border-neutral-300 p-3"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="shipping-ward" className="mb-1 block text-sm">
                  {t.checkout.wardOptional}
                </label>
                <input id="shipping-ward"
                  value={address.ward}
                  onChange={(e) => handleAddressChange("ward", e.target.value)}
                  className="w-full border border-neutral-300 p-3"
                />
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                />
                {t.checkout.saveAddress}
              </label>
            </div>
          )}
        </section>

        {/* Payment method */}
        <section>
          <h2 className="mb-4 text-lg font-semibold">
            {t.checkout.paymentMethod}
          </h2>

          <div className="space-y-3">
            <label className="flex cursor-pointer items-center gap-3 border border-line p-4 has-checked:border-brand has-checked:bg-surface">
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === "COD"}
                onChange={() => setPaymentMethod("COD")}
              />
              <span className="text-sm">{t.status.paymentMethod.COD}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-3 border border-line p-4 has-checked:border-brand has-checked:bg-surface">
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === "BANK_TRANSFER"}
                onChange={() => setPaymentMethod("BANK_TRANSFER")}
              />
              <span className="text-sm">
                {t.status.paymentMethod.BANK_TRANSFER}
                <span className="mt-1 block text-xs text-muted">{t.bank.hold}</span>
              </span>
            </label>
          </div>
        </section>

        <button
          type="submit"
          disabled={
            isSubmitting ||
            hasUnavailableItems ||
            (!useNewAddress && !selectedAddressId)
          }
          className="w-full bg-ink p-4 text-white disabled:opacity-50"
        >
          {isSubmitting
            ? t.checkout.processing
            : hasUnavailableItems
              ? t.checkout.updateCartToContinue
              : t.checkout.placeOrder}
        </button>
      </fieldset>
    </form>
  );
}
