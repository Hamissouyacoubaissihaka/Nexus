/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import { User, Product, Customer, CustomerDebtLog, UserRole, Sale, Store, StoreInventory, SystemSettings } from "../types";
import { api } from "../lib/api";
import { translations } from "../lib/translations";
import { 
  BarChart2, DollarSign, Users, ShoppingBag, Plus, Edit2, Trash2, 
  Search, Phone, Printer, RefreshCw, Layers, ShieldCheck, CheckCircle2, 
  AlertCircle, X, Check, Save, Settings, Store as StoreIcon, ArrowRight,
  ChevronRight, Download, FileSpreadsheet, Globe, Moon, Sun, Percent, User as UserIcon
} from "lucide-react";
import UserProfileModal from "./UserProfileModal";
import ProfitBreakdownList from "./ProfitBreakdownList";
import { motion, AnimatePresence } from "motion/react";
import { applyTheme, applyBackgroundMode } from "../lib/themes";

const getExpirationBadge = (expDateString?: string) => {
  if (!expDateString) return null;
  const expDate = new Date(expDateString);
  const today = new Date();
  today.setHours(0,0,0,0);
  const diffTime = expDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black bg-rose-500/10 text-rose-600 dark:text-rose-400 mt-1 uppercase tracking-wide border border-rose-200 dark:border-rose-900/50">
        ⚠️ Périmé ({Math.abs(diffDays)}j)
      </span>
    );
  } else if (diffDays <= 30) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-500/10 text-amber-700 dark:text-amber-400 mt-1 uppercase tracking-wide border border-amber-200 dark:border-amber-900/50">
        ⏰ Alerte Péremption ({diffDays}j)
      </span>
    );
  } else {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400 mt-1 border border-zinc-200 dark:border-zinc-700">
        📅 Exp: {new Date(expDateString).toLocaleDateString("fr-FR")}
      </span>
    );
  }
};

interface ManagerDashboardProps {
  currentUser: User;
  onLogout: () => void;
  onProfileUpdate?: (user: User) => void;
}

