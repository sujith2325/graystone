// src/App.jsx

import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";

import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("graystone_user");

      if (!storedUser || storedUser === "undefined") {
        return null;
      }

      return JSON.parse(storedUser);
    } catch (error) {
      console.error("LocalStorage parse error:", error);
      localStorage.removeItem("graystone_user");
      return null;
    }
  });

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('graystone_theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('graystone_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem("graystone_user", JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("graystone_user");
  };

  return (
    <Router>
      <Routes>
        {/* Default Route */}
        <Route
          path="/"
          element={
            user ? (
              user.role === 'admin' ? <Navigate to="/admin-dashboard" replace /> : <Navigate to="/user-dashboard" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Login */}
        <Route
          path="/login"
          element={
            !user ? (
              <Login onLogin={handleLogin} />
            ) : (
              user.role === 'admin' ? <Navigate to="/admin-dashboard" replace /> : <Navigate to="/user-dashboard" replace />
            )
          }
        />

        {/* Register */}
        <Route
          path="/register"
          element={
            !user ? (
              <Register onRegister={handleLogin} />
            ) : (
              user.role === 'admin' ? <Navigate to="/admin-dashboard" replace /> : <Navigate to="/user-dashboard" replace />
            )
          }
        />

        {/* Admin Dashboard */}
        <Route
          path="/admin-dashboard"
          element={
            user && user.role === 'admin' ? (
              <Dashboard user={user} onLogout={handleLogout} toggleTheme={toggleTheme} theme={theme} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* User Dashboard */}
        <Route
          path="/user-dashboard"
          element={
            user && user.role !== 'admin' ? (
              <Dashboard user={user} onLogout={handleLogout} toggleTheme={toggleTheme} theme={theme} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Unknown Routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </Router>
  );
}