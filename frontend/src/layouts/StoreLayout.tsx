//src/layouts/StoreLayout.tsx
import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigationType } from "react-router";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function StoreLayout() {
  const { isAuthenticated, user, logout, sessionError, refreshUser } = useAuth();
  const { t } = useLanguage();

  const { pathname, search } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);
  const active = pathname.startsWith("/products")
    ? new URLSearchParams(search).get("sort") === "newest" ? "/products?sort=newest" : "/products"
    : pathname;
  const navigation = [
    { label: t.nav.home, to: "/" },
    { label: t.nav.shop, to: "/products" },
    { label: t.nav.newArrivals, to: "/products?sort=newest" },
  ];

  return (
    <div className="store flex min-h-dvh flex-col bg-white text-ink">
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-paper">
        <div className="store-frame flex min-h-16 gap-3 py-2 md:min-h-20 items-center justify-between">
          <Link
            to="/"
            className="font-display text-2xl font-extrabold tracking-[-0.06em]"
            aria-label={`VINH. ${t.nav.home}`}
          >
            VINH<span className="text-neutral-400">.</span>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex">
            {navigation.map((item) => (
              <Link
                key={item.to} aria-current={active === item.to ? "page" : undefined}
                to={item.to}
                className="text-sm font-medium text-neutral-600 transition hover:text-black"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-xs font-medium sm:gap-5 sm:text-sm">
            {sessionError ? (
              <button onClick={() => void refreshUser()} title={t.auth.loadAccountError}>
                {t.nav.account} · {t.common.tryAgain}
              </button>
            ) : isAuthenticated ? (
              <>
                {user?.role === "ADMIN" && (
                  <Link
                    to="/admin"
                    className="transition hover:text-neutral-500"
                  >
                    {t.nav.admin}
                  </Link>
                )}
                <Link
                  to="/orders"
                  className="transition hover:text-neutral-500"
                >
                  {t.nav.orders}
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="transition hover:text-neutral-500"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <Link to="/login" className="transition hover:text-neutral-500">
                {t.nav.account}
              </Link>
            )}

            <Link
              to="/cart"
              className="grid size-11 place-items-center transition hover:bg-surface"
              aria-label={t.nav.cart}
            >
              <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M4.5 7.5h15l1.5 14H3l1.5-14Z" />
                <path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4" />
              </svg>
            </Link>

            <span aria-hidden="true" className="h-3.5 w-px bg-neutral-200" />

            <LanguageSwitcher />
          </div>
        </div>

        <nav
          aria-label={t.nav.shop}
          className="store-frame flex gap-6 overflow-x-auto border-t border-line py-3 lg:hidden"
        >
          {navigation.map((item) => (
            <Link
              key={item.to} aria-current={active === item.to ? "page" : undefined}
              to={item.to}
              className="shrink-0 text-sm text-neutral-600"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-ink text-white">
        <div className="store-frame flex flex-wrap items-center justify-between gap-6 py-10">
          <Link to="/" className="font-display text-3xl font-extrabold tracking-tighter">VINH.</Link>
          <nav className="flex flex-wrap gap-5 text-sm underline-offset-4 hover:[&_a]:underline">
            <Link to="/products">{t.nav.shop}</Link>
            <Link to="/orders">{t.nav.orders}</Link>
            <Link to="/cart">{t.nav.cart}</Link>
          </nav>
        </div>
        <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-neutral-400">
          {t.footer.rights(new Date().getFullYear())}
        </div>
      </footer>
    </div>
  );
}
