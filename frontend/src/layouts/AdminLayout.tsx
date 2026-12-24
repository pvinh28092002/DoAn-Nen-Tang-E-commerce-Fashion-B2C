import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useSearchParams } from "react-router";
import { orderFilters, orderStatuses, productView } from "../features/admin/views";
import Dialog from "../components/Dialog";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function AdminLayout() {
  const { logout, user } = useAuth();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { pathname: path, search } = useLocation();
  const pathname = path.replace(/\/+$/, "");
  const [params] = useSearchParams();
  const labels = t.admin.layout;
  const orders = orderFilters(params);
  const product = productView(params);
  const orderView = orders.reconciliation ? "reconciliation" : orders.status;
  const groups = [
    { label: labels.dashboard, to: "/admin", path: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" },
    {
      label: labels.orders, to: "/admin/orders", path: "M5 3h14v18l-3-2-4 2-4-2-3 2z M9 8h6 M9 12h6",
      children: [
        { label: labels.allOrders, query: "", active: !orderView },
        ...orderStatuses.map(status => ({ label: t.status.order[status], query: "?status=" + status, active: orderView === status })),
        { label: labels.reconciliation, query: "?view=reconciliation", active: orders.reconciliation },
      ],
    },
    {
      label: labels.products, to: "/admin/products", path: "M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5",
      children: [
        { label: labels.allProducts, query: "", active: !product || product === "INACTIVE" },
        { label: t.status.product.ACTIVE, query: "?status=ACTIVE", active: product === "ACTIVE" },
        { label: labels.inventory, query: "?view=inventory", active: product === "inventory" },
        { label: t.status.product.ARCHIVED, query: "?status=ARCHIVED", active: product === "ARCHIVED" },
      ],
    },
    { label: labels.categories, to: "/admin/categories", path: "M3 5h7l2 3h9v11H3z" },
  ];
  const group = groups.find(item => item.children && pathname.startsWith(item.to));
  const child = group?.children?.find(item => item.active);
  const editing = pathname.startsWith("/admin/products/");
  const [expanded, setExpanded] = useState<string[]>(group ? [group.to] : []);
  const [current, setCurrent] = useState(pathname + search);
  if (current !== pathname + search) {
    setCurrent(pathname + search);
    setMobileMenuOpen(false);
    if (group && !expanded.includes(group.to)) setExpanded([...expanded, group.to]);
  }
  const mainItem = "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold";

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const close = () => setMobileMenuOpen(false);
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  const sidebar = (
    <aside
      id="admin-sidebar"
      className="fixed inset-y-0 left-0 z-40 flex w-60 flex-col overflow-y-auto border-r border-line bg-white"
    >
      <div className="flex h-16 shrink-0 items-center justify-between px-5 lg:h-20 lg:px-6">
        <Link
          to="/admin"
          onClick={() => setMobileMenuOpen(false)}
          className="text-xl font-bold tracking-tight text-gray-900"
        >
          VINH.{" "}
          <span className="text-sm font-medium text-gray-500">
            {labels.adminBadge}
          </span>
        </Link>
        <button
          type="button"
          aria-label={labels.closeNav}
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-md px-2 py-1 text-2xl leading-none text-gray-500 hover:bg-gray-100 lg:hidden"
        >
          ×
        </button>
      </div>

      <nav
        aria-label={labels.adminBadge}
        className="flex-1 space-y-1 overflow-y-auto px-3 py-3"
      >
        {groups.map(item => {
          const open = expanded.includes(item.to);
          const active = group === item || pathname === item.to;
          const title = <>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
              <path d={item.path} />
            </svg>
            {item.label}
          </>;
          return item.children ? (
            <div key={item.to}>
              <button type="button" aria-expanded={open}
                className={`${mainItem} ${active ? "bg-brand/10 text-brand" : "text-secondary hover:bg-gray-50"}`}
                onClick={() => setExpanded(open ? expanded.filter(to => to !== item.to) : [...expanded, item.to])}>
                {title}
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" className={open ? "ml-auto rotate-180" : "ml-auto"}>
                  <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
              {open && <div className="my-1 space-y-0.5 pl-5">
                {item.children.map(link => (
                  <Link key={link.query} to={item.to + link.query}
                    aria-current={active && link.active ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-md px-3 py-2 text-sm text-secondary hover:bg-gray-50 aria-[current=page]:bg-brand aria-[current=page]:font-medium aria-[current=page]:text-white">
                    {link.label}
                  </Link>
                ))}
              </div>}
            </div>
          ) : (
            <Link key={item.to} to={item.to} aria-current={active ? "page" : undefined}
              onClick={() => setMobileMenuOpen(false)}
              className={`${mainItem} ${active ? "bg-brand text-white" : "text-secondary hover:bg-gray-50"}`}>
              {title}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto shrink-0 border-t border-line px-4 py-4">
        <div className="mb-4 flex min-w-0 items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              {labels.signedInAs}
            </p>
            <p className="mt-1 truncate text-sm font-medium text-gray-800">
              {user?.name ?? labels.adminBadge}
            </p>
          </div>
          <LanguageSwitcher variant="admin" />
        </div>
        <div className="flex w-full items-center justify-between gap-4 lg:flex-col lg:items-stretch">
          <Link
            to="/"
            className="text-sm text-gray-600 hover:text-gray-950"
          >
            {labels.backToStore}
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="text-left text-sm font-medium text-red-600 hover:text-red-700"
          >
            {labels.logout}
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-surface lg:pl-60">
      <header className="flex h-16 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
        <Link to="/admin" className="text-lg font-bold tracking-tight">
          VINH. <span className="text-sm font-medium text-muted">{labels.adminBadge}</span>
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher variant="admin" />
          <button type="button" aria-expanded={mobileMenuOpen} aria-controls="admin-sidebar"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-md border border-line px-3 py-2 text-sm font-medium">
            {labels.menu}
          </button>
        </div>
      </header>
      {mobileMenuOpen ? (
        <Dialog label={labels.menu} onDismiss={() => setMobileMenuOpen(false)} className="fixed inset-0 bg-black/40">
          {sidebar}
          <button type="button" tabIndex={-1} aria-label={labels.closeNav} className="fixed inset-0"
            onClick={() => setMobileMenuOpen(false)} />
        </Dialog>
      ) : <div className="hidden lg:block">{sidebar}</div>}

      <main className="admin-content mx-auto min-w-0 min-h-[calc(100svh-4rem)] max-w-[96rem] px-4 py-5 sm:px-6 lg:min-h-screen xl:px-8 xl:py-7">
        {group && child && (
          <nav aria-label={labels.breadcrumb} className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">
            <Link to={group.to} className="hover:underline">{group.label}</Link>
            <span aria-hidden="true">/</span>
            {editing && <>
              <Link to={group.to + search} className="hover:underline">{child.label}</Link>
              <span aria-hidden="true">/</span>
            </>}
            <span aria-current="page" className="text-brand">{editing ? t.admin.products.editTitle : child.label}</span>
          </nav>
        )}
        <Outlet />
      </main>
    </div>
  );
}
