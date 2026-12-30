import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  IndianRupee,
  Package,
  Plus,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ReceiptModal } from '../components/ReceiptModal.tsx';
import { useShop } from '../context/ShopContext.tsx';
import type { NavPage, SaleBill } from '../types.ts';
import {
  formatCurrency,
  formatDateKey,
  formatDayLabel,
  formatQty,
  formatTime,
  isSameDay,
} from '../utils/format.ts';

interface DashboardPageProps {
  onNavigate: (page: NavPage) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { state } = useShop();
  const cur = state.settings.currency;
  const [selectedBill, setSelectedBill] = useState<SaleBill | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const today = new Date();
    const validBills = state.bills.filter((b) => b.status === 'completed');
    const todayBills = validBills.filter((b) => isSameDay(b.date, today));
    const todaySales = todayBills.reduce((s, b) => s + b.total, 0);
    const todayProfit = todayBills.reduce((s, b) => s + b.profit, 0);
    const todayExpenses = state.expenses
      .filter((e) => isSameDay(e.date, today))
      .reduce((s, e) => s + e.amount, 0);

    const lowStockItems = state.products
      .filter((p) => p.stock <= p.lowStockThreshold)
      .sort((a, b) => a.stock - b.stock);
    const outOfStockCount = lowStockItems.filter((p) => p.stock <= 0).length;

    const activeOrders = state.orders
      .filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const totalCreditDue = state.customers.reduce((s, c) => s + c.creditBalance, 0);

    // Last 7 days chart series
    const days: { key: string; label: string; sales: number; profit: number; bills: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const key = formatDateKey(dt);
      const dayBills = validBills.filter((b) => formatDateKey(b.date) === key);
      days.push({
        key,
        label: formatDayLabel(key),
        sales: dayBills.reduce((s, b) => s + b.total, 0),
        profit: dayBills.reduce((s, b) => s + b.profit, 0),
        bills: dayBills.length,
      });
    }

    const maxDayVal = Math.max(1000, ...days.map((d) => d.sales));
    const weekSales = days.reduce((s, d) => s + d.sales, 0);

    // Category revenue breakdown (all active bills)
    const catMap = new Map<string, number>();
    for (const bill of validBills) {
      for (const item of bill.items) {
        catMap.set(item.category, (catMap.get(item.category) ?? 0) + item.subtotal);
      }
    }
    const categoryStats = Array.from(catMap.entries())
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
    const totalCatRev = categoryStats.reduce((s, c) => s + c.revenue, 0) || 1;

