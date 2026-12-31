import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Layout } from './components/Layout';
import { EmptyState } from './components/UI';
import { AppProvider, useApp } from './context/AppContext';
import {
  AdminCategoriesPage,
  AdminInventoryPage,
  AdminOrderHistoryPage,
  AdminOrdersPage,
  AdminOverviewPage,
  AdminPaymentsPage,
  AdminProductsPage,
  AdminReportsPage,
} from './pages/AdminPages';
import {
  AddressesPage,
  CartPage,
  CheckoutPage,
  CustomerDashboardPage,
  OrderDetailPage,
  OrderHistoryPage,
  PaymentStatusPage,
  ProfilePage,
} from './pages/CustomerPages';
import {
  CatalogPage,
  CategoriesPage,
  HomePage,
  LoginPage,
  ProductDetailPage,
  RegisterPage,
  SearchPage,
} from './pages/StorefrontPages';

function resolveRouteElement(route: string, navigate: (to: string) => void): React.ReactElement {
  // Public Storefront (7)
  if (route === '/' || route === '') return <HomePage />;
  if (route === '/catalog') return <CatalogPage />;
  if (route === '/categories') return <CategoriesPage />;
  if (route.startsWith('/categories/')) {
    const slug = decodeURIComponent(route.slice('/categories/'.length));
    return <CatalogPage initialCategorySlug={slug} />;
  }
  if (route.startsWith('/products/')) {
    const slug = decodeURIComponent(route.slice('/products/'.length));
    return <ProductDetailPage slug={slug} />;
  }
  if (route === '/search') return <SearchPage />;
  if (route === '/login') return <LoginPage />;
  if (route === '/register') return <RegisterPage />;

  // Customer Area (8)
  if (route === '/account') return <CustomerDashboardPage />;
  if (route === '/account/profile') return <ProfilePage />;
  if (route === '/account/addresses') return <AddressesPage />;
  if (route === '/cart') return <CartPage />;
  if (route === '/checkout') return <CheckoutPage />;
  if (route === '/account/orders') return <OrderHistoryPage />;
  if (route.startsWith('/account/orders/')) {
    const orderNumber = decodeURIComponent(route.slice('/account/orders/'.length));
    return <OrderDetailPage orderNumber={orderNumber} />;
  }
  if (route.startsWith('/payments/')) {
    const authority = decodeURIComponent(route.slice('/payments/'.length));
    return <PaymentStatusPage authority={authority} />;
  }

  // Store Manager Dashboard (8)
  if (route === '/admin') return <AdminOverviewPage />;
  if (route === '/admin/products') return <AdminProductsPage />;
  if (route === '/admin/categories') return <AdminCategoriesPage />;
  if (route === '/admin/inventory') return <AdminInventoryPage />;
  if (route === '/admin/orders') return <AdminOrdersPage />;
  if (route === '/admin/order-history') return <AdminOrderHistoryPage />;
  if (route === '/admin/payments') return <AdminPaymentsPage />;
  if (route === '/admin/reports') return <AdminReportsPage />;

  return (
    <EmptyState
      title="صفحه موردنظر یافت نشد"
      description="نشانی واردشده وجود ندارد یا جابه‌جا شده است."
      actionLabel="بازگشت به خانه"
      onAction={() => navigate('/')}
    />
  );
}

const RouteView: React.FC = () => {
  const { route, navigate } = useApp();
  const isAdmin = route.startsWith('/admin');

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={route}
        initial={{ opacity: 0, y: isAdmin ? 0 : 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: isAdmin ? 0 : -6 }}
        transition={{ duration: isAdmin ? 0.16 : 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        {resolveRouteElement(route, navigate)}
      </motion.div>
    </AnimatePresence>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <Layout>
          <RouteView />
        </Layout>
      </AppProvider>
    </MotionConfig>
  );
}
