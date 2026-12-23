import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { bankPayment } from "../features/orders/api";
import type { BankPayment } from "../features/orders/types";
import PayOSCheckout from "../features/orders/components/PayOSCheckout";
import { formatPrice } from "../lib/format-price";

function CopyRow({ label, value, display = value }: { label: string; value: string; display?: string }) {
  const { t } = useLanguage();
  const [notice, setNotice] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(t.bank.copied);
    } catch {
      setNotice(t.bank.copyError);
    }
  }
  return (
    <div className="border-b border-line py-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs text-muted">{label}</p>
          <p className="select-all font-medium tabular-nums">{display}</p>
        </div>
        <button type="button" className="grid size-11 shrink-0 place-items-center hover:bg-surface"
          aria-label={`${t.bank.copy} · ${label}`} onClick={copy}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="8" y="8" width="12" height="13" rx="1" /><path d="M15 5V3H3v13h2" />
          </svg>
        </button>
      </div>
      <p role="status" className="text-xs text-muted">{notice}</p>
    </div>
  );
}

export default function PaymentPage() {
  const { orderId = "" } = useParams();
  const { state } = useLocation();
  return <PaymentSession key={orderId} id={orderId} retry={state?.retry === true} />;
}

function PaymentSession({ id, retry }: { id: string; retry: boolean }) {
  const { t, dateLocale } = useLanguage();
  const navigate = useNavigate();
  const [payment, setPayment] = useState<BankPayment>();
  const [failed, setFailed] = useState(false);
  const [request, setRequest] = useState({ retry, check: false });
  const refresh = useCallback(() => {
    setPayment(undefined);
    setRequest({ retry: false, check: true });
  }, []);

  useEffect(() => {
    let active = true;
    let timer: number;
    async function sync(mode: "retry" | "check" | "resume") {
      try {
        const result = await bankPayment(id, mode);
        if (!active) return;
        setPayment(result);
        if (result.status === "COMPLETED") {
          timer = window.setTimeout(() => navigate(`/orders/${id}/success`, { replace: true }), 900);
        } else if (result.status === "PENDING" || result.status === "PROCESSING") {
          timer = window.setTimeout(() => void sync("check"), 7000);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    timer = window.setTimeout(() => void sync(request.check ? "check" : request.retry ? "retry" : "resume"), 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [id, request, navigate]);

  const status = payment?.status;
  const url = status === "PENDING" && payment?.linkId && !failed
    ? `https://pay.payos.vn/web/${payment.linkId}` : null;
  const reopen = request.check && status === "PENDING";
  const expired = status === "EXPIRED" || status === "FAILED";
  return (
    <section className="mx-auto max-w-5xl px-gutter py-8 md:py-14">
      <Link className="inline-block py-3 text-sm underline underline-offset-4" to={`/orders/${id}`}>
        {t.bank.details} · {id}
      </Link>
      <div className="mt-4 grid items-start gap-6 lg:grid-cols-[2fr_3fr] lg:gap-12">
        <div>
          <h1 className="font-display text-title font-semibold">{t.status.paymentMethod.BANK_TRANSFER}</h1>
          <p className="my-4 text-muted" role="status">
            {failed ? t.bank.error : status ? t.bank[status] : t.common.loading}
          </p>
          {payment && <CopyRow label={t.orders.total} value={String(payment.amount)} display={formatPrice(payment.amount)} />}
          {url && payment && (
            <>
              {payment.accountNumber && <CopyRow label={t.bank.account} value={payment.accountNumber} />}
              {payment.description && <CopyRow label={t.bank.description} value={payment.description} />}
              {payment.reservationUntil && <p className="mt-4 text-sm text-muted">
                {t.bank.until} {new Date(payment.reservationUntil).toLocaleTimeString(dateLocale, { hour: "2-digit", minute: "2-digit" })}
              </p>}
              <a href={url} className="mt-5 block bg-ink px-5 py-3 text-center text-sm font-medium text-white hover:bg-brand">
                {t.bank.gateway}
              </a>
            </>
          )}
          {(failed || expired || reopen || status === "READY") && (
            <button className="mt-5 bg-ink px-6 py-3 text-sm text-white" onClick={() => {
              setFailed(false);
              setPayment(undefined);
              setRequest({ retry: expired, check: false });
            }}>{failed ? t.common.tryAgain : expired ? t.bank.retry : t.bank.pay}</button>
          )}
        </div>
        {url && !reopen && (
          <div className="min-w-0">
            <p className="mb-3 text-center text-sm">{t.bank.scan}</p>
            <PayOSCheckout checkoutUrl={url} returnUrl={window.location.origin + "/orders/" + id + "/payment"}
              onSuccess={refresh} onExit={refresh} />
          </div>
        )}
      </div>
    </section>
  );
}