export default function ManagerDashboard({ currentUser, onLogout, onProfileUpdate }: ManagerDashboardProps) {
  // Tabs: 'pos' | 'inventory' | 'customers' | 'sales'
  const [activeTab, setActiveTab] = useState<"pos" | "inventory" | "customers" | "sales">("pos");
  
  // Localization State
  const [selectedLang, setSelectedLang] = useState<"FR" | "EN" | "HA" | "ZM" | "AR">("FR");

  // Background Mode State
  const [bgMode, setBgMode] = useState<"slate" | "oled">(() => {
    return (localStorage.getItem("alh_naira_bg_mode") as "slate" | "oled") || "slate";
  });

  useEffect(() => {
    applyBackgroundMode(bgMode);
    localStorage.setItem("alh_naira_bg_mode", bgMode);
  }, [bgMode]);

  // System Settings State
  const [settings, setSettings] = useState<SystemSettings>({
    companyName: "Alh Naira & Fils",
    companyLogo: "",
    currency: "FCFA",
    businessAddress: "Avenue du Général de Gaulle, Niamey, Niger",
    phone: "+227 20 73 11 22",
    receiptHeader: "ALH NAIRA BUSINESS ERP\nBIENVENUE AU NIGER",
    receiptFooter: "Merci pour votre confiance!\nChaque franc compte.",
    defaultLanguage: "FR",
    theme: "light",
    taxRate: 0
  });

  // Data Store States
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [inventories, setInventories] = useState<StoreInventory[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);

  // Modal States
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [selectedCustomerLedger, setSelectedCustomerLedger] = useState<{ customer: Customer; ledger: CustomerDebtLog[] } | null>(null);
  const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedSaleReceipt, setSelectedSaleReceipt] = useState<Sale | null>(null);
  const [isExpirationModalOpen, setIsExpirationModalOpen] = useState(false);
  const [expirationFilter, setExpirationFilter] = useState<"all" | "expired" | "expiring">("all");
  const [expirationSearch, setExpirationSearch] = useState("");

  // Form Fields
  const [customerForm, setCustomerForm] = useState({ name: "", phone: "" });
  
  // Payment Submission States
  const [payAmount, setPayAmount] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [payError, setPayError] = useState<string | null>(null);

  // POS State (Single Point of Sale)
  const [posCustomerName, setPosCustomerName] = useState("Client Passager");
  const [posSelectedCustomerId, setPosSelectedCustomerId] = useState<string>("");
  const [posSearchQuery, setPosSearchQuery] = useState("");
  const [posSearchResults, setPosSearchResults] = useState<any[]>([]);
  const [posCart, setPosCart] = useState<{ product: any; quantity: number }[]>([]);
  const [posAmountPaid, setPosAmountPaid] = useState("");
  const [posError, setPosError] = useState<string | null>(null);

  // Filters
  const [inventorySearch, setInventorySearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");

  // Load Lang from storage if exists
  useEffect(() => {
    const saved = localStorage.getItem("alh_naira_lang");
    if (saved) {
      setSelectedLang(saved as any);
    }
  }, []);

  // Sync settings theme
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  // Load standard data
  const loadAllData = async () => {
    setLoading(true);
    try {
      const [sysSettings, storeList, prodList, invList, custList, saleList] = await Promise.all([
        api.getSettings(),
        api.getStores(),
        api.getProducts(),
        api.getInventories(),
        api.getCustomers(),
        api.getTransactions()
      ]);

      setSettings(sysSettings);
      setStores(storeList);
      setProducts(prodList);
      setInventories(invList);
      setCustomers(custList);
      setSales(saleList);

      if (sysSettings.defaultLanguage && !localStorage.getItem("alh_naira_lang")) {
        setSelectedLang(sysSettings.defaultLanguage);
      }
    } catch (e) {
      console.error("Error loading system data", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const t = translations[selectedLang] || translations.FR;

  // Find current manager's store
  const myStore = useMemo(() => {
    return stores.find(s => s.id === currentUser.storeId) || stores[0];
  }, [stores, currentUser]);

  const expirationAlerts = useMemo(() => {
    if (!myStore) return [];
    const today = new Date();
    today.setHours(0,0,0,0);
    return products.map(p => {
      if (!p.expirationDate) return null;
      // check if this store has any stock for this product
      const storeInv = inventories.find(i => i.productId === p.id && i.storeId === myStore.id);
      const qty = storeInv ? storeInv.stockQuantity : 0;
      if (qty === 0) return null; // Only alert for products actually in stock in this manager's store!

      const expDate = new Date(p.expirationDate);
      const diffTime = expDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return {
        product: p,
        diffDays,
        qty,
        isExpired: diffDays < 0,
        isExpiringSoon: diffDays >= 0 && diffDays <= 30
      };
    }).filter((alert): alert is NonNullable<typeof alert> => {
      return alert !== null && (alert.isExpired || alert.isExpiringSoon);
    });
  }, [products, inventories, myStore]);

  // POS Product Autocomplete - filtered for this manager's assigned store!
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (posSearchQuery.trim().length >= 1 && myStore) {
        try {
          const results = await api.searchProductsAcrossInventories(posSearchQuery);
          // Filter results so the manager ONLY sees products stocked in their own store to avoid stock errors!
          const myStoreResults = results.filter((p: any) => p.storeId === myStore.id);
          setPosSearchResults(myStoreResults);
        } catch (e) {
          console.error(e);
        }
      } else {
        setPosSearchResults([]);
      }
    }, 150);

    return () => clearTimeout(delayDebounce);
  }, [posSearchQuery, myStore]);

  // Cart calculations
  const posCartSubtotal = useMemo(() => {
    return posCart.reduce((sum, item) => {
      const price = item.unitType === "PIECE"
        ? (item.product.sellingPricePiece || (item.product.sellingPrice / (item.product.piecesPerUnit || 1)))
        : item.product.sellingPrice;
      return sum + price * item.quantity;
    }, 0);
  }, [posCart]);

  const posCartTax = useMemo(() => {
    return Math.round(posCartSubtotal * (settings.taxRate / 100));
  }, [posCartSubtotal, settings.taxRate]);

  const posCartTotal = useMemo(() => {
    return posCartSubtotal + posCartTax;
  }, [posCartSubtotal, posCartTax]);

  const posRemainingDue = useMemo(() => {
    const paid = Number(posAmountPaid) || 0;
    return Math.max(0, posCartTotal - paid);
  }, [posCartTotal, posAmountPaid]);

  // Customer debt projection
  const posCustomerDebtSummary = useMemo(() => {
    if (!posCustomerName || posCustomerName === "Client Passager") return null;
    const matchedCust = customers.find(c => c && c.name && c.name.toLowerCase() === posCustomerName.toLowerCase().trim());
    const oldDebt = matchedCust ? matchedCust.outstandingDebt : 0;
    const newDebt = posRemainingDue;
    return {
      oldDebt,
      newDebt,
      totalDebt: oldDebt + newDebt
    };
  }, [posCustomerName, posRemainingDue, customers]);

  // Add item to cart
  const handleAddProductToCart = (p: any) => {
    const existingIdx = posCart.findIndex(item => item.product.id === p.id && (item.unitType || "UNIT") === "UNIT");
    if (existingIdx !== -1) {
      const currentQty = posCart[existingIdx].quantity;
      if (currentQty >= p.stockQuantity) {
        alert(`Stock insuffisant. Max disponible: ${p.stockQuantity}`);
        return;
      }
      const updated = [...posCart];
      updated[existingIdx].quantity += 1;
      setPosCart(updated);
    } else {
      if (p.stockQuantity <= 0) {
        alert(`Cet article est épuisé.`);
        return;
      }
      setPosCart([...posCart, { product: p, quantity: 1, unitType: "UNIT" }]);
    }
    setPosSearchQuery("");
    setPosSearchResults([]);
  };

  const handleUpdateCartQty = (idx: number, newQty: number) => {
    if (newQty <= 0) {
      setPosCart(posCart.filter((_, i) => i !== idx));
      return;
    }
    const item = posCart[idx];
    const unitType = item.unitType || "UNIT";
    const pPerU = item.product.piecesPerUnit || 1;
    const stockRequired = unitType === "PIECE" ? newQty / pPerU : newQty;

    if (stockRequired > item.product.stockQuantity) {
      if (unitType === "PIECE") {
        alert(`Stock insuffisant. ${item.product.stockQuantity} cartons disponibles (${Math.floor(item.product.stockQuantity * pPerU)} pièces).`);
      } else {
        alert(`Le stock est de seulement ${item.product.stockQuantity} unités.`);
      }
      return;
    }
    const updated = [...posCart];
    updated[idx].quantity = newQty;
    setPosCart(updated);
  };

  const handleUpdateCartUnitType = (idx: number, unitType: "UNIT" | "PIECE") => {
    const updated = [...posCart];
    const item = updated[idx];
    const pPerU = item.product.piecesPerUnit || 1;

    // Check if switching unit type violates stock limit
    const stockRequired = unitType === "PIECE" ? item.quantity / pPerU : item.quantity;
    if (stockRequired > item.product.stockQuantity) {
      alert(`Stock insuffisant pour passer en ${unitType === "PIECE" ? "Pièces" : "Unités"}.`);
      return;
    }

    updated[idx].unitType = unitType;
    setPosCart(updated);
  };

  const handleRemoveFromCart = (idx: number) => {
    setPosCart(posCart.filter((_, i) => i !== idx));
  };

  // Checkout POS Sale
  const handleCheckoutPOS = async (e: React.FormEvent) => {
    e.preventDefault();
    setPosError(null);

    if (posCart.length === 0) {
      setPosError("Votre panier est vide");
      return;
    }

    if (!myStore) {
      setPosError("Aucun dépôt n'est assigné à votre compte.");
      return;
    }

    if (posAmountPaid === "" || Number(posAmountPaid) < 0) {
      setPosError("Veuillez entrer un montant payé valide");
      return;
    }

    setSaveLoading(true);
    try {
      const payload = {
        cashierId: currentUser.id,
        storeId: myStore.id,
        customerName: posCustomerName.trim() || "Client Passager",
        customerId: posSelectedCustomerId || undefined,
        items: posCart.map(item => ({
          productId: item.product.id,
          quantity: item.quantity,
          unitType: item.unitType || "UNIT"
        })),
        paidAmount: Number(posAmountPaid)
      };

      const resultSale = await api.checkout(payload);

      setPosCart([]);
      setPosAmountPaid("");
      setPosCustomerName("Client Passager");
      setPosSelectedCustomerId("");
      
      await loadAllData();

      // Show receipt
      setSelectedSaleReceipt(resultSale);
      setIsReceiptModalOpen(true);
    } catch (err: any) {
      setPosError(err.message || "Erreur de validation");
    } finally {
      setSaveLoading(false);
    }
  };

  // Add Customer
  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerForm.name) return;

    setSaveLoading(true);
    try {
      const newCust = await api.addCustomer(customerForm.name, customerForm.phone);
      setIsCustomerModalOpen(false);
      setCustomerForm({ name: "", phone: "" });
      await loadAllData();
      setPosCustomerName(newCust.name);
      setPosSelectedCustomerId(newCust.id);
    } catch (e: any) {
      alert(e.message || "Erreur");
    } finally {
      setSaveLoading(false);
    }
  };

  // Open ledger
  const handleOpenLedger = async (customerId: string) => {
    setPayError(null);
    setPayAmount("");
    setPayNotes("");
    try {
      const data = await api.getCustomerLedger(customerId);
      setSelectedCustomerLedger(data);
      setIsLedgerModalOpen(true);
    } catch (e) {
      console.error(e);
      alert("Erreur");
    }
  };

  // Repay Customer Debt
  const handlePayDebtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError(null);

    if (!selectedCustomerLedger) return;
    const amountNum = parseFloat(payAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setPayError("Veuillez entrer un montant valide");
      return;
    }

    if (amountNum > selectedCustomerLedger.customer.outstandingDebt) {
      setPayError(`Dépasse la dette active`);
      return;
    }

    setSaveLoading(true);
    try {
      await api.payCustomerDebt(selectedCustomerLedger.customer.id, amountNum, payNotes);
      setPayAmount("");
      setPayNotes("");
      const data = await api.getCustomerLedger(selectedCustomerLedger.customer.id);
      setSelectedCustomerLedger(data);
      await loadAllData();
    } catch (err: any) {
      setPayError(err.message || "Erreur");
    } finally {
      setSaveLoading(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleDownloadReceipt = () => {
    if (!selectedSaleReceipt) return;
    const sale = selectedSaleReceipt;
    const isDebt = sale.debtAmount > 0;
    const itemsRows = sale.items.map((item: any) => `
      <tr style="border-bottom: 1px solid #f4f4f5;">
        <td style="padding: 8px 0; text-align: left;">
          <span style="font-weight: bold; color: #09090b; display: block; font-size: 11px;">${item.name}</span>
          <span style="font-size: 9px; color: #71717a;">${item.sellingPrice.toLocaleString()} ${settings.currency}</span>
        </td>
        <td style="padding: 8px 0; text-align: center; font-weight: bold; font-family: monospace;">${item.quantity}</td>
        <td style="padding: 8px 0; text-align: right; font-weight: 900; font-family: monospace;">${(item.sellingPrice * item.quantity).toLocaleString()}</td>
      </tr>
    `).join('');

    const barcodeLines = Array.from({ length: 30 }).map(() => {
      const w = [1, 2, 4, 1, 2, 3, 1, 4, 2, 1, 3, 2, 1, 4, 1, 2, 1, 3, 4, 1, 2, 1, 1, 3, 2, 4, 1, 2, 1][Math.floor(Math.random() * 29)];
      return `<div style="background-color: #27272a; width: ${w}px; height: 32px; margin-right: 1px;"></div>`;
    }).join('');

    const logoHtml = settings.companyLogo ? `
      <img style="height: 56px; width: 56px; object-fit: contain; border-radius: 12px; border: 1px solid #e4e4e7; padding: 4px; background-color: #f9fafb; margin-bottom: 8px;" src="${settings.companyLogo}" alt="Logo">
    ` : `
      <div style="height: 40px; width: 40px; border-radius: 50%; background-color: #ecfdf5; color: #065f46; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-size: 16px; margin-bottom: 8px;">${settings.companyName.substring(0, 2).toUpperCase()}</div>
    `;

    const htmlContent = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reçu ${sale.reference}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      background-color: #f4f4f5;
      padding: 20px;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
    }
    .receipt-card {
      background-color: #ffffff;
      border: 1px solid #e4e4e7;
      border-radius: 16px;
      width: 100%;
      max-width: 380px;
      padding: 24px;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);
      position: relative;
      box-sizing: border-box;
    }
    .top-bar {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 6px;
      background-color: #059669;
      border-top-left-radius: 16px;
      border-top-right-radius: 16px;
    }
    .stamp {
      position: absolute;
      top: 50px;
      right: 20px;
      transform: rotate(12deg);
      opacity: 0.15;
      border: 3px solid ${isDebt ? '#e11d48' : '#059669'};
      color: ${isDebt ? '#e11d48' : '#059669'};
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 2px;
      padding: 4px 8px;
      border-radius: 4px;
      text-transform: uppercase;
    }
    .header {
      text-align: center;
      border-bottom: 1px solid #e4e4e7;
      padding-bottom: 16px;
      margin-bottom: 16px;
    }
    .company-name {
      font-weight: 800;
      font-size: 14px;
      color: #09090b;
      margin: 0 0 4px 0;
      text-transform: uppercase;
    }
    .receipt-header {
      font-size: 10px;
      color: #71717a;
      white-space: pre-line;
      line-height: 1.4;
      margin: 0;
    }
    .meta-grid {
      display: grid;
      grid-template-cols: 1fr 1fr;
      gap: 12px;
      font-size: 10px;
      color: #52525b;
      margin-bottom: 16px;
    }
    .meta-item {
      display: flex;
      flex-direction: column;
    }
    .meta-label {
      font-size: 8px;
      color: #a1a1aa;
      text-transform: uppercase;
      font-weight: bold;
      letter-spacing: 0.5px;
      margin-bottom: 2px;
    }
    .meta-value {
      font-weight: bold;
      color: #09090b;
    }
    .table-container {
      border-top: 1px solid #e4e4e7;
      border-bottom: 1px solid #e4e4e7;
      padding: 12px 0;
      margin-bottom: 16px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      font-size: 8px;
      color: #a1a1aa;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding-bottom: 8px;
    }
    .totals-container {
      font-size: 10px;
      color: #52525b;
      margin-bottom: 16px;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 6px;
    }
    .final-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background-color: #f9fafb;
      border-top: 1px solid #e4e4e7;
      border-bottom: 1px solid #e4e4e7;
      padding: 8px;
      border-radius: 8px;
      margin: 8px 0;
    }
    .final-label {
      font-weight: bold;
      color: #09090b;
      text-transform: uppercase;
      font-size: 9px;
      letter-spacing: 0.5px;
    }
    .final-value {
      font-weight: 900;
      font-size: 12px;
      color: #059669;
    }
    .footer {
      text-align: center;
      border-top: 1px solid #e4e4e7;
      padding-top: 16px;
    }
    .thank-you {
      font-weight: 800;
      font-size: 10px;
      color: #09090b;
      text-transform: uppercase;
      margin: 0 0 4px 0;
    }
    .footer-text {
      font-size: 9px;
      color: #71717a;
      white-space: pre-line;
      line-height: 1.4;
      margin: 0;
    }
    .barcode-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-top: 12px;
    }
    .barcode-lines {
      display: flex;
      justify-content: center;
      height: 32px;
    }
    .barcode-label {
      font-size: 7px;
      font-family: monospace;
      letter-spacing: 4px;
      color: #71717a;
      text-transform: uppercase;
      margin-top: 4px;
    }
    .print-btn {
      display: block;
      width: 100%;
      padding: 10px;
      background-color: #f59e0b;
      color: #000000;
      border: none;
      border-radius: 8px;
      font-size: 11px;
      font-weight: bold;
      text-align: center;
      cursor: pointer;
      margin-top: 16px;
      text-transform: uppercase;
    }
    @media print {
      body {
        background-color: white;
        padding: 0;
      }
      .receipt-card {
        border: none;
        box-shadow: none;
        max-width: 100%;
        padding: 0;
      }
      .print-btn {
        display: none;
      }
    }
  </style>
