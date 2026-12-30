import {
  AlertTriangle,
  ArrowDownUp,
  Edit3,
  History,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal.tsx';
import { useShop } from '../context/ShopContext.tsx';
import {
  PRODUCT_CATEGORIES,
  UNIT_TYPES,
  type Product,
  type ProductCategory,
  type UnitType,
} from '../types.ts';
import {
  formatCurrency,
  formatFullDateTime,
  formatQty,
  roundMoney,
} from '../utils/format.ts';

const GLYPH_OPTIONS = ['◆', '●', '◎', '○', '■', '◉', '▣', '◌', '◍', '▤', '▲', '□', '◇', '⊞', '◒', '▯'];

interface ProductFormState {
  id?: string;
  sku: string;
  name: string;
  category: ProductCategory;
  unit: UnitType;
  price: string;
  costPrice: string;
  stock: string;
  lowStockThreshold: string;
  shelfLifeDays: string;
  icon: string;
  description: string;
}

const EMPTY_FORM: ProductFormState = {
  sku: '',
  name: '',
  category: 'Traditional Sweets',
  unit: 'kg',
  price: '',
  costPrice: '',
  stock: '0',
  lowStockThreshold: '3',
  shelfLifeDays: '5',
  icon: '◆',
  description: '',
};

export function InventoryPage() {
  const { state, upsertProduct, deleteProduct, adjustStock } = useShop();
  const cur = state.settings.currency;

  const [tab, setTab] = useState<'products' | 'movements'>('products');
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'name' | 'stock' | 'price' | 'margin'>('name');

  const [editing, setEditing] = useState<ProductFormState | null>(null);
  const [adjusting, setAdjusting] = useState<Product | null>(null);
  const [adjMode, setAdjMode] = useState<'add' | 'remove' | 'set'>('add');
  const [adjAmount, setAdjAmount] = useState('5');
  const [adjType, setAdjType] = useState<'restock' | 'wastage' | 'adjustment'>('restock');
  const [adjReason, setAdjReason] = useState('');
  const [adjLogExpense, setAdjLogExpense] = useState(false);

  const summary = useMemo(() => {
    const costValue = state.products.reduce((s, p) => s + p.stock * p.costPrice, 0);
    const saleValue = state.products.reduce((s, p) => s + p.stock * p.price, 0);
    const lowCount = state.products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold).length;
    const outCount = state.products.filter((p) => p.stock <= 0).length;
    return { costValue, saleValue, potentialProfit: saleValue - costValue, lowCount, outCount };
  }, [state.products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products
      .filter((p) => {
        if (catFilter !== 'All' && p.category !== catFilter) return false;
        if (stockFilter === 'low' && p.stock > p.lowStockThreshold) return false;
        if (stockFilter === 'out' && p.stock > 0) return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'stock') return a.stock - b.stock;
        if (sortBy === 'price') return b.price - a.price;
        if (sortBy === 'margin') {
          const ma = a.price > 0 ? (a.price - a.costPrice) / a.price : 0;
          const mb = b.price > 0 ? (b.price - b.costPrice) / b.price : 0;
          return mb - ma;
        }
        return a.name.localeCompare(b.name);
      });
  }, [catFilter, search, sortBy, state.products, stockFilter]);

  const openAdd = () => {
    const nextNum = state.products.length + 1;
    setEditing({ ...EMPTY_FORM, sku: `IT-${String(nextNum).padStart(2, '0')}` });
  };

  const openEdit = (p: Product) => {
    setEditing({
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      unit: p.unit,
      price: String(p.price),
      costPrice: String(p.costPrice),
      stock: String(p.stock),
      lowStockThreshold: String(p.lowStockThreshold),
      shelfLifeDays: String(p.shelfLifeDays),
      icon: p.icon,
      description: p.description ?? '',
    });
  };

  const handleSaveProduct = () => {
    if (!editing || !editing.name.trim()) return;
    const price = Number(editing.price) || 0;
    const costPrice = Number(editing.costPrice) || 0;
    upsertProduct({
      id: editing.id,
      sku: editing.sku.trim() || `IT-${Date.now().toString().slice(-3)}`,
      name: editing.name.trim(),
      category: editing.category,
      unit: editing.unit,
      price,
      costPrice,
      stock: Number(editing.stock) || 0,
      lowStockThreshold: Number(editing.lowStockThreshold) || 0,
      shelfLifeDays: Number(editing.shelfLifeDays) || 1,
      icon: editing.icon || '◆',
      description: editing.description.trim() || undefined,
      isActive: true,
    });
    setEditing(null);
  };

  const openAdjust = (p: Product) => {
    setAdjusting(p);
    setAdjMode('add');
    setAdjType('restock');
    setAdjAmount(p.unit === 'kg' || p.unit === 'L' ? '5' : '10');
    setAdjReason('Fresh batch prepared');
    setAdjLogExpense(false);
  };

  const handleConfirmAdjust = () => {
    if (!adjusting) return;
    const amt = Number(adjAmount);
    if (!Number.isFinite(amt) || amt < 0) return;
    const expenseAmount =
      adjMode === 'add' && adjLogExpense ? roundMoney(amt * adjusting.costPrice) : undefined;
    adjustStock({
      productId: adjusting.id,
      mode: adjMode,
      amount: amt,
      movementType: adjType,
      reason: adjReason.trim() || (adjMode === 'add' ? 'Stock restock' : adjMode === 'remove' ? 'Wastage / spoiled' : 'Stock count update'),
      expenseAmount,
    });
    setAdjusting(null);
  };

  const handleDelete = (p: Product) => {
    if (window.confirm(`Delete "${p.name}" from inventory?`)) {
      deleteProduct(p.id);
    }
  };

  return (
    <div className="stack-lg">
      {/* Stock Summary Strip */}
      <div className="grid-kpi">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Products</span>
            <span className="kpi-icon orange"><Package size={17} /></span>
          </div>
          <div className="kpi-value tabular">{state.products.length}</div>
          <div className="kpi-meta">{summary.lowCount} low stock · {summary.outCount} out of stock</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Stock Cost Value</span>
            <span className="kpi-icon blue"><ArrowDownUp size={17} /></span>
          </div>
          <div className="kpi-value tabular">{formatCurrency(summary.costValue, cur)}</div>
          <div className="kpi-meta">Money tied up in current shelves</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Estimated Sale Value</span>
            <span className="kpi-icon gold"><Package size={17} /></span>
          </div>
          <div className="kpi-value tabular">{formatCurrency(summary.saleValue, cur)}</div>
          <div className="kpi-meta">At current selling prices</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Potential Stock Profit</span>
            <span className="kpi-icon green"><AlertTriangle size={17} /></span>
          </div>
          <div className="kpi-value tabular text-success">
            {formatCurrency(summary.potentialProfit, cur)}
          </div>
          <div className="kpi-meta">Expected margin if all stock sells</div>
        </div>
      </div>

      {/* Main Card */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="segmented">
            <button
              type="button"
              className={tab === 'products' ? 'active' : ''}
              onClick={() => setTab('products')}
            >
              Products &amp; Stock ({state.products.length})
            </button>
            <button
              type="button"
              className={tab === 'movements' ? 'active' : ''}
              onClick={() => setTab('movements')}
            >
              <History size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
              Movement Log ({state.stockMovements.length})
            </button>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
            <Plus size={15} /> Add New Item
          </button>
        </div>

        {tab === 'products' ? (
          <>
            <div
              className="card-pad stack-sm"
              style={{ borderBottom: '1px solid var(--border)', gap: 12 }}
            >
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <div className="search-wrap">
                  <Search size={16} />
                  <input
                    className="input"
                    placeholder="Search item name or code..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="select"
                  style={{ width: 'auto', minWidth: 165 }}
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  className="select"
                  style={{ width: 'auto', minWidth: 150 }}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                >
                  <option value="name">Sort: Name</option>
                  <option value="stock">Sort: Stock Low→High</option>
                  <option value="price">Sort: Price High→Low</option>
                  <option value="margin">Sort: Highest Margin</option>
                </select>
              </div>
              <div className="chip-row">
                <button
                  type="button"
                  className={`chip ${stockFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setStockFilter('all')}
                >
                  All ({state.products.length})
                </button>
                <button
                  type="button"
                  className={`chip ${stockFilter === 'low' ? 'active' : ''}`}
                  onClick={() => setStockFilter('low')}
                >
                  Low / Out ({summary.lowCount + summary.outCount})
                </button>
                <button
                  type="button"
                  className={`chip ${stockFilter === 'out' ? 'active' : ''}`}
                  onClick={() => setStockFilter('out')}
                >
                  Out of Stock ({summary.outCount})
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Category</th>
                    <th className="text-right">Cost</th>
                    <th className="text-right">Sell Price</th>
                    <th className="text-right">Margin</th>
                    <th className="text-right">Stock</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center text-muted" style={{ padding: 28 }}>
                        No inventory items found matching your filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((p) => {
                      const profitPerUnit = p.price - p.costPrice;
                      const marginPct = p.price > 0 ? Math.round((profitPerUnit / p.price) * 100) : 0;
                      const isOut = p.stock <= 0;
                      const isLow = !isOut && p.stock <= p.lowStockThreshold;
                      return (
                        <tr key={p.id}>
                          <td>
                            <div className="row" style={{ gap: 10 }}>
                              <div className="pos-item-glyph" style={{ width: 32, height: 32, fontSize: 14 }}>
                                {p.icon}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700 }}>{p.name}</div>
                                <div className="text-muted" style={{ fontSize: 11.5 }}>
                                  {p.sku} · Shelf life: {p.shelfLifeDays}d
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="badge badge-neutral">{p.category}</span>
                          </td>
                          <td className="text-right tabular text-muted">
                            {formatCurrency(p.costPrice, cur)}/{p.unit}
                          </td>
                          <td className="text-right tabular" style={{ fontWeight: 700 }}>
                            {formatCurrency(p.price, cur)}/{p.unit}
                          </td>
                          <td className="text-right tabular">
                            <span className={marginPct >= 30 ? 'text-success' : 'text-warning'} style={{ fontWeight: 600 }}>
                              {marginPct}%
                            </span>
                            <div className="text-muted" style={{ fontSize: 11 }}>
                              +{formatCurrency(profitPerUnit, cur)}
                            </div>
                          </td>
                          <td className="text-right">
                            <span
                              className={`badge ${
                                isOut ? 'badge-red' : isLow ? 'badge-amber' : 'badge-green'
                              } tabular`}
                            >
                              {isOut ? 'Out of Stock' : formatQty(p.stock, p.unit)}
                            </span>
                            <div className="text-muted" style={{ fontSize: 11, marginTop: 2 }}>
                              Min: {formatQty(p.lowStockThreshold, p.unit)}
                            </div>
                          </td>
                          <td className="text-right">
                            <div className="row" style={{ justifyContent: 'flex-end', gap: 5 }}>
                              <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={() => openAdjust(p)}
                              >
                                ± Stock
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                title="Edit item"
                                onClick={() => openEdit(p)}
                              >
                                <Edit3 size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                title="Delete item"
                                onClick={() => handleDelete(p)}
                              >
                                <Trash2 size={15} color="var(--danger)" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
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
                  <th>Date &amp; Time</th>
                  <th>Item</th>
                  <th>Type</th>
                  <th className="text-right">Change</th>
                  <th className="text-right">After</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {state.stockMovements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-muted" style={{ padding: 28 }}>
                      No stock movements recorded yet.
                    </td>
                  </tr>
                ) : (
                  state.stockMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="text-muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                        {formatFullDateTime(m.date)}
                      </td>
                      <td style={{ fontWeight: 600 }}>{m.productName}</td>
                      <td>
                        <span
                          className={`badge ${
                            m.type === 'restock' || m.type === 'refund'
                              ? 'badge-green'
                              : m.type === 'wastage'
                                ? 'badge-red'
                                : m.type === 'sale' || m.type === 'order'
                                  ? 'badge-blue'
                                  : 'badge-amber'
                          }`}
                          style={{ textTransform: 'capitalize' }}
                        >
                          {m.type}
                        </span>
                      </td>
                      <td
                        className={`text-right tabular ${m.change >= 0 ? 'text-success' : 'text-danger'}`}
                        style={{ fontWeight: 700 }}
                      >
                        {m.change > 0 ? '+' : ''}
                        {formatQty(m.change, m.unit)}
                      </td>
                      <td className="text-right tabular">
                        {formatQty(m.resultingStock, m.unit)}
                      </td>
                      <td className="text-muted">{m.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {editing && (
        <Modal
          title={editing.id ? 'Edit Inventory Item' : 'Add New Sweet / Store Item'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSaveProduct}>
                {editing.id ? 'Save Changes' : 'Add Item'}
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="form-grid-3">
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Item Name *</label>
                <input
                  className="input"
                  placeholder="e.g. Kaju Katli"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  autoFocus
                />
              </div>
              <div className="field">
                <label>SKU / Code</label>
                <input
                  className="input"
                  placeholder="SW-10"
                  value={editing.sku}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label>Category</label>
                <select
                  className="select"
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as ProductCategory })
                  }
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Unit Type</label>
                <select
                  className="select"
                  value={editing.unit}
                  onChange={(e) => setEditing({ ...editing, unit: e.target.value as UnitType })}
                >
                  {UNIT_TYPES.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label>Cost Price ({cur}/{editing.unit})</label>
                <input
                  type="number"
                  min="0"
                  className="input tabular"
                  value={editing.costPrice}
                  onChange={(e) => setEditing({ ...editing, costPrice: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Selling Price ({cur}/{editing.unit}) *</label>
                <input
                  type="number"
                  min="0"
                  className="input tabular"
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                />
              </div>
            </div>

            {Number(editing.price) > 0 && (
              <div
                style={{
                  background: 'var(--success-soft)',
                  color: 'var(--success)',
                  padding: '8px 12px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                Profit per {editing.unit}:{' '}
                {formatCurrency((Number(editing.price) || 0) - (Number(editing.costPrice) || 0), cur)}{' '}
                (
                {Math.round(
                  (((Number(editing.price) || 0) - (Number(editing.costPrice) || 0)) /
                    (Number(editing.price) || 1)) *
                    100,
                )}
                % margin)
              </div>
            )}

            <div className="form-grid-3">
              <div className="field">
                <label>Current Stock</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  className="input tabular"
                  value={editing.stock}
                  onChange={(e) => setEditing({ ...editing, stock: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Low Alert At</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  className="input tabular"
                  value={editing.lowStockThreshold}
                  onChange={(e) => setEditing({ ...editing, lowStockThreshold: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Shelf Life (days)</label>
                <input
                  type="number"
                  min="1"
                  className="input tabular"
                  value={editing.shelfLifeDays}
                  onChange={(e) => setEditing({ ...editing, shelfLifeDays: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label>Display Symbol</label>
              <div className="row-wrap" style={{ gap: 5 }}>
                {GLYPH_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`chip ${editing.icon === g ? 'active' : ''}`}
                    style={{ width: 34, height: 34, padding: 0, display: 'grid', placeItems: 'center' }}
                    onClick={() => setEditing({ ...editing, icon: g })}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Short Note (optional)</label>
              <input
                className="input"
                placeholder="e.g. Pure cow ghee batch"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Adjust Stock Modal */}
      {adjusting && (
        <Modal
          title={`Update Stock: ${adjusting.name}`}
          subtitle={`Current stock: ${formatQty(adjusting.stock, adjusting.unit)}`}
          onClose={() => setAdjusting(null)}
          size="narrow"
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setAdjusting(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmAdjust}>
                Apply Stock Update
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="segmented" style={{ width: '100%' }}>
              <button
                type="button"
                style={{ flex: 1 }}
                className={adjMode === 'add' ? 'active' : ''}
                onClick={() => {
                  setAdjMode('add');
                  setAdjType('restock');
                  setAdjReason('Fresh batch prepared');
                }}
              >
                + Add Stock
              </button>
              <button
                type="button"
                style={{ flex: 1 }}
                className={adjMode === 'remove' ? 'active' : ''}
                onClick={() => {
                  setAdjMode('remove');
                  setAdjType('wastage');
                  setAdjReason('Unsold / damaged wastage');
                }}
              >
                − Wastage
              </button>
              <button
                type="button"
                style={{ flex: 1 }}
                className={adjMode === 'set' ? 'active' : ''}
                onClick={() => {
                  setAdjMode('set');
                  setAdjType('adjustment');
                  setAdjAmount(String(adjusting.stock));
                  setAdjReason('Manual shelf recount');
                }}
              >
                = Set Exact
              </button>
            </div>

            <div className="field">
              <label>
                {adjMode === 'set' ? 'New Exact Stock' : 'Quantity'} ({adjusting.unit})
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                className="input tabular"
                style={{ fontSize: 18, fontWeight: 700 }}
                value={adjAmount}
                onChange={(e) => setAdjAmount(e.target.value)}
                autoFocus
              />
            </div>

            <div className="field">
              <label>Reason / Note</label>
              <input
                className="input"
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
              />
            </div>

            {adjMode === 'add' && (
              <label className="row" style={{ gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={adjLogExpense}
                  onChange={(e) => setAdjLogExpense(e.target.checked)}
                />
                <span>
                  Also record production/purchase expense (
                  <strong>{formatCurrency((Number(adjAmount) || 0) * adjusting.costPrice, cur)}</strong>)
                </span>
              </label>
            )}

            <div
              style={{
                background: 'var(--surface-alt)',
                padding: '10px 12px',
                borderRadius: 9,
                fontSize: 13.5,
              }}
              className="row-between"
            >
              <span>Resulting Stock</span>
              <strong className="tabular">
                {formatQty(
                  adjMode === 'add'
                    ? adjusting.stock + (Number(adjAmount) || 0)
                    : adjMode === 'remove'
                      ? Math.max(0, adjusting.stock - (Number(adjAmount) || 0))
                      : Math.max(0, Number(adjAmount) || 0),
                  adjusting.unit,
                )}
              </strong>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
