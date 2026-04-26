// frontend/src/components/KpiTiles.jsx
// Three KPI stat tiles: Total Revenue, Order Count, Avg Order Value.
// Queries the Orders cube for a single summary row (no time dimension).
// Layer: frontend / components.

import React from 'react';
import { useCubeQuery } from '@cubejs-client/react';

const query = {
  measures: [
    'Orders.total_revenue',
    'Orders.order_count',
    'Orders.avg_order_value',
  ],
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);

const formatNumber = (value) =>
  new Intl.NumberFormat('en-US').format(value);

const TILES = [
  {
    key: 'Orders.total_revenue',
    label: 'Total Revenue',
    format: formatCurrency,
    accent: '#4f46e5',
  },
  {
    key: 'Orders.order_count',
    label: 'Order Count',
    format: formatNumber,
    accent: '#0891b2',
  },
  {
    key: 'Orders.avg_order_value',
    label: 'Avg Order Value',
    format: formatCurrency,
    accent: '#059669',
  },
];

const styles = {
  row: { display: 'flex', gap: 16, marginBottom: 32 },
  tile: {
    flex: 1,
    padding: '20px 24px',
    background: '#fff',
    borderRadius: 10,
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
    borderTop: '4px solid',
  },
  label: { fontSize: 13, color: '#666', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' },
  value: { fontSize: 30, fontWeight: 700, marginTop: 8, color: '#1a1a2e' },
};

export default function KpiTiles() {
  const { resultSet, isLoading, error } = useCubeQuery(query);

  if (isLoading) return <div style={styles.row}>Loading KPIs…</div>;
  if (error) return <div style={styles.row}>Error: {error.toString()}</div>;
  if (!resultSet) return null;

  const row = resultSet.tablePivot()[0] || {};

  return (
    <div style={styles.row}>
      {TILES.map(({ key, label, format, accent }) => (
        <div key={key} style={{ ...styles.tile, borderTopColor: accent }}>
          <div style={styles.label}>{label}</div>
          <div style={styles.value}>{format(row[key] ?? 0)}</div>
        </div>
      ))}
    </div>
  );
}
