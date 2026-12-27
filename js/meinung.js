// Was Selim im Autohaus und Gökhan in der Werkstatt denken. Jede Funktion liefert [Stimmung, Satz]
import { byId } from './cars.js';
import { carStats, SWAPS } from './physics.js';
const nf = n => Math.round(n).toLocaleString('de-DE'), eur = n => nf(n) + ' €', wahl = (L, s) => L[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % L.length];
const ANTRIEB = { RWD: 'Heckantrieb, also perfekt zum Driften.', AWD: 'Allrad, stark in Rennen, beim Driften will er überredet werden.', FWD: 'Frontantrieb. Gut im Verkehr, zum Driften nimm lieber was anderes.' };

// ---- Selim: Lohnt sich dieses Auto gegenüber dem, das man gerade fährt? ----
export function kaufrat(g, c, tipp) {
  const s = g.save, me = s.cars[s.cur]; if (s.cars.some(x => x.id === c.id)) return ['naja', 'Den hast du doch schon. Zwei davon? Ich sag nicht Nein.'];
  const a = carStats(c), my = me && carStats(byId[me.id], me), n = me && byId[me.id].n, arm = s.money < c.price, b = arm && tipp && tipp.id !== c.id ? ` Für dein Budget würde ich dir den ${tipp.n} geben.` : ''; if (!my) return ['gut', ANTRIEB[c.drive] + b];
  const q = (a.hp / a.kg) / (my.hp / my.kg), dp = a.hp - my.hp;
  if (q < .7) return ['schlecht', wahl([`Nein. Lass das. Dein ${n} hat ${nf(my.hp)} PS, der hier ${nf(a.hp)}. Damit fährst du rückwärts durch die Karriere.`, `Ich verkaufe wirklich alles, aber das tut mir selber weh. ${nf(a.hp)} PS gegen deine ${nf(my.hp)}? Behalt deinen ${n}.`, `Willst du mich testen? Dein ${n} fährt dem hier davon, während du noch den Gurt suchst.`], c.id) + b];
  if (q < .95) return ['schlecht', wahl([`Unter uns: Dein ${n} ist schneller. Der hier ist was fürs Herz.`, `Hm. Das wäre ein Rückschritt. Dein ${n} geht besser, das muss ich dir ehrlich sagen.`], c.id) + b];
  if (q < 1.08) return ['naja', `Der nimmt sich mit deinem ${n} nicht viel. Neues Blech, gleiches Tempo.${b || ' ' + ANTRIEB[c.drive]}`];
  if (c.drive === 'FWD') return ['naja', `${dp > 0 ? `${nf(dp)} PS mehr als deiner, aber` : 'Leichter als deiner, aber'} ${ANTRIEB.FWD}${b}`];
  if (q > 1.7) return ['wow', `Jetzt reden wir! ${dp > 0 ? `${nf(dp)} PS mehr als dein ${n}` : `${nf(my.kg - a.kg)} Kilo leichter als dein ${n}`}. Da brauchst du ruhige Hände.${b || ' ' + ANTRIEB[c.drive]}`];
  return ['gut', `${dp > 20 ? `Gute Wahl. ${nf(dp)} PS mehr als dein ${n}.` : a.kg < my.kg - 100 ? `Gute Wahl. ${nf(my.kg - a.kg)} Kilo leichter als deiner, das merkst du in jeder Kurve.` : `Gute Wahl. Der zieht besser als dein ${n}.`}${b || ' ' + ANTRIEB[c.drive]}`];
}
export function kauffrisch(g, c) {            // direkt nach dem Kauf
  const [m] = kaufrat(g, c); return { schlecht: ['schlecht', 'Gekauft ist gekauft. Ich hab dich gewarnt, das steht sogar auf der Rechnung.'], naja: ['naja', 'Deine Entscheidung. Schlüssel steckt, Tank ist fast voll. Fast.'], wow: ['wow', 'Der gehört jetzt dir! Bring ihn mir bitte nicht in Einzelteilen zurück!'] }[m] || ['gut', 'Glückwunsch, sauberer Kauf. Fahr vorsichtig vom Hof, danach ist es mir egal.'];
}
// Selim im Hauptmenü: hat immer etwas zu sagen, auch wenn gerade kein besseres Auto bezahlbar ist. n = wie oft Selim schon dran war
export function lockruf(g, tipp, voll, L, n) {
  const s = g.save, me = byId[s.cars[s.cur].id].n; if (voll) return ['naja', 'Ich würde dir gern was verkaufen, aber bei dir ist alles zugeparkt. Besorg dir erst einen Stellplatz.'];
  if (tipp && n % 3 < 2) return ['gut', `Ich hab was für dich: ${tipp.n}, ${nf(tipp.hp)} PS, ${eur(tipp.price)}. Komm gucken.`];
  const z = !tipp && L.filter(c => c.price > s.money && c.hp > g.sim.st.hp * 1.12 && !s.cars.some(x => x.id === c.id)).sort((a, b) => a.price - b.price)[0];
  if (z && n % 2 === 0) return ['ruhig', `Der ${z.n} hat ${nf(z.hp)} PS und wartet auf dich. Dir fehlen noch ${eur(z.price - s.money)}. Ich stell ihn solange nach hinten.`];
  const T = [['gut', `Na, läuft der ${me}? Kratzer sehe ich keine. Oder du hast gut geparkt.`], ['ruhig', 'Komm mal rum. Gucken kostet nichts. Anfassen auch nicht, nur Kaufen.'], ['gut', 'Der Kaffee ist frisch, die Autos sind poliert. Eins von beiden ist umsonst.'], ['ruhig', `Alle fragen nach deinem ${me}. Ich sag immer, der ist nicht zu verkaufen. Stimmt doch, oder?`], ['naja', 'Heute war einer da, der wollte ein sparsames Auto. Ich hab ihm die Bushaltestelle gezeigt.']];
  return T[n % T.length];
}

