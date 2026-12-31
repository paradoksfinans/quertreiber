// Nach jeder Änderung an own/*.bin ausführen: node werkzeug/autostand.mjs
// Schreibt js/autostand.js neu. Ohne neuen Stand behalten Handys, die das Auto schon kennen, das alte Modell.
import fs from 'fs'; import { createHash } from 'crypto';
const o = new URL('../own/', import.meta.url), L = fs.readdirSync(o).filter(f => f.endsWith('.bin')).sort();
fs.writeFileSync(new URL('../js/autostand.js', import.meta.url), '// Erzeugt von werkzeug/autostand.mjs, nicht von Hand ändern\nexport const STAND = ' + JSON.stringify(Object.fromEntries(L.map(f => [f, createHash('sha256').update(fs.readFileSync(new URL(f, o))).digest('hex').slice(0, 10)])), null, 1) + ';\n');
console.log(L.length + ' Autos');
