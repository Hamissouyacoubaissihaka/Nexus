import React, { useState, useEffect } from "react";
import { User, Store } from "../types";
import { X, User as UserIcon, Shield, Store as StoreIcon, Sun, Moon, Check, Save, Key, UserCheck } from "lucide-react";
import { getCurrentTheme, applyAppTheme, AppTheme } from "../lib/themeManager";
import { api } from "../lib/api";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onProfileUpdate?: (user: User) => void;
  stores?: Store[];
}

export default function UserProfileModal({
  isOpen,
  onClose,
  currentUser,
  onProfileUpdate,
  stores = []
}: UserProfileModalProps) {
  const [activeTheme, setActiveTheme] = useState<AppTheme>(getCurrentTheme());
  const [name, setName] = useState(currentUser.name || "");
  const [password, setPassword] = useState("");
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTheme(getCurrentTheme());
      setName(currentUser.name || "");
      setPassword("");
      setSaveMessage(null);
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleThemeChange = (newTheme: AppTheme) => {
    setActiveTheme(newTheme);
    applyAppTheme(newTheme);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaveLoading(true);
    setSaveMessage(null);
    try {
      const updateData: Partial<User> = {
        name: name.trim()
      };
      if (password.trim()) {
        updateData.password = password.trim();
      }

      const updatedUser = await api.updateUser(currentUser.id, updateData);
      if (updatedUser && onProfileUpdate) {
        onProfileUpdate(updatedUser);
      }
      setSaveMessage("Profil mis à jour avec succès !");
      setTimeout(() => {
        setSaveMessage(null);
      }, 3000);
    } catch (err) {
      console.error("Error updating profile:", err);
      setSaveMessage("Erreur lors de la mise à jour du profil.");
    } finally {
      setSaveLoading(false);
    }
  };

  const userStore = stores.find((s) => s.id === currentUser.storeId);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative my-8 text-zinc-900 dark:text-zinc-100">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all cursor-pointer"
          title="Fermer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Profile Card Header */}
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="h-16 w-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
            <UserIcon className="h-8 w-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-zinc-900 dark:text-white">{currentUser.name}</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                currentUser.role === "ADMIN" 
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                  : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
              }`}>
                {currentUser.role === "ADMIN" ? "Administrateur" : "Gérant"}
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-zinc-400" /> Identifiant : <span className="font-mono font-bold text-zinc-700 dark:text-zinc-200">{currentUser.username}</span>
            </p>
            {userStore && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1.5">
                <StoreIcon className="h-3.5 w-3.5 text-emerald-500" /> Dépôt assigné : <span className="font-bold text-emerald-600 dark:text-emerald-400">{userStore.name}</span>
              </p>
            )}
          </div>
        </div>

        {/* Section 1: User Theme Selection */}
        <div className="mb-6 space-y-3">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Thème Visuel & Apparence
          </label>
          <p className="text-xs text-zinc-400 dark:text-zinc-500">
            Choisissez votre thème préféré. Vos préférences sont conservées dans votre navigateur.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Obsidian Gold Option */}
            <button
              type="button"
              onClick={() => handleThemeChange("obsidian-gold")}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden ${
                activeTheme === "obsidian-gold"
                  ? "bg-zinc-950 border-amber-500 ring-2 ring-amber-500/20 text-white shadow-lg"
                  : "bg-zinc-100 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/50"
              }`}
            >
              {activeTheme === "obsidian-gold" && (
                <div className="absolute top-2 right-2 h-5 w-5 rounded-full bg-amber-500 text-black flex items-center justify-center">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </div>
              )}
              <div className="flex items-center gap-2.5 mb-2">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-500">
                  <Moon className="h-5 w-5" />
                </div>
                <span className="font-bold text-sm text-zinc-900 dark:text-white">Obsidian Gold</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                Thème sombre haut de gamme avec contrastes dorés et noirs profonds.
              </p>
            </button>

            {/* High-Contrast Light Option */}
            <button
              type="button"
              onClick={() => handleThemeChange("light-contrast")}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden ${
                activeTheme === "light-contrast"
                  ? "bg-white border-emerald-600 ring-2 ring-emerald-600/20 text-zinc-900 shadow-lg"
                  : "bg-zinc-100 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-emerald-500/50"
              }`}
            >
              {activeTheme === "light-contrast" && (
                <div className="absolute top-2 right-2 h-5 w-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </div>
              )}
              <div className="flex items-center gap-2.5 mb-2">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-600">
                  <Sun className="h-5 w-5" />
                </div>
                <span className="font-bold text-sm text-zinc-900 dark:text-white">Lumière Haute Contraste</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                Fond blanc épuré avec typographie sombre à fort contraste.
              </p>
            </button>
          </div>
        </div>

        {/* Section 2: Edit Profile Information Form */}
        <form onSubmit={handleSaveProfile} className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Modifier Mon Compte
          </label>

          <div>
            <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1 flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-zinc-400" /> Nom complet
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none"
              placeholder="Ex: Alhaji Amadou"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1 flex items-center gap-1.5">
              <Key className="h-3.5 w-3.5 text-zinc-400" /> Nouveau mot de passe (laisser vide pour conserver)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          {saveMessage && (
            <p className={`text-xs font-bold p-3 rounded-xl ${
              saveMessage.includes("succès") 
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30"
            }`}>
              {saveMessage}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl text-xs font-bold text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer"
            >
              Fermer
            </button>
            <button
              type="submit"
              disabled={saveLoading}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saveLoading ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
