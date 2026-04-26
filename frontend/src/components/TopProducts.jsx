// frontend/src/components/TopProducts.jsx
// Shows top 5 products by revenue for the current supplier.
// Cube's row-level access_policy filters to the logged-in supplier automatically.

import React from 'react';
import { useCubeQuery } from '@cubejs-client/react';

const s = {
  section: { marginBottom: 32 },
  header: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 16 },
  title: { fontSize: 16, fontWeight: 700, color: '#1a1a2e', margin: 0 },
  subtitle: { fontSize: 12, color: '#888' },
  card: {
    background: '#fff',
    borderRadius: 12,
    border: '1px solid #ebebeb',
    overflow: 'hidden',
    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    padding: '10px 16px',
    fontSize: 11,
    fontWeight: 600,
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    background: '#fafafa',
    borderBottom: '1px solid #ebebeb',
  },
  thRight: {
    textAlign: 'right',
    padding: '10px 16px',
    fontSize: 11,
    fontWeight: 600,
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    background: '#fafafa',
    borderBottom: '1px solid #ebebeb',
  },
  td: { padding: '11px 16px', fontSize: 13, color: '#333', borderBottom: '1px solid #f2f2f2' },
  tdRight: { padding: '11px 16px', fontSize: 13, color: '#333', borderBottom: '1px solid #f2f2f2', textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
  rank: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 22,
    height: 22,
    borderRadius: 6,
    fontSize: 11,
    fontWeight: 700,
    marginRight: 10,
  },
  bar: {
    height: 6,
    borderRadius: 3,
    background: 'linear-gradient(90deg, #4f46e5, #0891b2)',
    display: 'inline-block',
    marginLeft: 8,
    verticalAlign: 'middle',
    transition: 'width 0.4s ease',
  },
  loading: { padding: '32px 16px', textAlign: 'center', color: '#aaa', fontSize: 13 },
  empty: { padding: '32px 16px', textAlign: 'center', color: '#bbb', fontSize: 13 },
};

const rankColors = [
  { bg: '#fef3c7', color: '#b45309' }, // gold
  { bg: '#f1f5f9', color: '#475569' }, // silver
  { bg: '#fde8d8', color: '#c2410c' }, // bronze
  { bg: '#f0fdf4', color: '#15803d' },
  { bg: '#f5f3ff', color: '#6d28d9' },
];

function fmt(n) {
  if (n === null || n === undefined) return '—';
  const num = Number(n);
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(0)}K`;
  return `$${num.toFixed(0)}`;
}

export default function TopProducts() {
  const { resultSet, isLoading, error } = useCubeQuery({
    measures: ['Orders.total_revenue', 'Orders.order_count'],
    dimensions: ['Products.product_name', 'Products.brand', 'Products.product_type'],
    order: { 'Orders.total_revenue': 'desc' },
    limit: 5,
  });

  const rows = resultSet
    ? resultSet.tablePivot().map((row) => ({
        name: row['Products.product_name'],
        brand: row['Products.brand'],
        type: row['Products.product_type'],
        revenue: Number(row['Orders.total_revenue']),
        orders: Number(row['Orders.order_count']),
      }))
    : [];

  const maxRevenue = rows.length ? rows[0].revenue : 1;

  return (
    <div style={s.section}>
      <div style={s.header}>
        <h2 style={s.title}>Top 5 Products</h2>
        <span style={s.subtitle}>by revenue · all time</span>
      </div>

      <div style={s.card}>
        {isLoading ? (
          <div style={s.loading}>Loading…</div>
        ) : error ? (
          <div style={s.loading}>Error loading products</div>
        ) : rows.length === 0 ? (
          <div style={s.empty}>No product data available.</div>
        ) : (
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Product</th>
                <th style={s.thRight}>Revenue</th>
                <th style={s.thRight}>Orders</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const rankStyle = rankColors[i] ?? rankColors[4];
                const barWidth = Math.max(4, Math.round((row.revenue / maxRevenue) * 80));
                return (
                  <tr key={row.name} style={{ background: i % 2 === 0 ? '#fff' : '#fdfdfd' }}>
                    <td style={s.td}>
                      <span style={{ ...s.rank, ...{ background: rankStyle.bg, color: rankStyle.color } }}>
                        {i + 1}
                      </span>
                      <strong>{row.name}</strong>
                      {row.brand && (
                        <span style={{ marginLeft: 6, fontSize: 11, color: '#aaa' }}>{row.brand}</span>
                      )}
                      <span style={{ ...s.bar, width: barWidth }} />
                    </td>
                    <td style={s.tdRight}>{fmt(row.revenue)}</td>
                    <td style={s.tdRight}>{row.orders.toLocaleString()}</td>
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
