// App.tsx
import { Route, Routes } from "react-router";

import StoreLayout from "./layouts/StoreLayout";
import AdminLayout from "./layouts/AdminLayout";

import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";
import ProductsListingPage from "./pages/ProductsListingPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import PaymentPage from "./pages/PaymentPage";
import OrderSuccessPage from "./pages/OrderSuccessPage";
import OrdersPage from "./pages/OrdersPage";
import DashboardPage from "./pages/admin/DashboardPage";
import CategoriesPage from "./pages/admin/CategoriesPage";
import ProtectedRoute from "./components/ProtectedRoute";
import ProductsPage from "./pages/admin/ProductsPage";
import ProductEditPage from "./pages/admin/ProductEditPage";
import AdminOrdersPage from "./pages/admin/OrdersPage";

export default function App() {
  return (
    <Routes>
      {/* Store */}
      <Route element={<StoreLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="products" element={<ProductsListingPage />} />
        <Route path="products/:productId" element={<ProductDetailPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:orderId" element={<OrderSuccessPage details />} />
          <Route path="orders/:orderId/payment" element={<PaymentPage />} />
          <Route
            path="orders/:orderId/success"
            element={<OrderSuccessPage />}
          />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Admin */}
      <Route element={<ProtectedRoute admin />}>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:productId" element={<ProductEditPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
        </Route>
      </Route>

    </Routes>
  );
}
