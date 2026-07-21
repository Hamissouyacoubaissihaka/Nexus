/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { User, SystemSettings } from "../types";
import { api } from "../lib/api";
import { translations } from "../lib/translations";
import { Shield, User as UserIcon, Lock, ArrowRight, Languages, Store, Key, Settings, X, Upload, Check } from "lucide-react";
import { motion } from "motion/react";
import { applyTheme } from "../lib/themes";

interface LoginScreenProps {
  onLoginSuccess: (user: User) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [selectedLang, setSelectedLang] = useState<"FR" | "EN" | "HA" | "ZM" | "AR">("FR");

  // Settings form states
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsForm, setSettingsForm] = useState<SystemSettings | null>(null);
  const [saveLoading, setSaveLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Load settings on mount
  useEffect(() => {
    api.getSettings()
      .then((res) => {
        setSettings(res);
        if (res.defaultLanguage) {
          setSelectedLang(res.defaultLanguage);
        }
        if (res.theme) {
          applyTheme(res.theme);
        }
      })
      .catch((err) => console.error("Failed to load settings at login", err));
  }, []);

  const handleOpenSettings = () => {
    if (settings) {
      setSettingsForm({ ...settings });
      setIsSettingsOpen(true);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setSaveLoading(true);
    try {
      const updated = await api.updateSettings(settingsForm);
      setSettings(updated);
      if (updated.defaultLanguage) {
        setSelectedLang(updated.defaultLanguage);
      }
      if (updated.theme) {
        applyTheme(updated.theme);
      }
      setIsSettingsOpen(false);
    } catch (err: any) {
      alert("Erreur lors de la mise à jour des paramètres: " + err.message);
    } finally {
      setSaveLoading(false);
    }
  };

  const t = translations[selectedLang] || translations.FR;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await api.login(username, password);
      if (response.success) {
        // Persist language state
        localStorage.setItem("alh_naira_lang", selectedLang);
        onLoginSuccess(response.user);
      }
    } catch (err: any) {
      setError(err.message || "Échec de l'authentification. Identifiants incorrects.");
    } finally {
      setLoading(false);
    }
  };

  const companyName = settings?.companyName || "Alh Naira";
  const headerText = settings?.receiptHeader || "Multi-Store ERP";

  const bgStyle = settings?.loginBgStyle || "default";

  // Mappings for different styles:
  let containerClass = "min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-zinc-900 transition-colors duration-200";
  let blob1Class = "absolute top-10 left-10 w-72 h-72 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none";
  let blob2Class = "absolute bottom-10 right-10 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none";
  let cardClass = "bg-white border border-zinc-200/80 shadow-xl rounded-2xl py-8 px-6 sm:px-10 dark:bg-zinc-900 dark:border-zinc-800";
  let textTitleClass = "mt-5 text-center text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white font-sans";
  let textMutedClass = "mt-1 text-center text-sm text-zinc-500 dark:text-zinc-400";
  let textSubClass = "mt-2 text-center text-xs uppercase font-mono tracking-wider text-emerald-600 dark:text-emerald-400 font-bold";
  let buttonClass = "w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-all cursor-pointer";
  let labelClass = "block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1";
  let textInputClass = "block w-full pl-10 pr-3 py-3 bg-zinc-50/50 border border-zinc-200 rounded-xl text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm transition-all font-medium dark:bg-zinc-850 dark:border-zinc-700";
  let quickPresetHeaderClass = "text-center text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3";
  let quickPresetBtnClass = "flex items-center justify-between px-3.5 py-2.5 bg-zinc-50 hover:bg-zinc-100/80 border border-zinc-200 rounded-xl text-left text-xs transition-all group dark:bg-zinc-900/40 dark:border-zinc-800 dark:hover:bg-zinc-800/40";
  let quickPresetTextClass = "font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1";
  let quickPresetArrowClass = "text-[10px] text-emerald-600 dark:text-emerald-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity";

  if (bgStyle === "emerald") {
    containerClass = "min-h-screen bg-emerald-50/30 dark:bg-zinc-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-zinc-900 transition-colors duration-200";
    blob1Class = "absolute top-10 left-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none";
    blob2Class = "absolute bottom-10 right-10 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none";
    cardClass = "bg-white border border-emerald-100 shadow-xl rounded-2xl py-8 px-6 sm:px-10 dark:bg-zinc-900 dark:border-zinc-800/80";
    buttonClass = "w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-all cursor-pointer";
    textSubClass = "mt-2 text-center text-xs uppercase font-mono tracking-wider text-emerald-600 dark:text-emerald-400 font-bold";
    textInputClass = "block w-full pl-10 pr-3 py-3 bg-zinc-50/50 border border-zinc-200 rounded-xl text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm transition-all font-medium dark:bg-zinc-850 dark:border-zinc-700";
  } else if (bgStyle === "slate") {
    containerClass = "min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-zinc-900 transition-colors duration-200";
    blob1Class = "absolute top-10 left-10 w-72 h-72 bg-blue-500/5 rounded-full blur-3xl pointer-events-none";
    blob2Class = "absolute bottom-10 right-10 w-96 h-96 bg-slate-400/10 rounded-full blur-3xl pointer-events-none";
    cardClass = "bg-white border border-slate-200 shadow-xl rounded-2xl py-8 px-6 sm:px-10 dark:bg-slate-900 dark:border-slate-800";
    buttonClass = "w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 disabled:opacity-50 transition-all cursor-pointer dark:bg-slate-700 dark:hover:bg-slate-600";
    textSubClass = "mt-2 text-center text-xs uppercase font-mono tracking-wider text-slate-600 dark:text-slate-400 font-bold";
    textInputClass = "block w-full pl-10 pr-3 py-3 bg-zinc-50/50 border border-zinc-200 rounded-xl text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-slate-500 text-sm transition-all font-medium dark:bg-zinc-850 dark:border-zinc-700";
    quickPresetArrowClass = "text-[10px] text-slate-600 dark:text-slate-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity";
  } else if (bgStyle === "indigo") {
    containerClass = "min-h-screen bg-indigo-50/30 dark:bg-zinc-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-zinc-900 transition-colors duration-200";
    blob1Class = "absolute top-10 left-10 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none";
    blob2Class = "absolute bottom-10 right-10 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl pointer-events-none";
    cardClass = "bg-white border border-indigo-100 shadow-xl rounded-2xl py-8 px-6 sm:px-10 dark:bg-zinc-900 dark:border-zinc-800/80";
    buttonClass = "w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-550 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-all cursor-pointer";
    textSubClass = "mt-2 text-center text-xs uppercase font-mono tracking-wider text-indigo-600 dark:text-indigo-400 font-bold";
    textInputClass = "block w-full pl-10 pr-3 py-3 bg-zinc-50/50 border border-zinc-200 rounded-xl text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm transition-all font-medium dark:bg-zinc-850 dark:border-zinc-700";
    quickPresetArrowClass = "text-[10px] text-indigo-600 dark:text-indigo-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity";
  } else if (bgStyle === "amber") {
    containerClass = "min-h-screen bg-amber-50/20 dark:bg-zinc-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-zinc-900 transition-colors duration-200";
    blob1Class = "absolute top-10 left-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none";
    blob2Class = "absolute bottom-10 right-10 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none";
    cardClass = "bg-white border border-amber-100 shadow-xl rounded-2xl py-8 px-6 sm:px-10 dark:bg-zinc-900 dark:border-zinc-800/80";
    buttonClass = "w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-amber-600 hover:bg-amber-550 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 disabled:opacity-50 transition-all cursor-pointer";
    textSubClass = "mt-2 text-center text-xs uppercase font-mono tracking-wider text-amber-600 dark:text-amber-400 font-bold";
    textInputClass = "block w-full pl-10 pr-3 py-3 bg-zinc-50/50 border border-zinc-200 rounded-xl text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm transition-all font-medium dark:bg-zinc-850 dark:border-zinc-700";
    quickPresetArrowClass = "text-[10px] text-amber-600 dark:text-amber-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity";
  } else if (bgStyle === "rose") {
    containerClass = "min-h-screen bg-rose-50/20 dark:bg-zinc-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-zinc-900 transition-colors duration-200";
    blob1Class = "absolute top-10 left-10 w-72 h-72 bg-rose-500/10 rounded-full blur-3xl pointer-events-none";
    blob2Class = "absolute bottom-10 right-10 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl pointer-events-none";
    cardClass = "bg-white border border-rose-100 shadow-xl rounded-2xl py-8 px-6 sm:px-10 dark:bg-zinc-900 dark:border-zinc-800/80";
    buttonClass = "w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-rose-600 hover:bg-rose-550 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 disabled:opacity-50 transition-all cursor-pointer";
    textSubClass = "mt-2 text-center text-xs uppercase font-mono tracking-wider text-rose-600 dark:text-rose-400 font-bold";
    textInputClass = "block w-full pl-10 pr-3 py-3 bg-zinc-50/50 border border-zinc-200 rounded-xl text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 text-sm transition-all font-medium dark:bg-zinc-850 dark:border-zinc-700";
    quickPresetArrowClass = "text-[10px] text-rose-600 dark:text-rose-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity";
  } else if (bgStyle === "dark-slate") {
    containerClass = "min-h-screen bg-zinc-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-zinc-100 transition-colors duration-200";
    blob1Class = "absolute top-10 left-10 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none";
    blob2Class = "absolute bottom-10 right-10 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none";
    cardClass = "bg-zinc-950/80 border border-zinc-800 shadow-2xl backdrop-blur-md rounded-2xl py-8 px-6 sm:px-10";
    textTitleClass = "mt-5 text-center text-3xl font-extrabold tracking-tight text-white font-sans";
    textMutedClass = "mt-1 text-center text-sm text-zinc-400";
    textSubClass = "mt-2 text-center text-xs uppercase font-mono tracking-wider text-teal-400 font-bold";
    buttonClass = "w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-teal-600 hover:bg-teal-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50 transition-all cursor-pointer";
    labelClass = "block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1";
    textInputClass = "block w-full pl-10 pr-3 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-all font-medium";
    quickPresetHeaderClass = "text-center text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 mb-3";
    quickPresetBtnClass = "flex items-center justify-between px-3.5 py-2.5 bg-zinc-900/60 hover:bg-zinc-850 border border-zinc-800 rounded-xl text-left text-xs transition-all group";
    quickPresetTextClass = "font-bold text-zinc-200 flex items-center gap-1";
    quickPresetArrowClass = "text-[10px] text-teal-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity";
  } else if (bgStyle === "dark-oled") {
    containerClass = "min-h-screen bg-black flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-zinc-100 transition-colors duration-200";
    blob1Class = "absolute top-10 left-10 w-72 h-72 bg-purple-600/15 rounded-full blur-3xl pointer-events-none";
    blob2Class = "absolute bottom-10 right-10 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none";
    cardClass = "bg-zinc-950 border border-zinc-850 shadow-purple-950/20 shadow-2xl rounded-2xl py-8 px-6 sm:px-10";
    textTitleClass = "mt-5 text-center text-3xl font-extrabold tracking-tight text-white font-sans";
    textMutedClass = "mt-1 text-center text-sm text-zinc-400";
    textSubClass = "mt-2 text-center text-xs uppercase font-mono tracking-wider text-purple-400 font-bold";
    buttonClass = "w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-purple-600 hover:bg-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 transition-all cursor-pointer";
    labelClass = "block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1";
    textInputClass = "block w-full pl-10 pr-3 py-3 bg-zinc-900 border border-zinc-850 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm transition-all font-medium";
    quickPresetHeaderClass = "text-center text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 mb-3";
    quickPresetBtnClass = "flex items-center justify-between px-3.5 py-2.5 bg-zinc-900/60 hover:bg-zinc-850 border border-zinc-800 rounded-xl text-left text-xs transition-all group";
    quickPresetTextClass = "font-bold text-zinc-200 flex items-center gap-1";
    quickPresetArrowClass = "text-[10px] text-purple-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity";
  } else if (bgStyle === "gold-black") {
    containerClass = "min-h-screen bg-black flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-zinc-100 transition-colors duration-200";
    blob1Class = "absolute top-10 left-10 w-72 h-72 bg-amber-550/10 rounded-full blur-3xl pointer-events-none";
    blob2Class = "absolute bottom-10 right-10 w-96 h-96 bg-yellow-600/5 rounded-full blur-3xl pointer-events-none";
    cardClass = "bg-zinc-950 border border-amber-500/30 shadow-amber-950/20 shadow-2xl rounded-2xl py-8 px-6 sm:px-10";
    textTitleClass = "mt-5 text-center text-3xl font-extrabold tracking-tight text-amber-500 font-sans";
    textMutedClass = "mt-1 text-center text-sm text-zinc-400";
    textSubClass = "mt-2 text-center text-xs uppercase font-mono tracking-wider text-amber-400 font-bold";
    buttonClass = "w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-black bg-amber-500 hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 disabled:opacity-50 transition-all cursor-pointer";
    labelClass = "block text-xs font-bold uppercase tracking-wider text-amber-500/80 mb-1";
    textInputClass = "block w-full pl-10 pr-3 py-3 bg-zinc-900 border border-amber-500/20 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm transition-all font-medium";
    quickPresetHeaderClass = "text-center text-[10px] font-extrabold uppercase tracking-wider text-amber-600/80 mb-3";
    quickPresetBtnClass = "flex items-center justify-between px-3.5 py-2.5 bg-zinc-900/60 hover:bg-zinc-850 border border-amber-500/20 rounded-xl text-left text-xs transition-all group";
    quickPresetTextClass = "font-bold text-amber-400 flex items-center gap-1";
    quickPresetArrowClass = "text-[10px] text-amber-500 font-bold opacity-0 group-hover:opacity-100 transition-opacity";
  }

  return (
    <div className={containerClass}>
      {/* Decorative ambient background blobs */}
      <div className={blob1Class} />
      <div className={blob2Class} />

      {/* Top Controls Bar */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        {/* Language selector */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-900 shadow-sm border border-zinc-200 dark:border-zinc-850 px-3 py-1.5 rounded-xl text-xs">
          <Languages className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <select
            value={selectedLang}
            onChange={(e) => setSelectedLang(e.target.value as any)}
            className="bg-transparent border-none font-bold text-zinc-800 dark:text-zinc-200 focus:outline-none cursor-pointer"
          >
            <option value="FR">Français (Default)</option>
            <option value="EN">English</option>
            <option value="HA">Hausa (Kasa)</option>
            <option value="ZM">Zarma (Kiney)</option>
            <option value="AR">العربية (Arabic)</option>
          </select>
        </div>

        {/* Brand/System Settings Drawer Button */}
        <button
          type="button"
          onClick={handleOpenSettings}
          className="flex items-center justify-center bg-white dark:bg-zinc-900 shadow-sm border border-zinc-200 dark:border-zinc-850 p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:text-amber-500 hover:border-amber-500/50 transition-all cursor-pointer"
          title="Paramètres de marque / Brand Settings"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="flex justify-center">
          {settings?.companyLogo ? (
            <img src={settings.companyLogo} alt="Logo" className="h-20 w-20 object-contain rounded-2xl border border-zinc-200 dark:border-zinc-800 p-1 bg-white shadow-lg" referrerPolicy="no-referrer" />
          ) : (
            <div className="bg-emerald-500 text-white p-4 rounded-3xl shadow-lg shadow-emerald-500/20 flex items-center justify-center transform hover:scale-105 transition-transform duration-200">
              <Store className="h-9 w-9" />
            </div>
          )}
        </div>
        
        <h2 className={textTitleClass}>
          {settings?.loginTitle || companyName}
        </h2>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4"
      >
        <div className={cardClass}>
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 dark:bg-rose-950/20 dark:border-rose-900/50">
                <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold text-center">{error}</p>
              </div>
            )}

            <div>
              <label htmlFor="username" className={labelClass}>
                {t.username}
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className="h-5 w-5 text-zinc-400" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={textInputClass}
                  placeholder="admin, alice, bob..."
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label htmlFor="password" className={labelClass}>
                  {t.password}
                </label>
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500 hover:underline cursor-pointer">
                  {t.forgotPassword}
                </span>
              </div>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-zinc-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={textInputClass}
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  defaultChecked
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-zinc-300 rounded dark:border-zinc-700 dark:bg-zinc-800"
                />
                <label htmlFor="remember-me" className="ml-2 block text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                  {t.rememberMe}
                </label>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className={buttonClass}
              >
                {loading ? "Chargement..." : t.loginButton}
                {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
              </button>
            </div>
          </form>



        </div>
      </motion.div>

      {/* 2. LOGO & SYSTEM SETTINGS MODAL */}
      {isSettingsOpen && settingsForm && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#101015] border border-amber-500/20 rounded-2xl p-6 max-w-lg w-full shadow-2xl relative my-8 text-zinc-100">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-base font-extrabold text-amber-500 uppercase tracking-wider mb-4 border-b border-zinc-800 pb-2">
              Paramètres de marque & Logo
            </h3>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              {/* NOM DE L'ENTREPRISE */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Nom de l'entreprise
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.companyName || ""}
                  onChange={(e) => setSettingsForm({ ...settingsForm, companyName: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* LOGO DRAG & DROP UPLOADER */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Logo de l'entreprise
                </label>
                
                {settingsForm.companyLogo ? (
                  <div className="flex items-center gap-4 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                    <img
                      src={settingsForm.companyLogo}
                      alt="Logo actuel"
                      className="h-16 w-16 object-contain rounded-xl border border-zinc-800 p-1 bg-white"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1">
                      <p className="text-xs text-zinc-300 font-bold">Logo configuré avec succès</p>
                      <button
                        type="button"
                        onClick={() => setSettingsForm({ ...settingsForm, companyLogo: "" })}
                        className="text-xs text-rose-500 hover:underline mt-1 font-bold block cursor-pointer"
                      >
                        Supprimer le logo
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file && file.type.startsWith("image/")) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setSettingsForm({ ...settingsForm, companyLogo: reader.result as string });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className={`border-2 border-dashed rounded-xl p-5 text-center transition-all ${
                      isDragging
                        ? "border-amber-500 bg-amber-500/10 text-amber-400"
                        : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    <Upload className="h-6 w-6 mx-auto mb-1 text-zinc-500" />
                    <p className="text-xs font-bold">Glissez-déposez le logo ici</p>
                    <p className="text-[10px] text-zinc-500">Formats acceptés : PNG, JPG, SVG.</p>
                    
                    <label className="mt-2 inline-block cursor-pointer bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 px-3 py-1 text-[11px] font-bold text-zinc-300 transition-colors rounded-lg">
                      Parcourir les fichiers
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setSettingsForm({ ...settingsForm, companyLogo: reader.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* DOCK LOGIN PERSONALIZATION */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Titre sur page d'accueil
                  </label>
                  <input
                    type="text"
                    value={settingsForm.loginTitle || ""}
                    onChange={(e) => setSettingsForm({ ...settingsForm, loginTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
                    placeholder="Alh Naira"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Style de fond d'écran
                  </label>
                  <select
                    value={settingsForm.loginBgStyle || "default"}
                    onChange={(e) => setSettingsForm({ ...settingsForm, loginBgStyle: e.target.value as any })}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="default">Par défaut (Gris/Noir)</option>
                    <option value="gold-black">Luxury Or & Noir (Recommandé)</option>
                    <option value="emerald">Émeraude (Sain)</option>
                    <option value="slate">Ardoise (Sérieux)</option>
                    <option value="indigo">Indigo (Moderne)</option>
                    <option value="amber">Ambre (Chaud)</option>
                    <option value="rose">Rose (Doux)</option>
                    <option value="dark-slate">Charbon Foncé</option>
                    <option value="dark-oled">OLED Noir Profond</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Sous-titre d'accueil
                </label>
                <input
                  type="text"
                  value={settingsForm.loginSubtitle || ""}
                  onChange={(e) => setSettingsForm({ ...settingsForm, loginSubtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
                  placeholder="Gérez vos stocks et ventes facilement..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    En-tête de reçu
                  </label>
                  <textarea
                    value={settingsForm.receiptHeader || ""}
                    onChange={(e) => setSettingsForm({ ...settingsForm, receiptHeader: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Pied de page de reçu
                  </label>
                  <textarea
                    value={settingsForm.receiptFooter || ""}
                    onChange={(e) => setSettingsForm({ ...settingsForm, receiptFooter: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-4 py-2 border border-zinc-800 text-zinc-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-extrabold cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saveLoading ? "Enregistrement..." : "Enregistrer"}
                  <Check className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
