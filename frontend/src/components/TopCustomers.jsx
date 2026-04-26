// frontend/src/components/TopCustomers.jsx
// Top N customers by revenue for the currently selected organisation.
// No supplier filter in the query — Cube's access_policy applies it via the JWT.
// Layer: frontend / components.

import React, { useState } from 'react';
import { useCubeQuery } from '@cubejs-client/react';

const N_OPTIONS = [5, 10, 20, 50];

const formatCurrency = (v) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);

export default function TopCustomers({ orgName }) {
  const [topN, setTopN] = useState(10);

  const query = {
    measures: ['Orders.total_revenue', 'Orders.order_count'],
    dimensions: ['Customers.customer_name', 'Customers.market_segment', 'Customers.nation_name'],
    order: { 'Orders.total_revenue': 'desc' },
    limit: topN,
  };

  const { resultSet, isLoading, error } = useCubeQuery(query);

  const cardStyle = { background: '#fff', borderRadius: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.08)', padding: '20px 24px', marginBottom: 24 };
  const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: 13 };
  const thStyle = { textAlign: 'left', padding: '8px 12px', background: '#f5f5f5', borderBottom: '2px solid #e0e0e0', fontWeight: 600, color: '#444', whiteSpace: 'nowrap' };
  const tdBase = { padding: '8px 12px', borderBottom: '1px solid #f0f0f0' };

  if (isLoading) return <div style={cardStyle}>Loading customers…</div>;
  if (error) return <div style={cardStyle}>Error: {error.toString()}</div>;
  if (!resultSet) return null;

  const rows = resultSet.tablePivot();

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#1a1a2e' }}>
          Top Customers — {orgName}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, color: '#666' }}>Show top</span>
          <select
            style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #ccc', fontSize: 13, cursor: 'pointer' }}
            value={topN}
            onChange={(e) => setTopN(Number(e.target.value))}
          >
            {N_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>

      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={{ ...thStyle, textAlign: 'center', width: 40 }}>#</th>
            <th style={thStyle}>Customer</th>
            <th style={thStyle}>Segment</th>
            <th style={thStyle}>Nation</th>
            <th style={{ ...thStyle, textAlign: 'right' }}>Revenue</th>
            <th style={{ ...thStyle, textAlign: 'right' }}>Orders</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              style={{ background: i % 2 === 0 ? '#fff' : '#fafafa' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#f5f3ff'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = i % 2 === 0 ? '#fff' : '#fafafa'; }}
            >
              <td style={{ ...tdBase, color: '#999', textAlign: 'center' }}>{i + 1}</td>
              <td style={{ ...tdBase, color: '#1a1a2e', fontWeight: 500 }}>
                {row['Customers.customer_name']}
              </td>
              <td style={{ ...tdBase, color: '#1a1a2e' }}>{row['Customers.market_segment']}</td>
              <td style={{ ...tdBase, color: '#1a1a2e' }}>{row['Customers.nation_name']}</td>
              <td style={{ ...tdBase, textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: '#1a1a2e' }}>
                {formatCurrency(row['Orders.total_revenue'])}
              </td>
              <td style={{ ...tdBase, textAlign: 'right', color: '#555' }}>
                {Number(row['Orders.order_count']).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