    return {
      todayBills,
      todaySales,
      todayProfit,
      todayExpenses,
      netToday: todayProfit - todayExpenses,
      lowStockItems,
      outOfStockCount,
      activeOrders,
      totalCreditDue,
      days,
      maxDayVal,
      weekSales,
      categoryStats,
      totalCatRev,
      recentBills: state.bills.slice(0, 6),
    };
  }, [state]);

  const catColors = ['#c45a0c', '#d4941c', '#1c7c4d', '#1d5fb4', '#9c4e7e', '#6f5c4d'];

  const activeDay = metrics.days.find((d) => d.key === hoveredDay) ?? metrics.days[metrics.days.length - 1];

  return (
    <div className="stack-lg">
      {/* Quick Action Bar */}
      <div className="card card-pad row-between" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="font-display" style={{ fontSize: 21, color: 'var(--text)' }}>
            Welcome back to {state.settings.shopName}
          </h2>
          <p className="text-muted" style={{ fontSize: 13.5, marginTop: 3 }}>
            {metrics.todayBills.length} bill{metrics.todayBills.length === 1 ? '' : 's'} today ·{' '}
            {metrics.activeOrders.length} active order{metrics.activeOrders.length === 1 ? '' : 's'} ·{' '}
            {metrics.lowStockItems.length} item{metrics.lowStockItems.length === 1 ? '' : 's'} need restock
          </p>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('pos')}>
            <ShoppingCart size={16} /> Quick Bill / POS
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('inventory')}>
            <Package size={16} /> Manage Stock
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('expenses')}>
            <Wallet size={16} /> Add Expense
          </button>
          <button type="button" className="btn btn-soft" onClick={() => onNavigate('orders')}>
            <Plus size={16} /> New Order
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid-kpi">
        <div className="kpi-card clickable" onClick={() => onNavigate('sales')}>
          <div className="kpi-top">
            <span className="kpi-label">Today’s Sales</span>
            <span className="kpi-icon orange">
              <IndianRupee size={17} />
            </span>
          </div>
          <div className="kpi-value tabular">{formatCurrency(metrics.todaySales, cur)}</div>
          <div className="kpi-meta">
            {metrics.todayBills.length} completed bill{metrics.todayBills.length === 1 ? '' : 's'} · 7-day:{' '}
            {formatCurrency(metrics.weekSales, cur)}
          </div>
        </div>

        <div className="kpi-card clickable" onClick={() => onNavigate('reports')}>
          <div className="kpi-top">
            <span className="kpi-label">Today’s Gross Profit</span>
            <span className="kpi-icon green">
              <TrendingUp size={17} />
            </span>
          </div>
          <div className="kpi-value tabular text-success">
            {formatCurrency(metrics.todayProfit, cur)}
          </div>
          <div className="kpi-meta">
            After {formatCurrency(metrics.todayExpenses, cur)} expenses:{' '}
            <strong className={metrics.netToday >= 0 ? 'text-success' : 'text-danger'}>
              {formatCurrency(metrics.netToday, cur)}
            </strong>
          </div>
        </div>

        <div className="kpi-card clickable" onClick={() => onNavigate('inventory')}>
          <div className="kpi-top">
            <span className="kpi-label">Low Stock Alerts</span>
            <span className="kpi-icon red">
              <AlertTriangle size={17} />
            </span>
          </div>
          <div className="kpi-value tabular">
            {metrics.lowStockItems.length}
            <span style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--text-muted)', marginLeft: 6 }}>
              / {state.products.length} items
            </span>
          </div>
          <div className="kpi-meta">
            {metrics.outOfStockCount > 0 ? (
              <span className="text-danger" style={{ fontWeight: 600 }}>
                {metrics.outOfStockCount} out of stock right now
              </span>
            ) : (
              'All items above zero stock'
            )}
          </div>
        </div>

        <div className="kpi-card clickable" onClick={() => onNavigate('customers')}>
          <div className="kpi-top">
            <span className="kpi-label">Customer Credit Due</span>
            <span className="kpi-icon gold">
              <Users size={17} />
            </span>
          </div>
          <div className="kpi-value tabular">{formatCurrency(metrics.totalCreditDue, cur)}</div>
          <div className="kpi-meta">
            {metrics.activeOrders.length} active custom order{metrics.activeOrders.length === 1 ? '' : 's'} pending
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-dash">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Last 7 Days Sales &amp; Profit</h3>
              <p className="card-subtitle">
                {activeDay.label}: <strong>{formatCurrency(activeDay.sales, cur)}</strong> sales ·{' '}
                <strong className="text-success">{formatCurrency(activeDay.profit, cur)}</strong> profit ({activeDay.bills} bills)
              </p>
            </div>
            <div className="row" style={{ gap: 14, fontSize: 12 }}>
              <span className="row" style={{ gap: 5 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: '#c45a0c' }} />
                Sales
              </span>
              <span className="row" style={{ gap: 5 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: '#1c7c4d' }} />
                Profit
              </span>
            </div>
          </div>
          <div className="card-pad">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: 10,
                alignItems: 'end',
                height: 196,
                paddingTop: 18,
              }}
            >
              {metrics.days.map((d) => {
                const salesH = Math.max(4, Math.round((d.sales / metrics.maxDayVal) * 140));
                const profitH = Math.max(4, Math.round((Math.max(0, d.profit) / metrics.maxDayVal) * 140));
                const isSelected = activeDay.key === d.key;
                return (
                  <div
                    key={d.key}
                    onMouseEnter={() => setHoveredDay(d.key)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 7,
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      className="tabular"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: isSelected ? 'var(--primary)' : 'var(--text-muted)',
                      }}
                    >
                      {d.sales > 0 ? formatCurrency(d.sales, cur) : '—'}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        gap: 4,
                        height: 142,
                        padding: '0 4px',
                        borderRadius: 8,
                        background: isSelected ? 'var(--primary-soft)' : 'transparent',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      <div
                        style={{
                          width: 15,
                          height: d.sales > 0 ? salesH : 3,
                          background: isSelected ? '#c45a0c' : '#d98344',
                          borderRadius: '5px 5px 2px 2px',
                          transition: 'height 0.25s ease',
                        }}
                      />
                      <div
                        style={{
                          width: 12,
                          height: d.profit > 0 ? profitH : 3,
                          background: isSelected ? '#1c7c4d' : '#58a880',
                          borderRadius: '5px 5px 2px 2px',
                          transition: 'height 0.25s ease',
                        }}
                      />
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: isSelected ? 700 : 500,
                        color: isSelected ? 'var(--text)' : 'var(--text-muted)',
                      }}
                    >
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Sales by Category</h3>
              <p className="card-subtitle">Revenue share across sweet &amp; store groups</p>
            </div>
          </div>
          <div className="card-pad stack-sm" style={{ gap: 13 }}>
            {metrics.categoryStats.length === 0 ? (
              <div className="empty-state">No sales recorded yet.</div>
            ) : (
              metrics.categoryStats.map((cat, idx) => {
                const pct = Math.round((cat.revenue / metrics.totalCatRev) * 100);
                const color = catColors[idx % catColors.length];
                return (
                  <div key={cat.name} className="stack-sm" style={{ gap: 5 }}>
                    <div className="row-between" style={{ fontSize: 13 }}>
                      <span style={{ fontWeight: 600 }}>{cat.name}</span>
                      <span className="tabular text-muted">
                        <strong style={{ color: 'var(--text)' }}>{formatCurrency(cat.revenue, cur)}</strong>{' '}
                        ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%`, background: color }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom Panels */}
      <div className="grid-dash">
        {/* Recent Bills */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Bills</h3>
              <p className="card-subtitle">Click any bill to preview or print receipt</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('sales')}>
              View All <ArrowRight size={14} />
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bill #</th>
                  <th>Customer</th>
                  <th>Mode</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {metrics.recentBills.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-muted" style={{ padding: 24 }}>
                      No bills yet. Create your first bill from Quick Bill / POS.
                    </td>
                  </tr>
                ) : (
                  metrics.recentBills.map((b) => (
                    <tr
                      key={b.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedBill(b)}
                    >
                      <td>
                        <div style={{ fontWeight: 700 }}>{b.billNumber}</div>
                        <div className="text-muted" style={{ fontSize: 11.5 }}>
                          {formatTime(b.date)}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{b.customerName}</div>
                        <div className="text-muted" style={{ fontSize: 11.5 }}>
                          {b.items.length} item{b.items.length === 1 ? '' : 's'}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${b.paymentMode === 'Credit' ? 'badge-amber' : 'badge-neutral'}`}>
                          {b.paymentMode}
                        </span>
                      </td>
                      <td className="text-right tabular" style={{ fontWeight: 700 }}>
                        {formatCurrency(b.total, cur)}
                      </td>
                      <td>
                        <span className={`badge ${b.status === 'completed' ? 'badge-green' : 'badge-red'}`}>
                          {b.status === 'completed' ? 'Paid' : 'Refunded'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Alerts & Upcoming Orders */}
        <div className="stack">
          <div className="card">
            <div className="card-header">
              <div className="row" style={{ gap: 8 }}>
                <AlertTriangle size={16} color="var(--danger)" />
                <h3 className="card-title">Low Stock Alerts</h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('inventory')}
              >
                Restock <ArrowRight size={13} />
              </button>
            </div>
            <div className="card-pad stack-sm">
              {metrics.lowStockItems.length === 0 ? (
                <div className="text-muted" style={{ fontSize: 13 }}>
                  Everything is nicely stocked!
                </div>
              ) : (
                metrics.lowStockItems.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="row-between"
                    style={{
                      padding: '8px 10px',
                      borderRadius: 9,
                      background: item.stock <= 0 ? 'var(--danger-soft)' : 'var(--warning-soft)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.name}</div>
                      <div className="text-muted" style={{ fontSize: 11.5 }}>
                        Min alert: {formatQty(item.lowStockThreshold, item.unit)}
                      </div>
                    </div>
                    <span className={`badge ${item.stock <= 0 ? 'badge-red' : 'badge-amber'} tabular`}>
                      {item.stock <= 0 ? 'Out of Stock' : formatQty(item.stock, item.unit)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="row" style={{ gap: 8 }}>
                <CalendarClock size={16} color="var(--info)" />
                <h3 className="card-title">Upcoming Orders</h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('orders')}
              >
                Open <ArrowRight size={13} />
              </button>
            </div>
            <div className="card-pad stack-sm">
              {metrics.activeOrders.length === 0 ? (
                <div className="text-muted" style={{ fontSize: 13 }}>
                  No pending pre-orders right now.
                </div>
              ) : (
                metrics.activeOrders.slice(0, 4).map((o) => (
                  <div
                    key={o.id}
                    className="row-between"
                    style={{
                      padding: '8px 10px',
                      borderRadius: 9,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                        {o.customerName}{' '}
                        <span className="text-muted" style={{ fontWeight: 500, fontSize: 12 }}>
                          ({o.orderNumber})
                        </span>
                      </div>
                      <div className="text-muted" style={{ fontSize: 11.5 }}>
                        Due {o.dueDate} at {o.dueTime} · Bal:{' '}
                        <strong>{formatCurrency(o.balanceDue, cur)}</strong>
                      </div>
                    </div>
                    <span
                      className={`badge ${
                        o.status === 'Ready'
                          ? 'badge-green'
                          : o.status === 'Preparing'
                            ? 'badge-blue'
                            : 'badge-amber'
                      }`}
                    >
                      {o.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {selectedBill && (
        <ReceiptModal
          bill={selectedBill}
          onClose={() => setSelectedBill(null)}
          allowRefund
        />
      )}
    </div>
  );
}
