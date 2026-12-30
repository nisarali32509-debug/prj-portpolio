import { Edit3, History, IndianRupee, Plus, Search, Trash2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal.tsx';
import { useShop } from '../context/ShopContext.tsx';
import type { Customer } from '../types.ts';
import { formatCurrency, formatFullDateTime } from '../utils/format.ts';

export function CustomersPage() {
  const { state, upsertCustomer, recordCustomerPayment, deleteCustomer } = useShop();
  const cur = state.settings.currency;

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'due'>('all');

  const [editing, setEditing] = useState<{
    id?: string;
    name: string;
    phone: string;
    address: string;
    note: string;
    creditBalance: string;
  } | null>(null);

  const [payingCust, setPayingCust] = useState<Customer | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<'Cash' | 'UPI' | 'Card'>('Cash');
  const [payNote, setPayNote] = useState('');

  const [historyCust, setHistoryCust] = useState<Customer | null>(null);

  const summary = useMemo(() => {
    const totalDue = state.customers.reduce((s, c) => s + c.creditBalance, 0);
    const dueCount = state.customers.filter((c) => c.creditBalance > 0).length;
    const totalSpent = state.customers.reduce((s, c) => s + c.totalSpent, 0);
    return { totalDue, dueCount, totalSpent };
  }, [state.customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.customers
      .filter((c) => {
        if (filter === 'due' && c.creditBalance <= 0) return false;
        if (q && !c.name.toLowerCase().includes(q) && !c.phone.includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.creditBalance - a.creditBalance);
  }, [filter, search, state.customers]);

  const handleSaveCustomer = () => {
    if (!editing || !editing.name.trim()) return;
    upsertCustomer({
      id: editing.id,
      name: editing.name.trim(),
      phone: editing.phone.trim(),
      address: editing.address.trim() || undefined,
      note: editing.note.trim() || undefined,
      creditBalance: editing.creditBalance !== '' ? Number(editing.creditBalance) || 0 : undefined,
    });
    setEditing(null);
  };

  const handleConfirmPayment = () => {
    if (!payingCust) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    recordCustomerPayment(payingCust.id, amt, payMode, payNote.trim());
    setPayingCust(null);
    setPayAmount('');
    setPayNote('');
  };

  return (
    <div className="stack-lg">
      <div className="grid-kpi">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Saved Customers</span>
            <span className="kpi-icon blue"><Users size={17} /></span>
          </div>
          <div className="kpi-value tabular">{state.customers.length}</div>
          <div className="kpi-meta">Regulars &amp; wholesale buyers</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Udhaar / Due</span>
            <span className="kpi-icon red"><IndianRupee size={17} /></span>
          </div>
          <div className="kpi-value tabular text-danger">{formatCurrency(summary.totalDue, cur)}</div>
          <div className="kpi-meta">From {summary.dueCount} customer{summary.dueCount === 1 ? '' : 's'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Repeat Business</span>
            <span className="kpi-icon green"><IndianRupee size={17} /></span>
          </div>
          <div className="kpi-value tabular">{formatCurrency(summary.totalSpent, cur)}</div>
          <div className="kpi-meta">Lifetime sales from saved customers</div>
        </div>
        <div className="kpi-card" style={{ justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() =>
              setEditing({ name: '', phone: '', address: '', note: '', creditBalance: '0' })
            }
          >
            <Plus size={18} /> Add Customer
          </button>
        </div>
      </div>

      <div className="card">
        <div
          className="card-header"
          style={{ flexWrap: 'wrap', gap: 10 }}
        >
          <div className="search-wrap" style={{ maxWidth: 340 }}>
            <Search size={16} />
            <input
              className="input"
              placeholder="Search name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({state.customers.length})
            </button>
            <button
              type="button"
              className={`chip ${filter === 'due' ? 'active' : ''}`}
              onClick={() => setFilter('due')}
            >
              Has Credit Due ({summary.dueCount})
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th className="text-right">Visits</th>
                <th className="text-right">Total Spent</th>
                <th className="text-right">Credit Due</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted" style={{ padding: 28 }}>
                    No customers match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{c.name}</div>
                      {(c.address || c.note) && (
                        <div className="text-muted" style={{ fontSize: 11.5 }}>
                          {c.address}
                          {c.address && c.note ? ' · ' : ''}
                          {c.note}
                        </div>
                      )}
                    </td>
                    <td className="tabular text-muted">{c.phone || '—'}</td>
                    <td className="text-right tabular">{c.visits}</td>
                    <td className="text-right tabular" style={{ fontWeight: 600 }}>
                      {formatCurrency(c.totalSpent, cur)}
                    </td>
                    <td className="text-right">
                      {c.creditBalance > 0 ? (
                        <span className="badge badge-red tabular">
                          {formatCurrency(c.creditBalance, cur)}
                        </span>
                      ) : (
                        <span className="badge badge-green">Clear</span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 5 }}>
                        {c.creditBalance > 0 && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => {
                              setPayingCust(c);
                              setPayAmount(String(c.creditBalance));
                              setPayMode('Cash');
                            }}
                          >
                            Receive Due
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Payment history"
                          onClick={() => setHistoryCust(c)}
                        >
                          <History size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Edit"
                          onClick={() =>
                            setEditing({
                              id: c.id,
                              name: c.name,
                              phone: c.phone,
                              address: c.address ?? '',
                              note: c.note ?? '',
                              creditBalance: String(c.creditBalance),
                            })
                          }
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Delete"
                          onClick={() => {
                            if (window.confirm(`Delete customer "${c.name}"?`)) deleteCustomer(c.id);
                          }}
                        >
                          <Trash2 size={15} color="var(--danger)" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {editing && (
        <Modal
          title={editing.id ? 'Edit Customer' : 'Add New Customer'}
          onClose={() => setEditing(null)}
          size="narrow"
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSaveCustomer}>
                Save Customer
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="field">
              <label>Customer Name *</label>
              <input
                className="input"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                autoFocus
              />
            </div>
            <div className="field">
              <label>Phone Number</label>
              <input
                className="input"
                value={editing.phone}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Address</label>
              <input
                className="input"
                value={editing.address}
                onChange={(e) => setEditing({ ...editing, address: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Opening / Current Credit Due ({cur})</label>
              <input
                type="number"
                min="0"
                className="input tabular"
                value={editing.creditBalance}
                onChange={(e) => setEditing({ ...editing, creditBalance: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Note</label>
              <input
                className="input"
                placeholder="e.g. Prefers less sugar, wholesale buyer"
                value={editing.note}
                onChange={(e) => setEditing({ ...editing, note: e.target.value })}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Receive Payment Modal */}
      {payingCust && (
        <Modal
          title="Receive Credit (Udhaar) Payment"
          subtitle={`${payingCust.name} · Current Due: ${formatCurrency(payingCust.creditBalance, cur)}`}
          onClose={() => setPayingCust(null)}
          size="narrow"
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setPayingCust(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-success" onClick={handleConfirmPayment}>
                Record Payment
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="field">
              <label>Amount Received ({cur})</label>
              <input
                type="number"
                min="1"
                max={payingCust.creditBalance}
                className="input tabular"
                style={{ fontSize: 18, fontWeight: 700 }}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                autoFocus
              />
            </div>
            <div className="field">
              <label>Payment Mode</label>
              <select
                className="select"
                value={payMode}
                onChange={(e) => setPayMode(e.target.value as 'Cash' | 'UPI' | 'Card')}
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
              </select>
            </div>
            <div className="field">
              <label>Note</label>
              <input
                className="input"
                placeholder="Optional reference note"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* History Modal */}
      {historyCust && (
        <Modal
          title={`Payment Ledger: ${historyCust.name}`}
          subtitle={`Current balance due: ${formatCurrency(historyCust.creditBalance, cur)}`}
          onClose={() => setHistoryCust(null)}
        >
          {historyCust.payments.length === 0 ? (
            <div className="empty-state">No credit payments recorded for this customer yet.</div>
          ) : (
            <div className="stack-sm">
              {historyCust.payments.map((p) => (
                <div
                  key={p.id}
                  className="row-between"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 9,
                    border: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{p.note}</div>
                    <div className="text-muted" style={{ fontSize: 12 }}>
                      {formatFullDateTime(p.date)} · {p.mode}
                    </div>
                  </div>
                  <strong className="tabular text-success">
                    +{formatCurrency(p.amount, cur)}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
