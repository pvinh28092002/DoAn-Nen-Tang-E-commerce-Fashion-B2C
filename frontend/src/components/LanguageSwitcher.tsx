import { useLanguage } from "../context/LanguageContext";

interface LanguageSwitcherProps {
  variant?: "store" | "admin";
}

export default function LanguageSwitcher({
  variant = "store",
}: LanguageSwitcherProps) {
  const { lang, toggleLang, t } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={t.nav.switchLanguageLabel}
      className={
        variant === "admin"
          ? "inline-flex items-center rounded-md border border-gray-200 px-2.5 py-1 text-xs font-medium transition hover:bg-gray-50"
          : "inline-flex items-center text-xs tracking-[0.06em] transition hover:opacity-80"
      }
    >
      <span
        className={
          lang === "vi"
            ? "font-semibold text-[#20201e]"
            : "text-neutral-400"
        }
      >
        VI
      </span>
      <span className="mx-1 text-neutral-300">/</span>
      <span
        className={
          lang === "en"
            ? "font-semibold text-[#20201e]"
            : "text-neutral-400"
        }
      >
        EN
      </span>
    </button>
  );
}
