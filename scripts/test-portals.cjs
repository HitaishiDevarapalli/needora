const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const path = require('node:path');
const Module = require('node:module');

function loadTs(file, overrides = {}) {
  const filename = path.resolve(file);
  const module = new Module(filename);
  module.paths = Module._nodeModulePaths(path.dirname(filename));
  const nativeRequire = module.require.bind(module);
  module.require = name => Object.hasOwn(overrides, name) ? overrides[name] : nativeRequire(name);
  module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
  }).outputText, filename);
  return module.exports;
}
const navigation = loadTs('src/lib/auth/navigation.ts');
test('portal deep links stay on the Needora origin', () => {
  for (const path of ['/customer/dashboard','/provider/dashboard','/retailer/dashboard','/admin']) {
    assert.equal(navigation.safeReturnPath(path),path);
  }
  for (const path of ['//elsewhere.invalid','https://elsewhere.invalid','/auth/callback','/api/auth/session']) {
    assert.equal(navigation.safeReturnPath(path,'/profile'),'/profile');
  }
});

test('Google start uses SDK PKCE and stores an HttpOnly verifier', async t => {
  const jar = new Map();
  const cookieStore = {set:(k,v,options)=>jar.set(k,{value:v,options}),get:k=>jar.get(k),delete:k=>jar.delete(k)};
  const {POST} = loadTs('src/app/api/auth/google/route.ts',{
    'next/headers': {cookies:async()=>cookieStore}, '@/lib/auth/navigation':navigation,
    '@/lib/auth/finish-admin-google': {}, '../session/route': {},
  });
  const oldUrl=process.env.NEXT_PUBLIC_SUPABASE_URL, oldKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL='https://example.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='test-publishable-key';
  t.after(()=>{for(const [k,v] of [['NEXT_PUBLIC_SUPABASE_URL',oldUrl],['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',oldKey]]) if(v===undefined)delete process.env[k];else process.env[k]=v;});
  t.mock.method(global,'fetch',async()=>Response.json({external:{google:true}}));
  const origin='http://localhost:3100';
  const response=await POST(new Request(origin+'/api/auth/google',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({action:'start',admin:true,next:null})}));
  assert.equal(response.status,200);
  const url=new URL((await response.json()).url);
  assert.equal(url.searchParams.get('prompt'),'select_account');
  assert.equal(url.searchParams.get('redirect_to'),origin+'/auth/callback');
  assert.equal(url.searchParams.get('code_challenge_method').toLowerCase(),'s256');
  assert.equal([...jar.values()][0].options.httpOnly,true);
});

test('OTP sign-in endpoint is disabled (410) in favor of unified Supabase Auth + Admin-only TOTP', async () => {
  const { POST } = loadTs('src/app/api/auth/otp/route.ts');
  const res = await POST();
  assert.equal(res.status, 410);
});

test('Non-admin MFA setup/verify is rejected and Admin-only TOTP is enforced', async () => {
  const { POST } = loadTs('src/app/api/auth/mfa/route.ts', {
    '@/lib/supabase/session': {
      getSupabaseUserClient: async () => ({
        auth: { getUser: async () => ({ data: { user: { id: '11111111-1111-1111-1111-111111111111' } } }) },
      }),
      getSupabaseIdentity: async () => ({ id: '11111111-1111-1111-1111-111111111111', email: 'customer@example.com' }),
      saveSupabaseSession: async () => {},
    },
    '@/lib/auth/unifiedSession': { getServerUnifiedSession: async () => null },
    '@/lib/supabase/server': {
      getSupabaseServiceClient: () => ({
        from: (tbl) => ({
          select: () => ({
            eq: () => ({
              eq: () => ({ maybeSingle: async () => ({ data: null }) }),
              maybeSingle: async () => ({ data: tbl === 'customers' ? { is_active: true, is_deleted: false } : null }),
            }),
          }),
        }),
      }),
    },
    '@/lib/rbac': { isAdminRole: () => false },
  });
  const res = await POST(new Request('http://localhost:3000/api/auth/mfa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'setup' }),
  }));
  assert.equal(res.status, 403);
});

test('proxy route matcher protects admin subroutes and portal root paths', () => {
  const proxyMod = loadTs('src/proxy.ts', {
    '@/lib/security/api-guard': { enforceApiGuard: async () => null },
  });
  const matcher = proxyMod.config.matcher;
  for (const required of ['/admin/:path*', '/retailer', '/service-partner', '/provider', '/profile', '/customer']) {
    assert.ok(matcher.includes(required), `Expected matcher to include ${required}`);
  }
});

test('no application file imports src/data/mockData or futuristicCatalog', () => {
  const offenders = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'data') walk(full);
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        if (/from\s+['"]@\/data\/(mockData|futuristicCatalog)['"]/.test(text)) {
          offenders.push(full);
        }
      }
    }
  })('src');
  assert.deepEqual(offenders, []);
});
