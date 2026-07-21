/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { dbStore } from "./src/db/db-store";
import { UserRole } from "./src/types";

export const app = express();
const PORT = 3000;

let initialized = false;
export async function initDb() {
  if (!initialized) {
    try {
      await dbStore.init();
      initialized = true;
    } catch (err) {
      console.error("Failed to initialize database sync from Firestore on boot:", err);
    }
  }
}

// Middleware for body parsing with generous limits to handle large store data & sales syncs
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// --- API Routes (Prefix: /api) ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // 1. Settings
  app.get("/api/settings", (req, res) => {
    res.json(dbStore.getSettings());
  });

  app.put("/api/settings", (req, res) => {
    const updated = dbStore.updateSettings(req.body);
    res.json(updated);
  });

  // 2. Authentication
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: "Username is required" });
    }

    const users = dbStore.getUsers();
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase().trim());

    if (!user) {
      return res.status(401).json({ error: "Identifiant incorrect." });
    }

    // Authenticate with user's stored password (or default to 'password123' if not set)
    const expectedPassword = user.password || "password123";
    if (password !== expectedPassword) {
      return res.status(401).json({ error: "Mot de passe incorrect." });
    }

    res.json({ success: true, user });
  });

  // 3. User / Manager Management
  app.get("/api/users", (req, res) => {
    res.json(dbStore.getUsers());
  });

  app.post("/api/users", (req, res) => {
    const { username, name, role, phone, storeId, password } = req.body;
    if (!username || !name || !role) {
      return res.status(400).json({ error: "Username, Name and Role are required" });
    }

    const existing = dbStore.getUsers().find(u => u.username.toLowerCase() === username.toLowerCase().trim());
    if (existing) {
      return res.status(400).json({ error: "Ce nom d'utilisateur est déjà utilisé" });
    }

    const newUser = dbStore.addUser({
      username: username.toLowerCase().trim(),
      name,
      role: role as UserRole,
      phone,
      storeId,
      password: password || "password123"
    });

    res.status(201).json(newUser);
  });

  app.put("/api/users/:id", (req, res) => {
    const { id } = req.params;
    const updated = dbStore.updateUser(id, req.body);
    if (!updated) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }
    res.json(updated);
  });

  app.delete("/api/users/:id", (req, res) => {
    const { id } = req.params;
    const success = dbStore.deleteUser(id);
    if (!success) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }
    res.json({ success: true, message: "Utilisateur supprimé" });
  });

  app.get("/api/managers", (req, res) => {
    const managers = dbStore.getUsers().filter(u => u.role === UserRole.MANAGER);
    res.json(managers);
  });

  app.post("/api/managers", (req, res) => {
    const { username, name, phone, storeId } = req.body;
    if (!username || !name) {
      return res.status(400).json({ error: "Username and Name are required" });
    }

    const existing = dbStore.getUsers().find(u => u.username.toLowerCase() === username.toLowerCase().trim());
    if (existing) {
      return res.status(400).json({ error: "Ce nom d'utilisateur est déjà utilisé" });
    }

    const newManager = dbStore.addUser({
      username: username.toLowerCase().trim(),
      name,
      role: UserRole.MANAGER,
      phone,
      storeId
    });

    res.status(201).json(newManager);
  });

  // 4. Stores Management
  app.get("/api/stores", (req, res) => {
    res.json(dbStore.getStores());
  });

  app.post("/api/stores", (req, res) => {
    const { name, managerId, address, phone } = req.body;
    if (!name || !managerId) {
      return res.status(400).json({ error: "Nom du dépôt/magasin et gérant obligatoires" });
    }

    const newStore = dbStore.addStore({ name, managerId, address, phone });
    res.status(201).json(newStore);
  });

  app.put("/api/stores/:id", (req, res) => {
    const { id } = req.params;
    const updated = dbStore.updateStore(id, req.body);
    if (!updated) {
      return res.status(404).json({ error: "Magasin non trouvé" });
    }
    res.json(updated);
  });

  app.delete("/api/stores/:id", (req, res) => {
    const { id } = req.params;
    const success = dbStore.deleteStore(id);
    if (!success) {
      return res.status(404).json({ error: "Magasin non trouvé" });
    }
    res.json({ success: true, message: "Magasin supprimé avec succès" });
  });

  // 5. Products & Multi-store stock quantity management
  app.get("/api/products", (req, res) => {
    res.json(dbStore.getProducts());
  });

  app.get("/api/products/search", (req, res) => {
    const { query } = req.query;
    const results = dbStore.searchProductsAcrossInventories((query as string) || "");
    res.json(results);
  });

  app.post("/api/products", (req, res) => {
    const { barcode, name, category, costPrice, sellingPrice, sellingPricePiece, piecesPerUnit, lowStockAlert, expirationDate, description, image, quantities } = req.body;
    
    if (!name || !category || costPrice === undefined || sellingPrice === undefined) {
      return res.status(400).json({ error: "Nom, catégorie, prix d'achat et de vente obligatoires" });
    }

    // quantities is an object map: { [storeId: string]: number }
    const newProduct = dbStore.addProduct({
      barcode: barcode || "",
      name,
      category,
      costPrice: Number(costPrice),
      sellingPrice: Number(sellingPrice),
      sellingPricePiece: sellingPricePiece !== undefined && sellingPricePiece !== "" ? Number(sellingPricePiece) : undefined,
      piecesPerUnit: piecesPerUnit !== undefined && piecesPerUnit !== "" ? Number(piecesPerUnit) : undefined,
      lowStockAlert: lowStockAlert !== undefined && lowStockAlert !== "" ? Number(lowStockAlert) : undefined,
      expirationDate: expirationDate || undefined,
      description: description || "",
      image: image || ""
    }, quantities || {});

    res.status(201).json(newProduct);
  });

  app.put("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const { barcode, name, category, costPrice, sellingPrice, sellingPricePiece, piecesPerUnit, lowStockAlert, expirationDate, description, image, quantities } = req.body;

    const existing = dbStore.getProductById(id);
    if (!existing) {
      return res.status(404).json({ error: "Produit non trouvé" });
    }

    const updated = dbStore.updateProduct(id, {
      barcode: barcode !== undefined ? barcode : existing.barcode,
      name: name || existing.name,
      category: category || existing.category,
      costPrice: costPrice !== undefined ? Number(costPrice) : existing.costPrice,
      sellingPrice: sellingPrice !== undefined ? Number(sellingPrice) : existing.sellingPrice,
      sellingPricePiece: sellingPricePiece !== undefined ? (sellingPricePiece !== "" ? Number(sellingPricePiece) : undefined) : existing.sellingPricePiece,
      piecesPerUnit: piecesPerUnit !== undefined ? (piecesPerUnit !== "" ? Number(piecesPerUnit) : undefined) : existing.piecesPerUnit,
      lowStockAlert: lowStockAlert !== undefined ? (lowStockAlert !== "" ? Number(lowStockAlert) : undefined) : existing.lowStockAlert,
      expirationDate: expirationDate !== undefined ? (expirationDate !== "" ? expirationDate : undefined) : existing.expirationDate,
      description: description !== undefined ? description : existing.description,
      image: image !== undefined ? image : existing.image
    }, quantities);

    res.json(updated);
  });

  app.delete("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const success = dbStore.deleteProduct(id);
    if (!success) {
      return res.status(404).json({ error: "Produit non trouvé" });
    }
    res.json({ success: true, message: "Produit supprimé avec succès" });
  });

  // 6. Inventories
  app.get("/api/inventories", (req, res) => {
    res.json(dbStore.getInventories());
  });

  // 7. Customers & Debt Ledgers
  app.get("/api/customers", (req, res) => {
    res.json(dbStore.getCustomers());
  });

  app.post("/api/customers", (req, res) => {
    const { name, phone } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Le nom du client est requis" });
    }

    const existing = dbStore.getCustomers().find(c => c.name.toLowerCase() === name.toLowerCase().trim());
    if (existing) {
      return res.status(400).json({ error: "Ce client existe déjà" });
    }

    const customer = dbStore.addCustomer({
      name: name.trim(),
      phone: phone || ""
    });

    res.status(201).json(customer);
  });

  app.get("/api/customers/:id/ledger", (req, res) => {
    const { id } = req.params;
    const customer = dbStore.getCustomerById(id);
    if (!customer) {
      return res.status(404).json({ error: "Client non trouvé" });
    }

    const history = dbStore.getCustomerLedgerHistory(id);
    res.json({
      customer,
      ledger: history
    });
  });

  app.post("/api/customers/:id/payment", (req, res) => {
    const { id } = req.params;
    const { amount, notes } = req.body;

    if (amount === undefined || amount <= 0) {
      return res.status(400).json({ error: "Le montant doit être supérieur à 0 FCFA" });
    }

    const customer = dbStore.getCustomerById(id);
    if (!customer) {
      return res.status(404).json({ error: "Client non trouvé" });
    }

    if (amount > customer.outstandingDebt) {
      return res.status(400).json({ error: `Le paiement (${amount} FCFA) dépasse la dette actuelle (${customer.outstandingDebt} FCFA).` });
    }

    const updatedCustomer = dbStore.payCustomerDebt(id, Number(amount), notes);
    res.json({ success: true, customer: updatedCustomer });
  });

  // 8. Single Point of Sale Checkout (Sale Creation + Stock Reduction + Auto Debt Accumulation)
  app.post("/api/checkout", (req, res) => {
    const { cashierId, storeId, customerName, customerId, items, paidAmount } = req.body;

    if (!cashierId) {
      return res.status(400).json({ error: "ID Caissier obligatoire" });
    }
    if (!storeId) {
      return res.status(400).json({ error: "ID Dépôt/Magasin obligatoire" });
    }
    if (!customerName) {
      return res.status(400).json({ error: "Identité du client obligatoire (utilisez 'Client Passager')" });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Le panier doit contenir au moins un article" });
    }
    if (paidAmount === undefined || paidAmount < 0) {
      return res.status(400).json({ error: "Montant payé obligatoire" });
    }

    try {
      const transaction = dbStore.checkout({
        cashierId,
        storeId,
        customerName: customerName.trim(),
        customerId,
        items,
        paidAmount: Number(paidAmount)
      });

      res.status(201).json(transaction);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "La vente a échoué" });
    }
  });

  // 9. Transactions History
  app.get("/api/transactions", (req, res) => {
    try {
      const txs = dbStore.getSales();
      // Sort descending (newest first)
      res.json(txs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
    } catch (e: any) {
      console.error("Error in GET /api/transactions:", e);
      res.status(500).json({ error: e.message || "Failed to retrieve transactions" });
    }
  });

  // 10. Multi-Interval Financial Analytics (Admin Dashboard space)
  app.get("/api/analytics", (req, res) => {
    try {
      const analytics = dbStore.getFinancialAnalytics();
      res.json(analytics);
    } catch (e: any) {
      console.error("Error in GET /api/analytics:", e);
      res.status(500).json({ error: e.message || "Failed to retrieve financial analytics" });
    }
  });

// Helper function to serve frontend assets and listen (used for non-serverless environments like Cloud Run and Local Dev)
async function startServer() {
  await initDb();

  // --- Vite Asset / UI Serving Middleware ---
  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Core running on http://0.0.0.0:${PORT}`);
  });
}

// Only auto-start the standalone server if we are NOT in a serverless function (Vercel)
if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error("Critical server bootstrap failure:", err);
    process.exit(1);
  });
}
