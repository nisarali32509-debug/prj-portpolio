import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createInitialMockData } from '../data/mockData.ts';
import type {
  BillItem,
  CartItem,
  Customer,
  CustomOrder,
  Expense,
  OrderStatus,
  PaymentMode,
  Product,
  RawMaterial,
  SaleBill,
  ShopDataState,
  ShopSettings,
  StockMovement,
} from '../types.ts';
import {
  calculateBillTotals,
  createId,
  roundMoney,
  roundQty,
} from '../utils/format.ts';

const STORAGE_KEY = 'madhuram_sweet_shop_v1';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

export interface CompleteSaleInput {
  cart: CartItem[];
  customerId: string | null;
  customerName: string;
  customerPhone?: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  taxEnabled: boolean;
  taxRate: number;
  roundOffEnabled: boolean;
  paymentMode: PaymentMode;
  cashPaid: number;
  upiPaid: number;
  cardPaid: number;
  creditAmount: number;
  cashTendered?: number;
  changeReturned?: number;
  note?: string;
}

export interface StockAdjustInput {
  productId: string;
  mode: 'add' | 'remove' | 'set';
  amount: number;
  movementType: 'restock' | 'wastage' | 'adjustment';
  reason: string;
  expenseAmount?: number;
}

interface ShopContextValue {
  state: ShopDataState;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  completeSale: (input: CompleteSaleInput) => SaleBill;
  refundBill: (billId: string) => void;
  upsertProduct: (product: Omit<Product, 'id'> & { id?: string }) => Product;
  deleteProduct: (id: string) => void;
  adjustStock: (input: StockAdjustInput) => void;
  addExpense: (expense: Omit<Expense, 'id'>) => void;
  deleteExpense: (id: string) => void;
  upsertRawMaterial: (material: Omit<RawMaterial, 'id' | 'lastUpdated'> & { id?: string }) => void;
  adjustRawMaterial: (id: string, delta: number, logExpense?: number) => void;
  deleteRawMaterial: (id: string) => void;
  addOrder: (order: Omit<CustomOrder, 'id' | 'orderNumber' | 'createdAt' | 'balanceDue'>) => CustomOrder;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
  settleOrder: (id: string, mode: 'Cash' | 'UPI' | 'Card', deductStock: boolean) => void;
  deleteOrder: (id: string) => void;
  upsertCustomer: (
    customer: Pick<Customer, 'name' | 'phone' | 'address' | 'note'> & {
      id?: string;
      creditBalance?: number;
    },
  ) => Customer;
  recordCustomerPayment: (
    customerId: string,
    amount: number,
    mode: 'Cash' | 'UPI' | 'Card',
    note: string,
  ) => void;
  deleteCustomer: (id: string) => void;
  updateSettings: (partial: Partial<ShopSettings>) => void;
  resetToMockData: () => void;
  clearAllData: () => void;
  importData: (data: ShopDataState) => boolean;
}

const ShopContext = createContext<ShopContextValue | null>(null);

