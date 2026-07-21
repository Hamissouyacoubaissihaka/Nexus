/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  ADMIN = "ADMIN",
  MANAGER = "MANAGER"
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  phone?: string;
  storeId?: string; // Assigned store for managers
  password?: string;
}

export interface Store {
  id: string;
  name: string;
  managerId: string;
  managerName?: string;
  address: string;
  phone: string;
}

export interface Product {
  id: string;
  barcode?: string;
  name: string;
  category: string;
  costPrice: number;
  sellingPrice: number; // Treated as Selling Price in Unit (Whole Pack)
  sellingPricePiece?: number; // Selling Price in Piece (Single Item)
  piecesPerUnit?: number; // Pieces per unit/carton/box
  lowStockAlert?: number; // Low stock alert threshold
  expirationDate?: string; // Expiration Date (YYYY-MM-DD)
  description: string;
  image?: string;
}

export interface StoreInventory {
  id: string;
  productId: string;
  storeId: string;
  stockQuantity: number;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  outstandingDebt: number; // Cumulative debt balance (FCFA)
}

export interface CustomerDebtLog {
  id: string;
  customerId: string;
  customerName: string;
  timestamp: string; // ISO String
  type: "DEBT_INCREASE" | "PAYMENT" | "INITIAL";
  amountChanged: number;
  previousBalance: number;
  newBalance: number;
  referenceId?: string; // Sale ID or Payment Ref
  notes?: string;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  name: string;
  quantity: number;
  costPrice: number;
  sellingPrice: number;
  unitType?: "UNIT" | "PIECE";
}

export interface Sale {
  id: string;
  reference: string;
  timestamp: string; // ISO String
  storeId: string;
  storeName: string;
  cashierId: string;
  cashierName: string;
  customerName: string;
  customerId?: string;
  subtotal: number;
  tax: number;
  total: number;
  paidAmount: number;
  debtAmount: number; // Balance added to customer debt if paid < total
  netProfit: number;  // sum((sellingPrice - costPrice) * qty)
  items: SaleItem[];
}

export interface Payment {
  id: string;
  customerId: string;
  customerName: string;
  amount: number;
  timestamp: string;
  notes?: string;
}

export interface SystemSettings {
  companyName: string;
  companyLogo: string; // Base64 or placeholder url
  currency: string; // Default: 'FCFA'
  businessAddress: string;
  phone: string;
  receiptHeader: string;
  receiptFooter: string;
  defaultLanguage: "FR" | "EN" | "HA" | "ZM" | "AR";
  theme: "light" | "dark";
  taxRate: number; // percentage, e.g. 19 for Niger VAT or 0 if none
  loginTitle?: string;
  loginSubtitle?: string;
  loginBgStyle?: "default" | "emerald" | "slate" | "indigo" | "amber" | "rose" | "dark-slate" | "dark-oled" | "gold-black";
  showLoginPresets?: boolean;
  requireBillSignature?: boolean;
}

// Multi-language translation schema
export interface Dictionary {
  welcome: string;
  loginTitle: string;
  username: string;
  password: string;
  rememberMe: string;
  forgotPassword: string;
  loginButton: string;
  logout: string;
  dashboard: string;
  pos: string;
  inventory: string;
  customers: string;
  reports: string;
  settings: string;
  todaySales: string;
  todayProfit: string;
  productsInStock: string;
  customersDebt: string;
  storesTitle: string;
  newSale: string;
  customerName: string;
  phone: string;
  optional: string;
  productSearch: string;
  quantity: string;
  subtotal: string;
  amountPaid: string;
  remainingDue: string;
  completeSale: string;
  receipt: string;
  print: string;
  downloadPdf: string;
  reprint: string;
  thankYou: string;
  searchProductPlaceholder: string;
  addStore: string;
  addProduct: string;
  editProduct: string;
  barcode: string;
  category: string;
  purchasePrice: string;
  sellingPrice: string;
  store: string;
  manager: string;
  address: string;
  totalDebt: string;
  payDebt: string;
  salesTrend: string;
  profitTrend: string;
  save: string;
  cancel: string;
  companyName: string;
  companyLogo: string;
  currency: string;
  receiptHeader: string;
  receiptFooter: string;
  language: string;
  theme: string;
  tax: string;
  actions: string;
  bestSellers: string;
  exportCsv: string;
  exportExcel: string;
}
