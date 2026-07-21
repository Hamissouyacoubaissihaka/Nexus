/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { User } from "./types";
import LoginScreen from "./components/LoginScreen";
import AdminDashboard from "./components/AdminDashboard";
import ManagerDashboard from "./components/ManagerDashboard";
import { RefreshCw } from "lucide-react";
import { applyBackgroundMode } from "./lib/themes";
import { initAppTheme } from "./lib/themeManager";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  // Load session from local persistence
  useEffect(() => {
    try {
      const persisted = localStorage.getItem("nexus_session");
      if (persisted) {
        setCurrentUser(JSON.parse(persisted));
      }
      const savedBg = (localStorage.getItem("alh_naira_bg_mode") as "slate" | "oled") || "slate";
      applyBackgroundMode(savedBg);
      initAppTheme();
    } catch (e) {
      console.error("Failed to recover persisted login session.", e);
    } finally {
      setSessionLoading(false);
    }
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem("nexus_session", JSON.stringify(user));
  };

  const handleProfileUpdate = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem("nexus_session", JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("nexus_session");
  };

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-3 text-zinc-400">
        <RefreshCw className="h-8 w-8 animate-spin text-indigo-500" />
        <span className="text-sm font-semibold tracking-wider font-mono">Verifying credentials session...</span>
      </div>
    );
  }

  // If unauthorized, show login
  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  // If Administrator
  if (currentUser.role === "ADMIN") {
    return <AdminDashboard currentUser={currentUser} onLogout={handleLogout} onProfileUpdate={handleProfileUpdate} />;
  }

  // If isolated Standard Manager
  return <ManagerDashboard currentUser={currentUser} onLogout={handleLogout} onProfileUpdate={handleProfileUpdate} />;
}
