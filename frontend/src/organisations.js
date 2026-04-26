// frontend/src/organisations.js
// Hardcoded organisation → supplier_id mapping for the POC.
// In production this would come from an auth/identity service.
// Each org maps to exactly one supplier_id (scalar) so Cube's YAML
// access_policy can apply a simple equality filter from the JWT.
// Layer: frontend / auth.

export const ORGANISATIONS = [
  { name: 'Acme Supplier',    supplier_id: 1  },
  { name: 'Global Parts Inc', supplier_id: 4  },
  { name: 'Eastern Trade Co', supplier_id: 7  },
  { name: 'TechParts Ltd',    supplier_id: 9  },
  { name: 'Nordic Supply AS', supplier_id: 10 },
];
