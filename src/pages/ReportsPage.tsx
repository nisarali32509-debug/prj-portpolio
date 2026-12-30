import { Award, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useShop } from '../context/ShopContext.tsx';
import { formatCurrency, formatDateKey, formatQty, isSameDay } from '../utils/format.ts';

type Range = 'today' | '7days' | 'all';

export function ReportsPage() {
  const { state } = useShop();
  const cur = state.settings.currency;
  const [range, setRange] = useState<Range>('7days');

  const data = useMemo(() => {
    const today = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(today.getDate() - 6);
    const weekKey = formatDateKey(weekAgo);

    const bills = state.bills.filter((b) => {
      if (b.status !== 'completed') return false;
      if (range === 'today') return isSameDay(b.date, today);
      if (range === '7days') return formatDateKey(b.date) >= weekKey;
      return true;
    });

    const expenses = state.expenses.filter((e) => {
      if (range === 'today') return isSameDay(e.date, today);
      if (range === '7days') return formatDateKey(e.date) >= weekKey;
      return true;
    });

    const revenue = bills.reduce((s, b) => s + b.total, 0);
    const cogs = bills.reduce((s, b) => s + b.totalCost, 0);
    const tax = bills.reduce((s, b) => s + b.taxAmount, 0);
    const discount = bills.reduce((s, b) => s + b.discountAmount, 0);
    const grossProfit = bills.reduce((s, b) => s + b.profit, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = grossProfit - totalExpenses;

    // Payment mode split
    const cash = bills.reduce((s, b) => s + b.cashPaid, 0);
    const upi = bills.reduce((s, b) => s + b.upiPaid, 0);
    const card = bills.reduce((s, b) => s + b.cardPaid, 0);
    const credit = bills.reduce((s, b) => s + b.creditAmount, 0);

    // Top products
    const prodMap = new Map<string, { name: string; unit: string; qty: number; rev: number; profit: number }>();
    for (const b of bills) {
      for (const i of b.items) {
        const curItem = prodMap.get(i.productId) ?? { name: i.name, unit: i.unit, qty: 0, rev: 0, profit: 0 };
        curItem.qty += i.quantity;
        curItem.rev += i.subtotal;
        curItem.profit += i.subtotal - i.costTotal;
        prodMap.set(i.productId, curItem);
      }
    }
    const topProducts = Array.from(prodMap.values()).sort((a, b) => b.rev - a.rev).slice(0, 8);

    // Expense breakdown
    const expMap = new Map<string, number>();
    for (const e of expenses) {
      expMap.set(e.category, (expMap.get(e.category) ?? 0) + e.amount);
    }
    const expBreakdown = Array.from(expMap.entries())
      .map(([cat, amount]) => ({ cat, amount }))
      .sort((a, b) => b.amount - a.amount);

    return {
      billCount: bills.length,
      revenue,
      cogs,
      tax,
      discount,
      grossProfit,
      totalExpenses,
      netProfit,
      cash,
      upi,
      card,
      credit,
      topProducts,
      expBreakdown,
    };
  }, [range, state.bills, state.expenses]);

  const grossMarginPct = data.revenue > 0 ? Math.round((data.grossProfit / data.revenue) * 100) : 0;

  return (
    <div className="stack-lg">
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div className="segmented">
          {(
            [
              ['today', 'Today'],
              ['7days', 'Last 7 Days'],
              ['all', 'All Time'],
            ] as [Range, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={range === k ? 'active' : ''}
              onClick={() => setRange(k)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-muted" style={{ fontSize: 13 }}>
          Based on {data.billCount} completed bill{data.billCount === 1 ? '' : 's'}
        </span>
      </div>

      {/* P&L KPIs */}
      <div className="grid-kpi">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Sales Revenue</span>
            <span className="kpi-icon orange"><TrendingUp size={17} /></span>
          </div>
          <div className="kpi-value tabular">{formatCurrency(data.revenue, cur)}</div>
          <div className="kpi-meta">Discounts given: {formatCurrency(data.discount, cur)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Gross Profit (Margin {grossMarginPct}%)</span>
            <span className="kpi-icon green"><Award size={17} /></span>
          </div>
          <div className="kpi-value tabular text-success">{formatCurrency(data.grossProfit, cur)}</div>
          <div className="kpi-meta">Item cost (COGS): {formatCurrency(data.cogs, cur)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Operating Expenses</span>
            <span className="kpi-icon red"><Wallet size={17} /></span>
          </div>
          <div className="kpi-value tabular text-danger">{formatCurrency(data.totalExpenses, cur)}</div>
          <div className="kpi-meta">Milk, dry fruits, gas, wages, etc.</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Estimated Net Profit</span>
            <span className={`kpi-icon ${data.netProfit >= 0 ? 'green' : 'red'}`}>
              {data.netProfit >= 0 ? <TrendingUp size={17} /> : <TrendingDown size={17} />}
            </span>
          </div>
          <div className={`kpi-value tabular ${data.netProfit >= 0 ? 'text-success' : 'text-danger'}`}>
            {formatCurrency(data.netProfit, cur)}
          </div>
          <div className="kpi-meta">Gross profit minus shop expenses</div>
        </div>
      </div>

      {/* Payment Breakdown + P&L Sheet */}
      <div className="grid-2">
        <div className="card card-pad stack">
          <h3 className="card-title">Profit &amp; Loss Summary</h3>
          <div className="stack-sm" style={{ fontSize: 14 }}>
            <div className="row-between">
              <span>Total Sales Revenue</span>
              <strong className="tabular">{formatCurrency(data.revenue, cur, true)}</strong>
            </div>
            <div className="row-between text-muted">
              <span>Less: GST / Tax Collected</span>
              <span className="tabular">-{formatCurrency(data.tax, cur, true)}</span>
            </div>
            <div className="row-between text-muted">
              <span>Less: Cost of Goods Sold</span>
              <span className="tabular">-{formatCurrency(data.cogs, cur, true)}</span>
            </div>
            <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 7 }}>
              <strong>Gross Profit</strong>
              <strong className="tabular text-success">{formatCurrency(data.grossProfit, cur, true)}</strong>
            </div>
            <div className="row-between text-muted">
              <span>Less: Daily Shop Expenses</span>
              <span className="tabular">-{formatCurrency(data.totalExpenses, cur, true)}</span>
            </div>
            <div
              className="row-between"
              style={{
                borderTop: '2px solid var(--text)',
                paddingTop: 9,
                fontSize: 17,
                fontWeight: 700,
              }}
            >
              <span>Net Profit / (Loss)</span>
              <span className={`tabular ${data.netProfit >= 0 ? 'text-success' : 'text-danger'}`}>
                {formatCurrency(data.netProfit, cur, true)}
              </span>
            </div>
          </div>
        </div>

        <div className="card card-pad stack">
          <h3 className="card-title">Collections by Payment Mode</h3>
          {[
            { label: 'Cash', val: data.cash, color: '#1c7c4d' },
            { label: 'UPI / QR', val: data.upi, color: '#1d5fb4' },
            { label: 'Card', val: data.card, color: '#c45a0c' },
            { label: 'Credit (Udhaar)', val: data.credit, color: '#b5660c' },
          ].map((m) => {
            const pct = data.revenue > 0 ? Math.round((m.val / data.revenue) * 100) : 0;
            return (
              <div key={m.label} className="stack-sm" style={{ gap: 5 }}>
                <div className="row-between" style={{ fontSize: 13.5 }}>
                  <span style={{ fontWeight: 600 }}>{m.label}</span>
                  <span className="tabular">
                    <strong>{formatCurrency(m.val, cur)}</strong>{' '}
                    <span className="text-muted">({pct}%)</span>
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%`, background: m.color }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Products + Expense Categories */}
      <div className="grid-dash">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Top Selling Sweets &amp; Items</h3>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Item</th>
                  <th className="text-right">Sold Qty</th>
                  <th className="text-right">Revenue</th>
                  <th className="text-right">Profit</th>
                </tr>
              </thead>
              <tbody>
                {data.topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-muted" style={{ padding: 24 }}>
                      No sales in selected period.
                    </td>
                  </tr>
                ) : (
                  data.topProducts.map((p, idx) => (
                    <tr key={p.name}>
                      <td style={{ fontWeight: 700, color: 'var(--text-muted)' }}>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td className="text-right tabular">
                        {formatQty(p.qty, p.unit as Parameters<typeof formatQty>[1])}
                      </td>
                      <td className="text-right tabular" style={{ fontWeight: 700 }}>
                        {formatCurrency(p.rev, cur)}
                      </td>
                      <td className="text-right tabular text-success" style={{ fontWeight: 600 }}>
                        {formatCurrency(p.profit, cur)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card card-pad stack">
          <h3 className="card-title">Expenses Breakdown</h3>
          {data.expBreakdown.length === 0 ? (
            <div className="empty-state">No expenses in selected period.</div>
          ) : (
            data.expBreakdown.map((e) => {
              const pct = data.totalExpenses > 0 ? Math.round((e.amount / data.totalExpenses) * 100) : 0;
              return (
                <div key={e.cat} className="stack-sm" style={{ gap: 5 }}>
                  <div className="row-between" style={{ fontSize: 13 }}>
                    <span style={{ fontWeight: 600 }}>{e.cat}</span>
                    <span className="tabular">
                      <strong>{formatCurrency(e.amount, cur)}</strong>{' '}
                      <span className="text-muted">({pct}%)</span>
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: '#b93333' }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
