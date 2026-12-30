import { Download, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useShop } from '../context/ShopContext.tsx';
import type { ShopDataState, ShopSettings } from '../types.ts';
import { downloadJson, formatDateKey } from '../utils/format.ts';

export function SettingsPage() {
  const { state, updateSettings, resetToMockData, clearAllData, importData, notify } = useShop();
  const [form, setForm] = useState<ShopSettings>(state.settings);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSave = () => {
    updateSettings(form);
  };

  const handleBackup = () => {
    downloadJson(`sweet-shop-backup-${formatDateKey(new Date())}.json`, state);
    notify('Backup JSON file downloaded');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ShopDataState;
        if (importData(parsed)) {
          setForm(parsed.settings);
        }
      } catch {
        notify('Could not read JSON backup file', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="grid-dash">
      <div className="card card-pad stack">
        <div>
          <h3 className="card-title">Shop Details &amp; Receipt Branding</h3>
          <p className="card-subtitle">Shown on the sidebar, dashboard, and printed customer bills</p>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Shop Name</label>
            <input
              className="input"
              value={form.shopName}
              onChange={(e) => setForm({ ...form, shopName: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Currency Symbol</label>
            <select
              className="select"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            >
              <option value="PKR ">PKR (Pakistani Rupee)</option>
              <option value="Rs.">Rs. (Rupees)</option>
              <option value="₹">₹ (INR - Rupee)</option>
              <option value="$">$ (USD - Dollar)</option>
              <option value="£">£ (GBP - Pound)</option>
              <option value="€">€ (EUR - Euro)</option>
              <option value="AED ">AED (Dirham)</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label>Tagline</label>
          <input
            className="input"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Phone Number</label>
            <input
              className="input"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="field">
            <label>GST / Tax ID (optional)</label>
            <input
              className="input"
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label>Shop Address</label>
          <input
            className="input"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>

        <div className="field">
          <label>Receipt Footer Message</label>
          <input
            className="input"
            value={form.receiptFooter}
            onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
          />
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border)',
            paddingTop: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <h4 style={{ fontSize: 13.5, fontWeight: 700 }}>Billing Counter Defaults</h4>
          <div className="form-grid-2">
            <label className="row" style={{ gap: 8, fontSize: 13.5, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.taxEnabledDefault}
                onChange={(e) => setForm({ ...form, taxEnabledDefault: e.target.checked })}
              />
              Enable GST by default on new bills
            </label>
            <div className="field">
              <label>Default GST Rate (%)</label>
              <input
                type="number"
                min="0"
                max="28"
                className="input tabular"
                value={form.defaultTaxRate}
                onChange={(e) => setForm({ ...form, defaultTaxRate: Number(e.target.value) || 0 })}
              />
            </div>
          </div>
          <label className="row" style={{ gap: 8, fontSize: 13.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.roundOffDefault}
              onChange={(e) => setForm({ ...form, roundOffDefault: e.target.checked })}
            />
            Round off final bill total to nearest whole number
          </label>
          <label className="row" style={{ gap: 8, fontSize: 13.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.showProfitInPOS}
              onChange={(e) => setForm({ ...form, showProfitInPOS: e.target.checked })}
            />
            Show estimated profit inside POS billing panel (owner view)
          </label>
        </div>

        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            <Save size={15} /> Save Settings
          </button>
        </div>
      </div>

      {/* Backup & Demo Data Controls */}
      <div className="stack">
        <div className="card card-pad stack">
          <div>
            <h3 className="card-title">Backup &amp; Restore Data</h3>
            <p className="card-subtitle">
              All data is stored locally in your browser. Export regularly for safekeeping.
            </p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={handleBackup}>
            <Download size={15} /> Download JSON Backup
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={15} /> Import JSON Backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={handleImport}
          />
        </div>

        <div className="card card-pad stack">
          <div>
            <h3 className="card-title">Mock Data Controls</h3>
            <p className="card-subtitle">
              Currently loaded: {state.products.length} items · {state.bills.length} bills ·{' '}
              {state.orders.length} orders · {state.customers.length} customers
            </p>
          </div>
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => {
              if (window.confirm('Reset everything back to the original sample sweet shop mock data?')) {
                resetToMockData();
              }
            }}
          >
            <RotateCcw size={15} /> Reset to Sample Mock Data
          </button>
          <button
            type="button"
            className="btn btn-danger-soft"
            onClick={() => {
              if (window.confirm('Clear ALL products, bills, orders, expenses, and customers? This cannot be undone.')) {
                clearAllData();
              }
            }}
          >
            <Trash2 size={15} /> Clear All Shop Data
          </button>
        </div>
      </div>
    </div>
  );
}
