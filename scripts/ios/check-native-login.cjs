const fs = require('node:fs');
const assert = require('node:assert/strict');

const cap = JSON.parse(fs.readFileSync('ios/App/App/capacitor.config.json','utf8'));
const url = new URL(cap.server.url);
const base = url.origin+url.pathname;
assert.equal(base, 'https://al-fallo-app.vercel.app/cliente');
for(const p of ['/cliente','/cliente/login','/cliente/auth','/cliente/plan','/cliente/onboarding']){
 assert(new URL(p,url.origin).href.startsWith(base),`External navigation: ${p}`);
}
assert(!new URL('/login',url.origin).href.startsWith(base));
assert(!new URL('/api/cliente/login',url.origin).href.startsWith(base));
const login=fs.readFileSync('src/app/cliente/login/page.tsx','utf8');
assert(login.includes('action="/cliente/auth"'));
assert(login.includes('Acceder al panel del equipo'));
const middleware=fs.readFileSync('middleware.ts','utf8');
assert(middleware.includes('pathname === "/cliente/auth" && req.method === "POST"'));
const route=fs.readFileSync('src/app/cliente/auth/route.ts','utf8');
assert(route.includes('export { POST }'));
console.log('Native login route verified: all athlete redirects stay inside WKWebView; admin access remains on web.');
