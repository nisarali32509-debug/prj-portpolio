import { CalendarClock, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal.tsx';
import { useShop } from '../context/ShopContext.tsx';
import {
  ORDER_STATUSES,
  UNIT_TYPES,
  type CustomOrder,
  type CustomOrderItem,
  type OrderStatus,
  type UnitType,
} from '../types.ts';
import { formatCurrency, formatDateKey, formatQty, roundMoney } from '../utils/format.ts';

export function OrdersPage() {
  const { state, addOrder, updateOrderStatus, settleOrder, deleteOrder } = useShop();
  const cur = state.settings.currency;

  const [statusFilter, setStatusFilter] = useState<'active' | 'all' | OrderStatus>('active');
  const [showCreate, setShowCreate] = useState(false);
  const [settling, setSettling] = useState<CustomOrder | null>(null);
  const [settleMode, setSettleMode] = useState<'Cash' | 'UPI' | 'Card'>('Cash');
  const [settleDeductStock, setSettleDeductStock] = useState(true);

  // New Order Form State
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return formatDateKey(d);
  });
  const [dueTime, setDueTime] = useState('17:00');
  const [advancePaid, setAdvancePaid] = useState('0');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Card'>('UPI');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<CustomOrderItem[]>([
    { name: '', quantity: 1, unit: 'kg', unitPrice: 0 },
  ]);

  const orderTotal = useMemo(
    () => roundMoney(items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0)),
    [items],
  );

  const filtered = useMemo(() => {
    return state.orders
      .filter((o) => {
        if (statusFilter === 'active') return o.status !== 'Delivered' && o.status !== 'Cancelled';
        if (statusFilter === 'all') return true;
        return o.status === statusFilter;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [state.orders, statusFilter]);

  const summary = useMemo(() => {
    const active = state.orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled');
    const dueTotal = active.reduce((s, o) => s + o.balanceDue, 0);
    const readyCount = active.filter((o) => o.status === 'Ready').length;
    const todayCount = active.filter((o) => o.dueDate === formatDateKey(new Date())).length;
    return { activeCount: active.length, dueTotal, readyCount, todayCount };
  }, [state.orders]);

  const handleSelectCustomer = (id: string) => {
    setCustomerId(id);
    const c = state.customers.find((x) => x.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerPhone(c.phone);
    }
  };

  const handlePickProduct = (idx: number, prodId: string) => {
    const p = state.products.find((x) => x.id === prodId);
    if (!p) return;
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? { ...item, productId: p.id, name: p.name, unit: p.unit, unitPrice: p.price }
          : item,
      ),
    );
  };

  const handleCreateOrder = () => {
    const validItems = items.filter((i) => i.name.trim() && i.quantity > 0 && i.unitPrice > 0);
    if (!customerName.trim() || validItems.length === 0) return;
    addOrder({
      customerId: customerId || null,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      dueDate,
      dueTime,
      items: validItems,
      totalAmount: orderTotal,
      advancePaid: Math.min(orderTotal, Number(advancePaid) || 0),
      status: 'Pending',
      paymentMode,
      note: note.trim() || undefined,
    });
    setShowCreate(false);
    setCustomerId('');
    setCustomerName('');
    setCustomerPhone('');
    setAdvancePaid('0');
    setNote('');
    setItems([{ name: '', quantity: 1, unit: 'kg', unitPrice: 0 }]);
  };

  const statusBadge = (s: OrderStatus) => {
    if (s === 'Delivered' || s === 'Ready') return 'badge-green';
    if (s === 'Preparing') return 'badge-blue';
    if (s === 'Cancelled') return 'badge-red';
    return 'badge-amber';
  };

  return (
    <div className="stack-lg">
      <div className="grid-kpi">
        <div className="kpi-card">
          <span className="kpi-label">Active Orders</span>
          <div className="kpi-value tabular">{summary.activeCount}</div>
          <div className="kpi-meta">{summary.todayCount} due today</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Ready for Pickup</span>
          <div className="kpi-value tabular text-success">{summary.readyCount}</div>
          <div className="kpi-meta">Packed &amp; waiting</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Pending Balance Due</span>
          <div className="kpi-value tabular text-primary">{formatCurrency(summary.dueTotal, cur)}</div>
          <div className="kpi-meta">To be collected on delivery</div>
        </div>
        <div className="kpi-card" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary btn-lg" onClick={() => setShowCreate(true)}>
            <Plus size={18} /> New Custom Order
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${statusFilter === 'active' ? 'active' : ''}`}
              onClick={() => setStatusFilter('active')}
            >
              Active ({summary.activeCount})
            </button>
            <button
              type="button"
              className={`chip ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All ({state.orders.length})
            </button>
            {ORDER_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                className={`chip ${statusFilter === s ? 'active' : ''}`}
                onClick={() => setStatusFilter(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="card-pad">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <CalendarClock size={28} />
              <div>No orders in this filter.</div>
            </div>
          ) : (
            <div className="grid-2">
              {filtered.map((o) => {
                const isToday = o.dueDate === formatDateKey(new Date());
                return (
                  <div
                    key={o.id}
                    className="card card-pad stack-sm"
                    style={{
                      gap: 10,
                      borderColor: isToday && o.status !== 'Delivered' ? 'var(--primary-soft-border)' : undefined,
                      background: isToday && o.status !== 'Delivered' ? '#fffcf7' : undefined,
                    }}
                  >
                    <div className="row-between">
                      <div>
                        <div className="row" style={{ gap: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: 15 }}>{o.customerName}</span>
                          <span className="text-muted" style={{ fontSize: 12 }}>
                            {o.orderNumber}
                          </span>
                        </div>
                        <div className="text-muted" style={{ fontSize: 12 }}>
                          {o.customerPhone || 'No phone'} · Due{' '}
                          <strong style={{ color: isToday ? 'var(--primary)' : 'var(--text)' }}>
                            {isToday ? 'TODAY' : o.dueDate} at {o.dueTime}
                          </strong>
                        </div>
                      </div>
                      <span className={`badge ${statusBadge(o.status)}`}>{o.status}</span>
                    </div>

                    <div
                      style={{
                        background: 'var(--surface-alt)',
                        borderRadius: 9,
                        padding: '8px 11px',
                        fontSize: 13,
                      }}
                      className="stack-sm"
                    >
                      {o.items.map((item, idx) => (
                        <div key={idx} className="row-between">
                          <span>
                            {item.name} × <strong>{formatQty(item.quantity, item.unit)}</strong>
                          </span>
                          <span className="tabular">
                            {formatCurrency(item.quantity * item.unitPrice, cur)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {o.note && (
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        <strong>Note:</strong> {o.note}
                      </div>
                    )}

                    <div className="row-between" style={{ fontSize: 13 }}>
                      <span>
                        Total: <strong className="tabular">{formatCurrency(o.totalAmount, cur)}</strong>
                      </span>
                      <span className="text-success">
                        Adv: <strong className="tabular">{formatCurrency(o.advancePaid, cur)}</strong>
                      </span>
                      <span className={o.balanceDue > 0 ? 'text-danger' : 'text-success'}>
                        Bal: <strong className="tabular">{formatCurrency(o.balanceDue, cur)}</strong>
                      </span>
                    </div>

                    <div className="row-between" style={{ paddingTop: 4, flexWrap: 'wrap', gap: 6 }}>
                      <select
                        className="select"
                        style={{ width: 'auto', padding: '5px 10px', fontSize: 12.5 }}
                        value={o.status}
                        disabled={o.status === 'Delivered'}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                      >
                        {ORDER_STATUSES.filter((s) => s !== 'Delivered').map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                        {o.status === 'Delivered' && <option value="Delivered">Delivered</option>}
                      </select>

                      <div className="row" style={{ gap: 6 }}>
                        {o.status !== 'Delivered' && o.status !== 'Cancelled' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => {
                              setSettling(o);
                              setSettleMode(o.paymentMode);
                              setSettleDeductStock(true);
                            }}
                          >
                            <CheckCircle2 size={14} /> Deliver &amp; Settle
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => {
                            if (window.confirm(`Delete order ${o.orderNumber}?`)) deleteOrder(o.id);
                          }}
                        >
                          <Trash2 size={15} color="var(--danger)" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Order Modal */}
      {showCreate && (
        <Modal
          title="Book Custom / Advance Order"
          subtitle="Track bulk sweets, gift boxes, wedding trays or custom cakes"
          onClose={() => setShowCreate(false)}
          size="wide"
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleCreateOrder}>
                Create Order ({formatCurrency(orderTotal, cur)})
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="form-grid-3">
              <div className="field">
                <label>Existing Customer (optional)</label>
                <select
                  className="select"
                  value={customerId}
                  onChange={(e) => handleSelectCustomer(e.target.value)}
                >
                  <option value="">-- New / Walk-in --</option>
                  {state.customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Customer Name *</label>
                <input
                  className="input"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name"
                />
              </div>
              <div className="field">
                <label>Phone</label>
                <input
                  className="input"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Mobile number"
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label>Pickup / Delivery Date</label>
                <input
                  type="date"
                  className="input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Pickup Time</label>
                <input
                  type="time"
                  className="input"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                />
              </div>
            </div>

            <div className="stack-sm">
              <div className="row-between">
                <label style={{ fontSize: 12.5, fontWeight: 700 }}>Order Items *</label>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() =>
                    setItems((prev) => [...prev, { name: '', quantity: 1, unit: 'kg', unitPrice: 0 }])
                  }
                >
                  <Plus size={13} /> Add Line
                </button>
              </div>
              {items.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.4fr 1.2fr 0.7fr 0.7fr 0.8fr auto',
                    gap: 6,
                    alignItems: 'center',
                  }}
                >
                  <select
                    className="select"
                    style={{ fontSize: 12.5, padding: '7px 8px' }}
                    value={item.productId ?? ''}
                    onChange={(e) => handlePickProduct(idx, e.target.value)}
                  >
                    <option value="">Custom item...</option>
                    {state.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatCurrency(p.price, cur)})
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    style={{ fontSize: 12.5, padding: '7px 8px' }}
                    placeholder="Item name"
                    value={item.name}
                    onChange={(e) =>
                      setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                    }
                  />
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    className="input tabular"
                    style={{ fontSize: 12.5, padding: '7px 8px' }}
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) || 0 } : x)),
                      )
                    }
                  />
                  <select
                    className="select"
                    style={{ fontSize: 12.5, padding: '7px 6px' }}
                    value={item.unit}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, unit: e.target.value as UnitType } : x)),
                      )
                    }
                  >
                    {UNIT_TYPES.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    className="input tabular"
                    style={{ fontSize: 12.5, padding: '7px 8px' }}
                    placeholder={`Rate`}
                    value={item.unitPrice || ''}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, unitPrice: Number(e.target.value) || 0 } : x)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    disabled={items.length === 1}
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 size={14} color="var(--danger)" />
                  </button>
                </div>
              ))}
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label>Advance Paid ({cur})</label>
                <input
                  type="number"
                  min="0"
                  className="input tabular"
                  value={advancePaid}
                  onChange={(e) => setAdvancePaid(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Payment Mode</label>
                <select
                  className="select"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as 'Cash' | 'UPI' | 'Card')}
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div className="field">
                <label>Balance Due</label>
                <div
                  className="input tabular"
                  style={{ background: 'var(--surface-alt)', fontWeight: 700, color: 'var(--danger)' }}
                >
                  {formatCurrency(Math.max(0, orderTotal - (Number(advancePaid) || 0)), cur)}
                </div>
              </div>
            </div>

            <div className="field">
              <label>Special Instructions</label>
              <textarea
                className="textarea"
                placeholder="Message on cake, box ribbon color, sugar preference..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Settle / Deliver Order Modal */}
      {settling && (
        <Modal
          title={`Deliver & Settle ${settling.orderNumber}`}
          subtitle={`Customer: ${settling.customerName}`}
          onClose={() => setSettling(null)}
          size="narrow"
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setSettling(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-success"
                onClick={() => {
                  settleOrder(settling.id, settleMode, settleDeductStock);
                  setSettling(null);
                }}
              >
                Confirm Delivered &amp; Create Bill
              </button>
            </>
          }
        >
          <div className="stack">
            <div style={{ background: 'var(--surface-alt)', borderRadius: 10, padding: '12px 14px' }}>
              <div className="row-between">
                <span>Total Order Value</span>
                <strong className="tabular">{formatCurrency(settling.totalAmount, cur)}</strong>
              </div>
              <div className="row-between" style={{ marginTop: 4 }}>
                <span>Advance Already Paid</span>
                <strong className="tabular text-success">{formatCurrency(settling.advancePaid, cur)}</strong>
              </div>
              <div className="row-between" style={{ marginTop: 6, fontSize: 16 }}>
                <strong>Collect Now</strong>
                <strong className="tabular text-primary">{formatCurrency(settling.balanceDue, cur)}</strong>
              </div>
            </div>
            <div className="field">
              <label>Payment Mode for Final Settlement</label>
              <select
                className="select"
                value={settleMode}
                onChange={(e) => setSettleMode(e.target.value as 'Cash' | 'UPI' | 'Card')}
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
              </select>
            </div>
            <label className="row" style={{ gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settleDeductStock}
                onChange={(e) => setSettleDeductStock(e.target.checked)}
              />
              Deduct matching catalog items from shop inventory
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
}