</head>
<body>
  <div class="receipt-card">
    <div class="top-bar"></div>
    <div class="stamp">${isDebt ? 'Dette' : 'Payé'}</div>
    
    <div class="header">
      ${logoHtml}
      <h1 class="company-name">${settings.companyName}</h1>
      <p class="receipt-header">${settings.receiptHeader}</p>
      <p style="font-size: 8px; color: #a1a1aa; margin: 4px 0 0 0;">${settings.businessAddress} | Tél: ${settings.phone}</p>
    </div>

    <div class="meta-grid">
      <div class="meta-item">
        <span class="meta-label">Référence Reçu</span>
        <span class="meta-value" style="font-family: monospace;">${sale.reference}</span>
      </div>
      <div class="meta-item" style="text-align: right;">
        <span class="meta-label">Date & Heure</span>
        <span class="meta-value">${new Date(sale.timestamp).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
      </div>
      <div class="meta-item" style="border-top: 1px solid #f4f4f5; padding-top: 6px;">
        <span class="meta-label">Client</span>
        <span class="meta-value">${sale.customerName}</span>
      </div>
      <div class="meta-item" style="text-align: right; border-top: 1px solid #f4f4f5; padding-top: 6px;">
        <span class="meta-label">Dépôt / Caissier</span>
        <span class="meta-value">${sale.storeName} (${sale.cashierName})</span>
      </div>
    </div>

    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th style="text-align: left; width: 55%;">Article</th>
            <th style="text-align: center; width: 15%;">Qté</th>
            <th style="text-align: right; width: 30%;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>
    </div>

    <div class="totals-container">
      <div class="total-row">
        <span>Sous-total:</span>
        <span style="font-family: monospace; font-weight: bold;">${sale.subtotal.toLocaleString()} ${settings.currency}</span>
      </div>
      ${sale.tax > 0 ? `
        <div class="total-row">
          <span>Taxe / Haraji (${settings.taxRate}%):</span>
          <span style="font-family: monospace; font-weight: bold;">${sale.tax.toLocaleString()} ${settings.currency}</span>
        </div>
      ` : ''}
      <div class="final-row">
        <span class="final-label">Montant Final</span>
        <span class="final-value" style="font-family: monospace;">${sale.total.toLocaleString()} ${settings.currency}</span>
      </div>
      <div class="total-row">
        <span>Montant Versé :</span>
        <span style="font-family: monospace; font-weight: bold;">${sale.paidAmount.toLocaleString()} ${settings.currency}</span>
      </div>
      ${isDebt ? `
        <div class="total-row" style="color: #e11d48; font-weight: bold; background-color: #fff1f2; padding: 4px; border-radius: 4px;">
          <span>Dette restante :</span>
          <span style="font-family: monospace; font-weight: 900;">${sale.debtAmount.toLocaleString()} ${settings.currency}</span>
        </div>
      ` : `
        <div class="total-row" style="color: #059669; font-weight: bold; background-color: #ecfdf5; padding: 4px; border-radius: 4px;">
          <span>Statut :</span>
          <span style="font-size: 8px; letter-spacing: 1px; font-weight: 900;">SOLDE INTEGRAL</span>
        </div>
      `}
    </div>

    <div class="footer">
      <h2 class="thank-you">${t.thankYou}</h2>
      <p class="footer-text">${settings.receiptFooter}</p>
      
      <div class="barcode-container">
        <div class="barcode-lines">
          ${barcodeLines}
        </div>
        <span class="barcode-label">${sale.reference}</span>
      </div>
    </div>
    
    <button class="print-btn" onclick="window.print()">Imprimer Reçu / Print Receipt</button>
  </div>
</body>
</html>
    `;

    // Create Blob and download
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Recu_${sale.reference}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setIsReceiptModalOpen(false);
  };

  // Filter listings
  const filteredMyProductsList = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = (p.name || "").toLowerCase().includes(inventorySearch.toLowerCase()) ||
                            (p.barcode && p.barcode.includes(inventorySearch)) ||
                            (p.category && p.category.toLowerCase().includes(inventorySearch.toLowerCase()));
      return matchesSearch;
    });
  }, [products, inventorySearch]);

  const filteredCustomersList = useMemo(() => {
    return customers.filter(c => {
      return c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
             (c.phone && c.phone.includes(customerSearch));
    });
  }, [customers, customerSearch]);

  // Sales list filtered ONLY for this store!
  const myStoreSales = useMemo(() => {
    if (!myStore) return [];
    return sales.filter(s => s.storeId === myStore.id);
  }, [sales, myStore]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center justify-center gap-3 text-zinc-500">
        <RefreshCw className="h-8 w-8 animate-spin text-emerald-600" />
        <span className="text-sm font-semibold tracking-wider font-mono">Chargement de la Caisse...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans flex flex-col transition-colors duration-200 dark">
      
      {/* Top Banner Header */}
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          {settings.companyLogo ? (
            <img src={settings.companyLogo} alt="Logo" className="h-11 w-11 object-contain rounded-2xl border border-zinc-200 dark:border-zinc-800 p-0.5 bg-white shadow-sm" referrerPolicy="no-referrer" />
          ) : (
            <div className="p-2.5 bg-emerald-600 text-white rounded-2xl flex items-center justify-center shadow-md">
              <StoreIcon className="h-6 w-6" />
            </div>
          )}
          <div>
            <h1 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-white">
              {settings.companyName} — Caisse POS
            </h1>
            <button 
              onClick={() => setIsProfileModalOpen(true)}
              className="text-xs text-zinc-400 font-medium flex items-center gap-1 mt-0.5 hover:text-amber-500 transition-colors cursor-pointer"
              title="Cliquer pour gérer votre profil et thème"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Point de Vente: <span className="font-extrabold text-emerald-600">{myStore?.name || "Boutique"}</span> | Caissier: <span className="font-bold underline underline-offset-2 decoration-amber-500/50">{currentUser.name}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* User Settings & Theme Profile Button */}
          <button
            onClick={() => setIsProfileModalOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-xl text-xs font-bold text-amber-500 transition-all cursor-pointer shadow-sm"
            title="Mon Profil & Paramètres du Thème"
          >
            <UserIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Profil & Thème</span>
          </button>
          {/* Language Switcher */}
          <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 rounded-xl text-xs">
            <Globe className="h-3.5 w-3.5 text-emerald-600" />
            <select
              value={selectedLang}
              onChange={(e) => {
                const l = e.target.value as any;
                setSelectedLang(l);
                localStorage.setItem("alh_naira_lang", l);
              }}
              className="bg-transparent border-none font-bold text-zinc-700 dark:text-zinc-300 focus:outline-none cursor-pointer"
            >
              <option value="FR">FR</option>
              <option value="EN">EN</option>
              <option value="HA">HA</option>
              <option value="ZM">ZM</option>
              <option value="AR">AR</option>
            </select>
          </div>

          {/* Background Switcher */}
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 p-0.5 rounded-xl text-xs">
            <button
              type="button"
              onClick={() => setBgMode("slate")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${bgMode === "slate" ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white shadow-sm" : "text-zinc-400"}`}
              title="Sombre Ardoise (Slate)"
            >
              Ardoise
            </button>
            <button
              type="button"
              onClick={() => setBgMode("oled")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${bgMode === "oled" ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white shadow-sm" : "text-zinc-400"}`}
              title="Noir Profond (OLED)"
            >
              Noir OLED
            </button>
          </div>

          <button 
            onClick={loadAllData}
            className="p-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-200 transition-colors text-zinc-600 dark:text-zinc-300"
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          {expirationAlerts.length > 0 && (
            <button
              onClick={() => setIsExpirationModalOpen(true)}
              className="relative p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-xl transition-all cursor-pointer flex items-center justify-center text-rose-500 group animate-pulse"
              title="Alertes de péremption de produits"
            >
              <AlertCircle className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-black h-4 w-4 rounded-full flex items-center justify-center border border-[#101015]">
                {expirationAlerts.length}
              </span>
            </button>
          )}

          <button
            onClick={onLogout}
            className="px-4 py-2 bg-rose-600/10 hover:bg-rose-600/20 border border-rose-500/30 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
          >
            {t.logout}
          </button>
        </div>
      </header>

      {/* Tabs navigation */}
      <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-6 py-1 flex gap-1 overflow-x-auto shadow-sm">
        <button
          onClick={() => setActiveTab("pos")}
          className={`px-4 py-3 text-sm font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === "pos" ? "border-emerald-600 text-emerald-600 dark:text-emerald-500" : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"}`}
        >
          {t.pos}
        </button>
        <button
          onClick={() => setActiveTab("inventory")}
          className={`px-4 py-3 text-sm font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === "inventory" ? "border-emerald-600 text-emerald-600 dark:text-emerald-500" : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"}`}
        >
          {t.inventory}
        </button>
        <button
          onClick={() => setActiveTab("customers")}
          className={`px-4 py-3 text-sm font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === "customers" ? "border-emerald-600 text-emerald-600 dark:text-emerald-500" : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"}`}
        >
          {t.customers}
        </button>
        <button
          onClick={() => setActiveTab("sales")}
          className={`px-4 py-3 text-sm font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === "sales" ? "border-emerald-600 text-emerald-600 dark:text-emerald-500" : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"}`}
        >
          Registre des Ventes ({myStore?.name})
        </button>
      </nav>

      {/* Primary Workspace */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
        
        {/* TAB 1: POINT OF SALE FORM */}
        {activeTab === "pos" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left: Auto-Complete search & cart details */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
                <h3 className="font-extrabold text-base mb-4 flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-emerald-600" /> {t.newSale}
                </h3>

                {posError && (
                  <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 p-4">
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold text-center">{posError}</p>
                  </div>
                )}

                <div className="space-y-4">
                  {/* Customer Selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">
                        {t.customerName}
                      </label>
                      <select
                        value={posCustomerName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPosCustomerName(val);
                          const matched = customers.find(c => c.name === val);
                          setPosSelectedCustomerId(matched ? matched.id : "");
                        }}
                        className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
                      >
                        <option value="Client Passager">Client Passager (Comptant)</option>
                        {customers.map(c => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-end">
                      <button
                        onClick={() => setIsCustomerModalOpen(true)}
                        className="w-full py-2.5 bg-zinc-100 dark:bg-zinc-850 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-xl text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Plus className="h-4 w-4 text-emerald-500" /> Ajouter un nouveau client
                      </button>
                    </div>
                  </div>

                  {/* Autocomplete Product Search input */}
                  <div className="relative pt-2">
                    <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">
                      {t.productSearch}
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                      <input
                        type="text"
                        value={posSearchQuery}
                        onChange={(e) => setPosSearchQuery(e.target.value)}
                        placeholder={t.searchProductPlaceholder}
                        className="w-full pl-10 pr-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
                      />
                    </div>

                    {/* Autocomplete Dropdown List */}
                    {posSearchResults.length > 0 && (
                      <div className="absolute z-20 left-0 right-0 mt-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-xl max-h-60 overflow-y-auto divide-y divide-zinc-100">
                        {posSearchResults.map(p => (
                          <button
                            key={p.id}
                            onClick={() => handleAddProductToCart(p)}
                            className="w-full text-left px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-950 transition-colors flex items-center justify-between"
                          >
                            <div className="truncate pr-3">
                              <span className="text-sm font-bold text-zinc-900 dark:text-white block truncate">{p.name}</span>
                              <span className="text-[10px] text-zinc-400 block mt-0.5">
                                Dépôt: <span className="font-bold text-zinc-600 dark:text-zinc-300">{p.storeName}</span> (Gérant: {p.managerName})
                              </span>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xs font-black text-emerald-600 block">
                                Gros: {p.sellingPrice.toLocaleString()} {settings.currency}
                              </span>
                              {(p.sellingPricePiece !== undefined || (p.piecesPerUnit && p.piecesPerUnit > 1)) && (
                                <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400 block mt-0.5">
                                  Détail: {(p.sellingPricePiece || Math.round(p.sellingPrice / (p.piecesPerUnit || 1))).toLocaleString()} {settings.currency} /pc
                                </span>
                              )}
                              <span className={`text-[10px] font-bold block mt-0.5 ${p.stockQuantity <= 0 ? 'text-rose-500' : 'text-zinc-400'}`}>
                                Stock: {p.stockQuantity} U {p.piecesPerUnit && p.piecesPerUnit > 1 && `(${Math.floor(p.stockQuantity * p.piecesPerUnit)} pcs)`}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* POS Cart list */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">Panier de Vente</span>
                  <span className="text-xs font-bold text-zinc-400">{posCart.length} articles</span>
                </div>

                {posCart.length === 0 ? (
                  <div className="p-12 text-center text-zinc-400">
                    <ShoppingBag className="h-10 w-10 text-zinc-300 mx-auto mb-2" />
                    <p className="text-sm font-bold">Le panier est vide</p>
                    <p className="text-xs text-zinc-400 mt-1">Saisissez un nom de produit ci-dessus pour commencer.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {posCart.map((item, idx) => {
                      const itemPrice = item.unitType === "PIECE"
                        ? (item.product.sellingPricePiece || (item.product.sellingPrice / (item.product.piecesPerUnit || 1)))
                        : item.product.sellingPrice;
                      const rowTotal = itemPrice * item.quantity;
                      
                      return (
                        <div key={`${item.product.id}-${item.unitType}`} className="p-4 flex items-center justify-between gap-4">
                          <div className="truncate flex-1">
                            <span className="text-sm font-bold text-zinc-900 dark:text-white block truncate">{item.product.name}</span>
                            <div className="text-[10px] text-zinc-400 flex flex-wrap gap-x-2 gap-y-1 mt-1 font-mono">
                              <span>Dépôt: <span className="font-bold text-zinc-600 dark:text-zinc-300">{item.product.storeName}</span></span>
                              <span>|</span>
                              <span>Prix Unitaire: <span className="font-bold text-emerald-600">{itemPrice.toLocaleString()} {settings.currency} /{item.unitType === "PIECE" ? "pc" : "U"}</span></span>
                              <span>|</span>
                              <span>Dispo: <span className="font-bold text-zinc-600 dark:text-zinc-300">
                                {item.unitType === "PIECE" && item.product.piecesPerUnit 
                                  ? `${Math.floor(item.product.stockQuantity * item.product.piecesPerUnit)} pièces` 
                                  : `${item.product.stockQuantity} cartons`
                                }
                              </span></span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            {/* Toggle Gros/Détail */}
                            {item.product.piecesPerUnit && item.product.piecesPerUnit > 1 && (
                              <div className="flex bg-zinc-100 dark:bg-zinc-800/60 p-0.5 rounded-lg text-[10px] font-bold">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateCartUnitType(idx, "UNIT")}
                                  className={`px-2 py-0.5 rounded-md cursor-pointer transition-all ${item.unitType !== "PIECE" ? "bg-white dark:bg-zinc-900 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-400"}`}
                                >
                                  Gros (U)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateCartUnitType(idx, "PIECE")}
                                  className={`px-2 py-0.5 rounded-md cursor-pointer transition-all ${item.unitType === "PIECE" ? "bg-white dark:bg-zinc-900 shadow-sm text-teal-600 dark:text-teal-400" : "text-zinc-400"}`}
                                >
                                  Détail (pc)
                                </button>
                              </div>
                            )}

                            {/* Quantity control */}
                            <div className="flex items-center border border-zinc-200 dark:border-zinc-700 rounded-xl bg-zinc-50 dark:bg-zinc-950 overflow-hidden">
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(idx, item.quantity - 1)}
                                className="px-2.5 py-1 hover:bg-zinc-200 dark:hover:bg-zinc-800 font-black text-sm"
                              >
                                -
                              </button>
                              <span className="px-3 font-bold text-sm text-zinc-800 dark:text-white">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(idx, item.quantity + 1)}
                                className="px-2.5 py-1 hover:bg-zinc-200 dark:hover:bg-zinc-800 font-black text-sm"
                              >
                                +
                              </button>
                            </div>

                            <span className="text-sm font-black text-zinc-900 dark:text-white w-20 text-right">
                              {rowTotal.toLocaleString()}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleRemoveFromCart(idx)}
                              className="p-1.5 text-zinc-400 hover:text-rose-500 rounded-lg cursor-pointer"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Payments & Debt Calculations */}
            <div className="space-y-4">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-zinc-500 border-b pb-2">
                  Section de Paiement
                </h3>

                <div className="space-y-3.5">
                  <div className="flex justify-between items-center text-zinc-500 text-sm">
                    <span>Sous-total</span>
                    <span className="font-bold text-zinc-800 dark:text-zinc-200">{posCartSubtotal.toLocaleString()} {settings.currency}</span>
                  </div>

                  {settings.taxRate > 0 && (
                    <div className="flex justify-between items-center text-zinc-500 text-sm">
                      <span>Haraji (Taxe {settings.taxRate}%)</span>
                      <span className="font-bold text-zinc-800 dark:text-zinc-200">{posCartTax.toLocaleString()} {settings.currency}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-2 border-t border-dashed">
                    <span className="text-zinc-900 dark:text-white font-extrabold text-sm">Total Général</span>
                    <span className="font-black text-xl text-emerald-600">{posCartTotal.toLocaleString()} {settings.currency}</span>
                  </div>

                  {/* Payment Input */}
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1.5">
                      {t.amountPaid}
                    </label>
                    <input
                      type="number"
                      value={posAmountPaid}
                      onChange={(e) => setPosAmountPaid(e.target.value)}
                      placeholder="0 FCFA"
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-lg font-black placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-emerald-600"
                    />
                  </div>

                  {/* Debt Calculator projection */}
                  <div className="p-4 bg-zinc-50 dark:bg-zinc-950/50 rounded-xl border space-y-2">
                    <div className="flex justify-between items-center text-xs text-zinc-500">
                      <span>Reste à payer (Dette)</span>
                      <span className={`font-extrabold text-xs ${posRemainingDue > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {posRemainingDue.toLocaleString()} {settings.currency}
                      </span>
                    </div>

                    {posCustomerDebtSummary && (
                      <div className="pt-2 border-t space-y-1 text-[11px] font-mono">
                        <div className="flex justify-between text-zinc-400">
                          <span>Ancienne Dette</span>
                          <span>{posCustomerDebtSummary.oldDebt.toLocaleString()} {settings.currency}</span>
                        </div>
                        <div className="flex justify-between text-rose-500 font-bold">
                          <span>Nouvelle Dette</span>
                          <span>+ {posCustomerDebtSummary.newDebt.toLocaleString()} {settings.currency}</span>
                        </div>
                        <div className="flex justify-between text-zinc-900 dark:text-white font-black pt-1 border-t text-xs">
                          <span>Dette Totale</span>
                          <span>{posCustomerDebtSummary.totalDebt.toLocaleString()} {settings.currency}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submit sale */}
                  <button
                    onClick={handleCheckoutPOS}
                    disabled={saveLoading || posCart.length === 0}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-sm font-black tracking-wide shadow-lg shadow-emerald-600/10 transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    {saveLoading ? "Traitement..." : t.completeSale}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INVENTORY STOCK CONTROL */}
        {activeTab === "inventory" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold">Catalogue des Produits & Stocks</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Consultez les stocks disponibles dans votre dépôt de vente ({myStore?.name}).</p>
            </div>

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={inventorySearch}
                onChange={(e) => setInventorySearch(e.target.value)}
                placeholder="Rechercher par nom, code-barres, catégorie..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm placeholder-zinc-400 focus:outline-none shadow-sm"
              />
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-zinc-500">
                  <thead className="text-xs uppercase text-zinc-400 border-b bg-zinc-50 dark:bg-zinc-950/40">
                    <tr>
                      <th className="py-3.5 px-4 font-bold">Produit</th>
                      <th className="py-3.5 px-4 font-bold">Code / Catégorie</th>
                      <th className="py-3.5 px-4 font-bold text-right">Prix de Vente</th>
                      <th className="py-3.5 px-4 font-bold text-center">Quantité Disponible</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {filteredMyProductsList.map(p => {
                      const invQty = inventories.find(i => i.productId === p.id && i.storeId === myStore?.id)?.stockQuantity || 0;
                      const threshold = p.lowStockAlert !== undefined ? p.lowStockAlert : 10;
                      const isLow = invQty <= threshold;
                      return (
                        <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/10">
                          <td className="py-4 px-4 font-bold text-zinc-900 dark:text-white">
                            <span className="block">{p.name}</span>
                            {p.description && <span className="block font-normal text-[10px] text-zinc-400 mt-0.5 truncate max-w-xs">{p.description}</span>}
                            {getExpirationBadge(p.expirationDate)}
                          </td>
                          <td className="py-4 px-4 text-xs font-mono">
                            <span className="block font-bold">{p.category}</span>
                            <span className="text-zinc-400">{p.barcode || "N/A"}</span>
                          </td>
                          <td className="py-4 px-4 text-right font-mono font-extrabold text-emerald-600">
                            <span className="block">{p.sellingPrice.toLocaleString()} {settings.currency} <span className="text-[9px] text-zinc-400 font-normal">/U</span></span>
                            {p.sellingPricePiece !== undefined && (
                              <span className="block text-xs text-teal-600 dark:text-teal-400 font-bold">
                                {p.sellingPricePiece.toLocaleString()} {settings.currency} <span className="text-[9px] text-zinc-400 font-normal">/pc</span>
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className={`inline-flex px-2.5 py-1 rounded text-xs font-bold ${invQty === 0 ? 'bg-rose-500/10 text-rose-500' : isLow ? 'bg-rose-500/10 text-rose-600 border border-rose-200 dark:border-rose-900/50' : 'bg-emerald-500/10 text-emerald-500'}`}>
                              {invQty} pcs
                            </span>
                            {isLow && invQty > 0 && (
                              <span className="block text-[9px] text-rose-500 font-black uppercase tracking-wider mt-1">⚠️ Stock Bas</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CUSTOMER DEBTS */}
        {activeTab === "customers" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold">{t.customers}</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Suivi en temps réel des encours de crédit et historique des versements.</p>
            </div>

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Rechercher un client par son nom ou son numéro..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm focus:outline-none shadow-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCustomersList.map(c => (
                <div key={c.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-zinc-900 dark:text-white">{c.name}</h4>
                      {c.phone && <p className="text-xs text-zinc-400 font-mono mt-0.5 flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone}</p>}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl flex items-center justify-between bg-zinc-50 dark:bg-zinc-950/60 border">
                    <span className="text-xs font-bold text-zinc-400">{t.totalDebt}</span>
                    <span className={`font-black text-sm ${c.outstandingDebt > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {c.outstandingDebt.toLocaleString()} {settings.currency}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenLedger(c.id)}
                      className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer text-center"
                    >
                      Consulter / Règlement
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: SALES LOG (FILTERED FOR THIS ASSIGNED STORE ONLY) */}
        {activeTab === "sales" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold">Registre des Ventes ({myStore?.name})</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Historique complet des transactions validées dans votre dépôt de vente.</p>
            </div>

            {/* Profit Analysis for Manager Store */}
            <ProfitBreakdownList sales={myStoreSales} stores={myStore ? [myStore] : stores} currency={settings.currency} />

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-zinc-500">
                  <thead className="uppercase text-zinc-400 border-b bg-zinc-50 dark:bg-zinc-950/40">
                    <tr>
                      <th className="py-3 px-4">Référence</th>
                      <th className="py-3 px-4">Date & Heure</th>
                      <th className="py-3 px-4">Client</th>
                      <th className="py-3 px-4 text-right">Total Général</th>
                      <th className="py-3 px-4 text-right">Versé (Cash)</th>
                      <th className="py-3 px-4 text-right">Dette Restante</th>
                      <th className="py-3 px-4 text-center">Ticket</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 font-medium">
                    {myStoreSales.map(s => (
                      <tr key={s.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/10">
                        <td className="py-4 px-4 font-mono text-zinc-900 dark:text-white font-bold">{s.reference}</td>
                        <td className="py-4 px-4 text-zinc-400">{new Date(s.timestamp).toLocaleString()}</td>
                        <td className="py-4 px-4 font-bold">{s.customerName}</td>
                        <td className="py-4 px-4 text-right text-emerald-600 font-bold">{s.total.toLocaleString()} {settings.currency}</td>
                        <td className="py-4 px-4 text-right">{s.paidAmount.toLocaleString()} {settings.currency}</td>
                        <td className="py-4 px-4 text-right text-rose-600 font-bold">{s.debtAmount.toLocaleString()} {settings.currency}</td>
                        <td className="py-4 px-4 text-center">
                          <button
                            onClick={() => {
                              setSelectedSaleReceipt(s);
                              setIsReceiptModalOpen(true);
                            }}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* --- ALL MODALS --- */}

      {/* 1. NEW CUSTOMER MODAL */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative">
            <button onClick={() => setIsCustomerModalOpen(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600"><X className="h-5 w-5" /></button>
            <h4 className="font-extrabold text-base mb-4">Créer un Nouveau Compte Client</h4>

            <form onSubmit={handleAddCustomer} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-1">Nom Complet</label>
                <input
                  type="text"
                  required
                  value={customerForm.name}
                  onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-1">Numéro de Téléphone (Optionnel)</label>
                <input
                  type="text"
                  value={customerForm.phone}
                  onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                  placeholder="+227 96 11 22 33"
                />
              </div>

              <button type="submit" className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl">Ajouter & Sélectionner</button>
            </form>
          </div>
        </div>
      )}

      {/* 2. LEDGER LOGS & DEBT PAYMENTS */}
      {isLedgerModalOpen && selectedCustomerLedger && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 max-w-2xl w-full shadow-2xl relative my-8">
            <button onClick={() => setIsLedgerModalOpen(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600"><X className="h-5 w-5" /></button>
            
            <h4 className="font-extrabold text-base mb-1">Grand Livre des Dettes</h4>
            <span className="text-xs text-zinc-400 block mb-4">Client: <span className="font-bold text-zinc-700 dark:text-zinc-200">{selectedCustomerLedger.customer.name}</span> | Solde: <span className="font-bold text-rose-500">{selectedCustomerLedger.customer.outstandingDebt.toLocaleString()} {settings.currency}</span></span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              
              {/* Payment details */}
              <div className="p-4 bg-zinc-50 dark:bg-zinc-950/60 border rounded-xl space-y-3.5 text-xs">
                <span className="block font-bold text-zinc-500 uppercase">Régler une partie ou totalité</span>
                
                {payError && <div className="p-2.5 bg-rose-50 text-rose-600 font-bold border border-rose-200 rounded-lg">{payError}</div>}

                <form onSubmit={handlePayDebtSubmit} className="space-y-3">
                  <div>
                    <label className="block mb-1 font-bold">Montant Versé (FCFA)</label>
                    <input
                      type="number"
                      required
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="w-full px-2.5 py-2 border rounded-lg font-extrabold text-sm text-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Note / Commentaire (Optionnel)</label>
                    <input
                      type="text"
                      value={payNotes}
                      onChange={(e) => setPayNotes(e.target.value)}
                      className="w-full px-2.5 py-2 border rounded-lg"
                      placeholder="Ex: Versement boutique..."
                    />
                  </div>

                  <button type="submit" className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg">Enregistrer le versement</button>
                </form>
              </div>

              {/* Ledger list */}
              <div className="space-y-3.5">
                <span className="block text-xs font-bold text-zinc-500 uppercase">Historique du Grand Livre</span>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {selectedCustomerLedger.ledger.map(log => (
                    <div key={log.id} className="p-2.5 bg-zinc-50 dark:bg-zinc-950/30 border border-zinc-100 rounded-lg text-[11px]">
                      <div className="flex justify-between items-center">
                        <span className={`font-bold uppercase ${log.type === 'DEBT_INCREASE' ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {log.type === "DEBT_INCREASE" ? "Achat Crédit" : log.type === "PAYMENT" ? "Versement Reçu" : "Initialisation"}
                        </span>
                        <span className="text-zinc-400">{new Date(log.timestamp).toLocaleDateString()}</span>
                      </div>
                      
                      <div className="flex justify-between font-mono mt-1 text-zinc-700 dark:text-zinc-300">
                        <span>Montant: <span className="font-extrabold">{log.amountChanged.toLocaleString()} {settings.currency}</span></span>
                        <span>Dette: {log.newBalance.toLocaleString()} {settings.currency}</span>
                      </div>

                      {log.notes && <p className="text-[10px] text-zinc-400 mt-1 italic">{log.notes}</p>}
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* EXPIRATION ALERTS MODAL */}
      {isExpirationModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 max-w-4xl w-full shadow-2xl relative my-8 flex flex-col max-h-[90vh]">
            <button 
              onClick={() => setIsExpirationModalOpen(false)} 
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            
            <div className="flex items-center gap-2 border-b pb-4 mb-4">
              <AlertCircle className="h-6 w-6 text-rose-500 animate-pulse" />
              <div>
                <h4 className="font-extrabold text-lg text-zinc-900 dark:text-white">Alertes de Péremption (Mon Stock)</h4>
                <p className="text-xs text-zinc-500">Produits expirés ou proches de la date limite en stock dans votre point de vente ({myStore?.name}).</p>
              </div>
            </div>

            {/* Search and Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Rechercher par nom, code-barres..."
                  value={expirationSearch}
                  onChange={(e) => setExpirationSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm placeholder-zinc-400 focus:outline-none"
                />
              </div>

              <div className="flex bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
                <button
                  onClick={() => setExpirationFilter("all")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${expirationFilter === "all" ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm" : "text-zinc-500"}`}
                >
                  Tous ({expirationAlerts.length})
                </button>
                <button
                  onClick={() => setExpirationFilter("expired")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${expirationFilter === "expired" ? "bg-white dark:bg-zinc-900 text-rose-600 dark:text-rose-400 shadow-sm" : "text-zinc-500"}`}
                >
                  Périmés ({expirationAlerts.filter(a => a.isExpired).length})
                </button>
                <button
                  onClick={() => setExpirationFilter("expiring")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${expirationFilter === "expiring" ? "bg-white dark:bg-zinc-900 text-amber-600 dark:text-amber-400 shadow-sm" : "text-zinc-500"}`}
                >
                  Bientôt ({expirationAlerts.filter(a => a.isExpiringSoon).length})
                </button>
              </div>
            </div>

            {/* Alert List */}
            <div className="flex-1 overflow-y-auto pr-1">
              {expirationAlerts.length === 0 ? (
                <div className="py-12 text-center text-zinc-400">
                  <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
                  <p className="font-bold">Aucun produit périmé ou proche d'expiration en rayon !</p>
                  <p className="text-xs mt-1">Votre stock actuel est entièrement conforme.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-extrabold uppercase text-zinc-500 tracking-wider">
                        <th className="pb-3 pr-4">Produit</th>
                        <th className="pb-3 px-4">Date de Péremption</th>
                        <th className="pb-3 px-4 text-center">Stock Actuel</th>
                        <th className="pb-3 pl-4 text-right">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
                      {expirationAlerts
                        .filter(alert => {
                          if (expirationFilter === "expired") return alert.isExpired;
                          if (expirationFilter === "expiring") return alert.isExpiringSoon;
                          return true;
                        })
                        .filter(alert => {
                          const query = expirationSearch.toLowerCase();
                          return (
                            alert.product.name.toLowerCase().includes(query) ||
                            (alert.product.barcode || "").toLowerCase().includes(query) ||
                            alert.product.category.toLowerCase().includes(query)
                          );
                        })
                        .map(alert => {
                          return (
                            <tr key={alert.product.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/20 text-sm">
                              <td className="py-3.5 pr-4">
                                <div className="font-bold text-zinc-900 dark:text-white">{alert.product.name}</div>
                                <div className="text-[10px] text-zinc-500 mt-0.5">{alert.product.category} {alert.product.barcode && `• ${alert.product.barcode}`}</div>
                              </td>
                              <td className="py-3.5 px-4 font-bold">
                                {alert.isExpired ? (
                                  <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-lg text-xs">
                                    ⚠️ Périmé depuis {Math.abs(alert.diffDays)}j ({new Date(alert.product.expirationDate!).toLocaleDateString("fr-FR")})
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg text-xs font-extrabold">
                                    ⏰ Expire dans {alert.diffDays}j ({new Date(alert.product.expirationDate!).toLocaleDateString("fr-FR")})
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <span className="inline-block px-2 py-0.5 rounded text-xs font-extrabold font-mono bg-rose-500/10 text-rose-500">
                                  {alert.qty} pcs
                                </span>
                              </td>
                              <td className="py-3.5 pl-4 text-right text-xs font-semibold text-zinc-500">
                                {alert.isExpired ? "À retirer immédiatement" : "Vendre en priorité"}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="border-t pt-4 mt-4 bg-zinc-50 dark:bg-zinc-950 p-4 rounded-xl text-xs text-zinc-500">
              💡 <span className="font-bold">Contactez l'administrateur</span> si vous devez corriger les fiches de ces produits ou modifier les dates d'expiration enregistrées dans le système principal.
            </div>
          </div>
        </div>
      )}

      {/* 3. TICKET DE CAISSE / RECEIPT MODAL */}
      {isReceiptModalOpen && selectedSaleReceipt && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative my-8">
            <button onClick={() => setIsReceiptModalOpen(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600"><X className="h-5 w-5" /></button>
            
            {/* The actual Printable Receipt Area */}
            <div id="alh_naira_receipt" className="p-5 bg-white text-zinc-900 border border-zinc-200 rounded-xl space-y-5 shadow-inner relative overflow-hidden font-sans">
              {/* Modern Aesthetic Side Tint Bar */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-600" />
              
              {/* Receipt Stamp - Dynamic based on payment state */}
              <div className="absolute top-10 right-4 transform rotate-12 opacity-15 pointer-events-none select-none">
                {selectedSaleReceipt.debtAmount > 0 ? (
                  <div className="border-4 border-rose-600 text-rose-600 text-[11px] font-black tracking-widest uppercase px-3 py-1 rounded">
                    CRÉDIT / DETTE
                  </div>
                ) : (
                  <div className="border-4 border-emerald-600 text-emerald-600 text-[11px] font-black tracking-widest uppercase px-3 py-1 rounded">
                    PAYÉ (CASH)
                  </div>
                )}
              </div>

              {/* Header with Logo */}
              <div className="text-center space-y-1.5 pb-4 border-b border-zinc-200 flex flex-col items-center">
                {settings.companyLogo ? (
                  <img
                    src={settings.companyLogo}
                    alt="Logo"
                    className="h-14 w-14 object-contain rounded-xl border border-zinc-150 p-1 bg-zinc-50 mb-1"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-base mb-1 shadow-sm">
                    {settings.companyName.substring(0, 2).toUpperCase()}
                  </div>
                )}
                <h5 className="font-extrabold text-sm tracking-tight text-zinc-950 uppercase">{settings.companyName}</h5>
                <p className="text-[10px] leading-relaxed whitespace-pre-line text-zinc-500 font-medium">{settings.receiptHeader}</p>
                <div className="pt-1 space-y-0.5 text-[9px] text-zinc-400 font-semibold uppercase tracking-wider">
                  <p>{settings.businessAddress}</p>
                  <p>Tél: {settings.phone}</p>
                </div>
              </div>

              {/* Transaction Metadata Grid */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10px] text-zinc-600 font-medium pb-1.5">
                <div className="space-y-0.5">
                  <span className="text-[8px] text-zinc-400 block uppercase font-bold tracking-wider">Référence Reçu</span>
                  <span className="font-mono text-zinc-950 font-bold">{selectedSaleReceipt.reference}</span>
                </div>
                <div className="space-y-0.5 text-right">
                  <span className="text-[8px] text-zinc-400 block uppercase font-bold tracking-wider">Date & Heure</span>
                  <span className="text-zinc-950 font-bold">{new Date(selectedSaleReceipt.timestamp).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
                </div>
                <div className="space-y-0.5 border-t border-zinc-100 pt-1.5">
                  <span className="text-[8px] text-zinc-400 block uppercase font-bold tracking-wider">Client</span>
                  <span className="text-zinc-950 font-bold">{selectedSaleReceipt.customerName}</span>
                </div>
                <div className="space-y-0.5 text-right border-t border-zinc-100 pt-1.5">
                  <span className="text-[8px] text-zinc-400 block uppercase font-bold tracking-wider">Dépôt / Caissier</span>
                  <span className="text-zinc-950 font-bold truncate block">{selectedSaleReceipt.storeName} ({selectedSaleReceipt.cashierName})</span>
                </div>
              </div>

              {/* Items List - Ultra Clean Minimalist Design */}
              <div className="border-t border-b border-zinc-200 py-3">
                <table className="w-full text-[10px]">
                  <thead>
                    <tr className="text-[8px] text-zinc-400 font-bold uppercase tracking-wider text-left border-b border-zinc-100 pb-1">
                      <th className="font-bold pb-1 text-left w-[55%]">Article</th>
                      <th className="font-bold pb-1 text-center w-[15%]">Qté</th>
                      <th className="font-bold pb-1 text-right w-[30%]">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {selectedSaleReceipt.items.map((item, idx) => (
                      <tr key={idx} className="pt-1.5">
                        <td className="py-2 text-left">
                          <span className="font-bold text-zinc-950 block leading-tight">{item.name}</span>
                          <span className="text-[9px] text-zinc-400 font-medium">{item.sellingPrice.toLocaleString()} {settings.currency}</span>
                        </td>
                        <td className="py-2 text-center text-zinc-950 font-bold font-mono">{item.quantity}</td>
                        <td className="py-2 text-right text-zinc-950 font-black font-mono">{(item.sellingPrice * item.quantity).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial Totals block */}
              <div className="space-y-2 text-[10px] pt-1">
                <div className="flex justify-between text-zinc-500 font-medium">
                  <span>Sous-total:</span>
                  <span className="font-mono font-bold text-zinc-800">{selectedSaleReceipt.subtotal.toLocaleString()} {settings.currency}</span>
                </div>
                {selectedSaleReceipt.tax > 0 && (
                  <div className="flex justify-between text-zinc-500 font-medium">
                    <span>Taxe / Haraji ({settings.taxRate}%):</span>
                    <span className="font-mono font-bold text-zinc-800">{selectedSaleReceipt.tax.toLocaleString()} {settings.currency}</span>
                  </div>
                )}
                
                <div className="flex justify-between items-center bg-zinc-50 border-t border-b border-zinc-100 py-2 px-1.5 rounded-lg">
                  <span className="font-bold text-zinc-900 uppercase text-[9px] tracking-wider">Montant Final</span>
                  <span className="font-mono text-xs font-black text-emerald-600">{selectedSaleReceipt.total.toLocaleString()} {settings.currency}</span>
                </div>
                
                <div className="flex justify-between text-zinc-500 pt-0.5">
                  <span>Montant Versé :</span>
                  <span className="font-mono font-bold text-zinc-800">{selectedSaleReceipt.paidAmount.toLocaleString()} {settings.currency}</span>
                </div>
                {selectedSaleReceipt.debtAmount > 0 ? (
                  <div className="flex justify-between text-rose-600 font-bold bg-rose-50 px-1.5 py-1 rounded-lg">
                    <span>Dette restante :</span>
                    <span className="font-mono font-black">{selectedSaleReceipt.debtAmount.toLocaleString()} {settings.currency}</span>
                  </div>
                ) : (
                  <div className="flex justify-between text-emerald-600 font-bold bg-emerald-50 px-1.5 py-1 rounded-lg">
                    <span>Statut :</span>
                    <span className="uppercase text-[8px] tracking-widest font-black">SOLDE INTEGRAL</span>
                  </div>
                )}
              </div>

              {/* Decorative Simulated Barcode & Footer */}
              <div className="text-center pt-4 border-t border-zinc-200 space-y-3">
                <div className="space-y-1">
                  <p className="text-[10px] font-extrabold text-zinc-950 uppercase tracking-tight">{t.thankYou}</p>
                  <p className="text-[9px] text-zinc-500 font-medium whitespace-pre-line leading-relaxed">{settings.receiptFooter}</p>
                </div>
                
                {/* Clean CSS Barcode */}
                <div className="flex flex-col items-center pt-1 pb-1">
                  <div className="flex justify-center items-stretch h-8 gap-[1px]">
                    {[1,2,4,1,2,3,1,4,2,1,3,2,1,4,1,2,1,3,4,1,2,1,1,3,2,4,1,2,1].map((w, i) => (
                      <div
                        key={i}
                        className="bg-zinc-800"
                        style={{ width: `${w}px` }}
                      />
                    ))}
                  </div>
                  <span className="text-[7px] font-mono tracking-[4px] text-zinc-400 uppercase mt-1 font-bold">{selectedSaleReceipt.reference}</span>
                </div>
              </div>

            </div>

            {/* Print/Download controls */}
            <div className="mt-4 flex gap-2">
              <button
                onClick={handlePrintReceipt}
                className="flex-1 py-3 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border"
              >
                <Printer className="h-4 w-4" /> {t.print}
              </button>
              <button
                onClick={handleDownloadReceipt}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Download className="h-4 w-4" /> {t.downloadPdf}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Profile & Theme Settings Modal */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUser={currentUser}
        onProfileUpdate={onProfileUpdate}
        stores={stores}
      />

    </div>
  );
}
