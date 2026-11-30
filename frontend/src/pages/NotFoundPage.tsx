import { Link } from "react-router";
import { useLanguage } from "../context/LanguageContext";

export default function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center px-5 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
        {t.notFound.eyebrow}
      </p>

      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight">
        {t.notFound.title}
      </h1>

      <p className="mt-3 max-w-sm text-sm leading-6 text-neutral-500">
        {t.notFound.description}
      </p>

      <Link
        to="/"
        className="mt-7 bg-[#20201e] px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700"
      >
        {t.notFound.backToHome}
      </Link>
    </section>
  );
}
