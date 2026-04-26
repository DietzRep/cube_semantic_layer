// frontend/src/components/SupplierKpis.jsx
// Four KPI tiles for the selected organisation:
//   Revenue (last month) · Orders (last month) · Avg Delay · Fulfillment Rate
// Each tile shows a MoM change pill — green if improved, red if declined.
// For avg_delay_days: lower is better, so the colour logic is inverted.
// No supplier filter in the query — Cube's access_policy applies it via the JWT.
// Layer: frontend / components.

import React from 'react';
import { useCubeQuery } from '@cubejs-client/react';

const fmtCurrency = (v) =>
  v == null ? '—' :
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);

const fmtNumber = (v) => (v == null ? '—' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 }));
const fmtDays   = (v) => (v == null ? '—' : `${Number(v).toFixed(1)} d`);
const fmtPct    = (v) => (v == null ? '—' : `${Number(v).toFixed(1)}%`);

function ChangePill({ pct, invertColors = false }) {
  if (pct == null || isNaN(pct)) return <span style={{ color: '#aaa', fontSize: 12 }}>—</span>;
  const n = Number(pct);
  const positive = invertColors ? n < 0 : n > 0;
  const color = n === 0 ? '#aaa' : positive ? '#16a34a' : '#dc2626';
  const arrow = n > 0 ? '↑' : n < 0 ? '↓' : '→';
  return (
    <span style={{ fontSize: 12, fontWeight: 600, color }}>
      {arrow} {Math.abs(n).toFixed(1)}%
    </span>
  );
}

function KpiTile({ label, value, changePct, invertColors, sub }) {
  return (
    <div style={{
      flex: 1, background: '#fff', borderRadius: 10,
      boxShadow: '0 1px 4px rgba(0,0,0,0.08)', padding: '20px 24px',
    }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: '#1a1a2e', marginBottom: 4 }}>{value}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#888' }}>
        <ChangePill pct={changePct} invertColors={invertColors} />
        {sub && <span>{sub}</span>}
      </div>
    </div>
  );
}

const QUERY = {
  measures: [
    'Orders.revenue_last_month',
    'Orders.revenue_mom_pct',
    'Orders.orders_last_month',
    'Orders.orders_mom_pct',
    'Orders.delay_last_month',
    'Orders.delay_mom_pct',
    'Orders.fulfillment_rate',
  ],
};

export default function SupplierKpis() {
  const { resultSet, isLoading, error } = useCubeQuery(QUERY);

  const cardRowStyle = {
    display: 'flex', gap: 16, marginBottom: 24,
  };

  if (isLoading) {
    return (
      <div style={cardRowStyle}>
        {[1,2,3,4].map((i) => (
          <div key={i} style={{ flex: 1, background: '#fff', borderRadius: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.08)', padding: '20px 24px', color: '#aaa' }}>
            Loading…
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return <div style={{ color: '#dc2626', marginBottom: 24 }}>KPI error: {error.toString()}</div>;
  }

  if (!resultSet) return null;

  const row = resultSet.tablePivot()[0] ?? {};

  return (
    <div style={cardRowStyle}>
      <KpiTile
        label="Revenue (last month)"
        value={fmtCurrency(row['Orders.revenue_last_month'])}
        changePct={row['Orders.revenue_mom_pct']}
        sub="vs prev month"
      />
      <KpiTile
        label="Orders (last month)"
        value={fmtNumber(row['Orders.orders_last_month'])}
        changePct={row['Orders.orders_mom_pct']}
        sub="vs prev month"
      />
      <KpiTile
        label="Avg Delay (last month)"
        value={fmtDays(row['Orders.delay_last_month'])}
        changePct={row['Orders.delay_mom_pct']}
        invertColors
        sub="lower is better"
      />
      <KpiTile
        label="Fulfillment Rate"
        value={fmtPct(row['Orders.fulfillment_rate'] * 100)}
        changePct={null}
        sub="all time"
      />
    </div>
  );
}