// ---- Gökhan: Rat je Reiter, bevor man etwas anfasst ----
const NAECHSTES = { tyr: 'Fang mit den Reifen an. Die beste Leistung nützt nichts, wenn sie nur qualmt.', eng: 'Jetzt der Motor. Mehr Luft, mehr Sprit, mehr Lärm.', dif: 'Als Nächstes das Sperrdifferenzial. Dann kommen beide Räder gleichzeitig quer.', tur: 'Zeit für mehr Ladedruck. Das Pfeifen gibt es gratis dazu.', sus: 'Fahrwerk. Damit das Auto macht, was du meinst, und nicht, was du lenkst.', gea: 'Das Getriebe ist zu lang für die engen Sachen. Kürzer machen.', brk: 'Bremsen! Wer später bremst, war länger schnell.', wgt: 'Raus mit Rückbank, Radio und Handschuhfach. Gewicht ist der Feind.', ang: 'Mehr Lenkeinschlag. Damit fängst du auch die wilden Winkel ab.' };
export function werkrat(g, tab, b) {
  const c = g.car, v = c.vis; if (tab === 'Leistung' || !tab) return (c.drive || g.spec.drive) === 'FWD' ? ['schlecht', 'Frontantrieb und driften, das ist wie Suppe mit der Gabel. Bau um auf Heckantrieb, ganz unten auf dieser Seite, dann reden wir weiter.'] : b ? ['ruhig', `${NAECHSTES[b.k]} ${b.u[1]} Stufe ${b.l + 1} für ${eur(b.p)}, das passt in dein Budget.`] : ['naja', 'Entweder ist alles drin oder nichts im Geldbeutel. Fahr ein paar Events, dann schrauben wir weiter.'];
  if (tab === 'Räder' && v.camber > .7) return regler('camber', v.camber);
  return ['ruhig', { Abstimmung: 'Kostet nichts, also probier rum. Immer nur einen Regler, dann eine Runde fahren.', Karosserie: 'Optik macht nicht schneller. Aber wer gut aussieht, wird beim Verlieren wenigstens fotografiert.', 'Räder': 'Felgen sind wie Schuhe. Schau erst auf den Rest, dann auf die Farbe.', Lack: 'Such dir eine Farbe aus, die du auch in zwei Jahren noch erträgst.', Licht: 'Unterbodenlicht. Hab ich früher drüber gelacht. Dann hab ich eins eingebaut.' }[tab] || 'Was machen wir heute?'];
}
export function vorstufe(k, a, b) {            // Vorschau einer Stufe, noch nicht gekauft
  const dp = nf(b.hp - a.hp), T = { eng: `Bringt dir ${dp} PS. Sag Ja, dann mach ich den Motor auf.`, tur: `Größerer Lader, ${dp} PS mehr. Das Pfeifen gibt es gratis dazu.`, gea: 'Schaltet kürzer. Merkst du bei jedem Gangwechsel.', dif: 'Damit kommen beide Hinterräder gleichzeitig quer. Zum Driften Gold wert.', tyr: 'Mehr Grip vorn. Dann geht er dahin, wo du hinguckst.', sus: 'Weniger Wanken, direkter beim Einlenken.', ang: 'Schau auf die Vorderräder, so weit schlagen sie dann ein.', brk: 'Wer später bremst, war länger schnell.', wgt: `${nf(a.kg - b.kg)} Kilo raus. Rückbank und Radio brauchst du nicht.`, nos: 'Schub auf Knopfdruck. Die Flasche füllt sich beim Driften.' };
  return ['ruhig', T[k]];
}
export function stufe(k, l, a, b) {           // eine Tuning-Stufe wurde eingebaut
  const dp = b.hp - a.hp, dk = a.kg - b.kg, T = { eng: `Der atmet jetzt richtig. ${nf(dp)} PS mehr.`, tur: `Hörst du das Pfeifen? ${nf(dp)} PS mehr.`, gea: 'Schaltet jetzt, bevor du dran denkst.', dif: 'Sauber. Jetzt kommen beide Hinterräder zusammen quer.', tyr: 'Klebt. Die Vorderachse beißt jetzt richtig rein.', sus: 'Kein Boot mehr. Lenkt ein, wenn du es sagst.', ang: 'Mehr Einschlag. Jetzt darfst du übertreiben.', brk: 'Die packen zu. Such dir einen neuen Bremspunkt, und zwar später.', wgt: `${nf(dk)} Kilo weniger. Das Radio liegt bei mir im Regal.`, nos: 'Flasche ist drin. Erst driften, dann drücken.' };
  const voll = l >= ({ gea: 4, dif: 3, tyr: 4, sus: 4, ang: 4, brk: 3, wgt: 4, nos: 4 }[k] || 5); return [voll ? 'wow' : 'gut', T[k] + (voll ? ' Und das ist die letzte Stufe, mehr geht nicht!' : '')];
}
export function umbau(g, s, neu) {            // Motortausch: vor dem Kauf (neu) oder beim Wechsel
  const c = g.car, a = carStats(g.spec, c), b = carStats(g.spec, { ...c, swap: s.id }), dp = b.hp - a.hp, dk = b.kg - a.kg, q = (b.hp / b.kg) / (a.hp / a.kg);
  if (!s.id) return q < .98 ? ['schlecht', `Zurück auf Serie? Das kostet dich ${nf(-dp)} PS. Der gute Motor steht jetzt bei mir in der Ecke und weint.`] : ['ruhig', 'Zurück auf Serie. Manchmal ist das Original das Richtige.'];
  if (q < .98) return ['schlecht', `${neu ? 'Lass es.' : 'Bist du sicher?'} ${dp < -3 ? `Damit verlierst du ${nf(-dp)} PS.` : `Der bringt dir kein einziges PS mehr${dk > 0 ? `, nur ${nf(dk)} Kilo extra` : ''}.`}${neu ? ` ${eur(s.price)} für nichts, das baue ich ungern ein.` : ''}`];
  if (q < 1.06) return ['naja', `Kann man machen. ${dp > 3 ? `${nf(dp)} PS mehr` : 'Mehr PS sind das nicht'}${dk > 5 ? `, dafür ${nf(dk)} Kilo extra` : dk < -5 ? `, aber ${nf(-dk)} Kilo weniger` : ''}.${neu ? ` Für ${eur(s.price)} würde ich lieber erst den Rest machen.` : ''}`];
  return [q > 1.5 ? 'wow' : 'gut', `${q > 1.5 ? 'Bruder, ja!' : 'Gute Idee.'} ${nf(dp)} PS mehr als jetzt.${neu ? ` Sag Ja, dann hänge ich ihn an den Kran.` : ' Klingt schon im Stand nach Ärger.'}`];
}
export function antrieb(g, k, neu) {
  const vor = g.car.drive || g.spec.drive, d = k || g.spec.drive; if (d === vor) return ['naja', 'Das hat er doch schon. Spar dir das Geld.'];
  if (d === 'FWD') return ['schlecht', 'Zurück auf Frontantrieb? Ich mach das, aber ich guck dabei weg.']; if (d === 'RWD') return [vor === 'FWD' ? 'wow' : 'gut', vor === 'FWD' ? 'Endlich! Heckantrieb. Jetzt wird aus dem Einkaufswagen ein Driftauto!' : 'Heckantrieb. Weniger Grip am Start, dafür kommt das Heck, wenn du es rufst.'];
  return vor === 'FWD' ? ['gut', 'Allrad ist auf jeden Fall besser als nur vorne. Zieht aus jeder Kurve.'] : ['naja', `Allrad ist stark für Rennen. Aber zum Driften nimmst du ihm die Laune.${neu ? ' Überleg es dir.' : ''}`];
}
// Anbauteile, Lack, Licht: [Teil, Nummer] mit eigener Meinung, sonst etwas Allgemeines
const EIGEN = {
  spoiler4: ['naja', 'Der Flügel ist größer als mein erstes Wohnzimmer. Aber gut, er drückt.'], spoiler5: ['naja', 'Hoher Bügel. Da kannst du wenigstens Wäsche dran trocknen.'], spoiler6: ['gut', 'Entenbürzel! Klein, frech, passt immer.'], spoiler0: ['ruhig', 'Ohne Flügel. Schlicht hat auch Stil.'], kit2: ['wow', 'Verschraubte Backen! Jetzt passt da richtig Reifen drunter!'], kit0: ['ruhig', 'Zurück auf Serie. Die Löcher spachtel ich zu.'],
  hood4: ['wow', 'Offener Lader! Pass auf Tauben auf!'], hood3: ['gut', 'Carbonhaube. Leicht, und sie bleibt schwarz. Gute Wahl.'], exhaust3: ['naja', 'Auspuff in der Mitte. Dreist. Die Nachbarn werden dich lieben.'], exhaust4: ['gut', 'Hochgezogen, wie bei uns früher. Dahinter bitte nicht parken.'], exhaust0: ['schlecht', 'Serienauspuff? Da hör ich ja meine eigenen Gedanken.'], lip3: ['gut', 'Canards. Vorsicht mit den Schienbeinen.'],
  neon0: ['ruhig', 'Licht aus. Erwachsen.'], finish4: ['wow', 'Schau dir den Lack an! Den fass ich nur noch mit Handschuhen an!'], vinyl0: ['ruhig', 'Folie runter. Klare Linie.'],
};
const ALLG = [['gut', 'Passt. Steht ihm besser, als ich dachte.'], ['gut', 'Schön. Hätte ich auch genommen.'], ['ruhig', 'Sitzt. Spaltmaße wie vom Werk. Vom guten Werk.'], ['gut', 'Jetzt hat das Auto ein Gesicht.']];
const DRAN = [['gut', 'Ist dran. Schau es dir in Ruhe an.'], ['gut', 'Gekauft und verschraubt. Sitzt.'], ['wow', 'Fertig! Fahr raus damit, das müssen die anderen sehen!']];
export const eingebaut = (k, i) => wahl(DRAN, k + i);   // Teil gekauft
export function teil(k, i) { return EIGEN[k + i] || (k === 'neon' ? ['gut', 'Leuchtet bis in den dritten Stock. So gehört das.'] : k === 'smoke' ? ['wow', 'Bunter Rauch! Die Umweltplakette kratze ich dann mal ab!'] : ['color', 'color2', 'rimCol', 'caliper', 'headCol'].includes(k) ? wahl([['gut', 'Gute Farbe. Die sieht man auch durch den Rauch.'], ['ruhig', 'Mutig. Aber es ist dein Auto.'], ['gut', 'Die steht ihm.']], i) : wahl(ALLG, k + i)); }
export function regler(k, x) {
  if (k === 'stock') return ['ruhig', 'Alles wieder auf Werk. Nullpunkt, von da aus neu.']; if (k === 'preset') return ['gut', 'Das ist mein eigenes Setup. Verrat es keinem.'];
  const [hoch, tief] = { camber: [['schlecht', 'So viel Sturz? Du fährst auf der Reifenkante. Das sieht krank aus, und das meine ich medizinisch.']], drop: [['naja', 'Tiefer geht es nicht. Vor jedem Bordstein aussteigen und beten.']], offset: [['naja', 'Die Räder stehen weiter draußen als dein Ellbogen.']], lock: [['gut', 'Viel Einschlag. So fängst du auch die wilden Winkel.'], ['schlecht', 'Mit so wenig Einschlag drehst du dich beim ersten großen Winkel weg.']], bal: [['schlecht', 'So schiebt er nur über die Vorderräder. Zum Driften ist das Gift.'], ['gut', 'Das Heck kommt gern. Genau so will ich das haben.']], rearGrip: [['naja', 'Hinten klebt er jetzt. Gut für Rennen, beim Driften musst du ihn zwingen.'], ['naja', 'Hinten ist das jetzt Eis. Kann man mögen.']], gear: [['ruhig', 'Kurz übersetzt. Geht vorne raus wie Hölle, auf der Autobahn geht ihm die Luft aus.'], ['ruhig', 'Lang übersetzt. Für Selims Autobahn genau richtig.']], stiff: [['naja', 'Bretthart. Du merkst jetzt jeden Kaugummi auf der Straße.'], ['schlecht', 'So weich? Das Auto braucht gleich eine Reisetablette.']], bias: [['ruhig', 'Bremst vorn. Sicher, aber das Heck bleibt brav.'], ['gut', 'Mehr Bremse hinten. Damit bringst du ihn schon vor der Kurve quer.']], pwr: [['gut', 'Mehr Kraft nach hinten. Dann driftet auch der Allrad.'], ['naja', 'Mehr nach vorn. Der zieht jetzt, statt zu schieben.']] }[k] || [];
  return x > .8 ? hoch : x < .2 ? tief : k in { drop: 1, offset: 1, camber: 1 } ? ['ruhig', 'So ist es gesund.'] : ['ruhig', 'Mittelweg. Fahr eine Runde und sag mir, wie es sich anfühlt.'];
}
