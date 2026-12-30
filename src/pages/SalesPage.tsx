import { Download, Printer, ReceiptText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ReceiptModal } from '../components/ReceiptModal.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { PAYMENT_MODES, type SaleBill } from '../types.ts';
import {
  exportToCsv,
  formatCurrency,
  formatDateKey,
  formatFullDateTime,
  isSameDay,
} from '../utils/format.ts';

type DateRange = 'today' | 'yesterday' | '7days' | 'all';

export function SalesPage() {
  const { state } = useShop();
  const cur = state.settings.currency;

  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState<DateRange>('7days');
  const [modeFilter, setModeFilter] = useState<string>('All');
  const [selectedBill, setSelectedBill] = useState<SaleBill | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const today = new Date();
    const yest = new Date();
    yest.setDate(today.getDate() - 1);
    const weekAgo = new Date();
    weekAgo.setDate(today.getDate() - 6);
    const weekAgoKey = formatDateKey(weekAgo);

    return state.bills.filter((b) => {
      if (dateRange === 'today' && !isSameDay(b.date, today)) return false;
      if (dateRange === 'yesterday' && !isSameDay(b.date, yest)) return false;
      if (dateRange === '7days' && formatDateKey(b.date) < weekAgoKey) return false;
      if (modeFilter !== 'All' && b.paymentMode !== modeFilter) return false;
      if (q) {
        const hit =
          b.billNumber.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          b.items.some((i) => i.name.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [dateRange, modeFilter, search, state.bills]);

  const stats = useMemo(() => {
    const active = filtered.filter((b) => b.status === 'completed');
    const revenue = active.reduce((s, b) => s + b.total, 0);
    const profit = active.reduce((s, b) => s + b.profit, 0);
    const cash = active.reduce((s, b) => s + b.cashPaid, 0);
    const upi = active.reduce((s, b) => s + b.upiPaid, 0);
    const card = active.reduce((s, b) => s + b.cardPaid, 0);
    const credit = active.reduce((s, b) => s + b.creditAmount, 0);
    const avg = active.length > 0 ? revenue / active.length : 0;
    return { count: active.length, revenue, profit, cash, upi, card, credit, avg };
  }, [filtered]);

  const handleExport = () => {
    exportToCsv(
      `sales-bills-${formatDateKey(new Date())}.csv`,
      ['Bill No', 'Date', 'Customer', 'Items', 'Subtotal', 'Discount', 'Tax', 'Total', 'Profit', 'Payment Mode', 'Status'],
      filtered.map((b) => [
        b.billNumber,
        formatFullDateTime(b.date),
        b.customerName,
        b.items.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join('; '),
        b.subtotal,
        b.discountAmount,
        b.taxAmount,
        b.total,
        b.profit,
        b.paymentMode,
        b.status,
      ]),
    );
  };

  return (
    <div className="stack-lg">
      {/* Summary KPIs */}
      <div className="grid-kpi">
        <div className="kpi-card">
          <span className="kpi-label">Total Sales ({stats.count} bills)</span>
          <div className="kpi-value tabular">{formatCurrency(stats.revenue, cur)}</div>
          <div className="kpi-meta">Avg bill: {formatCurrency(stats.avg, cur)}</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Gross Profit</span>
          <div className="kpi-value tabular text-success">{formatCurrency(stats.profit, cur)}</div>
          <div className="kpi-meta">
            Margin: {stats.revenue > 0 ? Math.round((stats.profit / stats.revenue) * 100) : 0}%
          </div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Cash + UPI Collected</span>
          <div className="kpi-value tabular">{formatCurrency(stats.cash + stats.upi, cur)}</div>
          <div className="kpi-meta">
            Cash: {formatCurrency(stats.cash, cur)} · UPI: {formatCurrency(stats.upi, cur)}
          </div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Card &amp; Credit Bills</span>
          <div className="kpi-value tabular">{formatCurrency(stats.card + stats.credit, cur)}</div>
          <div className="kpi-meta">
            Card: {formatCurrency(stats.card, cur)} · Udhaar: {formatCurrency(stats.credit, cur)}
          </div>
        </div>
      </div>

      {/* Filters + Table */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="segmented">
            {(
              [
                ['today', 'Today'],
                ['yesterday', 'Yesterday'],
                ['7days', 'Last 7 Days'],
                ['all', 'All Time'],
              ] as [DateRange, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={dateRange === k ? 'active' : ''}
                onClick={() => setDateRange(k)}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
            <Download size={14} /> Export CSV
          </button>
        </div>

        <div
          className="card-pad row"
          style={{ flexWrap: 'wrap', borderBottom: '1px solid var(--border)', gap: 10 }}
        >
          <div className="search-wrap">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search bill #, customer, or sweet name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="chip-row">
            {['All', ...PAYMENT_MODES].map((m) => (
              <button
                key={m}
                type="button"
                className={`chip ${modeFilter === m ? 'active' : ''}`}
                onClick={() => setModeFilter(m)}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Bill #</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Payment</th>
                <th className="text-right">Total</th>
                <th className="text-right">Profit</th>
                <th>Status</th>
                <th className="text-right">Receipt</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted" style={{ padding: 32 }}>
                    <ReceiptText size={26} style={{ margin: '0 auto 6px', display: 'block' }} />
                    No sales bills match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 700 }}>{b.billNumber}</td>
                    <td className="text-muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                      {formatFullDateTime(b.date)}
                    </td>
                    <td>{b.customerName}</td>
                    <td style={{ maxWidth: 260 }}>
                      <div style={{ fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {b.items.map((i) => i.name).join(', ')}
                      </div>
                      <div className="text-muted" style={{ fontSize: 11 }}>
                        {b.items.length} line{b.items.length === 1 ? '' : 's'}
                        {b.discountAmount > 0 ? ` · Disc: ${formatCurrency(b.discountAmount, cur)}` : ''}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          b.paymentMode === 'Credit'
                            ? 'badge-amber'
                            : b.paymentMode === 'UPI'
                              ? 'badge-blue'
                              : 'badge-neutral'
                        }`}
                      >
                        {b.paymentMode}
                      </span>
                    </td>
                    <td className="text-right tabular" style={{ fontWeight: 700 }}>
                      {formatCurrency(b.total, cur)}
                    </td>
                    <td className="text-right tabular text-success" style={{ fontWeight: 600 }}>
                      {b.status === 'completed' ? formatCurrency(b.profit, cur) : '—'}
                    </td>
                    <td>
                      <span className={`badge ${b.status === 'completed' ? 'badge-green' : 'badge-red'}`}>
                        {b.status === 'completed' ? 'Paid' : 'Refunded'}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedBill(b)}
                      >
                        <Printer size={13} /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
