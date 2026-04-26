// frontend/src/components/OrgSelector.jsx
// Dropdown that loads supplier names directly from the Suppliers cube.
// Uses the admin token (set on App mount) for the initial query.
// On select, calls onSelect({ name, supplier_id }) so App can request a supplier JWT.
// compact=true → full-width select without the side label (used on login page).
// Layer: frontend / components.

import React from 'react';
import { useCubeQuery } from '@cubejs-client/react';

export default function OrgSelector({ selectedSupplier, onSelect, compact = false }) {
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
          border: '1px solid #c4b5fd',
          fontSize: 14,
          cursor: 'pointer',
          background: '#fff',
          color: '#1a1a2e',
          minWidth: 220,
        },
    badge: {
      fontSize: 11,
      background: '#ede9fe',
      color: '#5b21b6',
      borderRadius: 4,
      padding: '2px 7px',
      fontWeight: 600,
    },
  };

  const { resultSet, isLoading, error } = useCubeQuery({
    dimensions: ['Suppliers.supplier_id', 'Suppliers.supplier_name'],
    order: { 'Suppliers.supplier_name': 'asc' },
  });

  const suppliers = resultSet
    ? resultSet.tablePivot().map((row) => ({
        supplier_id: Number(row['Suppliers.supplier_id']),
        name: row['Suppliers.supplier_name'],
      }))
    : [];

  function handleChange(e) {
    const found = suppliers.find((s) => s.name === e.target.value);
    if (found) onSelect(found);
  }

  return (
    <div style={styles.wrapper}>
      {!compact && <label style={styles.label} htmlFor="org-select">Supplier</label>}
      <select
        id="org-select"
        style={styles.select}
        value={selectedSupplier?.name ?? ''}
        onChange={handleChange}
        disabled={isLoading}
      >
        <option value="" disabled>
          {isLoading ? 'Loading suppliers…' : error ? 'Error loading suppliers' : 'Select a supplier…'}
        </option>
        {suppliers.map((s) => (
          <option key={s.supplier_id} value={s.name}>
            {s.name}
          </option>
        ))}
      </select>
      {!compact && selectedSupplier && (
        <span style={styles.badge}>ID {selectedSupplier.supplier_id}</span>
      )}
    </div>
  );
}
