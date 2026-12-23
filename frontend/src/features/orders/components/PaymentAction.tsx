import { Link } from "react-router";
import { useLanguage } from "../../../context/LanguageContext";
import type { BankPayment } from "../types";

export default function PaymentAction({ id, status }: { id: string; status: BankPayment["status"] }) {
  const { t } = useLanguage();
  if (status === "CLOSED" || status === "COMPLETED" || status === "PROCESSING") return null;
  const retry = status === "EXPIRED" || status === "FAILED";
  return (
    <Link to={`/orders/${id}/payment`} state={{ retry }}
      className="inline-flex min-h-11 items-center justify-center bg-ink px-5 text-sm font-medium text-white hover:bg-brand">
      {retry ? t.bank.retry : t.bank.pay}
    </Link>
  );
}
