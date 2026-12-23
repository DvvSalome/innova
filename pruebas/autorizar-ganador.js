// Comprueba que «Autorizar ganador y enviar acceso» está desactivado en la ficha del panel y que
// «Autorizar preseleccionado» sigue funcionando. Usa el backend simulado (sw-simulado.js): no toca producción.
//
// Correr (desde la raíz del repo):
//   npx serve -l 4180            # en otra terminal
//   cd pruebas && node autorizar-ganador.js
// Variables opcionales: CHROMIUM (ruta del navegador), CAPTURAS (carpeta de salida).
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const SUPABASE_UMD = require.resolve('@supabase/supabase-js/dist/umd/supabase.js');
const CAP = process.env.CAPTURAS || new URL('../docs/revision-ajustes-5.0/capturas', import.meta.url).pathname;
const BASE = 'http://localhost:4180';
mkdirSync(CAP, { recursive: true });

const res = [];
const ok = (n, c, d = '') => res.push([c ? 'OK   ' : 'FALLA', n, String(d || '')]);
const estado = (p) => p.evaluate(async () => {
  for (const k of await caches.keys()) { const r = await (await caches.open(k)).match('/__sim/state'); if (r) return await r.json(); }
  return { postulaciones: [], correos_enviados: [] };
});

const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.route('**/cdn.jsdelivr.net/**', (r) => r.fulfill({ path: SUPABASE_UMD, contentType: 'application/javascript' }));
const p = await ctx.newPage();
const errs = []; const dialogos = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('dialog', (d) => { dialogos.push(d.message()); d.dismiss(); });

await p.goto(BASE + '/index.html');
await p.evaluate(() => navigator.serviceWorker.register('/sw-simulado.js'));
await p.waitForTimeout(1500);
await p.goto(BASE + '/admin.html'); await p.waitForTimeout(1500);
await p.fill('#loginEmail', 'admin@prueba.local'); await p.fill('#loginPassword', 'Prueba-2026!'); await p.click('#loginBtn'); await p.waitForTimeout(2500);
await p.click('.navlink[data-view="participantes"]'); await p.waitForTimeout(1500);
const antes = await estado(p);
const marta = antes.postulaciones.find((x) => x.correo === 'marta@prueba.local');
await p.locator('tr', { hasText: 'marta@prueba.local' }).filter({ has: p.locator('[data-ver]') }).first().locator('[data-ver]').click();
await p.waitForTimeout(1200);

const G = (n) => `${n}`;
ok(G('el botón «Autorizar ganador y enviar acceso» existe en la ficha'), (await p.$('#btnAutorizar')) !== null);
ok(G('está desactivado'), await p.$eval('#btnAutorizar', (e) => e.disabled));
const aviso = await p.$eval('#avisoGanador', (e) => e.textContent).catch(() => '');
ok(G('muestra «Autorizar ganador está desactivado por el momento»'), /desactivado por el momento/.test(aviso), aviso);
ok(G('el botón queda asociado al aviso (accesibilidad)'), (await p.getAttribute('#btnAutorizar', 'aria-describedby')) === 'avisoGanador');
ok(G('se ve atenuado (no parece activo)'), Number(await p.$eval('#btnAutorizar', (e) => getComputedStyle(e).opacity)) < 0.6);
ok(G('«Autorizar preseleccionado» sigue activo'), !(await p.$eval('#btnPreseleccion', (e) => e.disabled)));

// Intentar activarlo igual: pulsarlo y llamar a su clic desde el código
await p.evaluate(() => document.getElementById('btnAutorizar').click());
await p.locator('#btnAutorizar').click({ force: true, timeout: 2000 }).catch(() => {});
await p.waitForTimeout(800);
const despues = await estado(p);
const martaDespues = despues.postulaciones.find((x) => x.correo === 'marta@prueba.local');
ok(G('al pulsarlo no se abre ninguna confirmación'), dialogos.length === 0, dialogos.join(' | '));
ok(G('al pulsarlo no se envía ningún correo'), (despues.correos_enviados || []).length === (antes.correos_enviados || []).length);
ok(G('al pulsarlo no cambia el estado de la postulación'), martaDespues.estado === marta.estado && !martaDespues.user_id, `${marta.estado} → ${martaDespues.estado}`);

await p.evaluate(() => { const k = [...document.querySelectorAll('#genBody .sec-title')].find((x) => /Estado y acceso/i.test(x.textContent)); if (k) k.scrollIntoView({ block: 'start' }); });
await p.waitForTimeout(300);
await p.screenshot({ path: `${CAP}/26-autorizar-ganador-desactivado.png` });

ok(G('sin errores de JavaScript en el panel'), errs.length === 0, errs.join(' | '));
console.log(res.map((r) => r.join(' | ')).join('\n'));
console.log('\nFALLAS:', res.filter((r) => r[0] === 'FALLA').length, 'de', res.length);
await b.close();
