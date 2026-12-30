import { AlertTriangle, Minus, Plus, Trash2, Wallet, Wheat } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal.tsx';
import { useShop } from '../context/ShopContext.tsx';
import {
  EXPENSE_CATEGORIES,
  UNIT_TYPES,
  type ExpenseCategory,
  type RawMaterial,
  type UnitType,
} from '../types.ts';
import { formatCurrency, formatFullDateTime, formatQty, isSameDay } from '../utils/format.ts';

export function ExpensesPage() {
  const {
    state,
    addExpense,
    deleteExpense,
    upsertRawMaterial,
    adjustRawMaterial,
    deleteRawMaterial,
  } = useShop();
  const cur = state.settings.currency;

  const [tab, setTab] = useState<'expenses' | 'materials'>('expenses');
  const [catFilter, setCatFilter] = useState<string>('All');

  // Add Expense Form
  const [showAddExp, setShowAddExp] = useState(false);
  const [expCat, setExpCat] = useState<ExpenseCategory>('Raw Materials');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expMode, setExpMode] = useState<'Cash' | 'UPI' | 'Card' | 'Bank'>('Cash');

  // Add Raw Material Modal
  const [showAddMat, setShowAddMat] = useState(false);
  const [matName, setMatName] = useState('');
  const [matUnit, setMatUnit] = useState<UnitType>('kg');
  const [matStock, setMatStock] = useState('10');
  const [matMin, setMatMin] = useState('5');
  const [matCost, setMatCost] = useState('');
  const [matSupplier, setMatSupplier] = useState('');

  // Quick Adjust Raw Material Modal
  const [adjMat, setAdjMat] = useState<RawMaterial | null>(null);
  const [adjKind, setAdjKind] = useState<'in' | 'out'>('in');
  const [adjQty, setAdjQty] = useState('5');
  const [adjLogExp, setAdjLogExp] = useState(true);

  const summary = useMemo(() => {
    const today = new Date();
    const todayTotal = state.expenses
      .filter((e) => isSameDay(e.date, today))
      .reduce((s, e) => s + e.amount, 0);
    const totalAll = state.expenses.reduce((s, e) => s + e.amount, 0);
    const lowRaw = state.rawMaterials.filter((r) => r.stock <= r.lowStockThreshold).length;
    const rawValue = state.rawMaterials.reduce((s, r) => s + r.stock * r.unitCost, 0);
    return { todayTotal, totalAll, lowRaw, rawValue };
  }, [state.expenses, state.rawMaterials]);

  const filteredExpenses = useMemo(() => {
    return state.expenses.filter((e) => catFilter === 'All' || e.category === catFilter);
  }, [catFilter, state.expenses]);

  const handleSaveExpense = () => {
    const amt = Number(expAmount);
    if (!expDesc.trim() || !Number.isFinite(amt) || amt <= 0) return;
    addExpense({
      date: new Date().toISOString(),
      category: expCat,
      description: expDesc.trim(),
      amount: amt,
      paymentMode: expMode,
    });
    setExpDesc('');
    setExpAmount('');
    setShowAddExp(false);
  };

  const handleSaveMaterial = () => {
    if (!matName.trim()) return;
    upsertRawMaterial({
      name: matName.trim(),
      unit: matUnit,
      stock: Number(matStock) || 0,
      lowStockThreshold: Number(matMin) || 0,
      unitCost: Number(matCost) || 0,
      supplier: matSupplier.trim() || 'Local Supplier',
    });
    setMatName('');
    setMatCost('');
    setMatSupplier('');
    setShowAddMat(false);
  };

  const handleConfirmMatAdj = () => {
    if (!adjMat) return;
    const qty = Number(adjQty);
    if (!Number.isFinite(qty) || qty <= 0) return;
    const delta = adjKind === 'in' ? qty : -qty;
    const exp = adjKind === 'in' && adjLogExp ? qty * adjMat.unitCost : undefined;
    adjustRawMaterial(adjMat.id, delta, exp);
    setAdjMat(null);
  };

  return (
    <div className="stack-lg">
      <div className="grid-kpi">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Today’s Expenses</span>
            <span className="kpi-icon red"><Wallet size={17} /></span>
          </div>
          <div className="kpi-value tabular text-danger">{formatCurrency(summary.todayTotal, cur)}</div>
          <div className="kpi-meta">Daily purchases &amp; shop bills</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Logged Expenses</span>
            <span className="kpi-icon orange"><Wallet size={17} /></span>
          </div>
          <div className="kpi-value tabular">{formatCurrency(summary.totalAll, cur)}</div>
          <div className="kpi-meta">{state.expenses.length} entries recorded</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Kitchen Store Value</span>
            <span className="kpi-icon gold"><Wheat size={17} /></span>
          </div>
          <div className="kpi-value tabular">{formatCurrency(summary.rawValue, cur)}</div>
          <div className="kpi-meta">{state.rawMaterials.length} raw ingredients tracked</div>
        </div>
        <div className="kpi-card clickable" onClick={() => setTab('materials')}>
          <div className="kpi-top">
            <span className="kpi-label">Low Ingredients</span>
            <span className="kpi-icon red"><AlertTriangle size={17} /></span>
          </div>
          <div className="kpi-value tabular">{summary.lowRaw}</div>
          <div className="kpi-meta">Need supplier reorder soon</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="segmented">
            <button
              type="button"
              className={tab === 'expenses' ? 'active' : ''}
              onClick={() => setTab('expenses')}
            >
              Daily Expenses ({state.expenses.length})
            </button>
            <button
              type="button"
              className={tab === 'materials' ? 'active' : ''}
              onClick={() => setTab('materials')}
            >
              Raw Materials / Store ({state.rawMaterials.length})
            </button>
          </div>
          {tab === 'expenses' ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddExp(true)}>
              <Plus size={15} /> Add Expense
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddMat(true)}>
              <Plus size={15} /> Add Ingredient
            </button>
          )}
        </div>

        {tab === 'expenses' ? (
          <>
            <div className="card-pad chip-row" style={{ borderBottom: '1px solid var(--border)' }}>
              <button
                type="button"
                className={`chip ${catFilter === 'All' ? 'active' : ''}`}
                onClick={() => setCatFilter('All')}
              >
                All
              </button>
              {EXPENSE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`chip ${catFilter === c ? 'active' : ''}`}
                  onClick={() => setCatFilter(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Mode</th>
                    <th className="text-right">Amount</th>
                    <th className="text-right">Delete</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-muted" style={{ padding: 28 }}>
                        No expenses found in this category.
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((e) => (
                      <tr key={e.id}>
                        <td className="text-muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                          {formatFullDateTime(e.date)}
                        </td>
                        <td>
                          <span className="badge badge-neutral">{e.category}</span>
                        </td>
                        <td style={{ fontWeight: 500 }}>{e.description}</td>
                        <td>
                          <span className="badge badge-blue">{e.paymentMode}</span>
                        </td>
                        <td className="text-right tabular text-danger" style={{ fontWeight: 700 }}>
                          {formatCurrency(e.amount, cur)}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => {
                              if (window.confirm('Delete this expense entry?')) deleteExpense(e.id);
                            }}
                          >
                            <Trash2 size={14} color="var(--danger)" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ingredient / Material</th>
                  <th>Supplier</th>
                  <th className="text-right">Unit Cost</th>
                  <th className="text-right">Stock</th>
                  <th className="text-right">Value</th>
                  <th className="text-right">Quick Update</th>
                </tr>
              </thead>
              <tbody>
                {state.rawMaterials.map((rm) => {
                  const isLow = rm.stock <= rm.lowStockThreshold;
                  return (
                    <tr key={rm.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{rm.name}</div>
                        <div className="text-muted" style={{ fontSize: 11.5 }}>
                          Reorder at: {formatQty(rm.lowStockThreshold, rm.unit)}
                        </div>
                      </td>
                      <td className="text-muted">{rm.supplier}</td>
                      <td className="text-right tabular">
                        {formatCurrency(rm.unitCost, cur)}/{rm.unit}
                      </td>
                      <td className="text-right">
                        <span className={`badge ${isLow ? 'badge-red' : 'badge-green'} tabular`}>
                          {formatQty(rm.stock, rm.unit)}
                        </span>
                      </td>
                      <td className="text-right tabular" style={{ fontWeight: 600 }}>
                        {formatCurrency(rm.stock * rm.unitCost, cur)}
                      </td>
                      <td className="text-right">
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 5 }}>
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() => {
                              setAdjMat(rm);
                              setAdjKind('in');
                              setAdjQty('5');
                              setAdjLogExp(true);
                            }}
                          >
                            <Plus size={13} /> Buy
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setAdjMat(rm);
                              setAdjKind('out');
                              setAdjQty('1');
                              setAdjLogExp(false);
                            }}
                          >
                            <Minus size={13} /> Use
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => {
                              if (window.confirm(`Remove ${rm.name}?`)) deleteRawMaterial(rm.id);
                            }}
                          >
                            <Trash2 size={14} color="var(--danger)" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      {showAddExp && (
        <Modal
          title="Record Shop Expense"
          onClose={() => setShowAddExp(false)}
          size="narrow"
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddExp(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSaveExpense}>
                Save Expense
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="field">
              <label>Category</label>
              <select
                className="select"
                value={expCat}
                onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Description *</label>
              <input
                className="input"
                placeholder="e.g. Morning milk delivery, LPG cylinder"
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                autoFocus
              />
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label>Amount ({cur}) *</label>
                <input
                  type="number"
                  min="1"
                  className="input tabular"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Payment Mode</label>
                <select
                  className="select"
                  value={expMode}
                  onChange={(e) => setExpMode(e.target.value as typeof expMode)}
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Bank">Bank Transfer</option>
                </select>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Add Raw Material Modal */}
      {showAddMat && (
        <Modal
          title="Add Raw Material / Packaging"
          onClose={() => setShowAddMat(false)}
          size="narrow"
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddMat(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSaveMaterial}>
                Add Ingredient
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="field">
              <label>Name *</label>
              <input
                className="input"
                placeholder="e.g. Cardamom (Elaichi)"
                value={matName}
                onChange={(e) => setMatName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label>Unit</label>
                <select
                  className="select"
                  value={matUnit}
                  onChange={(e) => setMatUnit(e.target.value as UnitType)}
                >
                  {UNIT_TYPES.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Unit Cost ({cur}/{matUnit})</label>
                <input
                  type="number"
                  className="input tabular"
                  value={matCost}
                  onChange={(e) => setMatCost(e.target.value)}
                />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label>Opening Stock</label>
                <input
                  type="number"
                  step="0.1"
                  className="input tabular"
                  value={matStock}
                  onChange={(e) => setMatStock(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Low Stock Alert At</label>
                <input
                  type="number"
                  step="0.1"
                  className="input tabular"
                  value={matMin}
                  onChange={(e) => setMatMin(e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label>Supplier Name</label>
              <input
                className="input"
                placeholder="e.g. Laxmi Traders"
                value={matSupplier}
                onChange={(e) => setMatSupplier(e.target.value)}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Adjust Raw Material Modal */}
      {adjMat && (
        <Modal
          title={`${adjKind === 'in' ? 'Purchase / Restock' : 'Record Usage'}: ${adjMat.name}`}
          subtitle={`Current stock: ${formatQty(adjMat.stock, adjMat.unit)}`}
          onClose={() => setAdjMat(null)}
          size="narrow"
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setAdjMat(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmMatAdj}>
                Update Stock
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="field">
              <label>Quantity ({adjMat.unit})</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                className="input tabular"
                style={{ fontSize: 18, fontWeight: 700 }}
                value={adjQty}
                onChange={(e) => setAdjQty(e.target.value)}
                autoFocus
              />
            </div>
            {adjKind === 'in' && (
              <label className="row" style={{ gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={adjLogExp}
                  onChange={(e) => setAdjLogExp(e.target.checked)}
                />
                Also log expense ({formatCurrency((Number(adjQty) || 0) * adjMat.unitCost, cur)})
              </label>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
