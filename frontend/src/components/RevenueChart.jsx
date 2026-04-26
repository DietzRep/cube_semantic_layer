// frontend/src/components/RevenueChart.jsx
// Monthly revenue bar chart for the selected organisation.
// Queries the last 12 full months — no explicit supplier filter needed.
// Cube's access_policy applies the supplier_ids row filter via the JWT.
// Title is a JSX <h2> — NOT inside the ECharts option object.
// Layer: frontend / components.

import React from 'react';
import ReactECharts from 'echarts-for-react';
import { useCubeQuery } from '@cubejs-client/react';

const fmt = (v) => `$${Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

export default function RevenueChart({ orgName }) {
  const query = {
    measures: ['Orders.total_revenue'],
    timeDimensions: [
      {
        dimension: 'Orders.order_date',
        granularity: 'month',
        dateRange: 'last 12 months',
      },
    ],
    order: { 'Orders.order_date': 'asc' },
  };

  const { resultSet, isLoading, error } = useCubeQuery(query);

  const cardStyle = {
    background: '#fff',
    borderRadius: 10,
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
    padding: '20px 24px',
    marginBottom: 24,
  };

  if (isLoading) return <div style={cardStyle}>Loading revenue chart…</div>;
  if (error) return <div style={cardStyle}>Error: {error.toString()}</div>;
  if (!resultSet) return null;

  const rows = resultSet.tablePivot();

  const labels  = rows.map((r) => {
    const d = new Date(r['Orders.order_date.month']);
    return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
  });
  const values = rows.map((r) => Number(r['Orders.total_revenue']));

  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: (params) => `${params[0].name}<br/><b>${fmt(params[0].value)}</b>`,
    },
    xAxis: {
      type: 'category',
      data: labels,
      axisTick: { alignWithLabel: true },
      axisLabel: { fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: (v) => `$${(v / 1_000_000).toFixed(1)}M`,
        fontSize: 11,
      },
    },
    series: [
      {
        type: 'bar',
        data: values,
        itemStyle: { color: '#4f46e5', borderRadius: [4, 4, 0, 0] },
        label: {
          show: true,
          position: 'top',
          formatter: (p) => p.value > 0 ? `$${(p.value / 1_000_000).toFixed(1)}M` : '',
          fontSize: 10,
          color: '#555',
        },
      },
    ],
    grid: { left: 64, right: 20, top: 30, bottom: 30 },
  };

  return (
    <div style={cardStyle}>
      <h2 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600, color: '#1a1a2e' }}>
        Revenue by Month — {orgName}
      </h2>
      <ReactECharts option={option} style={{ height: 320 }} />
    </div>
  );
}
