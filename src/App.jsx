// src/App.jsx

import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";

import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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
      localStorage.removeItem("graystone_token");
      return null;
    }
  });

  // Tracks whether the initial token verification has completed
  const [isAuthReady, setIsAuthReady] = useState(false);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('graystone_theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('graystone_theme', theme);
  }, [theme]);

  // Token verification on load
  useEffect(() => {
    const token = localStorage.getItem("graystone_token");
    if (token && user) {
      fetch(`${API_URL}/api/me`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      .then(res => {
        if (!res.ok) {
          throw new Error("Token invalid");
        }
        return res.json();
      })
      .then(data => {
        setUser(data.user);
        localStorage.setItem("graystone_user", JSON.stringify(data.user));
      })
      .catch(err => {
        console.error("Auth validation failed:", err);
        handleLogout();
      })
      .finally(() => {
        setIsAuthReady(true);
      });
    } else {
      // No token/user — auth check is trivially complete
      setIsAuthReady(true);
    }
  }, []);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleLogin = (userData, token) => {
    setUser(userData);
    localStorage.setItem("graystone_user", JSON.stringify(userData));
    localStorage.setItem("graystone_token", token);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("graystone_user");
    localStorage.removeItem("graystone_token");
  };

  return (
    <>
      {/* Block render until auth check is complete to prevent stale data flash */}
      {!isAuthReady ? (
        <div style={{ 
          display: 'flex', alignItems: 'center', justifyContent: 'center', 
          height: '100vh', background: 'var(--bg-primary)', color: 'var(--text-secondary)',
          fontSize: '14px', gap: '10px'
        }}>
          <div style={{ 
            width: '20px', height: '20px', border: '2px solid var(--border-color)',
            borderTopColor: 'var(--accent-primary)', borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }} />
          Authenticating...
        </div>
      ) : (
      <Router>
        <Routes>
        {/* Default Route */}
        <Route
          path="/"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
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
              <Navigate to="/dashboard" replace />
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
              <Navigate to="/dashboard" replace />
            )
          }
        />

        {/* Unified Dashboard */}
        <Route
          path="/dashboard"
          element={
            user ? (
              <Dashboard user={user} onLogout={handleLogout} toggleTheme={toggleTheme} theme={theme} />
            ) : (
              <Navigate to="/login" replace />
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
      )}
    </>
  );
}