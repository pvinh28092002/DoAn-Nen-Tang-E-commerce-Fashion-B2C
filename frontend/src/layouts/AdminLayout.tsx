import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";

const navigation = [
  { label: "Dashboard", to: "/admin" },
  { label: "Orders", to: "/admin/orders" },
  { label: "Products", to: "/admin/products" },
  { label: "Categories", to: "/admin/categories" },
];

export default function AdminLayout() {
  const { logout, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 md:pl-64">
      <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-5 md:hidden">
        <Link to="/admin" className="text-lg font-bold tracking-tight text-gray-900">
          VINH. <span className="text-sm font-medium text-gray-500">Admin</span>
        </Link>
        <button
          type="button"
          aria-expanded={mobileMenuOpen}
          aria-controls="admin-sidebar"
          onClick={() => setMobileMenuOpen(true)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700"
        >
          Menu
        </button>
      </header>

      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close admin navigation"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}

      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform md:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5 md:h-20 md:px-6">
          <Link
            to="/admin"
            className="text-xl font-bold tracking-tight text-gray-900"
          >
            VINH. <span className="text-sm font-medium text-gray-500">Admin</span>
          </Link>
          <span className="max-w-[40%] truncate text-sm text-gray-600 md:hidden">
            {user?.name ?? "Admin"}
          </span>
          <button
            type="button"
            aria-label="Close admin navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md px-2 py-1 text-2xl leading-none text-gray-500 hover:bg-gray-100 md:hidden"
          >
            ×
          </button>
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex flex-col gap-1 overflow-y-auto px-3 py-5"
        >
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/admin"}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `shrink-0 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-gray-100 text-gray-950"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-950"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center justify-between border-t border-gray-200 px-5 py-4 md:mt-auto md:block md:px-4">
          <div className="hidden min-w-0 md:mb-4 md:block">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
              Signed in as
            </p>
            <p className="mt-1 truncate text-sm font-medium text-gray-800">
              {user?.name ?? "Admin"}
            </p>
          </div>
          <div className="flex w-full items-center justify-between gap-4 md:flex-col md:items-stretch">
            <Link
              to="/"
              className="text-sm text-gray-600 hover:text-gray-950"
            >
              Back to Store
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="text-left text-sm font-medium text-red-600 hover:text-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      <main className="mx-auto min-h-[calc(100svh-4rem)] max-w-7xl px-5 py-6 md:min-h-screen md:px-8 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
