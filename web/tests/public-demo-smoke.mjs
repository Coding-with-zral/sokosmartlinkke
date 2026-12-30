import assert from 'node:assert/strict';

// Run only against a throwaway local Next.js build. Never submit to a live site.
const base = 'http://127.0.0.1:37309';
const get = path => fetch(base + path, { redirect: 'manual' });
const root = await get('/');
assert.equal(root.status, 200);
assert.match(await root.text(), /Read-only sample-data demo/);
for (const [name, match] of [
  ['x-frame-options', /DENY/i],
  ['x-content-type-options', /nosniff/i],
  ['referrer-policy', /strict-origin-when-cross-origin/],
  ['permissions-policy', /geolocation=\(\)/],
  ['content-security-policy', /frame-ancestors 'none'/],
]) assert.match(root.headers.get(name) || '', match, name);

for (const route of ['/submit', '/admin']) {
  const res = await get(route);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /disabled/);
}

for (const route of [
  '/api/v1/admin/dashboard', '/api/v1/admin/submissions', '/api/v1/submissions/me?userId=test-synthetic',
  '/api/v1/submissions/sample', '/api/v1/auth/session', '/api/v1/users/sample'
]) {
  const res = await get(route);
  assert.equal(res.status, 403, route);
  assert.match(res.headers.get('cache-control') || '', /no-store/);
}

for (const [method, path] of [
  ['POST', '/api/v1/businesses'], ['POST', '/api/v1/businesses/biz-1/reviews'], ['POST', '/api/v1/matatu/stages'],
  ['POST', '/api/v1/matatu/routes'], ['POST', '/api/v1/submissions'], ['POST', '/api/v1/admin/submissions/sample/approve'],
  ['PUT', '/api/v1/admin/businesses/biz-1/status'], ['PUT', '/api/v1/admin/stages/sample/activate']
]) {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Synthetic local test' }) });
  assert.equal(res.status, 403, `${method} ${path}`);
}

const search = await get('/api/v1/search?q=market');
assert.equal(search.status, 200);
const results = (await search.json()).results;
assert.ok(results.length > 0);
assert.ok(results.every(row => !row.phone), 'No sample phone numbers should be offered as real contacts');
assert.equal((await get('/api/v1/matatu/stages/nearby')).status, 200);
console.log('PASS public demo: read-only routes, header policy, form notices, synthetic search and stage browsing');