function loadInitialState(): ShopDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialMockData();
    const parsed = JSON.parse(raw) as Partial<ShopDataState>;
    if (!parsed || !Array.isArray(parsed.products) || !parsed.settings) {
      return createInitialMockData();
    }
    const defaults = createInitialMockData();
    return {
      products: parsed.products,
      bills: Array.isArray(parsed.bills) ? parsed.bills : [],
      stockMovements: Array.isArray(parsed.stockMovements) ? parsed.stockMovements : [],
      rawMaterials: Array.isArray(parsed.rawMaterials) ? parsed.rawMaterials : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      settings: { ...defaults.settings, ...parsed.settings },
      nextBillSeq: typeof parsed.nextBillSeq === 'number' ? parsed.nextBillSeq : 1001,
      nextOrderSeq: typeof parsed.nextOrderSeq === 'number' ? parsed.nextOrderSeq : 301,
    };
  } catch {
    return createInitialMockData();
  }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ShopDataState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const completeSale = useCallback(
    (input: CompleteSaleInput): SaleBill => {
      const billNumber = `MS-${state.nextBillSeq}`;
      const now = new Date().toISOString();

      const items: BillItem[] = input.cart.map((c) => {
        const product = state.products.find((p) => p.id === c.productId);
        const subtotal = roundMoney(c.unitPrice * c.quantity);
        const costTotal = roundMoney(c.unitCost * c.quantity);
        return {
          productId: c.productId,
          name: c.name,
          category: product?.category ?? 'Traditional Sweets',
          unit: c.unit,
          unitPrice: c.unitPrice,
          unitCost: c.unitCost,
          quantity: roundQty(c.quantity),
          subtotal,
          costTotal,
        };
      });

      const rawSubtotal = roundMoney(items.reduce((s, i) => s + i.subtotal, 0));
      const totalCost = roundMoney(items.reduce((s, i) => s + i.costTotal, 0));
      const totals = calculateBillTotals({
        subtotal: rawSubtotal,
        discountType: input.discountType,
        discountValue: input.discountValue,
        taxEnabled: input.taxEnabled,
        taxRate: input.taxRate,
        roundOffEnabled: input.roundOffEnabled,
      });

      const bill: SaleBill = {
        id: createId('bill'),
        billNumber,
        date: now,
        customerId: input.customerId,
        customerName: input.customerName || 'Walk-in Customer',
        customerPhone: input.customerPhone,
        items,
        subtotal: totals.subtotal,
        discountType: input.discountType,
        discountValue: input.discountValue,
        discountAmount: totals.discountAmount,
        taxEnabled: input.taxEnabled,
        taxRate: input.taxRate,
        taxAmount: totals.taxAmount,
        roundOff: totals.roundOff,
        total: totals.total,
        totalCost,
        profit: roundMoney(totals.total - totals.taxAmount - totalCost),
        paymentMode: input.paymentMode,
        cashPaid: roundMoney(input.cashPaid),
        upiPaid: roundMoney(input.upiPaid),
        cardPaid: roundMoney(input.cardPaid),
        creditAmount: roundMoney(input.creditAmount),
        cashTendered: input.cashTendered,
        changeReturned: input.changeReturned,
        status: 'completed',
        note: input.note,
      };

      setState((prev) => {
        const newMovements: StockMovement[] = [];
        const updatedProducts = prev.products.map((p) => {
          const soldQty = items
            .filter((i) => i.productId === p.id)
            .reduce((s, i) => s + i.quantity, 0);
          if (soldQty <= 0) return p;
          const nextStock = roundQty(Math.max(0, p.stock - soldQty));
          newMovements.push({
            id: createId('mv'),
            date: now,
            productId: p.id,
            productName: p.name,
            unit: p.unit,
            type: 'sale',
            change: -roundQty(soldQty),
            resultingStock: nextStock,
            reason: `Bill ${billNumber}`,
          });
          return { ...p, stock: nextStock };
        });

        const updatedCustomers = input.customerId
          ? prev.customers.map((c) => {
              if (c.id !== input.customerId) return c;
              return {
                ...c,
                totalSpent: roundMoney(c.totalSpent + bill.total),
                visits: c.visits + 1,
                creditBalance: roundMoney(c.creditBalance + bill.creditAmount),
              };
            })
          : prev.customers;

        return {
          ...prev,
          products: updatedProducts,
          bills: [bill, ...prev.bills],
          stockMovements: [...newMovements, ...prev.stockMovements].slice(0, 250),
          customers: updatedCustomers,
          nextBillSeq: prev.nextBillSeq + 1,
        };
      });

      notify(`Bill ${billNumber} saved (${prevSafeCurrency(state.settings.currency, bill.total)})`);
      return bill;
    },
    [notify, state.nextBillSeq, state.products, state.settings.currency],
  );

  const refundBill = useCallback(
    (billId: string) => {
      const target = state.bills.find((b) => b.id === billId);
      if (!target || target.status === 'refunded') return;
      const now = new Date().toISOString();

      setState((prev) => {
        const bill = prev.bills.find((b) => b.id === billId);
        if (!bill || bill.status === 'refunded') return prev;
        const movements: StockMovement[] = [];
        const products = prev.products.map((p) => {
          const restored = bill.items
            .filter((i) => i.productId === p.id)
            .reduce((s, i) => s + i.quantity, 0);
          if (restored <= 0) return p;
          const nextStock = roundQty(p.stock + restored);
          movements.push({
            id: createId('mv'),
            date: now,
            productId: p.id,
            productName: p.name,
            unit: p.unit,
            type: 'refund',
            change: roundQty(restored),
            resultingStock: nextStock,
            reason: `Refunded ${bill.billNumber}`,
          });
          return { ...p, stock: nextStock };
        });

        const customers = bill.customerId
          ? prev.customers.map((c) => {
              if (c.id !== bill.customerId) return c;
              return {
                ...c,
                totalSpent: roundMoney(Math.max(0, c.totalSpent - bill.total)),
                creditBalance: roundMoney(Math.max(0, c.creditBalance - bill.creditAmount)),
              };
            })
          : prev.customers;

        return {
          ...prev,
          products,
          customers,
          bills: prev.bills.map((b) => (b.id === billId ? { ...b, status: 'refunded' } : b)),
          stockMovements: [...movements, ...prev.stockMovements].slice(0, 250),
        };
      });
      notify(`Bill ${target.billNumber} refunded & stock restored`, 'info');
    },
    [notify, state.bills],
  );

  const upsertProduct = useCallback(
    (product: Omit<Product, 'id'> & { id?: string }): Product => {
      const saved: Product = {
        ...product,
        id: product.id ?? createId('prod'),
        price: roundMoney(product.price),
        costPrice: roundMoney(product.costPrice),
        stock: roundQty(Math.max(0, product.stock)),
        lowStockThreshold: roundQty(Math.max(0, product.lowStockThreshold)),
      };

      setState((prev) => {
        const exists = prev.products.some((p) => p.id === saved.id);
        const products = exists
          ? prev.products.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev.products];
        const movements = exists
          ? prev.stockMovements
          : [
              {
                id: createId('mv'),
                date: new Date().toISOString(),
                productId: saved.id,
                productName: saved.name,
                unit: saved.unit,
                type: 'restock' as const,
                change: saved.stock,
                resultingStock: saved.stock,
                reason: 'Initial opening stock',
              },
              ...prev.stockMovements,
            ].slice(0, 250);

        return { ...prev, products, stockMovements: movements };
      });
      notify(product.id ? `Updated "${saved.name}"` : `Added "${saved.name}" to inventory`);
      return saved;
    },
    [notify],
  );

  const deleteProduct = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
      notify('Item removed from inventory', 'info');
    },
    [notify],
  );

  const adjustStock = useCallback(
    (input: StockAdjustInput) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.products.find((p) => p.id === input.productId);
        if (!target) return prev;
        let nextStock = target.stock;
        if (input.mode === 'add') nextStock = roundQty(target.stock + Math.abs(input.amount));
        if (input.mode === 'remove') nextStock = roundQty(Math.max(0, target.stock - Math.abs(input.amount)));
        if (input.mode === 'set') nextStock = roundQty(Math.max(0, input.amount));

        const change = roundQty(nextStock - target.stock);
        const movement: StockMovement = {
          id: createId('mv'),
          date: now,
          productId: target.id,
          productName: target.name,
          unit: target.unit,
          type: input.movementType,
          change,
          resultingStock: nextStock,
          reason: input.reason || 'Manual stock adjustment',
        };

        const expenses =
          input.expenseAmount && input.expenseAmount > 0
            ? [
                {
                  id: createId('exp'),
                  date: now,
                  category: 'Raw Materials' as const,
                  description: `Stock restock: ${target.name} (+${Math.abs(change)} ${target.unit})`,
                  amount: roundMoney(input.expenseAmount),
                  paymentMode: 'Cash' as const,
                },
                ...prev.expenses,
              ]
            : prev.expenses;

        return {
          ...prev,
          products: prev.products.map((p) => (p.id === target.id ? { ...p, stock: nextStock } : p)),
          stockMovements: [movement, ...prev.stockMovements].slice(0, 250),
          expenses,
        };
      });
      notify('Stock updated successfully');
    },
    [notify],
  );

  const addExpense = useCallback(
    (expense: Omit<Expense, 'id'>) => {
      const item: Expense = {
        ...expense,
        id: createId('exp'),
        amount: roundMoney(expense.amount),
      };
      setState((prev) => ({
        ...prev,
        expenses: [item, ...prev.expenses],
      }));
      notify(`Expense recorded (${prevSafeCurrency(state.settings.currency, item.amount)})`);
    },
    [notify, state.settings.currency],
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
      notify('Expense entry deleted', 'info');
    },
    [notify],
  );

  const upsertRawMaterial = useCallback(
    (material: Omit<RawMaterial, 'id' | 'lastUpdated'> & { id?: string }) => {
      const now = new Date().toISOString();
      const saved: RawMaterial = {
        ...material,
        id: material.id ?? createId('rm'),
        stock: roundQty(Math.max(0, material.stock)),
        unitCost: roundMoney(Math.max(0, material.unitCost)),
        lastUpdated: now,
      };
      setState((prev) => {
        const exists = prev.rawMaterials.some((r) => r.id === saved.id);
        return {
          ...prev,
          rawMaterials: exists
            ? prev.rawMaterials.map((r) => (r.id === saved.id ? saved : r))
            : [saved, ...prev.rawMaterials],
        };
      });
      notify(material.id ? `Updated ${saved.name}` : `Added ${saved.name} to kitchen store`);
    },
    [notify],
  );

  const adjustRawMaterial = useCallback(
    (id: string, delta: number, logExpense?: number) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const rm = prev.rawMaterials.find((r) => r.id === id);
        if (!rm) return prev;
        const nextStock = roundQty(Math.max(0, rm.stock + delta));
        const expenses =
          logExpense && logExpense > 0
            ? [
                {
                  id: createId('exp'),
                  date: now,
                  category: 'Raw Materials' as const,
                  description: `Purchased ${rm.name} (+${Math.abs(delta)} ${rm.unit})`,
                  amount: roundMoney(logExpense),
                  paymentMode: 'Cash' as const,
                },
                ...prev.expenses,
              ]
            : prev.expenses;
        return {
          ...prev,
          rawMaterials: prev.rawMaterials.map((r) =>
            r.id === id ? { ...r, stock: nextStock, lastUpdated: now } : r,
          ),
          expenses,
        };
      });
      notify(delta >= 0 ? 'Ingredient restocked' : 'Ingredient usage recorded');
    },
    [notify],
  );

  const deleteRawMaterial = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        rawMaterials: prev.rawMaterials.filter((r) => r.id !== id),
      }));
      notify('Raw material removed', 'info');
    },
    [notify],
  );

  const addOrder = useCallback(
    (order: Omit<CustomOrder, 'id' | 'orderNumber' | 'createdAt' | 'balanceDue'>): CustomOrder => {
      const newOrder: CustomOrder = {
        ...order,
        id: createId('ord'),
        orderNumber: `ORD-${state.nextOrderSeq}`,
        createdAt: new Date().toISOString(),
        totalAmount: roundMoney(order.totalAmount),
        advancePaid: roundMoney(order.advancePaid),
        balanceDue: roundMoney(Math.max(0, order.totalAmount - order.advancePaid)),
      };
      setState((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        nextOrderSeq: prev.nextOrderSeq + 1,
      }));
      notify(`Order ${newOrder.orderNumber} created`);
      return newOrder;
    },
    [notify, state.nextOrderSeq],
  );

  const updateOrderStatus = useCallback(
    (id: string, status: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === id ? { ...o, status } : o)),
      }));
      notify(`Order marked as ${status}`);
    },
    [notify],
  );

  const settleOrder = useCallback(
    (id: string, mode: 'Cash' | 'UPI' | 'Card', deductStock: boolean) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const order = prev.orders.find((o) => o.id === id);
        if (!order || order.status === 'Delivered') return prev;
        const billNumber = `MS-${prev.nextBillSeq}`;

        const billItems: BillItem[] = order.items.map((item) => {
          const prod = item.productId
            ? prev.products.find((p) => p.id === item.productId)
            : prev.products.find((p) => p.name.toLowerCase() === item.name.toLowerCase());
          const unitCost = prod?.costPrice ?? roundMoney(item.unitPrice * 0.6);
          return {
            productId: prod?.id ?? item.productId ?? 'custom_item',
            name: item.name,
            category: prod?.category ?? 'Gift Boxes',
            unit: item.unit,
            unitPrice: item.unitPrice,
            unitCost,
            quantity: item.quantity,
            subtotal: roundMoney(item.unitPrice * item.quantity),
            costTotal: roundMoney(unitCost * item.quantity),
          };
        });

        const totalCost = roundMoney(billItems.reduce((s, i) => s + i.costTotal, 0));
        const bill: SaleBill = {
          id: createId('bill'),
          billNumber,
          date: now,
          customerId: order.customerId,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          items: billItems,
          subtotal: order.totalAmount,
          discountType: 'flat',
          discountValue: 0,
          discountAmount: 0,
          taxEnabled: false,
          taxRate: 0,
          taxAmount: 0,
          roundOff: 0,
          total: order.totalAmount,
          totalCost,
          profit: roundMoney(order.totalAmount - totalCost),
          paymentMode: mode,
          cashPaid: mode === 'Cash' ? order.totalAmount : 0,
          upiPaid: mode === 'UPI' ? order.totalAmount : 0,
          cardPaid: mode === 'Card' ? order.totalAmount : 0,
          creditAmount: 0,
          status: 'completed',
          note: `Settled from ${order.orderNumber} (Adv: ${order.advancePaid})`,
        };

        const newMovements: StockMovement[] = [];
        const products = deductStock
          ? prev.products.map((p) => {
              const qty = billItems
                .filter((bi) => bi.productId === p.id)
                .reduce((s, bi) => s + bi.quantity, 0);
              if (qty <= 0) return p;
              const nextStock = roundQty(Math.max(0, p.stock - qty));
              newMovements.push({
                id: createId('mv'),
                date: now,
                productId: p.id,
                productName: p.name,
                unit: p.unit,
                type: 'order',
                change: -roundQty(qty),
                resultingStock: nextStock,
                reason: `Order ${order.orderNumber} delivered`,
              });
              return { ...p, stock: nextStock };
            })
          : prev.products;

        const customers = order.customerId
          ? prev.customers.map((c) =>
              c.id === order.customerId
                ? { ...c, totalSpent: roundMoney(c.totalSpent + order.totalAmount), visits: c.visits + 1 }
                : c,
            )
          : prev.customers;

        return {
          ...prev,
          products,
          customers,
          bills: [bill, ...prev.bills],
          orders: prev.orders.map((o) =>
            o.id === id
              ? { ...o, status: 'Delivered', balanceDue: 0, advancePaid: o.totalAmount, linkedBillId: bill.id }
              : o,
          ),
          stockMovements: [...newMovements, ...prev.stockMovements].slice(0, 250),
          nextBillSeq: prev.nextBillSeq + 1,
        };
      });
      notify('Order delivered & converted to sales bill');
    },
    [notify],
  );

  const deleteOrder = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== id),
      }));
      notify('Order removed', 'info');
    },
    [notify],
  );

  const upsertCustomer = useCallback(
    (
      customer: Pick<Customer, 'name' | 'phone' | 'address' | 'note'> & {
        id?: string;
        creditBalance?: number;
      },
    ): Customer => {
      const existing = customer.id ? state.customers.find((c) => c.id === customer.id) : undefined;
      const saved: Customer = existing
        ? {
            ...existing,
            name: customer.name,
            phone: customer.phone,
            address: customer.address,
            note: customer.note,
            creditBalance:
              customer.creditBalance !== undefined
                ? roundMoney(Math.max(0, customer.creditBalance))
                : existing.creditBalance,
          }
        : {
            id: createId('cust'),
            name: customer.name,
            phone: customer.phone,
            address: customer.address,
            note: customer.note,
            totalSpent: 0,
            visits: 0,
            creditBalance: roundMoney(Math.max(0, customer.creditBalance ?? 0)),
            createdAt: new Date().toISOString(),
            payments: [],
          };

      setState((prev) => ({
        ...prev,
        customers: existing
          ? prev.customers.map((c) => (c.id === saved.id ? saved : c))
          : [saved, ...prev.customers],
      }));
      notify(existing ? `Updated ${saved.name}` : `Added customer ${saved.name}`);
      return saved;
    },
    [notify, state.customers],
  );

  const recordCustomerPayment = useCallback(
    (customerId: string, amount: number, mode: 'Cash' | 'UPI' | 'Card', note: string) => {
      const pay = roundMoney(Math.max(0, amount));
      if (pay <= 0) return;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => {
          if (c.id !== customerId) return c;
          return {
            ...c,
            creditBalance: roundMoney(Math.max(0, c.creditBalance - pay)),
            payments: [
              { id: createId('cp'), date: now, amount: pay, mode, note: note || 'Credit payment received' },
              ...c.payments,
            ],
          };
        }),
      }));
      notify(`Received ${prevSafeCurrency(state.settings.currency, pay)} credit payment`);
    },
    [notify, state.settings.currency],
  );

  const deleteCustomer = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
      notify('Customer deleted', 'info');
    },
    [notify],
  );

  const updateSettings = useCallback(
    (partial: Partial<ShopSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }));
      notify('Settings saved');
    },
    [notify],
  );

  const resetToMockData = useCallback(() => {
    setState(createInitialMockData());
    notify('Sample mock data restored', 'info');
  }, [notify]);

  const clearAllData = useCallback(() => {
    setState((prev) => ({
      products: [],
      bills: [],
      stockMovements: [],
      rawMaterials: [],
      expenses: [],
      orders: [],
      customers: [],
      settings: prev.settings,
      nextBillSeq: 1001,
      nextOrderSeq: 301,
    }));
    notify('All records cleared', 'info');
  }, [notify]);

  const importData = useCallback(
    (data: ShopDataState): boolean => {
      if (!data || !Array.isArray(data.products) || !data.settings) {
        notify('Invalid backup file format', 'error');
        return false;
      }
      setState(data);
      notify('Backup restored successfully');
      return true;
    },
    [notify],
  );

  const value = useMemo<ShopContextValue>(
    () => ({
      state,
      toasts,
      dismissToast,
      notify,
      completeSale,
      refundBill,
      upsertProduct,
      deleteProduct,
      adjustStock,
      addExpense,
      deleteExpense,
      upsertRawMaterial,
      adjustRawMaterial,
      deleteRawMaterial,
      addOrder,
      updateOrderStatus,
      settleOrder,
      deleteOrder,
      upsertCustomer,
      recordCustomerPayment,
      deleteCustomer,
      updateSettings,
      resetToMockData,
      clearAllData,
      importData,
    }),
    [
      state,
      toasts,
      dismissToast,
      notify,
      completeSale,
      refundBill,
      upsertProduct,
      deleteProduct,
      adjustStock,
      addExpense,
      deleteExpense,
      upsertRawMaterial,
      adjustRawMaterial,
      deleteRawMaterial,
      addOrder,
      updateOrderStatus,
      settleOrder,
      deleteOrder,
      upsertCustomer,
      recordCustomerPayment,
      deleteCustomer,
      updateSettings,
      resetToMockData,
      clearAllData,
      importData,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

function prevSafeCurrency(currency: string, val: number): string {
  return `${currency}${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside ShopProvider');
  return ctx;
}
