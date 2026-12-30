export type ProductCategory =
  | 'Traditional Sweets'
  | 'Namkeen & Snacks'
  | 'Milk & Dairy'
  | 'Gift Boxes'
  | 'Bakery & Cakes'
  | 'Store & Drinks';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Traditional Sweets',
  'Namkeen & Snacks',
  'Milk & Dairy',
  'Gift Boxes',
  'Bakery & Cakes',
  'Store & Drinks',
];

export type UnitType = 'kg' | 'pc' | 'box' | 'pkt' | 'L';

export const UNIT_TYPES: UnitType[] = ['kg', 'pc', 'box', 'pkt', 'L'];

export type PaymentMode = 'Cash' | 'UPI' | 'Card' | 'Credit' | 'Split';

export const PAYMENT_MODES: PaymentMode[] = ['Cash', 'UPI', 'Card', 'Credit', 'Split'];

export type OrderStatus = 'Pending' | 'Preparing' | 'Ready' | 'Delivered' | 'Cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Preparing',
  'Ready',
  'Delivered',
  'Cancelled',
];

export type ExpenseCategory =
  | 'Raw Materials'
  | 'Milk & Dairy'
  | 'Dry Fruits'
  | 'Packaging & Boxes'
  | 'Gas & Electricity'
  | 'Staff Wages'
  | 'Shop Rent'
  | 'Maintenance'
  | 'Transport'
  | 'Misc';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Raw Materials',
  'Milk & Dairy',
  'Dry Fruits',
  'Packaging & Boxes',
  'Gas & Electricity',
  'Staff Wages',
  'Shop Rent',
  'Maintenance',
  'Transport',
  'Misc',
];

export type StockMovementType = 'sale' | 'restock' | 'wastage' | 'adjustment' | 'refund' | 'order';

export type NavPage =
  | 'dashboard'
  | 'pos'
  | 'inventory'
  | 'sales'
  | 'orders'
  | 'expenses'
  | 'customers'
  | 'calculator'
  | 'reports'
  | 'settings'
  | 'about'
  | 'contact';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  unit: UnitType;
  price: number;
  costPrice: number;
  stock: number;
  lowStockThreshold: number;
  shelfLifeDays: number;
  icon: string;
  description?: string;
  isActive: boolean;
}

export interface CartItem {
  productId: string;
  name: string;
  unit: UnitType;
  unitPrice: number;
  unitCost: number;
  quantity: number;
  icon: string;
}

export interface BillItem {
  productId: string;
  name: string;
  category: ProductCategory;
  unit: UnitType;
  unitPrice: number;
  unitCost: number;
  quantity: number;
  subtotal: number;
  costTotal: number;
}

export interface SaleBill {
  id: string;
  billNumber: string;
  date: string; // ISO string
  customerId: string | null;
  customerName: string;
  customerPhone?: string;
  items: BillItem[];
  subtotal: number;
  discountType: 'percent' | 'flat';
  discountValue: number;
  discountAmount: number;
  taxEnabled: boolean;
  taxRate: number;
  taxAmount: number;
  roundOff: number;
  total: number;
  totalCost: number;
  profit: number;
  paymentMode: PaymentMode;
  cashPaid: number;
  upiPaid: number;
  cardPaid: number;
  creditAmount: number;
  cashTendered?: number;
  changeReturned?: number;
  status: 'completed' | 'refunded';
  note?: string;
}

export interface StockMovement {
  id: string;
  date: string;
  productId: string;
  productName: string;
  unit: UnitType;
  type: StockMovementType;
  change: number; // positive or negative
  resultingStock: number;
  reason: string;
}

export interface RawMaterial {
  id: string;
  name: string;
  unit: UnitType;
  stock: number;
  lowStockThreshold: number;
  unitCost: number;
  supplier: string;
  lastUpdated: string;
}

export interface Expense {
  id: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  paymentMode: 'Cash' | 'UPI' | 'Card' | 'Bank';
  note?: string;
}

export interface CustomOrderItem {
  name: string;
  quantity: number;
  unit: UnitType;
  unitPrice: number;
  productId?: string;
}

export interface CustomOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  items: CustomOrderItem[];
  totalAmount: number;
  advancePaid: number;
  balanceDue: number;
  status: OrderStatus;
  paymentMode: 'Cash' | 'UPI' | 'Card';
  note?: string;
  linkedBillId?: string;
}

export interface CustomerPayment {
  id: string;
  date: string;
  amount: number;
  mode: 'Cash' | 'UPI' | 'Card';
  note: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  note?: string;
  totalSpent: number;
  visits: number;
  creditBalance: number; // Udhaar due
  createdAt: string;
  payments: CustomerPayment[];
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  phone: string;
  address: string;
  gstNumber: string;
  currency: string;
  taxEnabledDefault: boolean;
  defaultTaxRate: number;
  roundOffDefault: boolean;
  receiptFooter: string;
  showProfitInPOS: boolean;
}

export interface ShopDataState {
  products: Product[];
  bills: SaleBill[];
  stockMovements: StockMovement[];
  rawMaterials: RawMaterial[];
  expenses: Expense[];
  orders: CustomOrder[];
  customers: Customer[];
  settings: ShopSettings;
  nextBillSeq: number;
  nextOrderSeq: number;
}
