// frontend/src/App.jsx
// Root application component — multi-portal hub.
//
// State machine:
//   'loading'            → fetching admin token on mount
//   'home'               → landing page, portal selection
//   'supplier-login'     → supplier org selector
//   'supplier-dashboard' → supplier-scoped JWT active, supplier view
//   'customer-login'     → customer account selector
//   'customer-dashboard' → customer-scoped JWT active, customer view
//
// Cube's access_policy applies row-level filters automatically via the JWT.
// Layer: frontend / layout.

import React, { useState, useEffect } from 'react';
import cubejs from '@cubejs-client/core';
import { CubeProvider } from '@cubejs-client/react';
import HomePage from './components/HomePage';
import LoginPage from './components/LoginPage';
import CustomerLoginPage from './components/CustomerLoginPage';
import CustomerDashboard from './components/CustomerDashboard';
import SupplierKpis from './components/SupplierKpis';
import RevenueChart from './components/RevenueChart';
import TopCustomers from './components/TopCustomers';
import TopProducts from './components/TopProducts';
import OrgSelector from './components/OrgSelector';
import ChatPanel from './components/ChatPanel';
import { generateToken, generateCustomerToken } from './auth';

const apiUrl = import.meta.env.VITE_CUBE_API_URL ?? 'http://localhost:4000/cubejs-api/v1';

// ── Styles ────────────────────────────────────────────────────────────────────

