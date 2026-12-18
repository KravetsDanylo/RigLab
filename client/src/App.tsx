import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { CatalogPage } from './pages/CatalogPage';
import { ComparePage } from './pages/ComparePage';
import { HomePage } from './pages/HomePage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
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
          <Route
            path="/configurator"
            element={
              <PlaceholderPage
                title="Інтерактивний конфігуратор ПК"
                description="Модуль 8-слотового конфігуратора, перевірки сумісності та автопідбору під бюджет буде реалізовано на Етапі 5."
              />
            }
          />
          <Route
            path="/cart"
            element={
              <PlaceholderPage
                title="Кошик замовлення"
                description="Сторінка кошика з опцією професійної збірки ПК (+1 500 ₴) буде реалізована на Етапі 6."
              />
            }
          />
          <Route
            path="/checkout"
            element={
              <PlaceholderPage
                title="Оформлення замовлення"
                description="Гостьовий та авторизований checkout буде реалізовано на Етапі 6."
              />
            }
          />
          <Route
            path="/auth"
            element={
              <PlaceholderPage
                title="Вхід та реєстрація"
                description="Сторінка авторизації та реєстрації користувача буде реалізована на Етапі 6."
              />
            }
          />
          <Route
            path="/profile"
            element={
              <PlaceholderPage
                title="Особистий кабінет"
                description="Історія замовлень та збережені збірки ПК будуть реалізовані на Етапі 6."
              />
            }
          />
          <Route
            path="/admin"
            element={
              <PlaceholderPage
                title="Панель адміністратора"
                description="Дашборд аналітики Recharts, CRUD товарів і керування замовленнями будуть реалізовані на Етапі 6."
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
