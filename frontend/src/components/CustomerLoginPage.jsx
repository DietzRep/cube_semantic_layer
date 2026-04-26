// frontend/src/components/CustomerLoginPage.jsx
// Customer login screen — mirrors LoginPage.jsx but uses CustomerOrgSelector.
// Lets users pick their customer account and get a customer-scoped JWT.
// Layer: frontend / layout.

import React, { useState } from 'react';
import CustomerOrgSelector from './CustomerOrgSelector';

const s = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  card: {
    background: '#fff',
    borderRadius: 16,
    padding: '48px 40px',
    width: 380,
    boxShadow: '0 24px 64px rgba(0,0,0,0.35)',
  },
  logoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 32,
  },
  logoIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    background: 'linear-gradient(135deg, #0891b2, #06b6d4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 18,
    fontWeight: 800,
    flexShrink: 0,
  },
  logoText: {
    fontSize: 17,
    fontWeight: 700,
    color: '#1a1a2e',
    letterSpacing: '-0.3px',
  },
  logoSub: {
    fontSize: 11,
    color: '#888',
    marginTop: 1,
  },
  divider: {
    height: 1,
    background: '#f0f0f0',
    margin: '0 0 28px',
  },
  heading: {
    fontSize: 22,
    fontWeight: 700,
    color: '#1a1a2e',
    margin: '0 0 4px',
  },
  subheading: {
    fontSize: 13,
    color: '#777',
    margin: '0 0 28px',
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: '#444',
    textTransform: 'uppercase',
    letterSpacing: '0.6px',
    marginBottom: 8,
    display: 'block',
  },
  selectorWrap: {
    marginBottom: 24,
  },
  btn: {
    width: '100%',
    padding: '12px 0',
    borderRadius: 8,
    border: 'none',
    background: 'linear-gradient(135deg, #0891b2, #06b6d4)',
    color: '#fff',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'opacity 0.15s',
    letterSpacing: '0.2px',
  },
  btnDisabled: {
    opacity: 0.45,
    cursor: 'not-allowed',
  },
  backLink: {
    marginTop: 20,
    textAlign: 'center',
    fontSize: 12,
    color: '#999',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
  footer: {
    marginTop: 28,
    textAlign: 'center',
    fontSize: 11,
    color: '#bbb',
  },
};

export default function CustomerLoginPage({ onLogin, isLoading, onBack }) {
  const [selected, setSelected] = useState(null);

  async function handleSignIn() {
    if (!selected || isLoading) return;
    await onLogin(selected);
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        {/* Logo */}
        <div style={s.logoRow}>
          <div style={s.logoIcon}>C</div>
          <div>
            <div style={s.logoText}>SupplierHub</div>
            <div style={s.logoSub}>Customer Portal</div>
          </div>
        </div>

        <div style={s.divider} />

        <h2 style={s.heading}>Customer Sign In</h2>
        <p style={s.subheading}>Select your account to view your orders and spending.</p>

        <div style={s.selectorWrap}>
          <span style={s.label}>Account</span>
          <CustomerOrgSelector
            selectedCustomer={selected}
            onSelect={setSelected}
            compact
          />
        </div>

        <button
          style={{ ...s.btn, ...((!selected || isLoading) ? s.btnDisabled : {}) }}
          onClick={handleSignIn}
          disabled={!selected || isLoading}
        >
          {isLoading ? 'Signing in…' : selected ? `Sign in as ${selected.name}` : 'Select an account'}
        </button>

        {onBack && (
          <div style={s.backLink} onClick={onBack}>
            ← Back to portal selection
          </div>
        )}

        <div style={s.footer}>
          Demo portal — data is synthetic TPC-H
        </div>
      </div>
    </div>
  );
}
