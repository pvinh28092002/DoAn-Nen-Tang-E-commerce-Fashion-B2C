import { useEffect } from "react";
import { usePayOS } from "@payos/payos-checkout";

interface PayOSCheckoutProps {
  checkoutUrl: string;
  returnUrl: string;
  onSuccess: () => void;
  onExit: () => void;
}

export default function PayOSCheckout({ checkoutUrl, returnUrl, onSuccess, onExit }: PayOSCheckoutProps) {
  const { open } = usePayOS({
    RETURN_URL: returnUrl,
    ELEMENT_ID: "payos-checkout",
    CHECKOUT_URL: checkoutUrl,
    embedded: true,
    onSuccess,
    onExit,
  });

  useEffect(() => open(), [open]);

  return (
    <section className="mb-8 border border-neutral-200 p-4" aria-label="PayOS payment">
      <div id="payos-checkout" className="h-[620px] w-full" />
    </section>
  );
}
