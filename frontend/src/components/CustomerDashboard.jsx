// frontend/src/components/CustomerDashboard.jsx
// Customer-scoped analytics dashboard.
// All Cube queries are filtered to the logged-in customer automatically via JWT RLS.
// Mirrors the Supplier dashboard layout — demonstrates same semantic layer, different persona.
// Layer: frontend / layout.

import React, { useState } from 'react';
import { useCubeQuery } from '@cubejs-client/react';
import RevenueChart from './RevenueChart';
import TopProducts from './TopProducts';
import ChatPanel from './ChatPanel';

// ── Formatters ────────────────────────────────────────────────────────────────

const fmtCurrency = (v) =>
  v == null ? '—' :
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);

const fmtNumber = (v) =>
  v == null ? '—' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 });

const fmtPct = (v) =>
  v == null ? '—' : `${(Number(v) * 100).toFixed(1)}%`;

function fmtRevShort(n) {
  if (n == null) return '—';
  const num = Number(n);
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(0)}K`;
  return `$${num.toFixed(0)}`;
}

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
    width: 28, height: 28, borderRadius: 6,
    background: 'linear-gradient(135deg, #0891b2, #06b6d4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontSize: 14, fontWeight: 800,
  },
  logoText: { fontSize: 15, fontWeight: 700, color: '#1a1a2e' },
  portalBadge: {
    marginLeft: 10,
    padding: '2px 10px',
    borderRadius: 12,
    background: '#cffafe',
    color: '#0e7490',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.3px',
  },
  customerBadge: {
    display: 'flex', alignItems: 'center', gap: 8,
    marginLeft: 20, paddingLeft: 20,
    borderLeft: '1px solid #e0e0e0',
  },
  badgeAvatar: {
    width: 26, height: 26, borderRadius: '50%',
    background: 'linear-gradient(135deg, #0891b2, #06b6d4)',
    color: '#fff', fontSize: 11, fontWeight: 700,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  badgeName: { fontSize: 13, fontWeight: 600, color: '#1a1a2e' },
  badgeRole: { fontSize: 11, color: '#999' },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
  aiBtn: {
    padding: '5px 14px', borderRadius: 6, border: 'none',
    background: 'linear-gradient(135deg, #0891b2, #06b6d4)',
    color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer',
  },
  homeBtn: {
    padding: '5px 12px', borderRadius: 6,
    border: '1px solid #e0e0e0', background: '#fff',
    fontSize: 12, color: '#555', cursor: 'pointer', fontWeight: 500,
  },
  main: { maxWidth: 1200, margin: '0 auto', padding: '32px 24px' },
  welcomeBar: {
    marginBottom: 28, paddingBottom: 20,
    borderBottom: '1px solid #ebebeb',
  },
  welcomeTitle: { fontSize: 20, fontWeight: 700, color: '#1a1a2e', margin: 0 },
  welcomeSub: { fontSize: 12, color: '#888', margin: '4px 0 0' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 },
  kpiRow: { display: 'flex', gap: 16, marginBottom: 24 },
  kpiTile: {
    flex: 1, background: '#fff', borderRadius: 10,
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)', padding: '20px 24px',
  },
  kpiLabel: {
    fontSize: 12, fontWeight: 600, color: '#888',
    textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8,
  },
  kpiValue: { fontSize: 28, fontWeight: 700, color: '#1a1a2e', marginBottom: 4 },
  kpiSub: { fontSize: 12, color: '#aaa' },
};

// ── KPI Tiles ─────────────────────────────────────────────────────────────────

function CustomerKpis() {
  const { resultSet, isLoading, error } = useCubeQuery({
    measures: [
      'Orders.total_revenue',
      'Orders.order_count',
      'Orders.avg_order_value',
    ],
  });

  if (isLoading) {
    return (
      <div style={s.kpiRow}>
        {[1,2,3,4].map(i => (
          <div key={i} style={{ ...s.kpiTile, color: '#aaa' }}>Loading…</div>
        ))}
      </div>
    );
  }
  if (error || !resultSet) return null;

  const row = resultSet.tablePivot()[0] ?? {};

  const tiles = [
    { label: 'Total Spend',     value: fmtCurrency(row['Orders.total_revenue']),  sub: 'all time' },
    { label: 'Total Orders',    value: fmtNumber(row['Orders.order_count']),       sub: 'all time' },
    { label: 'Avg Order Value', value: fmtCurrency(row['Orders.avg_order_value']), sub: 'per order' },
  ];

  return (
    <div style={s.kpiRow}>
      {tiles.map(({ label, value, sub }) => (
        <div key={label} style={s.kpiTile}>
          <div style={s.kpiLabel}>{label}</div>
          <div style={s.kpiValue}>{value}</div>
          <div style={s.kpiSub}>{sub}</div>
        </div>
      ))}
    </div>
  );
}

// ── Top Suppliers ─────────────────────────────────────────────────────────────

const rankColors = [
  { bg: '#fef3c7', color: '#b45309' },
  { bg: '#f1f5f9', color: '#475569' },
  { bg: '#fde8d8', color: '#c2410c' },
  { bg: '#f0fdf4', color: '#15803d' },
  { bg: '#f5f3ff', color: '#6d28d9' },
];

const ts = {
  section: { marginBottom: 32 },
  header: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 16 },
  title: { fontSize: 16, fontWeight: 700, color: '#1a1a2e', margin: 0 },
  subtitle: { fontSize: 12, color: '#888' },
  card: {
    background: '#fff', borderRadius: 12,
    border: '1px solid #ebebeb', overflow: 'hidden',
    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left', padding: '10px 16px',
    fontSize: 11, fontWeight: 600, color: '#888',
    textTransform: 'uppercase', letterSpacing: '0.5px',
    background: '#fafafa', borderBottom: '1px solid #ebebeb',
  },
  thRight: {
    textAlign: 'right', padding: '10px 16px',
    fontSize: 11, fontWeight: 600, color: '#888',
    textTransform: 'uppercase', letterSpacing: '0.5px',
    background: '#fafafa', borderBottom: '1px solid #ebebeb',
  },
  td: { padding: '11px 16px', fontSize: 13, color: '#333', borderBottom: '1px solid #f2f2f2' },
  tdRight: { padding: '11px 16px', fontSize: 13, color: '#333', borderBottom: '1px solid #f2f2f2', textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
  rank: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: 22, height: 22, borderRadius: 6,
    fontSize: 11, fontWeight: 700, marginRight: 10,
  },
  bar: {
    height: 6, borderRadius: 3,
    background: 'linear-gradient(90deg, #0891b2, #06b6d4)',
    display: 'inline-block', marginLeft: 8,
    verticalAlign: 'middle', transition: 'width 0.4s ease',
  },
  loading: { padding: '32px 16px', textAlign: 'center', color: '#aaa', fontSize: 13 },
};

function TopSuppliers() {
  const { resultSet, isLoading, error } = useCubeQuery({
    measures: ['Orders.total_revenue', 'Orders.order_count', 'Orders.fulfillment_rate', 'Orders.avg_delay_days'],
    dimensions: ['Suppliers.supplier_name', 'Suppliers.nation_name'],
    order: { 'Orders.total_revenue': 'desc' },
    limit: 5,
  });

  const rows = resultSet
    ? resultSet.tablePivot().map(row => ({
        name:            row['Suppliers.supplier_name'],
        nation:          row['Suppliers.nation_name'],
        revenue:         Number(row['Orders.total_revenue']),
        orders:          Number(row['Orders.order_count']),
        fulfillmentRate: Number(row['Orders.fulfillment_rate']),
        avgDelay:        Number(row['Orders.avg_delay_days']),
      }))
    : [];

  const maxRevenue = rows.length ? rows[0].revenue : 1;

  return (
    <div style={ts.section}>
      <div style={ts.header}>
        <h2 style={ts.title}>Top 5 Suppliers</h2>
        <span style={ts.subtitle}>by spend · all time</span>
      </div>
      <div style={ts.card}>
        {isLoading ? (
          <div style={ts.loading}>Loading…</div>
        ) : error ? (
          <div style={ts.loading}>Error loading suppliers</div>
        ) : rows.length === 0 ? (
          <div style={ts.loading}>No supplier data available.</div>
        ) : (
          <table style={ts.table}>
            <thead>
              <tr>
                <th style={ts.th}>Supplier</th>
                <th style={ts.thRight}>Spend</th>
                <th style={ts.thRight}>Orders</th>
                <th style={ts.thRight}>Fulfillment</th>
                <th style={ts.thRight}>Avg Delay</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const rankStyle = rankColors[i] ?? rankColors[4];
                const barWidth = Math.max(4, Math.round((row.revenue / maxRevenue) * 80));
                return (
                  <tr key={row.name} style={{ background: i % 2 === 0 ? '#fff' : '#fdfdfd' }}>
                    <td style={ts.td}>
                      <span style={{ ...ts.rank, background: rankStyle.bg, color: rankStyle.color }}>
                        {i + 1}
                      </span>
                      <strong>{row.name}</strong>
                      {row.nation && (
                        <span style={{ marginLeft: 6, fontSize: 11, color: '#aaa' }}>{row.nation}</span>
                      )}
                      <span style={{ ...ts.bar, width: barWidth }} />
                    </td>
                    <td style={ts.tdRight}>{fmtRevShort(row.revenue)}</td>
                    <td style={ts.tdRight}>{row.orders.toLocaleString()}</td>
                    <td style={ts.tdRight}>{(row.fulfillmentRate * 100).toFixed(1)}%</td>
                    <td style={{
                      ...ts.tdRight,
                      color: row.avgDelay > 3 ? '#dc2626' : row.avgDelay > 0 ? '#d97706' : '#16a34a',
                    }}>
                      {row.avgDelay.toFixed(1)} d
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── CustomerDashboard ─────────────────────────────────────────────────────────

export default function CustomerDashboard({ customer, cubeToken, onBack }) {
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <div style={s.page}>
      {/* Header */}
      <header style={s.header}>
        <div style={s.headerLeft}>
          <div style={s.logoIcon}>C</div>
          <span style={s.logoText}>SupplierHub</span>
          <span style={s.portalBadge}>Customer Portal</span>

          <div style={s.customerBadge}>
            <div style={s.badgeAvatar}>
              {customer.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={s.badgeName}>{customer.name}</div>
              <div style={s.badgeRole}>Customer · ID {customer.customer_id}</div>
            </div>
          </div>
        </div>

        <div style={s.headerRight}>
          <button style={s.aiBtn} onClick={() => setChatOpen(o => !o)}>
            ✦ Ask AI
          </button>
          <button style={s.homeBtn} onClick={onBack}>
            ← Home
          </button>
        </div>
      </header>

      {/* Main content */}
      <main style={s.main}>
        <div style={s.welcomeBar}>
          <h1 style={s.welcomeTitle}>Welcome, {customer.name}</h1>
          <p style={s.welcomeSub}>Your purchasing overview · data filtered to your account</p>
        </div>

        <CustomerKpis />

        {/* Spend trend — RevenueChart reused as-is; customer JWT auto-scopes via RLS */}
        <RevenueChart orgName={customer.name} />

        <div style={s.grid2}>
          <TopSuppliers />
          <TopProducts />
        </div>
      </main>

      <ChatPanel
        cubeToken={cubeToken}
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
      />
    </div>
  );
}
