import {
  CheckCircle2,
  Minus,
  Plus,
  Scale,
  Search,
  ShoppingBag,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal.tsx';
import { ReceiptModal } from '../components/ReceiptModal.tsx';
import { useShop } from '../context/ShopContext.tsx';
import {
  PAYMENT_MODES,
  PRODUCT_CATEGORIES,
  type CartItem,
  type PaymentMode,
  type Product,
  type SaleBill,
} from '../types.ts';
import {
  calculateBillTotals,
  formatCurrency,
  formatQty,
  roundMoney,
  roundQty,
} from '../utils/format.ts';

export function PosPage() {
  const { state, completeSale, upsertCustomer, notify } = useShop();
  const { settings } = state;
  const cur = settings.currency;

  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);

  // Weight / Price-to-weight picker modal
  const [pickerProduct, setPickerProduct] = useState<Product | null>(null);
  const [pickerMode, setPickerMode] = useState<'qty' | 'amount'>('qty');
  const [pickerValue, setPickerValue] = useState<string>('0.5');

  // Bill options
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [discountType, setDiscountType] = useState<'percent' | 'flat'>('flat');
  const [discountInput, setDiscountInput] = useState<string>('');
  const [taxEnabled, setTaxEnabled] = useState<boolean>(settings.taxEnabledDefault);
  const [taxRate, setTaxRate] = useState<number>(settings.defaultTaxRate);
  const [roundOffEnabled, setRoundOffEnabled] = useState<boolean>(settings.roundOffDefault);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [cashTenderedInput, setCashTenderedInput] = useState<string>('');
  const [splitCash, setSplitCash] = useState<string>('');
  const [splitUpi, setSplitUpi] = useState<string>('');
  const [billNote, setBillNote] = useState('');

  // Quick customer create modal
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');

  // Completed receipt modal
  const [receiptBill, setReceiptBill] = useState<SaleBill | null>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter((p) => {
      if (!p.isActive) return false;
      if (category !== 'All' && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, search, state.products]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cart) {
      map.set(c.productId, (map.get(c.productId) ?? 0) + c.quantity);
    }
    return map;
  }, [cart]);

  const subtotal = useMemo(
    () => roundMoney(cart.reduce((s, c) => s + c.unitPrice * c.quantity, 0)),
    [cart],
  );
  const totalCost = useMemo(
    () => roundMoney(cart.reduce((s, c) => s + c.unitCost * c.quantity, 0)),
    [cart],
  );

  const totals = useMemo(
    () =>
      calculateBillTotals({
        subtotal,
        discountType,
        discountValue: Number(discountInput) || 0,
        taxEnabled,
        taxRate,
        roundOffEnabled,
      }),
    [discountInput, discountType, roundOffEnabled, subtotal, taxEnabled, taxRate],
  );

  const estProfit = roundMoney(totals.total - totals.taxAmount - totalCost);
  const cashTendered = Number(cashTenderedInput) || 0;
  const changeReturn = cashTendered >= totals.total ? roundMoney(cashTendered - totals.total) : 0;

  const selectedCustomer = state.customers.find((c) => c.id === selectedCustomerId) ?? null;

  const addItemToCart = (product: Product, qtyToAdd: number) => {
    const cleanQty = roundQty(qtyToAdd);
    if (cleanQty <= 0) return;

    const existing = cart.find((c) => c.productId === product.id);
    const desiredTotal = roundQty((existing?.quantity ?? 0) + cleanQty);
    if (desiredTotal > product.stock) {
      notify(
        `Only ${formatQty(product.stock, product.unit)} of ${product.name} in stock`,
        'error',
      );
      return;
    }

    setCart((prev) => {
      if (prev.some((c) => c.productId === product.id)) {
        return prev.map((c) =>
          c.productId === product.id
            ? { ...c, quantity: roundQty(c.quantity + cleanQty) }
            : c,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unit: product.unit,
          unitPrice: product.price,
          unitCost: product.costPrice,
          quantity: cleanQty,
          icon: product.icon,
        },
      ];
    });
  };

  const handleProductClick = (product: Product) => {
    if (product.stock <= 0) return;
    if (product.unit === 'kg' || product.unit === 'L') {
      setPickerProduct(product);
      setPickerMode('qty');
      setPickerValue('0.5');
    } else {
      addItemToCart(product, 1);
    }
  };

  const updateCartQty = (productId: string, nextQty: number) => {
    const product = state.products.find((p) => p.id === productId);
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((c) => c.productId !== productId));
      return;
    }
    if (product && nextQty > product.stock) {
      notify(
        `Max available stock: ${formatQty(product.stock, product.unit)}`,
        'error',
      );
      return;
    }
    setCart((prev) =>
      prev.map((c) => (c.productId === productId ? { ...c, quantity: roundQty(nextQty) } : c)),
    );
  };

  const clearCart = () => {
    setCart([]);
    setDiscountInput('');
    setCashTenderedInput('');
    setSplitCash('');
    setSplitUpi('');
    setBillNote('');
    setPaymentMode('Cash');
  };

  const handleConfirmPicker = () => {
    if (!pickerProduct) return;
    const raw = Number(pickerValue);
    if (!Number.isFinite(raw) || raw <= 0) return;
    const qty =
      pickerMode === 'qty' ? roundQty(raw) : roundQty(raw / pickerProduct.price);
    addItemToCart(pickerProduct, qty);
    setPickerProduct(null);
  };

  const handleCompleteBill = () => {
    if (cart.length === 0) {
      notify('Add at least one item to generate a bill', 'error');
      return;
    }
    if (paymentMode === 'Credit' && !selectedCustomer) {
      notify('Select a customer to record a Credit (Udhaar) bill', 'error');
      return;
    }

    let cashPaid = 0;
    let upiPaid = 0;
    let cardPaid = 0;
    let creditAmount = 0;

    if (paymentMode === 'Cash') cashPaid = totals.total;
    if (paymentMode === 'UPI') upiPaid = totals.total;
    if (paymentMode === 'Card') cardPaid = totals.total;
    if (paymentMode === 'Credit') creditAmount = totals.total;
    if (paymentMode === 'Split') {
      cashPaid = Number(splitCash) || 0;
      upiPaid = Number(splitUpi) || 0;
      const sum = roundMoney(cashPaid + upiPaid);
      if (sum < totals.total) {
        if (!selectedCustomer) {
          notify(
            `Split amounts (${formatCurrency(sum, cur)}) must equal total ${formatCurrency(totals.total, cur)}`,
            'error',
          );
          return;
        }
        creditAmount = roundMoney(totals.total - sum);
      } else if (sum > totals.total) {
        notify('Split amounts exceed the bill total', 'error');
        return;
      }
    }

    const bill = completeSale({
      cart,
      customerId: selectedCustomer?.id ?? null,
      customerName: selectedCustomer?.name ?? 'Walk-in Customer',
      customerPhone: selectedCustomer?.phone,
      discountType,
      discountValue: Number(discountInput) || 0,
      taxEnabled,
      taxRate,
      roundOffEnabled,
      paymentMode,
      cashPaid,
      upiPaid,
      cardPaid,
      creditAmount,
      cashTendered: paymentMode === 'Cash' && cashTendered > 0 ? cashTendered : undefined,
      changeReturned: paymentMode === 'Cash' && cashTendered > 0 ? changeReturn : undefined,
      note: billNote.trim() || undefined,
    });

    clearCart();
    setSelectedCustomerId('');
    setReceiptBill(bill);
  };

  const handleQuickAddCustomer = () => {
    if (!newCustName.trim()) return;
    const saved = upsertCustomer({
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
    });
    setSelectedCustomerId(saved.id);
    setNewCustName('');
    setNewCustPhone('');
    setShowNewCustomer(false);
  };

  return (
    <div className="pos-layout">
      {/* Left: Product Browser */}
      <div className="stack">
        <div className="card card-pad stack-sm" style={{ gap: 12 }}>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <div className="search-wrap">
              <Search size={16} />
              <input
                type="text"
                className="input"
                placeholder="Search sweet, namkeen, or code (e.g. SW-01)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {search && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSearch('')}
              >
                <X size={14} /> Clear
              </button>
            )}
          </div>

          <div className="chip-row">
            {['All', ...PRODUCT_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="card empty-state">
            <ShoppingBag size={30} />
            <div>No items match your filter.</div>
          </div>
        ) : (
          <div className="pos-products-grid">
            {filteredProducts.map((p) => {
              const inCart = cartQtyMap.get(p.id) ?? 0;
              const isOut = p.stock <= 0;
              const isLow = p.stock > 0 && p.stock <= p.lowStockThreshold;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isOut}
                  className={`pos-item-card ${inCart > 0 ? 'in-cart' : ''} ${isOut ? 'out-of-stock' : ''}`}
                  onClick={() => handleProductClick(p)}
                >
                  <div className="row-between">
                    <div className="pos-item-glyph">{p.icon}</div>
                    <span
                      className={`badge ${
                        isOut ? 'badge-red' : isLow ? 'badge-amber' : 'badge-green'
                      } tabular`}
                    >
                      {isOut ? 'Out' : formatQty(p.stock, p.unit)}
                    </span>
                  </div>

                  <div>
                    <div className="pos-item-name">{p.name}</div>
                    <div className="text-muted" style={{ fontSize: 11, marginTop: 2 }}>
                      {p.sku} · {p.category}
                    </div>
                  </div>

                  <div className="row-between" style={{ marginTop: 'auto', paddingTop: 4 }}>
                    <div className="pos-item-price tabular">
                      {formatCurrency(p.price, cur)}
                      <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                        /{p.unit}
                      </span>
                    </div>
                    {inCart > 0 && (
                      <span className="badge badge-orange tabular">
                        {formatQty(inCart, p.unit)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Cart & Billing Calculator */}
      <aside className="pos-cart-panel">
        <div
          className="card-header"
          style={{ padding: '13px 16px', background: '#fffcf8' }}
        >
          <div>
            <div className="card-title">
              Current Bill{' '}
              <span className="text-muted" style={{ fontWeight: 500, fontSize: 13 }}>
                #{`MS-${state.nextBillSeq}`}
              </span>
            </div>
            <div className="card-subtitle">
              {cart.length} item{cart.length === 1 ? '' : 's'} in bill
            </div>
          </div>
          {cart.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={clearCart}>
              Clear
            </button>
          )}
        </div>

        {/* Customer Selector */}
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
          <div className="row" style={{ gap: 6 }}>
            <select
              className="select"
              style={{ padding: '7px 10px', fontSize: 13 }}
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
            >
              <option value="">Walk-in Customer</option>
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.creditBalance > 0 ? `(Due ${formatCurrency(c.creditBalance, cur)})` : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              title="Add new customer"
              onClick={() => setShowNewCustomer(true)}
            >
              <UserPlus size={15} />
            </button>
          </div>
        </div>

        {/* Cart Items */}
        <div className="pos-cart-items">
          {cart.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px 14px' }}>
              <ShoppingBag size={26} />
              <div style={{ fontSize: 13.5, fontWeight: 500 }}>Tap any sweet or item to add</div>
              <div style={{ fontSize: 12 }}>
                Weight items open the fast <strong>g / kg / {cur.trim()} calculator</strong>
              </div>
            </div>
          ) : (
            cart.map((item) => {
              const step = item.unit === 'kg' || item.unit === 'L' ? 0.25 : 1;
              return (
                <div key={item.productId} className="cart-line">
                  <div className="row-between">
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{item.name}</div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      style={{ padding: 3 }}
                      onClick={() => updateCartQty(item.productId, 0)}
                      aria-label="Remove item"
                    >
                      <Trash2 size={14} color="var(--danger)" />
                    </button>
                  </div>
                  <div className="row-between">
                    <div className="qty-stepper">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity - step)}
                      >
                        <Minus size={13} />
                      </button>
                      <input
                        type="number"
                        step={step}
                        min={0.05}
                        className="tabular"
                        value={item.quantity}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (Number.isFinite(v)) updateCartQty(item.productId, v);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity + step)}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="tabular" style={{ fontWeight: 700, fontSize: 14 }}>
                        {formatCurrency(item.unitPrice * item.quantity, cur, true)}
                      </div>
                      <div className="text-muted tabular" style={{ fontSize: 11 }}>
                        {formatQty(item.quantity, item.unit)} × {formatCurrency(item.unitPrice, cur)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Calculations & Payment */}
        <div className="pos-cart-footer">
          {/* Discount & Tax Controls */}
          <div className="row" style={{ gap: 8 }}>
            <div className="segmented" style={{ flexShrink: 0 }}>
              <button
                type="button"
                className={discountType === 'flat' ? 'active' : ''}
                onClick={() => setDiscountType('flat')}
              >
                {cur}
              </button>
              <button
                type="button"
                className={discountType === 'percent' ? 'active' : ''}
                onClick={() => setDiscountType('percent')}
              >
                %
              </button>
            </div>
            <input
              type="number"
              min="0"
              className="input tabular"
              style={{ padding: '6px 9px', fontSize: 13 }}
              placeholder={discountType === 'percent' ? 'Discount %' : `Discount ${cur}`}
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
            />
            <label
              className="row"
              style={{ gap: 5, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}
            >
              <input
                type="checkbox"
                checked={taxEnabled}
                onChange={(e) => setTaxEnabled(e.target.checked)}
              />
              GST
            </label>
            {taxEnabled && (
              <input
                type="number"
                min="0"
                max="28"
                className="input tabular"
                style={{ width: 54, padding: '6px 6px', fontSize: 12.5 }}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value) || 0)}
              />
            )}
          </div>

          <div className="stack-sm" style={{ gap: 3, fontSize: 12.5 }}>
            <div className="row-between text-muted">
              <span>Subtotal</span>
              <span className="tabular">{formatCurrency(totals.subtotal, cur, true)}</span>
            </div>
            {totals.discountAmount > 0 && (
              <div className="row-between text-danger">
                <span>Discount</span>
                <span className="tabular">-{formatCurrency(totals.discountAmount, cur, true)}</span>
              </div>
            )}
            {taxEnabled && (
              <div className="row-between text-muted">
                <span>GST ({taxRate}%)</span>
                <span className="tabular">+{formatCurrency(totals.taxAmount, cur, true)}</span>
              </div>
            )}
            <div className="row-between">
              <label className="row text-muted" style={{ gap: 5, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={roundOffEnabled}
                  onChange={(e) => setRoundOffEnabled(e.target.checked)}
                />
                Round off
              </label>
              <span className="tabular text-muted">
                {totals.roundOff > 0 ? '+' : ''}
                {formatCurrency(totals.roundOff, cur, true)}
              </span>
            </div>
          </div>

          {/* Grand Total */}
          <div className="total-banner">
            <div>
              <div style={{ fontSize: 11.5, opacity: 0.75 }}>Total Payable</div>
              {settings.showProfitInPOS && cart.length > 0 && (
                <div style={{ fontSize: 11, color: '#8ee6b0' }}>
                  Est. profit: {formatCurrency(estProfit, cur)}
                </div>
              )}
            </div>
            <div className="tabular" style={{ fontSize: 25, fontWeight: 700 }}>
              {formatCurrency(totals.total, cur, !roundOffEnabled)}
            </div>
          </div>

          {/* Payment Mode */}
          <div className="chip-row" style={{ gap: 5 }}>
            {PAYMENT_MODES.map((m) => (
              <button
                key={m}
                type="button"
                className={`chip ${paymentMode === m ? 'active' : ''}`}
                style={{ padding: '5px 9px', fontSize: 12, flex: 1, textAlign: 'center' }}
                onClick={() => {
                  setPaymentMode(m);
                  if (m === 'Split') {
                    const half = Math.floor(totals.total / 2);
                    setSplitCash(String(half));
                    setSplitUpi(String(totals.total - half));
                  }
                }}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Cash Change Calculator */}
          {paymentMode === 'Cash' && totals.total > 0 && (
            <div
              style={{
                background: 'var(--surface-alt)',
                borderRadius: 9,
                padding: '9px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div className="row" style={{ gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Cash Received:
                </span>
                <input
                  type="number"
                  className="input tabular"
                  style={{ padding: '5px 8px', fontSize: 13.5, fontWeight: 700 }}
                  placeholder={String(totals.total)}
                  value={cashTenderedInput}
                  onChange={(e) => setCashTenderedInput(e.target.value)}
                />
              </div>
              <div className="row-wrap" style={{ gap: 4 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '3px 7px', fontSize: 11.5 }}
                  onClick={() => setCashTenderedInput(String(totals.total))}
                >
                  Exact
                </button>
                {[100, 200, 500, 2000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="btn btn-secondary btn-sm tabular"
                    style={{ padding: '3px 7px', fontSize: 11.5 }}
                    onClick={() => setCashTenderedInput(String(amt))}
                  >
                    {cur}{amt}
                  </button>
                ))}
              </div>
              {cashTendered > 0 && (
                <div className="row-between" style={{ fontSize: 13, fontWeight: 700 }}>
                  <span>{cashTendered >= totals.total ? 'Change to Return' : 'Short By'}</span>
                  <span
                    className={`tabular ${cashTendered >= totals.total ? 'text-success' : 'text-danger'}`}
                  >
                    {formatCurrency(Math.abs(cashTendered - totals.total), cur)}
                  </span>
                </div>
              )}
            </div>
          )}

          {paymentMode === 'Split' && (
            <div className="form-grid-2" style={{ gap: 8 }}>
              <div className="field">
                <label style={{ fontSize: 11.5 }}>Cash ({cur})</label>
                <input
                  type="number"
                  className="input tabular"
                  style={{ padding: '6px 8px' }}
                  value={splitCash}
                  onChange={(e) => setSplitCash(e.target.value)}
                />
              </div>
              <div className="field">
                <label style={{ fontSize: 11.5 }}>UPI ({cur})</label>
                <input
                  type="number"
                  className="input tabular"
                  style={{ padding: '6px 8px' }}
                  value={splitUpi}
                  onChange={(e) => setSplitUpi(e.target.value)}
                />
              </div>
            </div>
          )}

          <input
            type="text"
            className="input"
            style={{ padding: '6px 10px', fontSize: 12.5 }}
            placeholder="Optional note (e.g. gift pack, less sugar)..."
            value={billNote}
            onChange={(e) => setBillNote(e.target.value)}
          />

          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
            disabled={cart.length === 0}
            onClick={handleCompleteBill}
          >
            <CheckCircle2 size={18} /> Complete Bill &amp; Print
          </button>
        </div>
      </aside>

      {/* Weight / Amount Smart Picker Modal */}
      {pickerProduct && (
        <Modal
          title={pickerProduct.name}
          subtitle={`${formatCurrency(pickerProduct.price, cur)} / ${pickerProduct.unit} · In stock: ${formatQty(pickerProduct.stock, pickerProduct.unit)}`}
          onClose={() => setPickerProduct(null)}
          size="narrow"
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPickerProduct(null)}
              >
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmPicker}>
                Add to Bill
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="segmented" style={{ width: '100%' }}>
              <button
                type="button"
                style={{ flex: 1 }}
                className={pickerMode === 'qty' ? 'active' : ''}
                onClick={() => {
                  setPickerMode('qty');
                  setPickerValue('0.5');
                }}
              >
                <Scale size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                By Weight ({pickerProduct.unit})
              </button>
              <button
                type="button"
                style={{ flex: 1 }}
                className={pickerMode === 'amount' ? 'active' : ''}
                onClick={() => {
                  setPickerMode('amount');
                  setPickerValue('200');
                }}
              >
                By Amount ({cur})
              </button>
            </div>

            {pickerMode === 'qty' ? (
              <>
                <div className="row-wrap">
                  {(pickerProduct.unit === 'kg'
                    ? [
                        { label: '100g', val: '0.1' },
                        { label: '250g', val: '0.25' },
                        { label: '500g', val: '0.5' },
                        { label: '750g', val: '0.75' },
                        { label: '1 kg', val: '1' },
                        { label: '2 kg', val: '2' },
                      ]
                    : [
                        { label: '0.5 L', val: '0.5' },
                        { label: '1 L', val: '1' },
                        { label: '2 L', val: '2' },
                        { label: '5 L', val: '5' },
                      ]
                  ).map((preset) => (
                    <button
                      key={preset.val}
                      type="button"
                      className={`chip ${pickerValue === preset.val ? 'active' : ''}`}
                      onClick={() => setPickerValue(preset.val)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="field">
                  <label>Exact Quantity ({pickerProduct.unit})</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    className="input tabular"
                    style={{ fontSize: 18, fontWeight: 700 }}
                    value={pickerValue}
                    onChange={(e) => setPickerValue(e.target.value)}
                    autoFocus
                  />
                </div>
              </>
            ) : (
              <>
                <div className="row-wrap">
                  {['50', '100', '200', '250', '500', '1000'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className={`chip tabular ${pickerValue === amt ? 'active' : ''}`}
                      onClick={() => setPickerValue(amt)}
                    >
                      {cur}{amt}
                    </button>
                  ))}
                </div>
                <div className="field">
                  <label>Customer Budget ({cur})</label>
                  <input
                    type="number"
                    min="1"
                    className="input tabular"
                    style={{ fontSize: 18, fontWeight: 700 }}
                    value={pickerValue}
                    onChange={(e) => setPickerValue(e.target.value)}
                    autoFocus
                  />
                </div>
              </>
            )}

            {/* Instant Preview */}
            {(() => {
              const raw = Number(pickerValue) || 0;
              const qty =
                pickerMode === 'qty'
                  ? roundQty(raw)
                  : roundQty(raw / pickerProduct.price);
              const price = roundMoney(qty * pickerProduct.price);
              const exceeds = qty > pickerProduct.stock;
              return (
                <div
                  style={{
                    background: exceeds ? 'var(--danger-soft)' : 'var(--primary-soft)',
                    border: `1px solid ${exceeds ? '#f3c1c1' : 'var(--primary-soft-border)'}`,
                    borderRadius: 10,
                    padding: '12px 14px',
                  }}
                >
                  <div className="row-between">
                    <span style={{ fontSize: 13, fontWeight: 600 }}>Computed Weight</span>
                    <span className="tabular" style={{ fontSize: 17, fontWeight: 700 }}>
                      {formatQty(qty, pickerProduct.unit)}
                    </span>
                  </div>
                  <div className="row-between" style={{ marginTop: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>Line Amount</span>
                    <span className="tabular text-primary" style={{ fontSize: 18, fontWeight: 700 }}>
                      {formatCurrency(price, cur, true)}
                    </span>
                  </div>
                  {exceeds && (
                    <div className="text-danger" style={{ fontSize: 12, marginTop: 6, fontWeight: 600 }}>
                      Exceeds available stock ({formatQty(pickerProduct.stock, pickerProduct.unit)})
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </Modal>
      )}

      {/* Quick Add Customer Modal */}
      {showNewCustomer && (
        <Modal
          title="Quick Add Customer"
          onClose={() => setShowNewCustomer(false)}
          size="narrow"
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowNewCustomer(false)}
              >
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleQuickAddCustomer}>
                Save &amp; Select
              </button>
            </>
          }
        >
          <div className="stack">
            <div className="field">
              <label>Customer Name *</label>
              <input
                className="input"
                value={newCustName}
                onChange={(e) => setNewCustName(e.target.value)}
                placeholder="e.g. Suresh Joshi"
                autoFocus
              />
            </div>
            <div className="field">
              <label>Phone Number</label>
              <input
                className="input"
                value={newCustPhone}
                onChange={(e) => setNewCustPhone(e.target.value)}
                placeholder="e.g. 98290 12345"
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Printable Receipt Modal */}
      {receiptBill && (
        <ReceiptModal bill={receiptBill} onClose={() => setReceiptBill(null)} />
      )}
    </div>
  );
}
