import React, { useState, useMemo } from "react";
import { Sale, Store, SaleItem } from "../types";
import {
  TrendingUp,
  Calendar,
  Store as StoreIcon,
  ChevronDown,
  ChevronRight,
  DollarSign,
  ShoppingBag,
  ArrowUpRight,
  Download,
  Filter,
  PieChart,
  Tag,
  Search,
  PackageCheck,
  FileSpreadsheet
} from "lucide-react";

interface ProfitBreakdownListProps {
  sales: Sale[];
  stores: Store[];
  currency?: string;
}

type PeriodInterval = "daily" | "weekly" | "monthly" | "yearly" | "custom";

interface StoreProfitGroup {
  storeId: string;
  storeName: string;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  debtAmount: number;
  salesCount: number;
  sales: Sale[];
}

interface PeriodProfitGroup {
  key: string;
  label: string;
  dateSortValue: number;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  debtAmount: number;
  salesCount: number;
  storeGroups: StoreProfitGroup[];
}

export default function ProfitBreakdownList({
  sales,
  stores,
  currency = "FCFA"
}: ProfitBreakdownListProps) {
  const [interval, setInterval] = useState<PeriodInterval>("daily");
  const [selectedStoreId, setSelectedStoreId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Custom date range inputs
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });

  // Expanded nodes tracking
  const [expandedPeriods, setExpandedPeriods] = useState<Record<string, boolean>>({});
  const [expandedStores, setExpandedStores] = useState<Record<string, boolean>>({});
  const [expandedSales, setExpandedSales] = useState<Record<string, boolean>>({});

  const togglePeriod = (key: string) => {
    setExpandedPeriods((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleStore = (key: string) => {
    setExpandedStores((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleSale = (key: string) => {
    setExpandedSales((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const expandAll = () => {
    const periodState: Record<string, boolean> = {};
    const storeState: Record<string, boolean> = {};
    groupedProfitData.forEach((p) => {
      periodState[p.key] = true;
      p.storeGroups.forEach((sg) => {
        storeState[`${p.key}_${sg.storeId}`] = true;
      });
    });
    setExpandedPeriods(periodState);
    setExpandedStores(storeState);
  };

  const collapseAll = () => {
    setExpandedPeriods({});
    setExpandedStores({});
    setExpandedSales({});
  };

  // Filter sales by date range and search query
  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      // Store filter
      if (selectedStoreId !== "all" && sale.storeId !== selectedStoreId) {
        return false;
      }

      // Date range filter
      const saleDate = new Date(sale.timestamp);
      if (interval === "custom") {
        if (startDate) {
          const start = new Date(startDate);
          start.setHours(0, 0, 0, 0);
          if (saleDate < start) return false;
        }
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          if (saleDate > end) return false;
        }
      }

      // Search query filter (search reference, customer, or items)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const refMatch = sale.reference.toLowerCase().includes(q);
        const customerMatch = sale.customerName.toLowerCase().includes(q);
        const storeMatch = sale.storeName.toLowerCase().includes(q);
        const itemMatch = sale.items.some((item) => item.name.toLowerCase().includes(q));
        if (!refMatch && !customerMatch && !storeMatch && !itemMatch) {
          return false;
        }
      }

      return true;
    });
  }, [sales, selectedStoreId, interval, startDate, endDate, searchQuery]);

  // Group filtered sales hierarchically (Period -> Store -> Sales)
  const groupedProfitData = useMemo<PeriodProfitGroup[]>(() => {
    const periodMap = new Map<string, PeriodProfitGroup>();

    filteredSales.forEach((sale) => {
      const saleDate = new Date(sale.timestamp);
      let key = "";
      let label = "";

      const year = saleDate.getFullYear();
      const monthStr = String(saleDate.getMonth() + 1).padStart(2, "0");
      const dayStr = String(saleDate.getDate()).padStart(2, "0");

      if (interval === "daily") {
        key = `${year}-${monthStr}-${dayStr}`;
        const formatted = saleDate.toLocaleDateString("fr-FR", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric"
        });
        label = formatted.charAt(0).toUpperCase() + formatted.slice(1);
      } else if (interval === "weekly") {
        const startOfYear = new Date(year, 0, 1);
        const pastDaysOfYear = (saleDate.getTime() - startOfYear.getTime()) / 86400000;
        const weekNum = Math.ceil((pastDaysOfYear + startOfYear.getDay() + 1) / 7);
        key = `${year}-W${String(weekNum).padStart(2, "0")}`;
        label = `Semaine ${weekNum} (${year})`;
      } else if (interval === "monthly") {
        key = `${year}-${monthStr}`;
        const monthName = saleDate.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
        label = monthName.charAt(0).toUpperCase() + monthName.slice(1);
      } else if (interval === "yearly") {
        key = `${year}`;
        label = `Année ${year}`;
      } else {
        // Custom interval grouping by day for structured presentation
        key = `${year}-${monthStr}-${dayStr}`;
        const formatted = saleDate.toLocaleDateString("fr-FR", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric"
        });
        label = formatted.charAt(0).toUpperCase() + formatted.slice(1);
      }

      const totalRevenue = sale.total || (sale.subtotal + sale.tax);
      const netProfit = sale.netProfit || 0;
      const totalCost = Math.max(0, totalRevenue - netProfit);
      const debtAmount = sale.debtAmount || 0;

      if (!periodMap.has(key)) {
        periodMap.set(key, {
          key,
          label,
          dateSortValue: saleDate.getTime(),
          totalRevenue: 0,
          totalCost: 0,
          netProfit: 0,
          debtAmount: 0,
          salesCount: 0,
          storeGroups: []
        });
      }

      const periodGroup = periodMap.get(key)!;
      periodGroup.totalRevenue += totalRevenue;
      periodGroup.totalCost += totalCost;
      periodGroup.netProfit += netProfit;
      periodGroup.debtAmount += debtAmount;
      periodGroup.salesCount += 1;

      // Find or create store group inside period
      let storeGroup = periodGroup.storeGroups.find((sg) => sg.storeId === sale.storeId);
      if (!storeGroup) {
        storeGroup = {
          storeId: sale.storeId,
          storeName: sale.storeName || "Dépôt Inconnu",
          totalRevenue: 0,
          totalCost: 0,
          netProfit: 0,
          debtAmount: 0,
          salesCount: 0,
          sales: []
        };
        periodGroup.storeGroups.push(storeGroup);
      }

      storeGroup.totalRevenue += totalRevenue;
      storeGroup.totalCost += totalCost;
      storeGroup.netProfit += netProfit;
      storeGroup.debtAmount += debtAmount;
      storeGroup.salesCount += 1;
      storeGroup.sales.push(sale);
    });

    // Sort periods descending (most recent first)
    const result = Array.from(periodMap.values()).sort((a, b) => b.key.localeCompare(a.key));

    // Sort stores inside each period by net profit descending
    result.forEach((p) => {
      p.storeGroups.sort((a, b) => b.netProfit - a.netProfit);
      // Sort sales inside each store group by date descending
      p.storeGroups.forEach((sg) => {
        sg.sales.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      });
    });

    return result;
  }, [filteredSales, interval]);

  // Overall totals across filtered set
  const grandTotals = useMemo(() => {
    return groupedProfitData.reduce(
      (acc, p) => {
        acc.totalRevenue += p.totalRevenue;
        acc.totalCost += p.totalCost;
        acc.netProfit += p.netProfit;
        acc.debtAmount += p.debtAmount;
        acc.salesCount += p.salesCount;
        return acc;
      },
      { totalRevenue: 0, totalCost: 0, netProfit: 0, debtAmount: 0, salesCount: 0 }
    );
  }, [groupedProfitData]);

  const grandMargin = grandTotals.totalRevenue > 0
    ? (grandTotals.netProfit / grandTotals.totalRevenue) * 100
    : 0;

  // Export to CSV
  const handleExportCSV = () => {
    const rows = [
      ["Période", "Dépôt / Point de Vente", "Nombre de Ventes", "Chiffre d'Affaires (" + currency + ")", "Coût d'Achat (" + currency + ")", "Bénéfice Net (" + currency + ")", "Marge Net (%)", "Créances / Dettes (" + currency + ")"]
    ];

    groupedProfitData.forEach((p) => {
      p.storeGroups.forEach((sg) => {
        const margin = sg.totalRevenue > 0 ? ((sg.netProfit / sg.totalRevenue) * 100).toFixed(2) : "0.00";
        rows.push([
          `"${p.label}"`,
          `"${sg.storeName}"`,
          sg.salesCount.toString(),
          sg.totalRevenue.toString(),
          sg.totalCost.toString(),
          sg.netProfit.toString(),
          `"${margin}%"`,
          sg.debtAmount.toString()
        ]);
      });
    });

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + rows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rapport_benefices_${interval}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header & Period Selector Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl border border-emerald-500/20">
              <TrendingUp className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-black text-zinc-900 dark:text-white">
              Analyse des Bénéfices (Liste Embriquée / Hiérarchique)
            </h3>
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
            Consultez le chiffre d'affaires et les bénéfices nets calculés par intervalle (jour, semaine, mois, année ou plage de dates) et dépliez chaque niveau pour voir les détails par dépôt et par vente.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Déplier Tout
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Replier Tout
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Interval Buttons & Filters Toolbar */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Interval Mode Selector */}
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setInterval("daily")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                interval === "daily"
                  ? "bg-amber-500 text-black shadow-sm font-extrabold"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" /> Journalier (Jour)
            </button>
            <button
              type="button"
              onClick={() => setInterval("weekly")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                interval === "weekly"
                  ? "bg-amber-500 text-black shadow-sm font-extrabold"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              Hebdomadaire (Semaine)
            </button>
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                interval === "monthly"
                  ? "bg-amber-500 text-black shadow-sm font-extrabold"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              Mensuel (Mois)
            </button>
            <button
              type="button"
              onClick={() => setInterval("yearly")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                interval === "yearly"
                  ? "bg-amber-500 text-black shadow-sm font-extrabold"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              Annuel (Année)
            </button>
            <button
              type="button"
              onClick={() => setInterval("custom")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                interval === "custom"
                  ? "bg-amber-500 text-black shadow-sm font-extrabold"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <Filter className="h-3.5 w-3.5" /> Plage de Dates
            </button>
          </div>

          {/* Store Filter Selector */}
          <div className="flex items-center gap-2">
            <StoreIcon className="h-4 w-4 text-zinc-400" />
            <select
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="px-3 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-bold text-zinc-800 dark:text-zinc-200 focus:outline-none cursor-pointer"
            >
              <option value="all">Tous les Dépôts / Magasins</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Custom Date Inputs if interval === "custom" */}
        {interval === "custom" && (
          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-zinc-150 dark:border-zinc-800">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-zinc-500">Du :</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-bold text-zinc-900 dark:text-white"
              />
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-zinc-500">Au :</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-bold text-zinc-900 dark:text-white"
              />
            </div>
          </div>
        )}

        {/* Search Bar inside Profit Analysis */}
        <div className="relative pt-1">
          <Search className="absolute left-3 top-3.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une référence, un produit ou un client dans le rapport de bénéfices..."
            className="w-full pl-9 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Summary Stat KPI Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <span className="text-[10px] font-black uppercase text-zinc-400 tracking-wider block mb-1">
            Chiffre d'Affaires Brut
          </span>
          <span className="text-lg font-black text-zinc-900 dark:text-white font-mono block">
            {grandTotals.totalRevenue.toLocaleString()} {currency}
          </span>
          <span className="text-[10px] text-zinc-400 mt-0.5 block">{grandTotals.salesCount} ventes enregistrées</span>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 shadow-sm">
          <span className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider block mb-1">
            Bénéfice Net Réel
          </span>
          <span className="text-lg font-black text-amber-500 font-mono block">
            {grandTotals.netProfit.toLocaleString()} {currency}
          </span>
          <span className="text-[10px] text-emerald-600 font-bold mt-0.5 block">
            Marge nette : {grandMargin.toFixed(1)}%
          </span>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <span className="text-[10px] font-black uppercase text-zinc-400 tracking-wider block mb-1">
            Coût des Marchandises
          </span>
          <span className="text-lg font-black text-zinc-700 dark:text-zinc-300 font-mono block">
            {grandTotals.totalCost.toLocaleString()} {currency}
          </span>
          <span className="text-[10px] text-zinc-400 mt-0.5 block">Prix d'achat total</span>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <span className="text-[10px] font-black uppercase text-rose-500 tracking-wider block mb-1">
            Créances / Dettes Engendrées
          </span>
          <span className="text-lg font-black text-rose-500 font-mono block">
            {grandTotals.debtAmount.toLocaleString()} {currency}
          </span>
          <span className="text-[10px] text-zinc-400 mt-0.5 block">Non encore encaissé</span>
        </div>

        <div className="col-span-2 sm:col-span-4 lg:col-span-1 bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] font-black uppercase text-zinc-400 tracking-wider block mb-1">
            Périodes Analysées
          </span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-emerald-600 font-mono">
              {groupedProfitData.length}
            </span>
            <span className="text-[11px] font-bold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-lg">
              {interval.toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Main Embric / Nested Breakdown List */}
      <div className="space-y-4">
        {groupedProfitData.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-12 text-center space-y-3">
            <PieChart className="h-10 w-10 text-zinc-400 mx-auto" />
            <h4 className="font-bold text-zinc-700 dark:text-zinc-300">Aucune donnée de bénéfice trouvée</h4>
            <p className="text-xs text-zinc-400 max-w-md mx-auto">
              Aucune vente ne correspond aux critères de filtre sélectionnés ({interval}, dépôt, recherche ou plage de dates).
            </p>
          </div>
        ) : (
          groupedProfitData.map((period) => {
            const isPeriodExpanded = expandedPeriods[period.key] ?? false;
            const periodMargin = period.totalRevenue > 0 ? (period.netProfit / period.totalRevenue) * 100 : 0;

            return (
              <div
                key={period.key}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm transition-all"
              >
                {/* Period Row (Level 0 Node) */}
                <div
                  onClick={() => togglePeriod(period.key)}
                  className="p-4 sm:p-5 bg-zinc-50/80 dark:bg-zinc-950/80 hover:bg-zinc-100 dark:hover:bg-zinc-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer border-b border-zinc-150 dark:border-zinc-800 select-none"
                >
                  <div className="flex items-center gap-3">
                    <button className="p-1 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                      {isPeriodExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-sm text-zinc-900 dark:text-white">{period.label}</h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 rounded-full">
                          {period.salesCount} vente{period.salesCount > 1 ? "s" : ""}
                        </span>
                      </div>
                      <span className="text-[11px] text-zinc-400 mt-0.5 block">
                        {period.storeGroups.length} dépôt{period.storeGroups.length > 1 ? "s" : ""} concerné{period.storeGroups.length > 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>

                  {/* Period Stats Summary */}
                  <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-xs pl-8 sm:pl-0">
                    <div>
                      <span className="text-[10px] text-zinc-400 block font-bold">Chiffre d'Affaires</span>
                      <span className="font-mono font-bold text-zinc-900 dark:text-white">
                        {period.totalRevenue.toLocaleString()} {currency}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 block font-bold">Bénéfice Net</span>
                      <span className="font-mono font-black text-amber-500 text-sm">
                        +{period.netProfit.toLocaleString()} {currency}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-emerald-600 block font-bold">Marge %</span>
                      <span className="font-mono font-extrabold text-emerald-600">
                        {periodMargin.toFixed(1)}%
                      </span>
                    </div>

                    {period.debtAmount > 0 && (
                      <div>
                        <span className="text-[10px] text-rose-500 block font-bold">Créance</span>
                        <span className="font-mono font-bold text-rose-500">
                          {period.debtAmount.toLocaleString()} {currency}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Level 1: Stores Breakdown inside Period */}
                {isPeriodExpanded && (
                  <div className="p-3 sm:p-4 space-y-3 bg-zinc-100/40 dark:bg-zinc-950/40">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 px-2 flex items-center justify-between">
                      <span>Détail par Dépôt / Magasin</span>
                      <span>Dépliez pour voir les ventes individuelles</span>
                    </div>

                    {period.storeGroups.map((sg) => {
                      const storeKey = `${period.key}_${sg.storeId}`;
                      const isStoreExpanded = expandedStores[storeKey] ?? false;
                      const storeMargin = sg.totalRevenue > 0 ? (sg.netProfit / sg.totalRevenue) * 100 : 0;

                      return (
                        <div
                          key={storeKey}
                          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-xl overflow-hidden shadow-xs"
                        >
                          {/* Store Row */}
                          <div
                            onClick={() => toggleStore(storeKey)}
                            className="p-3 sm:p-4 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-850 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer select-none"
                          >
                            <div className="flex items-center gap-2.5">
                              <button className="p-1 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                                {isStoreExpanded ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <StoreIcon className="h-4 w-4 text-emerald-600" />
                              <span className="font-bold text-xs text-zinc-900 dark:text-white">
                                {sg.storeName}
                              </span>
                              <span className="text-[10px] font-mono text-zinc-400">
                                ({sg.salesCount} vente{sg.salesCount > 1 ? "s" : ""})
                              </span>
                            </div>

                            <div className="flex items-center gap-4 text-xs pl-7 sm:pl-0">
                              <div>
                                <span className="text-[9px] text-zinc-400 block">CA Dépôt</span>
                                <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                                  {sg.totalRevenue.toLocaleString()} {currency}
                                </span>
                              </div>
                              <div>
                                <span className="text-[9px] text-amber-600 dark:text-amber-400 block">Bénéfice Net</span>
                                <span className="font-mono font-black text-amber-500">
                                  +{sg.netProfit.toLocaleString()} {currency}
                                </span>
                              </div>
                              <div>
                                <span className="text-[9px] text-emerald-600 block">Marge</span>
                                <span className="font-mono font-bold text-emerald-600">
                                  {storeMargin.toFixed(1)}%
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Level 2: Individual Sales & Product Margins inside Store */}
                          {isStoreExpanded && (
                            <div className="p-3 border-t border-zinc-150 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/60 space-y-2">
                              {sg.sales.map((sale) => {
                                const saleKey = sale.id;
                                const isSaleExpanded = expandedSales[saleKey] ?? false;

                                return (
                                  <div
                                    key={sale.id}
                                    className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-lg p-2.5 text-xs space-y-2"
                                  >
                                    <div
                                      onClick={() => toggleSale(saleKey)}
                                      className="flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none"
                                    >
                                      <div className="flex items-center gap-2">
                                        <button className="p-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-400">
                                          {isSaleExpanded ? (
                                            <ChevronDown className="h-3 w-3" />
                                          ) : (
                                            <ChevronRight className="h-3 w-3" />
                                          )}
                                        </button>
                                        <span className="font-mono font-extrabold text-zinc-900 dark:text-white">
                                          {sale.reference}
                                        </span>
                                        <span className="text-[10px] text-zinc-400">
                                          {new Date(sale.timestamp).toLocaleTimeString("fr-FR", {
                                            hour: "2-digit",
                                            minute: "2-digit"
                                          })}
                                        </span>
                                        <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-300">
                                          Client: {sale.customerName}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-3">
                                        <span className="text-[10px] text-zinc-400">
                                          CA: <strong className="font-mono text-zinc-800 dark:text-zinc-200">{sale.total.toLocaleString()} {currency}</strong>
                                        </span>
                                        <span className="text-[10px] text-amber-500 font-bold">
                                          Bénéfice: <strong className="font-mono font-black text-amber-500">+{sale.netProfit.toLocaleString()} {currency}</strong>
                                        </span>
                                      </div>
                                    </div>

                                    {/* Product items detailed margin table inside sale */}
                                    {isSaleExpanded && (
                                      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/60 overflow-x-auto">
                                        <table className="w-full text-left text-[11px] text-zinc-500">
                                          <thead className="text-[9px] uppercase font-bold text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                                            <tr>
                                              <th className="py-1 px-1">Produit</th>
                                              <th className="py-1 px-1 text-center">Qté</th>
                                              <th className="py-1 px-1 text-right">Prix Achat</th>
                                              <th className="py-1 px-1 text-right">Prix Vente</th>
                                              <th className="py-1 px-1 text-right">Bénéfice / Art.</th>
                                              <th className="py-1 px-1 text-right">Bénéfice Total</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/40 font-mono">
                                            {sale.items.map((item, idx) => {
                                              const itemCost = item.costPrice || 0;
                                              const itemSell = item.sellingPrice || 0;
                                              const unitProfit = itemSell - itemCost;
                                              const totalItemProfit = unitProfit * item.quantity;

                                              return (
                                                <tr key={idx}>
                                                  <td className="py-1 px-1 font-sans font-bold text-zinc-800 dark:text-zinc-200">
                                                    {item.name} {item.unitType === "PIECE" ? "(Pièce)" : ""}
                                                  </td>
                                                  <td className="py-1 px-1 text-center font-bold">{item.quantity}</td>
                                                  <td className="py-1 px-1 text-right text-zinc-400">{itemCost.toLocaleString()}</td>
                                                  <td className="py-1 px-1 text-right font-bold text-zinc-800 dark:text-zinc-200">{itemSell.toLocaleString()}</td>
                                                  <td className="py-1 px-1 text-right text-emerald-600 font-bold">+{unitProfit.toLocaleString()}</td>
                                                  <td className="py-1 px-1 text-right text-amber-500 font-black">+{totalItemProfit.toLocaleString()} {currency}</td>
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
