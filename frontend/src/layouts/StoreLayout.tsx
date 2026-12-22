//src/layouts/StoreLayout.tsx
import { Link, Outlet } from "react-router";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function StoreLayout() {
  const { isAuthenticated, user, logout } = useAuth();
  const { t } = useLanguage();

  const navigation = [
    { label: t.nav.home, to: "/" },
    { label: t.nav.shop, to: "/products" },
    { label: t.nav.newArrivals, to: "/products?sort=newest" },
  ];

  return (
    <div className="min-h-screen bg-white text-[#20201e]">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 gap-3 py-2 md:h-20 max-w-7xl items-center justify-between px-5 md:px-8">
          <Link
            to="/"
            className="font-display text-2xl font-extrabold tracking-[-0.06em]"
            aria-label="Vinh home"
          >
            VINH<span className="text-neutral-400">.</span>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex">
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="text-sm font-medium text-neutral-600 transition hover:text-black"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 text-xs font-medium sm:gap-5 sm:text-sm">
            {isAuthenticated ? (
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
              <Link
                to="/login"
                className="transition hover:text-neutral-500"
              >
                {t.nav.account}
              </Link>
            )}

            <Link
              to="/cart"
              className="transition hover:text-neutral-500"
              aria-label={t.nav.cart}
            >
              {t.nav.cart}
            </Link>

            <span aria-hidden="true" className="h-3.5 w-px bg-neutral-200" />

            <LanguageSwitcher />
          </div>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="flex gap-6 overflow-x-auto border-t border-neutral-100 px-5 py-3 lg:hidden"
        >
          {navigation.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="shrink-0 text-sm text-neutral-600"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="min-h-[68vh]">
        <Outlet />
      </main>

      <footer className="bg-[#20201e] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-2 md:px-8">
          <div>
            <Link
              to="/"
              className="font-display text-2xl font-extrabold tracking-[-0.06em]"
            >
              VINH.
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-6 text-neutral-400">
              {t.footer.tagline}
            </p>
          </div>

          <div className="md:text-right">
            <p className="text-sm font-semibold">{t.footer.needHelp}</p>
            <p className="mt-2 text-sm text-neutral-400">
              {t.footer.supportComingSoon}
            </p>
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-neutral-400">
          {t.footer.rights(new Date().getFullYear())}
        </div>
      </footer>
    </div>
  );
}
