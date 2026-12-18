import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { CartPage } from './pages/CartPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ComparePage } from './pages/ComparePage';
import { ConfiguratorPage } from './pages/ConfiguratorPage';
import { HomePage } from './pages/HomePage';
import { PrintAdminReportPage } from './pages/PrintAdminReportPage';
import { PrintBuildPage } from './pages/PrintBuildPage';
import { PrintOrderPage } from './pages/PrintOrderPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { useAuthStore } from './store/authStore';
import { useThemeStore } from './store/themeStore';

export function App() {
  const initTheme = useThemeStore((state) => state.initTheme);
  const refreshMe = useAuthStore((state) => state.refreshMe);

  useEffect(() => {
    initTheme();
    void refreshMe();
  }, [initTheme, refreshMe]);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/configurator" element={<ConfiguratorPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/print/build" element={<PrintBuildPage />} />
          <Route path="/print/build/:id" element={<PrintBuildPage />} />
          <Route path="/print/order/:id" element={<PrintOrderPage />} />
          <Route path="/print/admin-report" element={<PrintAdminReportPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
