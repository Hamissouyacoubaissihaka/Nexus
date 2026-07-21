/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from "fs";
import * as path from "path";
import { 
  User, UserRole, Store, Product, StoreInventory, 
  Customer, CustomerDebtLog, Sale, SaleItem, Payment, SystemSettings 
} from "../types";
import { firestoreDb } from "./firebase-init";
import { 
  doc, setDoc, getDoc, getDocs, collection, deleteDoc 
} from "firebase/firestore";

const DATA_FILE_PATH = path.join(process.cwd(), "data-store.json");

interface DatabaseSchema {
  users: User[];
  stores: Store[];
  products: Product[];
  inventories: StoreInventory[];
  customers: Customer[];
  debtLogs: CustomerDebtLog[];
  sales: Sale[];
  saleItems: SaleItem[];
  payments: Payment[];
  settings: SystemSettings;
}

// Pre-seeded database content
const DEFAULT_DATABASE: DatabaseSchema = {
  users: [
    { id: "admin-1", username: "admin", name: "Alhaji Amadou (Admin)", role: UserRole.ADMIN, phone: "+227 96 12 34 56", password: "password123" },
    { id: "manager-1", username: "alice", name: "Alice Boubacar (Katako Manager)", role: UserRole.MANAGER, phone: "+227 90 22 33 44", storeId: "store-1", password: "password123" },
    { id: "manager-2", username: "bob", name: "Bob Hassane (Grand Marché Manager)", role: UserRole.MANAGER, phone: "+227 91 55 66 77", storeId: "store-2", password: "password123" }
  ],
  stores: [
    { id: "store-1", name: "Dépôt Katako (Niamey)", managerId: "manager-1", address: "Marché de Katako, Niamey", phone: "+227 90 22 33 44" },
    { id: "store-2", name: "Boutique Grand Marché", managerId: "manager-2", address: "Grand Marché, Niamey", phone: "+227 91 55 66 77" },
    { id: "store-3", name: "Succursale Sabon Gari (Maradi)", managerId: "admin-1", address: "Sarkin Yara, Maradi", phone: "+227 99 88 77 66" }
  ],
  products: [
    { id: "prod-1", barcode: "54101230001", name: "Sac de Riz Parfumé 50kg", category: "Alimentation", costPrice: 22000, sellingPrice: 28500, description: "Riz importé de qualité supérieure" },
    { id: "prod-2", barcode: "54101230002", name: "Bidon d'Huile Amina 5L", category: "Alimentation", costPrice: 4800, sellingPrice: 6500, description: "Huile de cuisson raffinée" },
    { id: "prod-3", barcode: "54101230003", name: "Carton de Pâtes Alimentaires 10kg", category: "Alimentation", costPrice: 3100, sellingPrice: 4500, description: "Pâtes locales et importées" },
    { id: "prod-4", barcode: "54101230004", name: "Sac de Sucre Blanc 50kg", category: "Alimentation", costPrice: 26000, sellingPrice: 32000, description: "Sucre raffiné en poudre" },
    { id: "prod-5", barcode: "54101230005", name: "Thé Vert de Chine (Boîte de 100g)", category: "Alimentation", costPrice: 800, sellingPrice: 1500, description: "Thé traditionnel vert de qualité" },
    { id: "prod-6", barcode: "54101230006", name: "Carton de Lait Concentré Bonnet Rouge", category: "Alimentation", costPrice: 18500, sellingPrice: 22500, description: "48 boîtes de lait concentré" }
  ],
  inventories: [
    // Store 1 (Katako) quantities
    { id: "inv-1-1", productId: "prod-1", storeId: "store-1", stockQuantity: 45 },
    { id: "inv-1-2", productId: "prod-2", storeId: "store-1", stockQuantity: 60 },
    { id: "inv-1-3", productId: "prod-3", storeId: "store-1", stockQuantity: 30 },
    { id: "inv-1-4", productId: "prod-4", storeId: "store-1", stockQuantity: 15 },
    { id: "inv-1-5", productId: "prod-5", storeId: "store-1", stockQuantity: 120 },
    { id: "inv-1-6", productId: "prod-6", storeId: "store-1", stockQuantity: 10 },

    // Store 2 (Grand Marché) quantities
    { id: "inv-2-1", productId: "prod-1", storeId: "store-2", stockQuantity: 20 },
    { id: "inv-2-2", productId: "prod-2", storeId: "store-2", stockQuantity: 35 },
    { id: "inv-2-3", productId: "prod-3", storeId: "store-2", stockQuantity: 45 },
    { id: "inv-2-4", productId: "prod-4", storeId: "store-2", stockQuantity: 25 },
    { id: "inv-2-5", productId: "prod-5", storeId: "store-2", stockQuantity: 90 },
    { id: "inv-2-6", productId: "prod-6", storeId: "store-2", stockQuantity: 15 },

    // Store 3 (Maradi) quantities
    { id: "inv-3-1", productId: "prod-1", storeId: "store-3", stockQuantity: 15 },
    { id: "inv-3-2", productId: "prod-2", storeId: "store-3", stockQuantity: 20 },
    { id: "inv-3-3", productId: "prod-3", storeId: "store-3", stockQuantity: 10 },
    { id: "inv-3-4", productId: "prod-4", storeId: "store-3", stockQuantity: 8 },
    { id: "inv-3-5", productId: "prod-5", storeId: "store-3", stockQuantity: 40 },
    { id: "inv-3-6", productId: "prod-6", storeId: "store-3", stockQuantity: 5 }
  ],
  customers: [
    { id: "cust-1", name: "Alhaji Ibrahim Dan-Alh", phone: "+227 96 11 22 33", outstandingDebt: 15000 },
    { id: "cust-2", name: "Maman Sani", phone: "+227 90 44 55 66", outstandingDebt: 5000 },
    { id: "cust-3", name: "Hadjia Fatouma", phone: "+227 94 88 99 00", outstandingDebt: 0 }
  ],
  debtLogs: [
    { id: "dl-1", customerId: "cust-1", customerName: "Alhaji Ibrahim Dan-Alh", timestamp: "2026-07-15T10:30:00.000Z", type: "INITIAL", amountChanged: 15000, previousBalance: 0, newBalance: 15000, notes: "Solde initial débiteur" },
    { id: "dl-2", customerId: "cust-2", customerName: "Maman Sani", timestamp: "2026-07-18T14:20:00.000Z", type: "INITIAL", amountChanged: 5000, previousBalance: 0, newBalance: 5000, notes: "Solde initial débiteur" }
  ],
  sales: [],
  saleItems: [],
  payments: [],
  settings: {
    companyName: "Alh Naira & Fils",
    companyLogo: "",
    currency: "FCFA",
    businessAddress: "Avenue du Général de Gaulle, Niamey, Niger",
    phone: "+227 20 73 11 22",
    receiptHeader: "ALH NAIRA BUSINESS ERP\nBIENVENUE AU NIGER",
    receiptFooter: "Merci pour votre confiance!\nChaque franc compte.",
    defaultLanguage: "FR",
    theme: "charcoal" as any,
    taxRate: 0, // Default tax rate is 0% (or standard 19% can be custom configured)
    loginTitle: "",
    loginSubtitle: "",
    loginBgStyle: "gold-black",
    showLoginPresets: true,
    requireBillSignature: false
  }
};

