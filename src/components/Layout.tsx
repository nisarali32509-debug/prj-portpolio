import {
  BarChart3,
  Calculator,
  CalendarClock,
  Info,
  LayoutDashboard,
  Mail,
  Menu,
  Package,
  Plus,
  ReceiptText,
  Settings,
  ShoppingCart,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useShop } from '../context/ShopContext.tsx';
import type { NavPage } from '../types.ts';

interface LayoutProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  children: ReactNode;
}

interface NavItem {
  id: NavPage;
  label: string;
  icon: LucideIcon;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Daily Counter',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'pos', label: 'Quick Bill / POS', icon: ShoppingCart },
      { id: 'sales', label: 'Sales & Bills', icon: ReceiptText },
      { id: 'orders', label: 'Custom Orders', icon: CalendarClock },
    ],
  },
  {
    label: 'Shop & Store',
    items: [
      { id: 'inventory', label: 'Stock & Sweets', icon: Package },
      { id: 'expenses', label: 'Store & Expenses', icon: Wallet },
      { id: 'customers', label: 'Customers & Due', icon: Users },
    ],
  },
  {
    label: 'Tools & Insights',
    items: [
      { id: 'calculator', label: 'Calculators', icon: Calculator },
      { id: 'reports', label: 'Profit & Reports', icon: BarChart3 },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
  {
    label: 'Store Info',
    items: [
      { id: 'about', label: 'About Us', icon: Info },
      { id: 'contact', label: 'Contact', icon: Mail },
    ],
  },
];

const PAGE_TITLES: Record<NavPage, { title: string; subtitle: string }> = {
  dashboard: { title: 'Shop Overview', subtitle: 'Today’s sales, profit, alerts & quick actions' },
  pos: { title: 'Quick Billing Counter', subtitle: 'Fast weight calculator, GST/discount & receipts' },
  sales: { title: 'Sales History & Bills', subtitle: 'Search invoices, re-print or refund bills' },
  orders: { title: 'Custom & Festive Orders', subtitle: 'Track cakes, gift boxes, advances & delivery' },
  inventory: { title: 'Stock & Inventory', subtitle: 'Finished sweets, store items & stock movement log' },
  expenses: { title: 'Kitchen Store & Expenses', subtitle: 'Raw materials, purchases & daily shop expenses' },
  customers: { title: 'Customers & Credit Book', subtitle: 'Manage regulars and udhaar balances' },
  calculator: { title: 'Sweet Shop Calculators', subtitle: 'Rate-to-weight, batch costing, GST & counter calc' },
  reports: { title: 'Profit & Loss Reports', subtitle: 'Revenue, margins, expenses & top-selling items' },
  settings: { title: 'Shop Settings & Backup', subtitle: 'Customize receipt details, tax defaults & data' },
  about: { title: 'About Our Store', subtitle: 'Our story, daily freshness & store departments' },
  contact: { title: 'Contact Us', subtitle: 'Store details, opening hours & customer inquiries' },
};

export function Layout({ activePage, onNavigate, children }: LayoutProps) {
  const { state } = useShop();
  const [mobileOpen, setMobileOpen] = useState(false);

  const counts = useMemo(() => {
    const lowStock = state.products.filter((p) => p.stock <= p.lowStockThreshold).length;
    const lowRaw = state.rawMaterials.filter((r) => r.stock <= r.lowStockThreshold).length;
    const activeOrders = state.orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Preparing' || o.status === 'Ready',
    ).length;
    const dueCustomers = state.customers.filter((c) => c.creditBalance > 0).length;
    return { lowStock, lowRaw, activeOrders, dueCustomers };
  }, [state.customers, state.orders, state.products, state.rawMaterials]);

  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const todayLabel = new Date().toLocaleDateString('en-PK', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const meta = PAGE_TITLES[activePage];
  const initial = (state.settings.shopName.trim()[0] || 'L').toUpperCase();

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop no-print ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar no-print ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">{initial}</div>
          <div className="brand-text" style={{ flex: 1 }}>
            <div className="brand-name">{state.settings.shopName}</div>
            <div className="brand-sub">Sweet Shop Manager</div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-menu-btn"
            style={{ color: '#fff' }}
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                let badge: { count: number; tone: string } | null = null;
                if (item.id === 'inventory' && counts.lowStock > 0) {
                  badge = { count: counts.lowStock, tone: 'danger' };
                } else if (item.id === 'orders' && counts.activeOrders > 0) {
                  badge = { count: counts.activeOrders, tone: 'warning' };
                } else if (item.id === 'expenses' && counts.lowRaw > 0) {
                  badge = { count: counts.lowRaw, tone: 'danger' };
                } else if (item.id === 'customers' && counts.dueCustomers > 0) {
                  badge = { count: counts.dueCustomers, tone: 'warning' };
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-btn ${active ? 'active' : ''}`}
                    onClick={() => handleSelect(item.id)}
                  >
                    <Icon size={17} strokeWidth={2} />
                    <span>{item.label}</span>
                    {badge && (
                      <span className={`nav-badge ${badge.tone}`}>{badge.count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="pill-live">
            <span className="dot-live" />
            Offline Ready · Auto-Saved
          </div>
          <div>{todayLabel}</div>
          <div style={{ fontSize: 11, opacity: 0.75 }}>Using local demo storage</div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar no-print">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-secondary btn-icon mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h1 className="topbar-title">{meta.title}</h1>
              <div className="topbar-sub hide-sm">{meta.subtitle}</div>
            </div>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="btn btn-secondary btn-sm hide-sm"
              onClick={() => handleSelect('calculator')}
            >
              <Calculator size={15} /> Calc
            </button>
            {activePage !== 'pos' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleSelect('pos')}
              >
                <Plus size={15} /> New Bill
              </button>
            )}
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
