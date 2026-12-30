import { Calculator, ChefHat, Percent, Plus, Scale, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useShop } from '../context/ShopContext.tsx';
import { formatCurrency, roundMoney } from '../utils/format.ts';

type CalcTab = 'weight' | 'batch' | 'gst' | 'keypad';

interface BatchRow {
  id: number;
  name: string;
  cost: string;
}

export function CalculatorPage() {
  const { state } = useShop();
  const cur = state.settings.currency;
  const [tab, setTab] = useState<CalcTab>('weight');

  // 1. Weight <-> Price Calculator
  const [ratePerKg, setRatePerKg] = useState('960');
  const [grams, setGrams] = useState('250');
  const [budget, setBudget] = useState('200');

  const rateNum = Number(ratePerKg) || 0;
  const priceFromGrams = roundMoney((rateNum * (Number(grams) || 0)) / 1000);
  const gramsFromBudget = rateNum > 0 ? Math.round(((Number(budget) || 0) / rateNum) * 1000) : 0;

  // 2. Batch Costing & Margin Calculator
  const [batchName, setBatchName] = useState('Kaju Katli Batch');
  const [rows, setRows] = useState<BatchRow[]>([
    { id: 1, name: 'Cashew (Kaju) 3 kg', cost: '2340' },
    { id: 2, name: 'Sugar 1.8 kg', cost: '80' },
    { id: 3, name: 'Pure Ghee 250g', cost: '145' },
    { id: 4, name: 'Silver Leaf & Cardamom', cost: '120' },
    { id: 5, name: 'Gas, Labor & Packaging', cost: '350' },
  ]);
  const [yieldKg, setYieldKg] = useState('4.7');
  const [targetMargin, setTargetMargin] = useState('35');

  const batchStats = useMemo(() => {
    const totalCost = rows.reduce((s, r) => s + (Number(r.cost) || 0), 0);
    const yieldNum = Math.max(0.01, Number(yieldKg) || 0);
    const costPerKg = totalCost / yieldNum;
    const marginFrac = Math.min(0.95, Math.max(0, (Number(targetMargin) || 0) / 100));
    const suggestedPrice = costPerKg / (1 - marginFrac);
    const profitPerKg = suggestedPrice - costPerKg;
    const totalRevenue = suggestedPrice * yieldNum;
    return {
      totalCost,
      costPerKg,
      suggestedPrice,
      profitPerKg,
      totalRevenue,
      totalProfit: totalRevenue - totalCost,
    };
  }, [rows, targetMargin, yieldKg]);

  // 3. GST & Discount Calculator
  const [baseAmount, setBaseAmount] = useState('1000');
  const [gstRate, setGstRate] = useState('5');
  const [gstMode, setGstMode] = useState<'add' | 'remove'>('add');
  const [discPct, setDiscPct] = useState('10');

  const gstCalc = useMemo(() => {
    const amt = Number(baseAmount) || 0;
    const rate = Number(gstRate) || 0;
    const disc = (amt * (Number(discPct) || 0)) / 100;
    const afterDisc = Math.max(0, amt - disc);
    if (gstMode === 'add') {
      const tax = (afterDisc * rate) / 100;
      return { base: afterDisc, disc, tax, final: afterDisc + tax };
    }
    const net = afterDisc / (1 + rate / 100);
    const tax = afterDisc - net;
    return { base: net, disc, tax, final: afterDisc };
  }, [baseAmount, discPct, gstMode, gstRate]);

  // 4. Keypad Calculator
  const [expr, setExpr] = useState('');
  const [display, setDisplay] = useState('0');
  const [tape, setTape] = useState<string[]>([]);

  const handleKey = (key: string) => {
    if (key === 'C') {
      setExpr('');
      setDisplay('0');
      return;
    }
    if (key === '⌫') {
      setDisplay((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (['+', '-', '×', '÷'].includes(key)) {
      setExpr(`${display} ${key} `);
      setDisplay('0');
      return;
    }
    if (key === '=') {
      if (!expr) return;
      const parts = `${expr}${display}`.split(' ');
      const a = Number(parts[0]);
      const op = parts[1];
      const b = Number(parts[2]);
      let res = b;
      if (op === '+') res = a + b;
      if (op === '-') res = a - b;
      if (op === '×') res = a * b;
      if (op === '÷') res = b !== 0 ? a / b : 0;
      const clean = Math.round(res * 10000) / 10000;
      setTape((prev) => [`${expr}${display} = ${clean}`, ...prev.slice(0, 11)]);
      setExpr('');
      setDisplay(String(clean));
      return;
    }
    if (key === '.' && display.includes('.')) return;
    setDisplay((prev) => (prev === '0' && key !== '.' ? key : prev + key));
  };

  return (
    <div className="stack-lg">
      <div className="chip-row">
        <button type="button" className={`chip ${tab === 'weight' ? 'active' : ''}`} onClick={() => setTab('weight')}>
          <Scale size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          Weight ↔ Price
        </button>
        <button type="button" className={`chip ${tab === 'batch' ? 'active' : ''}`} onClick={() => setTab('batch')}>
          <ChefHat size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          Sweet Batch Cost &amp; Pricing
        </button>
        <button type="button" className={`chip ${tab === 'gst' ? 'active' : ''}`} onClick={() => setTab('gst')}>
          <Percent size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          GST &amp; Discount
        </button>
        <button type="button" className={`chip ${tab === 'keypad' ? 'active' : ''}`} onClick={() => setTab('keypad')}>
          <Calculator size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          Counter Calculator
        </button>
      </div>

      {/* WEIGHT <-> PRICE */}
      {tab === 'weight' && (
        <div className="grid-2">
          <div className="card card-pad stack">
            <div>
              <h3 className="card-title">1. Quick Rate &amp; Weight Price</h3>
              <p className="card-subtitle">Find exact price for any gram / kg weight</p>
            </div>
            <div className="field">
              <label>Pick a sweet from your menu (optional)</label>
              <select
                className="select"
                onChange={(e) => {
                  const p = state.products.find((x) => x.id === e.target.value);
                  if (p) setRatePerKg(String(p.price));
                }}
              >
                <option value="">-- Enter custom rate below --</option>
                {state.products
                  .filter((p) => p.unit === 'kg')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatCurrency(p.price, cur)}/kg)
                    </option>
                  ))}
              </select>
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label>Rate per 1 kg ({cur})</label>
                <input
                  type="number"
                  className="input tabular"
                  style={{ fontSize: 18, fontWeight: 700 }}
                  value={ratePerKg}
                  onChange={(e) => setRatePerKg(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Weight in Grams (g)</label>
                <input
                  type="number"
                  className="input tabular"
                  style={{ fontSize: 18, fontWeight: 700 }}
                  value={grams}
                  onChange={(e) => setGrams(e.target.value)}
                />
              </div>
            </div>
            <div className="row-wrap" style={{ gap: 6 }}>
              {['50', '100', '200', '250', '500', '750', '1000', '1500', '2000'].map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`chip ${grams === g ? 'active' : ''}`}
                  onClick={() => setGrams(g)}
                >
                  {Number(g) >= 1000 ? `${Number(g) / 1000} kg` : `${g} g`}
                </button>
              ))}
            </div>
            <div className="total-banner">
              <span>Price for {grams || 0} g</span>
              <span className="tabular" style={{ fontSize: 28, fontWeight: 700 }}>
                {formatCurrency(priceFromGrams, cur, true)}
              </span>
            </div>
          </div>

          <div className="card card-pad stack">
            <div>
              <h3 className="card-title">2. Amount → Weight Converter</h3>
              <p className="card-subtitle">“Give me {cur}200 worth of Kaju Katli”</p>
            </div>
            <div className="field">
              <label>Customer Budget Amount ({cur})</label>
              <input
                type="number"
                className="input tabular"
                style={{ fontSize: 20, fontWeight: 700 }}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
            <div className="row-wrap" style={{ gap: 6 }}>
              {['50', '100', '150', '200', '250', '300', '500', '1000'].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className={`chip tabular ${budget === amt ? 'active' : ''}`}
                  onClick={() => setBudget(amt)}
                >
                  {cur}{amt}
                </button>
              ))}
            </div>
            <div className="total-banner" style={{ background: 'var(--success)' }}>
              <span>Give Exact Weight</span>
              <span className="tabular" style={{ fontSize: 28, fontWeight: 700 }}>
                {gramsFromBudget >= 1000
                  ? `${(gramsFromBudget / 1000).toFixed(3)} kg`
                  : `${gramsFromBudget} g`}
              </span>
            </div>

            <div className="stack-sm" style={{ marginTop: 4 }}>
              <div className="text-muted" style={{ fontSize: 12, fontWeight: 600 }}>
                Quick Chart at {formatCurrency(rateNum, cur)}/kg
              </div>
              <div className="form-grid-3" style={{ gap: 6 }}>
                {[100, 250, 500, 750, 1000, 2000].map((g) => (
                  <div
                    key={g}
                    style={{
                      background: 'var(--surface-alt)',
                      borderRadius: 8,
                      padding: '8px 10px',
                      fontSize: 12.5,
                    }}
                  >
                    <div className="text-muted">{g >= 1000 ? `${g / 1000} kg` : `${g} g`}</div>
                    <strong className="tabular">{formatCurrency((rateNum * g) / 1000, cur)}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BATCH COSTING */}
      {tab === 'batch' && (
        <div className="grid-dash">
          <div className="card card-pad stack">
            <div className="row-between">
              <div>
                <h3 className="card-title">Recipe / Batch Cost Ingredients</h3>
                <p className="card-subtitle">Calculate exact cost per kg before pricing a sweet</p>
              </div>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() =>
                  setRows((prev) => [...prev, { id: Date.now(), name: '', cost: '' }])
                }
              >
                <Plus size={14} /> Add Line
              </button>
            </div>
            <div className="field">
              <label>Batch Name</label>
              <input className="input" value={batchName} onChange={(e) => setBatchName(e.target.value)} />
            </div>
            <div className="stack-sm">
              {rows.map((r) => (
                <div key={r.id} className="row" style={{ gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Ingredient / cost item (e.g. Milk 10L)"
                    value={r.name}
                    onChange={(e) =>
                      setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))
                    }
                  />
                  <input
                    type="number"
                    className="input tabular"
                    style={{ width: 130 }}
                    placeholder={`Cost (${cur})`}
                    value={r.cost}
                    onChange={(e) =>
                      setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, cost: e.target.value } : x)))
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                  >
                    <Trash2 size={15} color="var(--danger)" />
                  </button>
                </div>
              ))}
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label>Final Output Weight (kg / pcs)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input tabular"
                  value={yieldKg}
                  onChange={(e) => setYieldKg(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Target Profit Margin (%)</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  className="input tabular"
                  value={targetMargin}
                  onChange={(e) => setTargetMargin(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="card card-pad stack">
            <h3 className="card-title">{batchName || 'Batch'} Summary</h3>
            <div className="stack-sm" style={{ fontSize: 14 }}>
              <div className="row-between">
                <span className="text-muted">Total Batch Cost</span>
                <strong className="tabular">{formatCurrency(batchStats.totalCost, cur, true)}</strong>
              </div>
              <div className="row-between">
                <span className="text-muted">Final Output</span>
                <strong className="tabular">{yieldKg || 0} kg</strong>
              </div>
              <div className="row-between" style={{ paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                <span>Cost per 1 kg</span>
                <strong className="tabular text-danger" style={{ fontSize: 18 }}>
                  {formatCurrency(batchStats.costPerKg, cur, true)}
                </strong>
              </div>
              <div className="row-between">
                <span>Profit per 1 kg ({targetMargin}%)</span>
                <strong className="tabular text-success" style={{ fontSize: 17 }}>
                  +{formatCurrency(batchStats.profitPerKg, cur, true)}
                </strong>
              </div>
            </div>
            <div className="total-banner">
              <div>
                <div style={{ fontSize: 11.5, opacity: 0.78 }}>Suggested Selling Price / kg</div>
                <div style={{ fontSize: 12, color: '#90e8b3' }}>
                  Total batch profit: {formatCurrency(batchStats.totalProfit, cur)}
                </div>
              </div>
              <span className="tabular" style={{ fontSize: 27, fontWeight: 700 }}>
                {formatCurrency(Math.ceil(batchStats.suggestedPrice), cur)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* GST & DISCOUNT */}
      {tab === 'gst' && (
        <div className="card card-pad stack" style={{ maxWidth: 620 }}>
          <div>
            <h3 className="card-title">GST &amp; Discount Calculator</h3>
            <p className="card-subtitle">Compute exclusive or tax-inclusive prices quickly</p>
          </div>
          <div className="segmented" style={{ width: 'fit-content' }}>
            <button type="button" className={gstMode === 'add' ? 'active' : ''} onClick={() => setGstMode('add')}>
              Add GST (Exclusive)
            </button>
            <button type="button" className={gstMode === 'remove' ? 'active' : ''} onClick={() => setGstMode('remove')}>
              Extract GST (Inclusive)
            </button>
          </div>
          <div className="form-grid-3">
            <div className="field">
              <label>Amount ({cur})</label>
              <input
                type="number"
                className="input tabular"
                value={baseAmount}
                onChange={(e) => setBaseAmount(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Discount (%)</label>
              <input
                type="number"
                className="input tabular"
                value={discPct}
                onChange={(e) => setDiscPct(e.target.value)}
              />
            </div>
            <div className="field">
              <label>GST Rate (%)</label>
              <select className="select" value={gstRate} onChange={(e) => setGstRate(e.target.value)}>
                <option value="0">0%</option>
                <option value="5">5% (Sweets standard)</option>
                <option value="12">12% (Namkeen / Packed)</option>
                <option value="18">18%</option>
              </select>
            </div>
          </div>
          <div
            style={{ background: 'var(--surface-alt)', borderRadius: 11, padding: '14px 16px' }}
            className="stack-sm"
          >
            <div className="row-between">
              <span className="text-muted">Discount Amount</span>
              <strong className="tabular text-danger">-{formatCurrency(gstCalc.disc, cur, true)}</strong>
            </div>
            <div className="row-between">
              <span className="text-muted">Taxable Base Value</span>
              <strong className="tabular">{formatCurrency(gstCalc.base, cur, true)}</strong>
            </div>
            <div className="row-between">
              <span className="text-muted">GST ({gstRate}%)</span>
              <strong className="tabular">{formatCurrency(gstCalc.tax, cur, true)}</strong>
            </div>
          </div>
          <div className="total-banner">
            <span>Final Amount</span>
            <span className="tabular" style={{ fontSize: 28, fontWeight: 700 }}>
              {formatCurrency(gstCalc.final, cur, true)}
            </span>
          </div>
        </div>
      )}

      {/* KEYPAD CALCULATOR */}
      {tab === 'keypad' && (
        <div className="grid-2" style={{ maxWidth: 740 }}>
          <div className="card card-pad stack-sm" style={{ gap: 12 }}>
            <div className="calc-display">
              <div style={{ fontSize: 13, minHeight: 20, opacity: 0.7 }}>{expr || ' '}</div>
              <div className="tabular" style={{ fontSize: 34, fontWeight: 700, wordBreak: 'break-all' }}>
                {display}
              </div>
            </div>
            <div className="calc-grid">
              {['C', '⌫', '÷', '×', '7', '8', '9', '-', '4', '5', '6', '+', '1', '2', '3', '=', '0', '00', '.'].map(
                (k) => (
                  <button
                    key={k}
                    type="button"
                    className={`calc-key ${['÷', '×', '-', '+'].includes(k) ? 'op' : ''} ${k === '=' ? 'eq' : ''}`}
                    style={k === '0' ? { gridColumn: 'span 1' } : k === '=' ? { gridRow: 'span 2' } : undefined}
                    onClick={() => handleKey(k)}
                  >
                    {k}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="card card-pad stack-sm">
            <div className="row-between">
              <h3 className="card-title">Calculation Tape</h3>
              {tape.length > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTape([])}>
                  Clear
                </button>
              )}
            </div>
            {tape.length === 0 ? (
              <div className="empty-state">Your recent calculations will appear here.</div>
            ) : (
              <div className="stack-sm">
                {tape.map((line, i) => (
                  <div
                    key={i}
                    className="tabular"
                    style={{
                      padding: '8px 11px',
                      background: 'var(--surface-alt)',
                      borderRadius: 8,
                      fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                      fontSize: 13.5,
                    }}
                  >
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
