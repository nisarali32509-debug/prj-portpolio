import { useState } from 'react';
import { Layout } from './components/Layout.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { ShopProvider } from './context/ShopContext.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { CalculatorPage } from './pages/CalculatorPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { CustomersPage } from './pages/CustomersPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { ExpensesPage } from './pages/ExpensesPage.tsx';
import { InventoryPage } from './pages/InventoryPage.tsx';
import { OrdersPage } from './pages/OrdersPage.tsx';
import { PosPage } from './pages/PosPage.tsx';
import { ReportsPage } from './pages/ReportsPage.tsx';
import { SalesPage } from './pages/SalesPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import type { NavPage } from './types.ts';

function ShopApp() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage onNavigate={setActivePage} />;
      case 'pos':
        return <PosPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'sales':
        return <SalesPage />;
      case 'orders':
        return <OrdersPage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'customers':
        return <CustomersPage />;
      case 'calculator':
        return <CalculatorPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'about':
        return <AboutPage onNavigate={setActivePage} />;
      case 'contact':
        return <ContactPage />;
    }
  };

  return (
    <Layout activePage={activePage} onNavigate={setActivePage}>
      {renderPage()}
      <ToastContainer />
    </Layout>
  );
}

export default function App() {
  return (
    <ShopProvider>
      <ShopApp />
    </ShopProvider>
  );
}
