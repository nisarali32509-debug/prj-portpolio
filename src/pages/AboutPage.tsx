import {
  Award,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Mail,
  Package,
  Scale,
  ShoppingCart,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { useMemo } from 'react';
import { useShop } from '../context/ShopContext.tsx';
import { PRODUCT_CATEGORIES, type NavPage } from '../types.ts';

interface AboutPageProps {
  onNavigate: (page: NavPage) => void;
}

const PROMISES = [
  {
    icon: Sparkles,
    tone: 'orange',
    title: 'Fresh Daily Batches',
    text: 'Sweets, curd, paneer, and snacks are prepared and stocked fresh every morning using trusted local dairy and dry fruits.',
  },
  {
    icon: Scale,
    tone: 'green',
    title: 'Honest Weighing & Billing',
    text: 'Transparent per-kg and per-piece rates with accurate digital weight-to-price calculations and printed receipts on every sale.',
  },
  {
    icon: HeartHandshake,
    tone: 'gold',
    title: 'Trusted Community Store',
    text: 'Easy credit (udhaar) tracking for regular families, bulk rates for events, and friendly counter service every day.',
  },
  {
    icon: Award,
    tone: 'blue',
    title: 'Festive & Gift Packing',
    text: 'Custom gift hampers, wedding sweet trays, and celebration cakes packed neatly to order with on-time pickup.',
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  const { state } = useShop();
  const { settings } = state;

  const stats = useMemo(() => {
    const completedBills = state.bills.filter((b) => b.status === 'completed').length;
    const catCounts = PRODUCT_CATEGORIES.map((category) => ({
      category,
      count: state.products.filter((p) => p.category === category).length,
    }));
    return {
      productCount: state.products.length,
      customerCount: state.customers.length,
      completedBills,
      catCounts,
    };
  }, [state.bills, state.customers.length, state.products]);

  const initial = (settings.shopName.trim()[0] || 'L').toUpperCase();

  return (
    <div className="stack-lg">
      {/* Hero Story Card */}
      <div
        className="card card-pad"
        style={{
          background: 'linear-gradient(135deg, #2b1d14 0%, #442b1c 100%)',
          color: '#fff',
          borderColor: 'rgba(255,255,255,0.08)',
          padding: '28px 28px',
        }}
      >
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
          <div style={{ maxWidth: 680 }}>
            <div className="row" style={{ gap: 12, marginBottom: 14 }}>
              <div className="brand-mark" style={{ width: 48, height: 48, fontSize: 24 }}>
                {initial}
              </div>
              <div>
                <span
                  className="badge"
                  style={{
                    background: 'rgba(240, 177, 72, 0.2)',
                    color: '#f8d28c',
                    marginBottom: 4,
                  }}
                >
                  <Store size={12} /> Local Sweet Shop &amp; General Store
                </span>
                <h2 className="font-display" style={{ fontSize: 28, lineHeight: 1.15, color: '#fff' }}>
                  {settings.shopName}
                </h2>
              </div>
            </div>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'rgba(255,246,236,0.88)' }}>
              {settings.tagline || 'Serving our neighborhood with fresh sweets, snacks, dairy, and everyday store essentials.'}{' '}
              We believe great neighborhood shopping is built on quality ingredients, fair prices, clean packaging,
              and personal care for every family that walks through our doors.
            </p>
            <div className="row-wrap" style={{ marginTop: 18, gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate('pos')}
              >
                <ShoppingCart size={15} /> Open Billing Counter
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}
                onClick={() => onNavigate('contact')}
              >
                <Mail size={15} /> Contact Us
              </button>
            </div>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 12,
              padding: '16px 18px',
              minWidth: 220,
            }}
            className="stack-sm"
          >
            <div style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#d4c3b3', fontWeight: 600 }}>
              Store Snapshot
            </div>
            <div className="row-between" style={{ fontSize: 14 }}>
              <span style={{ color: '#e6d7c8' }}>Catalog Items</span>
              <strong className="tabular">{stats.productCount}</strong>
            </div>
            <div className="row-between" style={{ fontSize: 14 }}>
              <span style={{ color: '#e6d7c8' }}>Saved Customers</span>
              <strong className="tabular">{stats.customerCount}</strong>
            </div>
            <div className="row-between" style={{ fontSize: 14 }}>
              <span style={{ color: '#e6d7c8' }}>Completed Bills</span>
              <strong className="tabular">{stats.completedBills}</strong>
            </div>
            <div className="row-between" style={{ fontSize: 14 }}>
              <span style={{ color: '#e6d7c8' }}>Currency</span>
              <strong>{settings.currency.trim()}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Our Promises */}
      <div className="stack-sm">
        <div>
          <h3 className="card-title" style={{ fontSize: 17 }}>Why Customers Choose {settings.shopName}</h3>
          <p className="card-subtitle">Our everyday commitment to freshness, fairness, and convenience</p>
        </div>
        <div className="grid-kpi">
          {PROMISES.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="card card-pad stack-sm" style={{ gap: 10 }}>
                <span className={`kpi-icon ${p.tone}`}>
                  <Icon size={18} />
                </span>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{p.title}</div>
                <p className="text-muted" style={{ fontSize: 13.5, lineHeight: 1.55 }}>
                  {p.text}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Categories & App Highlights */}
      <div className="grid-dash">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Our Store Departments</h3>
              <p className="card-subtitle">Live item counts from your current inventory</p>
            </div>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => onNavigate('inventory')}>
              <Package size={14} /> Manage Stock
            </button>
          </div>
          <div className="card-pad grid-2" style={{ gap: 10 }}>
            {stats.catCounts.map((c) => (
              <div
                key={c.category}
                className="row-between"
                style={{
                  padding: '11px 14px',
                  borderRadius: 10,
                  background: 'var(--surface-alt)',
                  border: '1px solid var(--border)',
                }}
              >
                <span style={{ fontWeight: 600, fontSize: 13.5 }}>{c.category}</span>
                <span className="badge badge-orange tabular">
                  {c.count} item{c.count === 1 ? '' : 's'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-pad stack">
          <div>
            <h3 className="card-title">Store Operations &amp; Hours</h3>
            <p className="card-subtitle">Key information about {settings.shopName}</p>
          </div>
          <div className="stack-sm" style={{ gap: 10, fontSize: 13.5 }}>
            <div className="row" style={{ gap: 10 }}>
              <Clock size={16} color="var(--primary)" />
              <span>Open daily: <strong>8:00 AM – 10:00 PM</strong></span>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <Users size={16} color="var(--success)" />
              <span>Retail walk-ins, family credit &amp; wholesale event orders</span>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <CheckCircle2 size={16} color="var(--info)" />
              <span>Managed with offline-ready local billing &amp; stock tracking</span>
            </div>
          </div>
          <div
            style={{
              background: 'var(--primary-soft)',
              border: '1px solid var(--primary-soft-border)',
              borderRadius: 10,
              padding: '12px 14px',
              fontSize: 13,
              lineHeight: 1.5,
              color: 'var(--text-secondary)',
            }}
          >
            <strong>Tip:</strong> You can update the store name, address, phone number, and receipt
            note anytime in{' '}
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontWeight: 700,
                cursor: 'pointer',
                padding: 0,
                textDecoration: 'underline',
              }}
            >
              Settings
            </button>
            , and both the About and Contact pages will update automatically.
          </div>
        </div>
      </div>
    </div>
  );
}
