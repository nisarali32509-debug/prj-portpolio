import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useShop();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container no-print" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone}`}>
          {t.tone === 'success' && <CheckCircle2 size={17} color="#4ad484" />}
          {t.tone === 'error' && <AlertCircle size={17} color="#ef6c6c" />}
          {t.tone === 'info' && <Info size={17} color="#f0b148" />}
          <span style={{ flex: 1 }}>{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'rgba(255,255,255,0.65)',
              cursor: 'pointer',
              padding: 2,
              display: 'grid',
            }}
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
