// cube/cube.js
// Self-hosted Cube configuration.
//
// contextToRoles maps the JWT `role` claim → access_policy role name.
// RLS (row_level) is declared in cube/schema/Orders.yml via access_policy.
//
// Token expectations (REST API):
//   admin JWT    → { role: "admin" }                          → full access, no row filter
//   supplier JWT → { role: "supplier", supplier_id: N }       → filtered to supplier N
//   customer JWT → { role: "customer", customer_id: N }       → filtered to customer N
//
// SQL API (Metabase):
//   checkSqlAuth injects role: "admin" so Metabase sees all cubes.

module.exports = {
  // SQL API authentication — called when Metabase (or any SQL client) connects.
  // Validates the username/password and injects an admin security context so
  // contextToRoles returns ["admin"] and all cubes are visible.
  checkSqlAuth: async function (req, username, password) {
    var expectedPassword = process.env.CUBEJS_SQL_PASSWORD
      || process.env.CUBEJS_API_SECRET
      || 'local-dev-secret';
    if (username === 'cube' && password === expectedPassword) {
      console.log('[cube.js] checkSqlAuth: SQL API login accepted for', username);
      return {
        password: password,
        securityContext: { role: 'admin' },
      };
    }
    throw new Error('Invalid SQL API credentials');
  },

  contextToRoles: function (ctx) {
    var role = ctx && ctx.securityContext && ctx.securityContext.role;
    console.log('[cube.js] contextToRoles called, role =', role);
    if (role) {
      return [role];
    }
    // No role in token — grant admin in dev mode so the Playground works.
    return process.env.CUBEJS_DEV_MODE === 'true' ? ['admin'] : [];
  },
};

console.log('[cube.js] loaded — contextToRoles configured');
