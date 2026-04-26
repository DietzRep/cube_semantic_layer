// frontend/src/auth.js
// Fetches a signed Cube JWT from the token service.
// The secret never touches the browser — only the returned token does.
// Layer: frontend / auth.

/**
 * Request a supplier-scoped JWT for the given organisation.
 * The token is signed server-side with CUBE_API_SECRET and contains
 * { role: "supplier", supplier_id: N }. Cube's access_policy
 * uses it to apply a row-level equality filter automatically.
 *
 * @param {{ name: string, supplier_id: number }} org
 * @returns {Promise<string>} signed JWT
 */
export async function generateToken(org) {
  const res = await fetch('/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ supplier_id: org.supplier_id }),
  });
  if (!res.ok) throw new Error(`Token service error: ${res.status}`);
  const { token } = await res.json();
  return token;
}

/**
 * Request a customer-scoped JWT for the given customer.
 * The token contains { role: "customer", customer_id: N }.
 * Cube's access_policy filters all Orders to WHERE customer_id = N.
 *
 * @param {{ name: string, customer_id: number }} customer
 * @returns {Promise<string>} signed JWT
 */
export async function generateCustomerToken(customer) {
  const res = await fetch('/api/token/customer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customer_id: customer.customer_id }),
  });
  if (!res.ok) throw new Error(`Token service error: ${res.status}`);
  const { token } = await res.json();
  return token;
}
