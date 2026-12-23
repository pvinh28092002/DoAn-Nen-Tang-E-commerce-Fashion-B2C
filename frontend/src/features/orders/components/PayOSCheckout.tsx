import { memo, useEffect } from "react";
import { usePayOS } from "@payos/payos-checkout";

interface PayOSCheckoutProps {
  checkoutUrl: string;
  returnUrl: string;
  onSuccess: () => void;
  onExit: () => void;
}

export default memo(function PayOSCheckout({ checkoutUrl, returnUrl, onSuccess, onExit }: PayOSCheckoutProps) {
  const { open, exit } = usePayOS({
    RETURN_URL: returnUrl,
    ELEMENT_ID: "payos-checkout",
    CHECKOUT_URL: checkoutUrl,
    embedded: true,
    onSuccess,
    onExit,
    onCancel: onExit,
  });

  useEffect(() => {
    open();
    const frame = document.querySelector("#payos-checkout iframe");
    frame?.setAttribute("title", "VietQR · PayOS");
    return () => { if (frame?.parentNode) exit(); };
  }, [open, exit]);

  return (
    <section className="min-w-0" aria-label="VietQR · PayOS">
      <div id="payos-checkout" className="h-[620px] w-full" />
    </section>
  );
});
