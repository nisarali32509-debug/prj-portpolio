import { Printer, RotateCcw } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import type { SaleBill } from '../types.ts';
import { formatCurrency, formatFullDateTime, formatQty } from '../utils/format.ts';
import { Modal } from './Modal.tsx';

interface ReceiptModalProps {
  bill: SaleBill;
  onClose: () => void;
  allowRefund?: boolean;
}

export function ReceiptModal({ bill, onClose, allowRefund = false }: ReceiptModalProps) {
  const { state, refundBill } = useShop();
  const { settings } = state;
  const cur = settings.currency;

  const handlePrint = () => {
    window.print();
  };

  const handleRefund = () => {
    if (
      window.confirm(
        `Cancel and refund bill ${bill.billNumber}? This will restore all sold quantities back to inventory.`,
      )
    ) {
      refundBill(bill.id);
      onClose();
    }
  };

  return (
    <Modal
      title={`Invoice ${bill.billNumber}`}
      subtitle={formatFullDateTime(bill.date)}
      onClose={onClose}
      size="narrow"
      footer={
        <>
          {allowRefund && bill.status === 'completed' && (
            <button type="button" className="btn btn-danger-soft btn-sm" onClick={handleRefund} style={{ marginRight: 'auto' }}>
              <RotateCcw size={14} /> Refund &amp; Restock
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn btn-primary" onClick={handlePrint}>
            <Printer size={15} /> Print Receipt
          </button>
        </>
      }
    >
      <div className="receipt-paper printable-receipt">
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '0.02em' }}>
            {settings.shopName}
          </div>
          {settings.tagline && (
            <div style={{ fontSize: 11, color: '#6b5c4f' }}>{settings.tagline}</div>
          )}
          <div style={{ fontSize: 11, marginTop: 4 }}>{settings.address}</div>
          <div style={{ fontSize: 11 }}>
            Ph: {settings.phone}
            {settings.gstNumber ? ` | GSTIN: ${settings.gstNumber}` : ''}
          </div>
        </div>

        <hr className="receipt-divider" />

        <div className="row-between" style={{ fontSize: 11.5 }}>
          <span>
            <strong>Bill:</strong> {bill.billNumber}
          </span>
          <span>
            <strong>Mode:</strong> {bill.paymentMode}
          </span>
        </div>
        <div className="row-between" style={{ fontSize: 11.5 }}>
          <span>
            <strong>Date:</strong> {formatFullDateTime(bill.date)}
          </span>
        </div>
        <div style={{ fontSize: 11.5 }}>
          <strong>Customer:</strong> {bill.customerName}
          {bill.customerPhone ? ` (${bill.customerPhone})` : ''}
        </div>
        {bill.status === 'refunded' && (
          <div
            style={{
              marginTop: 6,
              textAlign: 'center',
              padding: '3px 6px',
              background: '#fceaea',
              color: '#b93333',
              fontWeight: 700,
              borderRadius: 4,
            }}
          >
            *** REFUNDED / CANCELLED ***
          </div>
        )}

        <hr className="receipt-divider" />

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
          <thead>
            <tr style={{ borderBottom: '1px dashed #c8b8a4' }}>
              <th style={{ textAlign: 'left', paddingBottom: 4 }}>Item</th>
              <th style={{ textAlign: 'right', paddingBottom: 4 }}>Qty</th>
              <th style={{ textAlign: 'right', paddingBottom: 4 }}>Rate</th>
              <th style={{ textAlign: 'right', paddingBottom: 4 }}>Amt</th>
            </tr>
          </thead>
          <tbody>
            {bill.items.map((item, idx) => (
              <tr key={`${item.productId}_${idx}`}>
                <td style={{ paddingTop: 5, paddingRight: 6 }}>{item.name}</td>
                <td style={{ textAlign: 'right', paddingTop: 5, whiteSpace: 'nowrap' }}>
                  {formatQty(item.quantity, item.unit)}
                </td>
                <td style={{ textAlign: 'right', paddingTop: 5 }}>
                  {formatCurrency(item.unitPrice, cur)}
                </td>
                <td style={{ textAlign: 'right', paddingTop: 5, fontWeight: 600 }}>
                  {formatCurrency(item.subtotal, cur, true)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <hr className="receipt-divider" />

        <div className="stack-sm" style={{ gap: 3, fontSize: 12 }}>
          <div className="row-between">
            <span>Subtotal</span>
            <span>{formatCurrency(bill.subtotal, cur, true)}</span>
          </div>
          {bill.discountAmount > 0 && (
            <div className="row-between">
              <span>
                Discount{' '}
                {bill.discountType === 'percent' ? `(${bill.discountValue}%)` : ''}
              </span>
              <span>-{formatCurrency(bill.discountAmount, cur, true)}</span>
            </div>
          )}
          {bill.taxEnabled && bill.taxAmount > 0 && (
            <div className="row-between">
              <span>GST ({bill.taxRate}%)</span>
              <span>+{formatCurrency(bill.taxAmount, cur, true)}</span>
            </div>
          )}
          {bill.roundOff !== 0 && (
            <div className="row-between">
              <span>Round Off</span>
              <span>
                {bill.roundOff > 0 ? '+' : ''}
                {formatCurrency(bill.roundOff, cur, true)}
              </span>
            </div>
          )}
          <div
            className="row-between"
            style={{
              fontSize: 15,
              fontWeight: 700,
              borderTop: '1px solid #3d3128',
              paddingTop: 6,
              marginTop: 4,
            }}
          >
            <span>TOTAL</span>
            <span>{formatCurrency(bill.total, cur, true)}</span>
          </div>
        </div>

        {(bill.paymentMode === 'Split' ||
          bill.creditAmount > 0 ||
          (bill.cashTendered !== undefined && bill.cashTendered > 0)) && (
          <>
            <hr className="receipt-divider" />
            <div className="stack-sm" style={{ gap: 2, fontSize: 11.5 }}>
              {bill.cashPaid > 0 && (
                <div className="row-between">
                  <span>Cash Paid</span>
                  <span>{formatCurrency(bill.cashPaid, cur, true)}</span>
                </div>
              )}
              {bill.upiPaid > 0 && (
                <div className="row-between">
                  <span>UPI / QR Paid</span>
                  <span>{formatCurrency(bill.upiPaid, cur, true)}</span>
                </div>
              )}
              {bill.cardPaid > 0 && (
                <div className="row-between">
                  <span>Card Paid</span>
                  <span>{formatCurrency(bill.cardPaid, cur, true)}</span>
                </div>
              )}
              {bill.creditAmount > 0 && (
                <div className="row-between" style={{ fontWeight: 700 }}>
                  <span>Credit (Due)</span>
                  <span>{formatCurrency(bill.creditAmount, cur, true)}</span>
                </div>
              )}
              {bill.cashTendered !== undefined && bill.cashTendered > 0 && (
                <div className="row-between">
                  <span>Cash Tendered / Change</span>
                  <span>
                    {formatCurrency(bill.cashTendered, cur)} /{' '}
                    {formatCurrency(bill.changeReturned ?? 0, cur)}
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {bill.note && (
          <div style={{ marginTop: 8, fontSize: 11, color: '#5c4e43' }}>
            <strong>Note:</strong> {bill.note}
          </div>
        )}

        <hr className="receipt-divider" />
        <div style={{ textAlign: 'center', fontSize: 11, color: '#5c4e43' }}>
          {settings.receiptFooter}
        </div>
      </div>
    </Modal>
  );
}