// Past date seeding for beautiful dashboards
const REFERENCE_DATE = new Date("2026-07-20T22:15:48-07:00");

function seedHistoricalSales(db: DatabaseSchema) {
  if (db.sales.length > 0) return;

  const logs: CustomerDebtLog[] = [];
  const sales: Sale[] = [];
  const saleItems: SaleItem[] = [];

  // Helper to create Sale & Items
  const createSeededSale = (
    id: string,
    ref: string,
    daysAgo: number,
    storeId: string,
    storeName: string,
    cashierName: string,
    customerName: string,
    customerId: string | undefined,
    productsList: { productId: string; quantity: number }[],
    paidAmount: number
  ) => {
    const timestamp = new Date(REFERENCE_DATE.getTime() - daysAgo * 24 * 60 * 60 * 1000 - (Math.random() * 8 * 60 * 60 * 1000)).toISOString();
    
    let subtotal = 0;
    let totalCost = 0;
    const items: SaleItem[] = [];

    productsList.forEach((item, index) => {
      const prod = db.products.find(p => p.id === item.productId)!;
      const sItem: SaleItem = {
        id: `sitem-${id}-${index}`,
        saleId: id,
        productId: prod.id,
        name: prod.name,
        quantity: item.quantity,
        costPrice: prod.costPrice,
        sellingPrice: prod.sellingPrice
      };
      subtotal += prod.sellingPrice * item.quantity;
      totalCost += prod.costPrice * item.quantity;
      items.push(sItem);
      saleItems.push(sItem);
    });

    const tax = Math.round(subtotal * (db.settings.taxRate / 100));
    const total = subtotal + tax;
    const debtAmount = Math.max(0, total - paidAmount);
    const netProfit = subtotal - totalCost;

    const sale: Sale = {
      id,
      reference: ref,
      timestamp,
      storeId,
      storeName,
      cashierId: "manager-1",
      cashierName,
      customerName,
      customerId,
      subtotal,
      tax,
      total,
      paidAmount,
      debtAmount,
      netProfit,
      items
    };

    sales.push(sale);

    if (debtAmount > 0 && customerId) {
      const cust = db.customers.find(c => c.id === customerId);
      if (cust) {
        const oldDebt = cust.outstandingDebt;
        cust.outstandingDebt += debtAmount;
        db.debtLogs.push({
          id: `dl-sale-${id}`,
          customerId,
          customerName: cust.name,
          timestamp,
          type: "DEBT_INCREASE",
          amountChanged: debtAmount,
          previousBalance: oldDebt,
          newBalance: cust.outstandingDebt,
          referenceId: ref,
          notes: `Dette POS enregistrée sous référence ${ref}`
        });
      }
    }
  };

  // Seed Sales across timeline
  // 1. Today (July 20, 2026)
  createSeededSale(
    "sale-1", "FA-260720-01", 0, "store-1", "Dépôt Katako (Niamey)", "Alice Boubacar", "Alhaji Ibrahim Dan-Alh", "cust-1",
    [{ productId: "prod-1", quantity: 2 }, { productId: "prod-2", quantity: 3 }],
    57000 + 19500 // total = 76,500. Paid: full
  );

  createSeededSale(
    "sale-2", "FA-260720-02", 0, "store-2", "Boutique Grand Marché", "Bob Hassane", "Hadjia Fatouma", "cust-3",
    [{ productId: "prod-4", quantity: 1 }, { productId: "prod-5", quantity: 5 }],
    32000 + 7500 // total = 39,500. Paid: 30,000. Debt: 9,500 FCFA
  );

  // 2. This Week (July 14 - July 19)
  createSeededSale(
    "sale-3", "FA-260718-01", 2, "store-1", "Dépôt Katako (Niamey)", "Alice Boubacar", "Maman Sani", "cust-2",
    [{ productId: "prod-3", quantity: 4 }],
    18000 // total = 18,000. Paid: full
  );

  createSeededSale(
    "sale-4", "FA-260715-01", 5, "store-3", "Succursale Sabon Gari (Maradi)", "Alhaji Amadou", "Client Passager", undefined,
    [{ productId: "prod-6", quantity: 1 }],
    22500 // total = 22,500. Paid: full
  );

  // 3. This Month (earlier in July / late June)
  createSeededSale(
    "sale-5", "FA-260710-01", 10, "store-2", "Boutique Grand Marché", "Bob Hassane", "Alhaji Ibrahim Dan-Alh", "cust-1",
    [{ productId: "prod-1", quantity: 5 }],
    142500 // total = 142,500. Paid: full
  );

  createSeededSale(
    "sale-6", "FA-260628-01", 22, "store-1", "Dépôt Katako (Niamey)", "Alice Boubacar", "Maman Sani", "cust-2",
    [{ productId: "prod-2", quantity: 10 }],
    50000 // total = 65,000. Paid = 50,000. Debt = 15,000 FCFA
  );

  // 4. Earlier this year (Yearly charts)
  createSeededSale(
    "sale-7", "FA-260412-01", 99, "store-3", "Succursale Sabon Gari (Maradi)", "Alhaji Amadou", "Client Passager", undefined,
    [{ productId: "prod-1", quantity: 10 }, { productId: "prod-4", quantity: 5 }],
    285000 + 160000 // total = 445,000. Paid: full
  );

  createSeededSale(
    "sale-8", "FA-260220-01", 150, "store-2", "Boutique Grand Marché", "Bob Hassane", "Client Passager", undefined,
    [{ productId: "prod-3", quantity: 20 }],
    90000 // total = 90,000. Paid: full
  );

  db.sales = sales;
  db.saleItems = saleItems;
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
    seedHistoricalSales(this.data);
    this.save();
  }

  // --- Firestore Synchronisation & Seeding ---

  private async firestoreSet(col: string, id: string, data: any) {
    try {
      await setDoc(doc(firestoreDb, col, id), data);
    } catch (e) {
      console.error(`[Firestore] Failed to set document in ${col}/${id}:`, e);
    }
  }

  private async firestoreSetMerge(col: string, id: string, data: any) {
    try {
      await setDoc(doc(firestoreDb, col, id), data, { merge: true });
    } catch (e) {
      console.error(`[Firestore] Failed to merge document in ${col}/${id}:`, e);
    }
  }

  private async firestoreDelete(col: string, id: string) {
    try {
      await deleteDoc(doc(firestoreDb, col, id));
    } catch (e) {
      console.error(`[Firestore] Failed to delete document in ${col}/${id}:`, e);
    }
  }

  public async init() {
    try {
      console.log("[Firebase] Initializing and loading data from Firestore...");
      
      const settingsSnap = await getDoc(doc(firestoreDb, "settings", "global"));
      let settings: SystemSettings;
      if (settingsSnap.exists()) {
        settings = settingsSnap.data() as SystemSettings;
      } else {
        settings = DEFAULT_DATABASE.settings;
        await setDoc(doc(firestoreDb, "settings", "global"), settings);
      }

      const fetchCol = async <T>(colName: string): Promise<T[]> => {
        const snap = await getDocs(collection(firestoreDb, colName));
        const results: T[] = [];
        snap.forEach(d => {
          results.push({ id: d.id, ...d.data() } as any);
        });
        return results;
      };

      const users = await fetchCol<User>("users");
      const stores = await fetchCol<Store>("stores");
      const products = await fetchCol<Product>("products");
      const inventories = await fetchCol<StoreInventory>("inventories");
      const customers = await fetchCol<Customer>("customers");
      const debtLogs = await fetchCol<CustomerDebtLog>("debtLogs");
      const sales = await fetchCol<Sale>("sales");
      const saleItems = await fetchCol<SaleItem>("saleItems");
      const payments = await fetchCol<Payment>("payments");

      if (users.length === 0) {
        console.log("[Firebase] Firestore is empty. Seeding pre-seeded default database to Firestore...");
        await this.seedToFirestore(DEFAULT_DATABASE);
        this.data = JSON.parse(JSON.stringify(DEFAULT_DATABASE));
        seedHistoricalSales(this.data);
        this.save();
      } else {
        this.data = {
          users,
          stores,
          products,
          inventories,
          customers,
          debtLogs,
          sales,
          saleItems,
          payments,
          settings
        };
        console.log("[Firebase] Database successfully synchronized from Firestore. Total users: " + users.length);
        this.save(); // Sync to local file cache as fallback
      }
    } catch (err) {
      console.error("[Firebase] Error fetching from Firestore, using offline fallback", err);
    }
  }

  private async seedToFirestore(db: DatabaseSchema) {
    try {
      await setDoc(doc(firestoreDb, "settings", "global"), db.settings);
      
      const seedCol = async (colName: string, items: any[]) => {
        for (const item of items) {
          const { id, ...data } = item;
          await setDoc(doc(firestoreDb, colName, id), data);
        }
      };

      await seedCol("users", db.users);
      await seedCol("stores", db.stores);
      await seedCol("products", db.products);
      await seedCol("inventories", db.inventories);
      await seedCol("customers", db.customers);
      await seedCol("debtLogs", db.debtLogs);
      await seedCol("sales", db.sales);
      await seedCol("saleItems", db.saleItems);
      await seedCol("payments", db.payments);
      console.log("[Firebase] Seeding completed successfully.");
    } catch (err) {
      console.error("[Firebase] Error seeding Firestore", err);
    }
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DATA_FILE_PATH)) {
        const fileContent = fs.readFileSync(DATA_FILE_PATH, "utf-8");
        const parsed = JSON.parse(fileContent);
        
        // Robust fallback merge to support legacy/different schemas in data-store.json
        return {
          users: parsed.users || DEFAULT_DATABASE.users,
          stores: parsed.stores || DEFAULT_DATABASE.stores,
          products: parsed.products || DEFAULT_DATABASE.products,
          inventories: parsed.inventories || DEFAULT_DATABASE.inventories,
          customers: parsed.customers || DEFAULT_DATABASE.customers,
          debtLogs: parsed.debtLogs || parsed.ledgerLogs || DEFAULT_DATABASE.debtLogs,
          sales: parsed.sales || parsed.transactions || DEFAULT_DATABASE.sales,
          saleItems: parsed.saleItems || DEFAULT_DATABASE.saleItems,
          payments: parsed.payments || DEFAULT_DATABASE.payments,
          settings: parsed.settings || DEFAULT_DATABASE.settings
        };
      }
    } catch (e) {
      console.error("Failed to load database, using defaults", e);
    }
    return JSON.parse(JSON.stringify(DEFAULT_DATABASE));
  }

  public save() {
    try {
      fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to save database", e);
    }
  }

  // --- Settings ---
  public getSettings(): SystemSettings {
    return this.data.settings || DEFAULT_DATABASE.settings;
  }

  public updateSettings(settings: Partial<SystemSettings>): SystemSettings {
    this.data.settings = { ...this.getSettings(), ...settings };
    this.save();
    this.firestoreSet("settings", "global", this.data.settings);
    return this.data.settings;
  }

  // --- Users ---
  public getUsers(): User[] {
    return this.data.users;
  }

  public addUser(user: Omit<User, "id">): User {
    const id = "user-" + Math.random().toString(36).substr(2, 9);
    const newUser = { id, ...user };
    this.data.users.push(newUser);
    this.save();
    this.firestoreSet("users", id, user);
    return newUser;
  }

  public updateUser(id: string, updates: Partial<User>): User | null {
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    this.data.users[idx] = { ...this.data.users[idx], ...updates };
    this.save();
    const { id: _, ...payload } = this.data.users[idx];
    this.firestoreSet("users", id, payload);
    return this.data.users[idx];
  }

  public deleteUser(id: string): boolean {
    const initLen = this.data.users.length;
    this.data.users = this.data.users.filter(u => u.id !== id);
    this.save();
    this.firestoreDelete("users", id);
    return this.data.users.length < initLen;
  }

  // --- Stores ---
  public getStores(): Store[] {
    return this.data.stores.map(st => {
      const manager = this.data.users.find(u => u.id === st.managerId);
      return {
        ...st,
        managerName: manager ? manager.name : "Non assigné"
      };
    });
  }

  public addStore(store: Omit<Store, "id">): Store {
    const id = "store-" + Math.random().toString(36).substr(2, 9);
    const newStore = { id, ...store };
    this.data.stores.push(newStore);
    this.save();
    this.firestoreSet("stores", id, store);
    return newStore;
  }

  public updateStore(id: string, updates: Partial<Store>): Store | null {
    const idx = this.data.stores.findIndex(s => s.id === id);
    if (idx === -1) return null;
    this.data.stores[idx] = { ...this.data.stores[idx], ...updates };
    this.save();
    const { id: _, ...payload } = this.data.stores[idx];
    this.firestoreSet("stores", id, payload);
    return this.data.stores[idx];
  }

  public deleteStore(id: string): boolean {
    const initLen = this.data.stores.length;
    this.data.stores = this.data.stores.filter(s => s.id !== id);
    
    // Get inventories to delete in Firestore
    const invsToDelete = this.data.inventories.filter(inv => inv.storeId === id);
    this.data.inventories = this.data.inventories.filter(inv => inv.storeId !== id);
    
    this.save();
    
    this.firestoreDelete("stores", id);
    invsToDelete.forEach(inv => {
      this.firestoreDelete("inventories", inv.id);
    });
    
    return this.data.stores.length < initLen;
  }

  // --- Products ---
  public getProducts(): Product[] {
    return this.data.products;
  }

  public getProductById(id: string): Product | undefined {
    return this.data.products.find(p => p.id === id);
  }

  public addProduct(product: Omit<Product, "id">, quantities: { [storeId: string]: number }): Product {
    const id = "prod-" + Math.random().toString(36).substr(2, 9);
    const newProduct = { id, ...product };
    this.data.products.push(newProduct);
    
    this.firestoreSet("products", id, product);

    // Save quantities per store
    Object.entries(quantities).forEach(([storeId, qty]) => {
      const invId = `inv-${storeId}-${id}`;
      const invData = {
        productId: id,
        storeId,
        stockQuantity: Number(qty) || 0
      };
      this.data.inventories.push({ id: invId, ...invData });
      this.firestoreSet("inventories", invId, invData);
    });

    this.save();
    return newProduct;
  }

  public updateProduct(id: string, updates: Partial<Product>, quantities?: { [storeId: string]: number }): Product | null {
    const idx = this.data.products.findIndex(p => p.id === id);
    if (idx === -1) return null;
    this.data.products[idx] = { ...this.data.products[idx], ...updates };

    const { id: _, ...productPayload } = this.data.products[idx];
    this.firestoreSet("products", id, productPayload);

    if (quantities) {
      // Update store quantities
      Object.entries(quantities).forEach(([storeId, qty]) => {
        const invId = `inv-${storeId}-${id}`;
        const invIdx = this.data.inventories.findIndex(inv => inv.productId === id && inv.storeId === storeId);
        const invData = {
          productId: id,
          storeId,
          stockQuantity: Number(qty)
        };
        if (invIdx !== -1) {
          this.data.inventories[invIdx].stockQuantity = Number(qty);
        } else {
          this.data.inventories.push({
            id: invId,
            ...invData
          });
        }
        this.firestoreSet("inventories", invId, invData);
      });
    }

    this.save();
    return this.data.products[idx];
  }

  public deleteProduct(id: string): boolean {
    const initLen = this.data.products.length;
    this.data.products = this.data.products.filter(p => p.id !== id);
    
    // Get inventories to delete in Firestore
    const invsToDelete = this.data.inventories.filter(inv => inv.productId === id);
    this.data.inventories = this.data.inventories.filter(inv => inv.productId !== id);
    
    this.save();
    
    this.firestoreDelete("products", id);
    invsToDelete.forEach(inv => {
      this.firestoreDelete("inventories", inv.id);
    });
    
    return this.data.products.length < initLen;
  }

  // --- Inventories & Stock ---
  public getInventories(): StoreInventory[] {
    return this.data.inventories;
  }

  public getStockByProductAndStore(productId: string, storeId: string): number {
    const inv = this.data.inventories.find(i => i.productId === productId && i.storeId === storeId);
    return inv ? inv.stockQuantity : 0;
  }

  // Autocomplete products across inventories
  public searchProductsAcrossInventories(query: string) {
    const normalizedQuery = query.toLowerCase().trim();
    const results: any[] = [];

    // Loop through each product and find its stock in each store
    this.data.products.forEach(p => {
      const matches = (p.name || "").toLowerCase().includes(normalizedQuery) ||
                      (p.barcode && p.barcode.toLowerCase().includes(normalizedQuery)) ||
                      (p.category && p.category.toLowerCase().includes(normalizedQuery));

      if (matches || !normalizedQuery) {
        // Gather stock for each store
        this.data.stores.forEach(st => {
          const inv = this.data.inventories.find(i => i.productId === p.id && i.storeId === st.id);
          const manager = this.data.users.find(u => u.id === st.managerId);
          results.push({
            id: p.id,
            barcode: p.barcode,
            name: p.name,
            category: p.category,
            costPrice: p.costPrice,
            sellingPrice: p.sellingPrice,
            description: p.description,
            storeId: st.id,
            storeName: st.name,
            managerId: st.managerId,
            managerName: manager ? manager.name : "Non assigné",
            stockQuantity: inv ? inv.stockQuantity : 0
          });
        });
      }
    });

    return results;
  }

  // --- Customers ---
  public getCustomers(): Customer[] {
    return this.data.customers;
  }

  public getCustomerById(id: string): Customer | undefined {
    return this.data.customers.find(c => c.id === id);
  }

  public addCustomer(customer: Omit<Customer, "id" | "outstandingDebt">): Customer {
    const id = "cust-" + Math.random().toString(36).substr(2, 9);
    const newCustomer = { id, ...customer, outstandingDebt: 0 };
    this.data.customers.push(newCustomer);
    this.save();
    this.firestoreSet("customers", id, { ...customer, outstandingDebt: 0 });
    return newCustomer;
  }

  public getCustomerLedgerHistory(customerId: string): CustomerDebtLog[] {
    return this.data.debtLogs
      .filter(log => log.customerId === customerId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public payCustomerDebt(id: string, amount: number, notes?: string): Customer | null {
    const customer = this.data.customers.find(c => c.id === id);
    if (!customer) return null;

    const previousBalance = customer.outstandingDebt;
    const newBalance = Math.max(0, previousBalance - amount);
    customer.outstandingDebt = newBalance;

    const paymentId = "pay-" + Math.random().toString(36).substr(2, 5).toUpperCase();
    const payment: Payment = {
      id: paymentId,
      customerId: id,
      customerName: customer.name,
      amount,
      timestamp: new Date().toISOString(),
      notes: notes || "Règlement de dette reçu"
    };

    this.data.payments.push(payment);

    // Log the transaction in customer_debts
    const logId = "dl-" + Math.random().toString(36).substr(2, 9);
    const log: CustomerDebtLog = {
      id: logId,
      customerId: id,
      customerName: customer.name,
      timestamp: new Date().toISOString(),
      type: "PAYMENT",
      amountChanged: amount,
      previousBalance,
      newBalance,
      referenceId: paymentId,
      notes: notes || "Versement à la caisse"
    };
    this.data.debtLogs.push(log);

    this.save();

    // Firestore Sync
    this.firestoreSetMerge("customers", id, { outstandingDebt: newBalance });
    const { id: _, ...paymentPayload } = payment;
    this.firestoreSet("payments", paymentId, paymentPayload);
    const { id: __, ...logPayload } = log;
    this.firestoreSet("debtLogs", logId, logPayload);

    return customer;
  }

  // --- Transactions & POS Sales Checkout ---
  public checkout(checkoutData: {
    cashierId: string;
    storeId: string;
    customerName: string;
    customerId?: string;
    items: { productId: string; quantity: number; unitType?: "UNIT" | "PIECE" }[];
    paidAmount: number;
  }): Sale {
    const { cashierId, storeId, customerName, customerId, items, paidAmount } = checkoutData;

    const cashier = this.data.users.find(u => u.id === cashierId);
    const cashierName = cashier ? cashier.name : "Caissier Inconnu";

    const store = this.data.stores.find(s => s.id === storeId);
    if (!store) {
      throw new Error("Store not found");
    }

    const txItems: SaleItem[] = [];
    let subtotal = 0;
    let totalCost = 0;

    const saleId = "sale-" + Math.random().toString(36).substr(2, 9);
    const reference = `FA-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${saleId.slice(-4).toUpperCase()}`;

    // Verify stock and fetch details
    for (const item of items) {
      const prod = this.getProductById(item.productId);
      if (!prod) {
        throw new Error(`Product ID ${item.productId} not found`);
      }

      const unitType = item.unitType || "UNIT";
      let stockRequired = item.quantity;
      let itemPrice = prod.sellingPrice;
      let itemCost = prod.costPrice;
      let itemName = prod.name;

      if (unitType === "PIECE") {
        const pPerU = prod.piecesPerUnit || 1;
        stockRequired = item.quantity / pPerU;
        itemPrice = prod.sellingPricePiece || (prod.sellingPrice / pPerU);
        itemCost = prod.costPrice / pPerU;
        itemName = `${prod.name} (Pièce)`;
      } else {
        itemName = `${prod.name} (Unité)`;
      }

      // Check specific store inventory
      const inv = this.data.inventories.find(i => i.productId === item.productId && i.storeId === storeId);
      if (!inv || inv.stockQuantity < stockRequired) {
        throw new Error(`Stock insuffisant pour "${prod.name}" dans le dépôt ${store.name}. Disponible: ${inv ? inv.stockQuantity : 0}, Demandé: ${stockRequired}`);
      }

      // Deduct quantity
      inv.stockQuantity = Math.round((inv.stockQuantity - stockRequired) * 1000) / 1000;

      const sItem: SaleItem = {
        id: "sitem-" + Math.random().toString(36).substr(2, 9),
        saleId,
        productId: prod.id,
        name: itemName,
        quantity: item.quantity,
        costPrice: itemCost,
        sellingPrice: itemPrice,
        unitType
      };

      txItems.push(sItem);
      this.data.saleItems.push(sItem);

      subtotal += itemPrice * item.quantity;
      totalCost += itemCost * item.quantity;

      // Sync inventory update and sale item to Firestore
      this.firestoreSetMerge("inventories", inv.id, { stockQuantity: inv.stockQuantity });
      const { id: _, ...sItemPayload } = sItem;
      this.firestoreSet("saleItems", sItem.id, sItemPayload);
    }

    const sysSettings = this.getSettings();
    const tax = Math.round(subtotal * (sysSettings.taxRate / 100));
    const total = subtotal + tax;
    const debtAmount = Math.max(0, total - paidAmount);
    const netProfit = subtotal - totalCost;

    // Resolve or link customer
    let finalCustomerId = customerId;
    if (customerName.trim().toLowerCase() !== "client passager" && customerName.trim().toLowerCase() !== "walk-in customer") {
      let customer = customerId ? this.getCustomerById(customerId) : undefined;
      if (!customer) {
        const existing = this.data.customers.find(c => c.name.toLowerCase() === customerName.toLowerCase().trim());
        if (existing) {
          customer = existing;
          finalCustomerId = customer.id;
        } else {
          // Auto create customer
          customer = this.addCustomer({ name: customerName.trim() });
          finalCustomerId = customer.id;
        }
      }

      if (debtAmount > 0 && customer) {
        const oldDebt = customer.outstandingDebt;
        customer.outstandingDebt += debtAmount;

        // Log debt increase
        const logId = "dl-" + Math.random().toString(36).substr(2, 9);
        const log: CustomerDebtLog = {
          id: logId,
          customerId: customer.id,
          customerName: customer.name,
          timestamp: new Date().toISOString(),
          type: "DEBT_INCREASE",
          amountChanged: debtAmount,
          previousBalance: oldDebt,
          newBalance: customer.outstandingDebt,
          referenceId: reference,
          notes: `POS: Vente à crédit (${reference})`
        };
        this.data.debtLogs.push(log);

        // Sync customer and debt log update to Firestore
        this.firestoreSetMerge("customers", customer.id, { outstandingDebt: customer.outstandingDebt });
        const { id: _, ...logPayload } = log;
        this.firestoreSet("debtLogs", logId, logPayload);
      }
    }

    const sale: Sale = {
      id: saleId,
      reference,
      timestamp: new Date().toISOString(),
      storeId,
      storeName: store.name,
      cashierId,
      cashierName,
      customerName: customerName.trim(),
      customerId: finalCustomerId,
      subtotal,
      tax,
      total,
      paidAmount,
      debtAmount,
      netProfit,
      items: txItems
    };

    this.data.sales.push(sale);
    this.save();

    // Sync sale to Firestore
    const { id: _, ...salePayload } = sale;
    this.firestoreSet("sales", saleId, salePayload);

    return sale;
  }

  public getSales(): Sale[] {
    // Inject nested items
    if (!this.data.sales) return [];
    return this.data.sales.map(s => {
      if (!s) return s;
      const items = (this.data.saleItems || []).filter(si => si && si.saleId === s.id);
      return { ...s, items: items.length > 0 ? items : (s.items || []) };
    });
  }

  // --- Financial Analytics Aggregation ---
  public getFinancialAnalytics() {
    const sales = this.getSales();
    const now = new Date();

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(todayStart.getTime() - 29 * 24 * 60 * 60 * 1000);
    const yearlyStart = new Date(now.getFullYear(), 0, 1);

    let dailyProfit = 0;
    let weeklyProfit = 0;
    let monthlyProfit = 0;
    let yearlyProfit = 0;

    let dailyRevenue = 0;
    let weeklyRevenue = 0;
    let monthlyRevenue = 0;
    let yearlyRevenue = 0;

    const dailyTrendMap: { [key: string]: { profit: number; revenue: number } } = {};
    const weeklyTrendMap: { [key: string]: { profit: number; revenue: number } } = {};
    const monthlyTrendMap: { [key: string]: { profit: number; revenue: number } } = {};
    const yearlyTrendMap: { [key: string]: { profit: number; revenue: number } } = {};

    // Daily hourly slots
    for (let i = 7; i >= 0; i--) {
      const hour = new Date(now.getTime() - i * 60 * 60 * 1000);
      const label = hour.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      dailyTrendMap[label] = { profit: 0, revenue: 0 };
    }

    // Weekly day-by-day slots
    for (let i = 6; i >= 0; i--) {
      const day = new Date(todayStart.getTime() - i * 24 * 60 * 60 * 1000);
      const label = day.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      weeklyTrendMap[label] = { profit: 0, revenue: 0 };
    }

    // Monthly 5-day slots
    for (let i = 5; i >= 0; i--) {
      const chunkStart = new Date(todayStart.getTime() - i * 5 * 24 * 60 * 60 * 1000);
      const label = chunkStart.toLocaleDateString([], { month: 'short', day: 'numeric' });
      monthlyTrendMap[label] = { profit: 0, revenue: 0 };
    }

    // Yearly 12 months slots
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    for (const name of monthNames) {
      yearlyTrendMap[name] = { profit: 0, revenue: 0 };
    }

    sales.forEach(sale => {
      if (!sale) return;
      const saleDate = new Date(sale.timestamp || REFERENCE_DATE.toISOString());
      const saleProfit = Number(sale.netProfit) || 0;
      const saleRevenue = Number(sale.subtotal) || Number(sale.total) || 0;

      // Daily Today
      if (saleDate >= todayStart) {
        dailyProfit += saleProfit;
        dailyRevenue += saleRevenue;

        const hrStr = saleDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const keys = Object.keys(dailyTrendMap);
        let matchedKey = keys[keys.length - 1];
        const saleHour = saleDate.getHours();
        for (const k of keys) {
          if (k.startsWith(saleHour.toString().padStart(2, '0')) || k.includes(`${saleHour === 12 ? 12 : saleHour % 12}`)) {
            matchedKey = k;
            break;
          }
        }
        if (dailyTrendMap[matchedKey]) {
          dailyTrendMap[matchedKey].profit += saleProfit;
          dailyTrendMap[matchedKey].revenue += saleRevenue;
        }
      }

      // Weekly last 7 days
      if (saleDate >= sevenDaysAgo) {
        weeklyProfit += saleProfit;
        weeklyRevenue += saleRevenue;

        const dayLabel = saleDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
        if (weeklyTrendMap[dayLabel]) {
          weeklyTrendMap[dayLabel].profit += saleProfit;
          weeklyTrendMap[dayLabel].revenue += saleRevenue;
        }
      }

      // Monthly last 30 days
      if (saleDate >= thirtyDaysAgo) {
        monthlyProfit += saleProfit;
        monthlyRevenue += saleRevenue;

        const keys = Object.keys(monthlyTrendMap);
        let matchedChunk = keys[0];
        for (let i = 0; i < keys.length; i++) {
          const chunkDate = new Date(keys[i] + `, ${now.getFullYear()}`);
          if (saleDate >= chunkDate) {
            matchedChunk = keys[i];
          }
        }
        if (monthlyTrendMap[matchedChunk]) {
          monthlyTrendMap[matchedChunk].profit += saleProfit;
          monthlyTrendMap[matchedChunk].revenue += saleRevenue;
        }
      }

      // Yearly months
      if (saleDate >= yearlyStart) {
        yearlyProfit += saleProfit;
        yearlyRevenue += saleRevenue;

        const mName = monthNames[saleDate.getMonth()];
        if (yearlyTrendMap[mName]) {
          yearlyTrendMap[mName].profit += saleProfit;
          yearlyTrendMap[mName].revenue += saleRevenue;
        }
      }
    });

    const formatTrend = (map: typeof dailyTrendMap) => 
      Object.keys(map).map(label => ({
        label,
        profit: map[label].profit,
        revenue: map[label].revenue
      }));

    return {
      intervals: {
        daily: { profit: dailyProfit, revenue: dailyRevenue },
        weekly: { profit: weeklyProfit, revenue: weeklyRevenue },
        monthly: { profit: monthlyProfit, revenue: monthlyRevenue },
        yearly: { profit: yearlyProfit, revenue: yearlyRevenue }
      },
      charts: {
        daily: formatTrend(dailyTrendMap),
        weekly: formatTrend(weeklyTrendMap),
        monthly: formatTrend(monthlyTrendMap),
        yearly: formatTrend(yearlyTrendMap)
      }
    };
  }
}

export const dbStore = new Database();
