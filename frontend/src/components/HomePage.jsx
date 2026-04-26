// frontend/src/components/HomePage.jsx
// Landing page — lets users choose between the Supplier Portal and Customer Portal.
// Tells the demo story: 1 data platform, different use cases.
// Layer: frontend / layout.

import React from 'react';

const s = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    padding: '40px 24px',
  },
  hero: {
    textAlign: 'center',
    marginBottom: 56,
  },
  logoRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 20,
  },
  logoIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    background: 'linear-gradient(135deg, #4f46e5, #0891b2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 22,
    fontWeight: 800,
  },
  logoText: {
    fontSize: 26,
    fontWeight: 800,
    color: '#fff',
    letterSpacing: '-0.5px',
  },
  tagline: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.55)',
    marginTop: 4,
  },
  badge: {
    display: 'inline-block',
    marginTop: 16,
    padding: '4px 14px',
    borderRadius: 20,
    border: '1px solid rgba(255,255,255,0.15)',
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: '0.4px',
  },
  cardRow: {
    display: 'flex',
    gap: 24,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  footer: {
    marginTop: 56,
    fontSize: 11,
    color: 'rgba(255,255,255,0.25)',
    letterSpacing: '0.5px',
  },
};

function PortalCard({ icon, title, description, cta, accent, onClick }) {
  const [hovered, setHovered] = React.useState(false);
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 16,
        padding: '32px 28px',
        width: 260,
        boxShadow: hovered
          ? '0 24px 64px rgba(0,0,0,0.35)'
          : '0 8px 32px rgba(0,0,0,0.2)',
        transform: hovered ? 'translateY(-4px)' : 'translateY(0)',
        transition: 'all 0.2s ease',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
    >
      <div style={{
        width: 52,
        height: 52,
        borderRadius: 14,
        background: accent,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 24,
        marginBottom: 20,
      }}>
        {icon}
      </div>
      <h2 style={{ fontSize: 17, fontWeight: 700, color: '#1a1a2e', margin: '0 0 10px' }}>
        {title}
      </h2>
      <p style={{ fontSize: 13, color: '#777', lineHeight: 1.6, margin: '0 0 24px', flexGrow: 1 }}>
        {description}
      </p>
      <button
        style={{
          width: '100%',
          padding: '10px 0',
          borderRadius: 8,
          border: 'none',
          background: accent,
          color: '#fff',
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
          letterSpacing: '0.2px',
        }}
      >
        {cta}
      </button>
    </div>
  );
}

export default function HomePage({ onSelect }) {
  return (
    <div style={s.page}>
      {/* Hero */}
      <div style={s.hero}>
        <div style={s.logoRow}>
          <div style={s.logoIcon}>S</div>
          <span style={s.logoText}>SupplierHub</span>
        </div>
        <div style={s.tagline}>One semantic layer — multiple use cases</div>
        <div style={s.badge}>Cube · dbt · DuckDB · OpenAI</div>
      </div>

      {/* Portal cards */}
      <div style={s.cardRow}>
        <PortalCard
          icon="🏭"
          title="Supplier Portal"
          description="See your outgoing orders, revenue trends, and top customers — filtered to your organisation automatically."
          cta="Sign in as Supplier"
          accent="linear-gradient(135deg, #4f46e5, #7c3aed)"
          onClick={() => onSelect('supplier')}
        />
        <PortalCard
          icon="🛒"
          title="Customer Portal"
          description="Track your purchases, spending trends, and supplier performance — scoped to your account via row-level security."
          cta="Sign in as Customer"
          accent="linear-gradient(135deg, #0891b2, #06b6d4)"
          onClick={() => onSelect('customer')}
        />
      </div>

      <div style={s.footer}>
        Powered by Cube · dbt · DuckDB · data is synthetic TPC-H
      </div>
    </div>
  );
}
