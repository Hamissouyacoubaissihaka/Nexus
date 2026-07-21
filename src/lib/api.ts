/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product, Customer, Sale, CustomerDebtLog, User, Store, StoreInventory, SystemSettings } from "../types";

export async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {})
    }
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `HTTP error! Status: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const api = {
  // Settings
  getSettings: async () => {
    return fetchApi<SystemSettings>("/api/settings");
  },

  updateSettings: async (settings: Partial<SystemSettings>) => {
    return fetchApi<SystemSettings>("/api/settings", {
      method: "PUT",
      body: JSON.stringify(settings)
    });
  },

  // Authentication
  login: async (username: string, password?: string) => {
    return fetchApi<{ success: boolean; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
  },

  // Users Management (Admin)
  getUsers: async () => {
    return fetchApi<User[]>("/api/users");
  },

  addUser: async (user: Omit<User, "id">) => {
    return fetchApi<User>("/api/users", {
      method: "POST",
      body: JSON.stringify(user)
    });
  },

  updateUser: async (id: string, user: Partial<User>) => {
    return fetchApi<User>(`/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(user)
    });
  },

  deleteUser: async (id: string) => {
    return fetchApi<{ success: boolean; message: string }>(`/api/users/${id}`, {
      method: "DELETE"
    });
  },

  // Managers
  getManagers: async () => {
    return fetchApi<User[]>("/api/managers");
  },

  addManager: async (username: string, name: string) => {
    return fetchApi<User>("/api/managers", {
      method: "POST",
      body: JSON.stringify({ username, name })
    });
  },

  // Stores
  getStores: async () => {
    return fetchApi<Store[]>("/api/stores");
  },

  addStore: async (store: Omit<Store, "id">) => {
    return fetchApi<Store>("/api/stores", {
      method: "POST",
      body: JSON.stringify(store)
    });
  },

  updateStore: async (id: string, store: Partial<Store>) => {
    return fetchApi<Store>(`/api/stores/${id}`, {
      method: "PUT",
      body: JSON.stringify(store)
    });
  },

  deleteStore: async (id: string) => {
    return fetchApi<{ success: boolean; message: string }>(`/api/stores/${id}`, {
      method: "DELETE"
    });
  },

  // Products
  getProducts: async () => {
    return fetchApi<Product[]>("/api/products");
  },

  searchProductsAcrossInventories: async (query: string) => {
    return fetchApi<any[]>(`/api/products/search?query=${encodeURIComponent(query)}`);
  },

  addProduct: async (product: Omit<Product, "id">, quantities: { [storeId: string]: number }) => {
    return fetchApi<Product>("/api/products", {
      method: "POST",
      body: JSON.stringify({ ...product, quantities })
    });
  },

  updateProduct: async (id: string, product: Partial<Product>, quantities?: { [storeId: string]: number }) => {
    return fetchApi<Product>(`/api/products/${id}`, {
      method: "PUT",
      body: JSON.stringify({ ...product, quantities })
    });
  },

  deleteProduct: async (id: string) => {
    return fetchApi<{ success: boolean; message: string }>(`/api/products/${id}`, {
      method: "DELETE"
    });
  },

  // Inventories
  getInventories: async () => {
    return fetchApi<StoreInventory[]>("/api/inventories");
  },

  // Customers & Debt Ledgers
  getCustomers: async () => {
    return fetchApi<Customer[]>("/api/customers");
  },

  addCustomer: async (name: string, phone?: string) => {
    return fetchApi<Customer>("/api/customers", {
      method: "POST",
      body: JSON.stringify({ name, phone })
    });
  },

  getCustomerLedger: async (id: string) => {
    return fetchApi<{ customer: Customer; ledger: CustomerDebtLog[] }>(`/api/customers/${id}/ledger`);
  },

  payCustomerDebt: async (id: string, amount: number, notes?: string) => {
    return fetchApi<{ success: boolean; customer: Customer }>(`/api/customers/${id}/payment`, {
      method: "POST",
      body: JSON.stringify({ amount, notes })
    });
  },

  // Transaction Checkout (POS)
  checkout: async (checkoutData: {
    cashierId: string;
    storeId: string;
    customerName: string;
    customerId?: string;
    items: { productId: string; quantity: number; unitType?: "UNIT" | "PIECE" }[];
    paidAmount: number;
  }) => {
    return fetchApi<Sale>("/api/checkout", {
      method: "POST",
      body: JSON.stringify(checkoutData)
    });
  },

  getTransactions: async () => {
    return fetchApi<Sale[]>("/api/transactions");
  },

  // Analytics (Admin Dashboard)
  getAnalytics: async () => {
    return fetchApi<{
      intervals: {
        daily: { profit: number; revenue: number };
        weekly: { profit: number; revenue: number };
        monthly: { profit: number; revenue: number };
        yearly: { profit: number; revenue: number };
      };
      charts: {
        daily: { label: string; profit: number; revenue: number }[];
        weekly: { label: string; profit: number; revenue: number }[];
        monthly: { label: string; profit: number; revenue: number }[];
        yearly: { label: string; profit: number; revenue: number }[];
      };
    }>("/api/analytics");
  }
};
