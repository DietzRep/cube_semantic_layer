// frontend/src/components/CustomerOrgSelector.jsx
// Dropdown that loads customer names from the Customers cube.
// Mirrors OrgSelector.jsx — same interface, different cube query.
// Uses the admin token (set on App mount) for the initial query.
// On select, calls onSelect({ name, customer_id }).
// compact=true → full-width select without a side label (used on login page).
// Layer: frontend / components.

import React from 'react';
import { useCubeQuery } from '@cubejs-client/react';

export default function CustomerOrgSelector({ selectedCustomer, onSelect, compact = false }) {
  const styles = {
    wrapper: compact
      ? {}
      : { display: 'flex', alignItems: 'center', gap: 10 },
    label: { fontSize: 13, fontWeight: 600, color: '#444', whiteSpace: 'nowrap' },
    select: compact
      ? {
          width: '100%',
          padding: '10px 14px',
          borderRadius: 8,
          border: '1.5px solid #d1d5db',
          fontSize: 14,
          cursor: 'pointer',
          background: '#fff',
          color: '#1a1a2e',
          outline: 'none',
        }
      : {
          padding: '8px 14px',
          borderRadius: 8,
          border: '1px solid #a5f3fc',
          fontSize: 14,
          cursor: 'pointer',
          background: '#fff',
          color: '#1a1a2e',
          minWidth: 220,
        },
    badge: {
      fontSize: 11,
      background: '#cffafe',
      color: '#0e7490',
      borderRadius: 4,
      padding: '2px 7px',
      fontWeight: 600,
    },
  };

  const { resultSet, isLoading, error } = useCubeQuery({
    dimensions: ['Customers.customer_id', 'Customers.customer_name'],
    order: { 'Customers.customer_name': 'asc' },
  });

  const customers = resultSet
    ? resultSet.tablePivot().map((row) => ({
        customer_id: Number(row['Customers.customer_id']),
        name: row['Customers.customer_name'],
      }))
    : [];

  function handleChange(e) {
    const found = customers.find((c) => c.name === e.target.value);
    if (found) onSelect(found);
  }

  return (
    <div style={styles.wrapper}>
      {!compact && <label style={styles.label} htmlFor="customer-select">Customer</label>}
      <select
        id="customer-select"
        style={styles.select}
        value={selectedCustomer?.name ?? ''}
        onChange={handleChange}
        disabled={isLoading}
      >
        <option value="" disabled>
          {isLoading ? 'Loading customers…' : error ? 'Error loading customers' : 'Select a customer…'}
        </option>
        {customers.map((c) => (
          <option key={c.customer_id} value={c.name}>
            {c.name}
          </option>
        ))}
      </select>
      {!compact && selectedCustomer && (
        <span style={styles.badge}>ID {selectedCustomer.customer_id}</span>
      )}
    </div>
  );
}