const s = {
  page: { minHeight: '100vh', background: '#f8f8fb', fontFamily: 'system-ui, -apple-system, sans-serif' },
  header: {
    background: '#fff',
    borderBottom: '1px solid #ebebeb',
    padding: '0 32px',
    height: 56,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'sticky',
    top: 0,
    zIndex: 10,
    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 10 },
  logoIcon: {
    width: 28,
    height: 28,
    borderRadius: 6,
    background: 'linear-gradient(135deg, #4f46e5, #0891b2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 14,
    fontWeight: 800,
  },
  logoText: { fontSize: 15, fontWeight: 700, color: '#1a1a2e' },
  supplierBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginLeft: 20,
    paddingLeft: 20,
    borderLeft: '1px solid #e0e0e0',
  },
  badgeAvatar: {
    width: 26,
    height: 26,
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #4f46e5, #0891b2)',
    color: '#fff',
    fontSize: 11,
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeName: { fontSize: 13, fontWeight: 600, color: '#1a1a2e' },
  badgeRole: { fontSize: 11, color: '#999' },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
  aiBtn: {
    padding: '5px 14px',
    borderRadius: 6,
    border: 'none',
    background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
    color: '#fff',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    letterSpacing: '0.2px',
  },
  switchBtn: {
    padding: '5px 12px',
    borderRadius: 6,
    border: '1px solid #e0e0e0',
    background: '#fff',
    fontSize: 12,
    color: '#555',
    cursor: 'pointer',
    fontWeight: 500,
  },
  homeBtn: {
    padding: '5px 12px',
    borderRadius: 6,
    border: '1px solid #e0e0e0',
    background: '#fff',
    fontSize: 12,
    color: '#555',
    cursor: 'pointer',
    fontWeight: 500,
  },
  main: { maxWidth: 1200, margin: '0 auto', padding: '32px 24px' },
  welcomeBar: {
    marginBottom: 28,
    paddingBottom: 20,
    borderBottom: '1px solid #ebebeb',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  welcomeTitle: { fontSize: 20, fontWeight: 700, color: '#1a1a2e', margin: 0 },
  welcomeSub: { fontSize: 12, color: '#888', margin: '4px 0 0' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 },
  loading: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontSize: 15 },
};

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  // 'loading' | 'home' | 'supplier-login' | 'supplier-dashboard' | 'customer-login' | 'customer-dashboard'
  const [phase, setPhase] = useState('loading');
  const [supplier, setSupplier] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [cubeToken, setCubeToken] = useState(null);
  const [signingIn, setSigningIn] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  // On mount: fetch an admin token, then show the home page
  useEffect(() => {
    fetch('/api/token/admin', { method: 'POST' })
      .then((r) => r.json())
      .then(({ token }) => {
        setCubeToken(token);
        setPhase('home');
      })
      .catch((err) => {
        console.error('Failed to get admin token:', err);
        setPhase('home');
      });
  }, []);

  // Portal selection from the home page
  function handleSelectPortal(portal) {
    setChatOpen(false);
    if (portal === 'customer') setPhase('customer-login');
    else setPhase('supplier-login');
  }

  // Supplier sign-in
  async function handleLogin(selectedSupplier) {
    setSigningIn(true);
    try {
      const token = await generateToken(selectedSupplier);
      setSupplier(selectedSupplier);
      setCubeToken(token);
      setPhase('supplier-dashboard');
    } catch (err) {
      console.error('Failed to get supplier token:', err);
    } finally {
      setSigningIn(false);
    }
  }

  // Customer sign-in
  async function handleCustomerLogin(selectedCustomer) {
    setSigningIn(true);
    try {
      const token = await generateCustomerToken(selectedCustomer);
      setCustomer(selectedCustomer);
      setCubeToken(token);
      setPhase('customer-dashboard');
    } catch (err) {
      console.error('Failed to get customer token:', err);
    } finally {
      setSigningIn(false);
    }
  }

  // Back to home — restores admin token so org dropdowns work on re-entry
  function handleBackToHome() {
    setSupplier(null);
    setCustomer(null);
    setChatOpen(false);
    fetch('/api/token/admin', { method: 'POST' })
      .then((r) => r.json())
      .then(({ token }) => setCubeToken(token))
      .catch(() => {});
    setPhase('home');
  }

  const cubeApi = cubeToken ? cubejs(cubeToken, { apiUrl, pollInterval: 60 }) : null;

  // Loading splash
  if (phase === 'loading' || !cubeApi) {
    return <div style={s.loading}>Connecting…</div>;
  }

  // key={cubeToken} forces CubeProvider to remount when the token changes,
  // ensuring all child queries re-run with the correct scoped JWT.
  return (
    <CubeProvider cubeApi={cubeApi} key={cubeToken}>

      {/* ── Landing page ── */}
      {phase === 'home' && (
        <HomePage onSelect={handleSelectPortal} />
      )}

      {/* ── Supplier login ── */}
      {phase === 'supplier-login' && (
        <LoginPage onLogin={handleLogin} isLoading={signingIn} onBack={handleBackToHome} />
      )}

      {/* ── Supplier dashboard ── */}
      {phase === 'supplier-dashboard' && supplier && (
        <div style={s.page}>
          {/* Sticky Header */}
          <header style={s.header}>
            <div style={s.headerLeft}>
              <div style={s.logoIcon}>S</div>
              <span style={s.logoText}>SupplierHub</span>

              <div style={s.supplierBadge}>
                <div style={s.badgeAvatar}>
                  {supplier.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style={s.badgeName}>{supplier.name}</div>
                  <div style={s.badgeRole}>Supplier · ID {supplier.supplier_id}</div>
                </div>
              </div>
            </div>

            <div style={s.headerRight}>
              <button style={s.aiBtn} onClick={() => setChatOpen((o) => !o)}>
                ✦ Ask AI
              </button>
              <button style={s.switchBtn} onClick={handleBackToHome}>
                Switch Supplier
              </button>
              <button style={s.homeBtn} onClick={handleBackToHome}>
                ← Home
              </button>
            </div>
          </header>

          {/* Dashboard */}
          <main style={s.main}>
            <div style={s.welcomeBar}>
              <div>
                <h1 style={s.welcomeTitle}>Welcome back, {supplier.name}</h1>
                <p style={s.welcomeSub}>Here's your performance overview · data filtered to your organisation</p>
              </div>
            </div>

            <SupplierKpis />
            <RevenueChart orgName={supplier.name} />

            <div style={s.grid2}>
              <TopProducts />
              <TopCustomers orgName={supplier.name} />
            </div>
          </main>

          <ChatPanel
            cubeToken={cubeToken}
            isOpen={chatOpen}
            onClose={() => setChatOpen(false)}
          />
        </div>
      )}

      {/* ── Customer login ── */}
      {phase === 'customer-login' && (
        <CustomerLoginPage
          onLogin={handleCustomerLogin}
          isLoading={signingIn}
          onBack={handleBackToHome}
        />
      )}

      {/* ── Customer dashboard ── */}
      {phase === 'customer-dashboard' && customer && (
        <CustomerDashboard
          customer={customer}
          cubeToken={cubeToken}
          onBack={handleBackToHome}
        />
      )}

    </CubeProvider>
  );
}
