const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadTs(relPath) {
  const fullPath = path.resolve(process.cwd(), relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', '__filename', '__dirname', transpiled);
  fn(mod.exports, require, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

test('Dora intelligence extracts natural-language constraints cleanly', () => {
  const { extractQueryConstraints } = loadTs('src/lib/dora/intelligence.ts');
  const parsed = extractQueryConstraints('Find verified electrician near Nidamanuru under ₹500 urgent');

  assert.equal(parsed.preferredKind, 'services');
  assert.equal(parsed.maxPriceInr, 500);
  assert.equal(parsed.verifiedOnly, true);
  assert.equal(parsed.urgentOnly, true);
  assert.equal(parsed.cityHint, 'Nidamanuru');
  assert.ok(parsed.subjectWords.includes('electrician'));
});

test('Dora ranking honors verified status, budget bounds, and transparent missing fields', () => {
  const { extractQueryConstraints, rankAndExplainCandidates, buildGroundedSummary } = loadTs(
    'src/lib/dora/intelligence.ts'
  );

  const constraints = extractQueryConstraints('verified electrician near Nidamanuru under ₹600');
  const ranked = rankAndExplainCandidates({
    constraints,
    city: 'Nidamanuru',
    candidates: [
      {
        id: '1',
        kind: 'services',
        title: 'Apex Electrician Pros',
        subtitle: 'Home wiring & MCB repair',
        category: 'Electrical',
        city: 'Nidamanuru',
        address: 'Main Road, Nidamanuru',
        verified: true,
        available: true,
        rating: 4.8,
        reviewCount: 24,
        priceInr: 450,
        distanceKm: 1.1,
        whatsappPhone: '919999999999',
        href: '/services/1',
      },
      {
        id: '2',
        kind: 'services',
        title: 'Overbudget Electrician',
        subtitle: 'Industrial wiring',
        category: 'Electrical',
        city: 'Nidamanuru',
        address: 'Bypass, Nidamanuru',
        verified: true,
        available: true,
        rating: 5.0,
        reviewCount: 40,
        priceInr: 1200,
        distanceKm: 0.5,
        whatsappPhone: '919999999998',
        href: '/services/2',
      },
      {
        id: '3',
        kind: 'services',
        title: 'Unverified Electrician',
        subtitle: 'Local technician',
        category: 'Electrical',
        city: 'Nidamanuru',
        address: 'NH-16, Nidamanuru',
        verified: false,
        available: true,
        rating: null,
        reviewCount: 0,
        priceInr: 350,
        distanceKm: 0.9,
        whatsappPhone: '',
        href: '/services/3',
      },
    ],
  });

  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].id, '1');
  assert.ok(ranked[0].matchReasons.some((r) => r.includes('Verified Needora partner')));
  assert.ok(ranked[0].matchReasons.some((r) => r.includes('Within') || r.includes('within')));

  const unconfiguredMsg = buildGroundedSummary({ constraints, ranked: [], dbConnected: false });
  assert.match(unconfiguredMsg, /database connection/i);
  assert.doesNotMatch(unconfiguredMsg, /Apex Electrician/);
});

test('Critical backend routes enforce fail-closed auth and zero fake fallback responses', () => {
  const adminAuth = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/admin/auth/route.ts'), 'utf8');
  const adminDashboard = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/admin/dashboard/route.ts'), 'utf8');
  const adminActions = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/admin/actions/route.ts'), 'utf8');
  const reviewsRoute = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/reviews/route.ts'), 'utf8');
  const moviesCheckout = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/movies/checkout/route.ts'), 'utf8');
  const sessionRoute = fs.readFileSync(path.resolve(process.cwd(), 'src/app/api/auth/session/route.ts'), 'utf8');
  const proxyTs = fs.readFileSync(path.resolve(process.cwd(), 'src/proxy.ts'), 'utf8');

  assert.ok(!adminAuth.includes('ROLE_ALLOWED_MODULES.super_admin') || adminAuth.includes('authenticated: false'));
  assert.ok(adminDashboard.indexOf('getServerAdminSession()') < adminDashboard.indexOf('if (!database)'));
  assert.ok(adminActions.indexOf('getServerAdminSession()') < adminActions.indexOf('if (!database)'));
  assert.ok(!reviewsRoute.includes('rev-1'));
  assert.ok(moviesCheckout.includes('getServerUnifiedSession'));
  assert.ok(!moviesCheckout.includes('parsed.data.amountInr'));
  assert.ok(sessionRoute.includes("'service_provider'"));
  assert.ok(proxyTs.includes("'/api/:path*'"));
  assert.ok(proxyTs.includes('enforceApiGuard'));
});

test('Taxonomy module exports clean canonical categories without mock catalog dependency', () => {
  const tax = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/catalog/taxonomy.ts'), 'utf8');
  assert.ok(tax.includes('SHOP_CATEGORIES'));
  assert.ok(tax.includes('PRODUCT_CATEGORIES'));
  assert.ok(tax.includes('SERVICE_CATEGORIES'));
  assert.ok(tax.includes('DISCOVERY_CATEGORIES'));
  assert.ok(tax.includes('export const VERIFIED_MERCHANT_LISTINGS: MerchantListing[] = []'));
});
