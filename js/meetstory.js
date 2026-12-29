// Treffpunkte: wo jede Figur steht, ihre eigene Geschichte und die Extra-Missionen nach dem Sieg
// Schritte wie in story.js, dazu: ev (Event direkt bei der Figur), stop (anhalten), hold (Tempo halten)
import { SCENES, QUESTS } from './story.js';
const at = (road, f, lat = 0) => ({ road, f, lat }), CO = 'Küstenautobahn';
// bay = Haltebucht neben der Straße [Straße, Anteil, Seite]; sonst fester Platz mit Blickrichtung
export const PEOPLE = {
  emre: { ch: 0, ort: 'Emres Parkplatz', wo: 'Parkplatz Unterstadt', pos: { x: 203, z: 505, yaw: .78 }, titel: 'Die Fahrschule', ruf: 'Hey {name}, komm mal auf dem Parkplatz vorbei. Ich hab eine Idee, und dafür brauch ich dich.', andenken: 'Pylone Nummer 17, von allen unterschrieben',
    props: [[-2.2, .32, .4, .34, .64, .34, 0xff5a12, .5], [-2.2, .4, .4, .36, .12, .36, 0xffffff, .5], [-3.2, .32, 1, .34, .64, .34, 0xff5a12, .5], [-3.2, .4, 1, .36, .12, .36, 0xffffff, .5]],
    vor: [
      ['emre', 'Halt, nicht da parken, da steht gleich jemand. … Quatsch, hier steht nie jemand. Genau deswegen mag ich den Platz.'],
      ['du', 'Du wohnst ja wirklich hier.'],
      ['emre', 'Ich passe auf. Um neun kommen die Ersten, um elf sind die Reifen warm. Schlag mich im Duell, dann erzähl ich dir, was ich mit dem Platz vorhabe.']],
    auf: [
      ['emre', 'Da bist du ja. Und ja, da steht wieder so einer wie der, den du gewonnen hast. Selim hat mir den gleichen noch mal besorgt. Das macht er bei jedem, der gegen dich verliert. Er sagt, du bist gut fürs Geschäft.'],
      ['emre', 'Pass auf, {name}: Seit unserem Duell stehen jeden Abend Leute am Zaun. Die wollen das auch lernen, aber keiner traut sich zu fragen.'],
      ['emre', 'Also mach ich hier eine Fahrschule auf. Kostet nichts, nur Reifen. Hilfst du mir?']],
    m: [
      { n: 'Wo sind meine Pylonen?', t: 'Finde vier Pylonen, die der Sturm in der Innenstadt verteilt hat.', in: [['emre', 'Eine Fahrschule braucht Pylonen. Ich hatte zwanzig. Dann kam der Sturm, und jetzt hab ich sechzehn.'], ['emre', 'Vier liegen noch irgendwo in der Innenstadt. Orange, kniehoch und wahrscheinlich beleidigt.']],
        steps: [{ k: 'find', icon: 'kegel', t: 'Emres Pylonen', pts: [{ x: 0, z: 480 }, { x: -300, z: 420 }, { x: 300, z: 780 }, { x: -120, z: 840 }], say: ['Eine! Hat sie noch ihren weißen Streifen?', 'Zwei. Die hier hat sogar jemand geparkt. Ordentlich.', 'Drei, sehr gut. Fehlt nur noch die sture.', 'Alle vier! Bring sie heim.'] }],
        out: [['emre', 'Zwanzig Stück. Ich hab sie nummeriert. Nummer 17 ist deine, die hat am weitesten geschafft.'], ['emre', 'Morgen kommen die ersten Schüler. Ich bin nervös. Sag das keinem.']] },
      { n: 'Vorfahren', t: 'Zeig den Neuen auf dem Parkplatz eine Minute lang, wie es aussieht, wenn es sitzt.', in: [['emre', 'Drei Leute und ein Hund. Der Hund fährt nicht mit, der bewertet nur.'], ['emre', 'Ich kann viel erklären, aber die müssen das einmal sehen. Sechzig Sekunden, hier auf dem Platz. Mach es schön.']],
        steps: [{ k: 'ev', t: 'Vorfahren auf dem Parkplatz', e: { type: 'free', n: 'Vorfahren', area: [240, 540, 46], sec: 60, goal: [3000, 7000, 14000], tod: 20.4, d: 'Alle schauen zu. Ein Stern genügt, drei wären eine Ansage.' } }],
        out: [['emre', 'Hast du ihre Gesichter gesehen? Eine hat vergessen, ihr Eis zu essen.'], ['emre', 'Der Hund hat auch gewedelt. Das macht er sonst nur bei Würstchen.']] },
      { n: 'Die erste Stunde', t: 'Emre fährt vor, du bleibst durch die ganze Stadt dicht dahinter.', in: [['emre', 'Heute die Stadtrunde. Ich fahr vorne, du direkt hinter mir, und die Neuen fahren uns nach.'], ['emre', 'Bleib dran, aber fahr mir nicht hinten rein. Die sollen Abstand lernen, nicht Karosseriebau.']],
        steps: [{ k: 'ev', t: 'Stadtrunde mit Emre', e: { type: 'folge', goal: [50, 70, 85], n: 'Die erste Stunde', tempo: 23, city: [[1, 1], [4, 1], [4, 3], [6, 3], [6, 5], [2, 5], [2, 3], [1, 3]], loop: 1, laps: 1, tod: 21, d: 'Bleib näher als 35 Meter an Emre dran.', talk: 'Schön so! Guckt alle in den Spiegel, so geht Kolonne!' } }],
        out: [['emre', 'Wir haben jetzt ein Schild. Da steht „Fahrschule Quer“. Und darunter dein Name, damit du dich nicht rausreden kannst.'], ['emre', 'Ich hab immer gedacht, der Platz gehört mir, weil ich auf ihn aufpasse. Stimmt gar nicht. Er gehört denen, die herkommen.'], ['selcuk', 'Das hast du schön gesagt, Emre.'], ['emre', 'Ich weiß. Schreib das auf, {name}, bevor ich es vergesse.']] }],
    klein: ['Heute zwölf Schüler. Einer hat rückwärts eingeparkt und es für einen Drift gehalten. Ich hab nichts gesagt.', 'Pylone 17 fragt nach dir.', 'Wenn du mal nichts vorhast: Um neun Uhr ist hier immer jemand.'] },

  mertkaan: { ch: 1, ort: 'Mert Kaans Filmset', wo: 'Arenaweg am Autodrom', bay: ['Arenaweg', .7, -1], titel: 'Der Film ohne Schnitt', ruf: '{name}! Unser Duell geht durch die Decke. Komm zum Arenaweg, ich hab eine Rolle für dich.', andenken: 'Die Filmklappe mit deinem Namen',
    props: [[-2.4, .75, .6, .08, 1.5, .08, 0x222428, 0], [-2.4, 1.6, .6, .42, .3, .5, 0x15161a, 0], [-2.4, 1.6, .92, .2, .2, .16, 0x5a9cff, .9], [-3.4, 1.1, .2, .1, 2.2, .1, 0x222428, 0], [-3.4, 2.3, .2, .7, .45, .12, 0xfff1d0, 2.4]],
    vor: [
      ['mertkaan', 'Stopp, genau so, nicht bewegen! … Okay, danke. Das Licht auf deinem Auto war gerade perfekt.'],
      ['mertkaan', 'Ich filme alles, was hier fährt. Irgendwann wird daraus ein richtiger Film. Mir fehlt nur noch jemand für die Hauptrolle.'],
      ['mertkaan', 'Gewinn gegen mich, dann reden wir über deine Gage. Kleiner Hinweis: Sie ist null.']],
    auf: [
      ['mertkaan', 'Unser Duell haben sich so viele angesehen, dass mein Handy warm geworden ist. Und alle fragen dasselbe: Wie geht es weiter?'],
      ['mertkaan', 'Also drehen wir ihn jetzt, den Film. Ohne Tricks, ohne Zeitraffer, ohne Schnitt. Arbeitstitel: „Quer“.'],
      ['du', 'Und ich spiele die Hauptrolle?'],
      ['mertkaan', 'Das Auto spielt die Hauptrolle. Aber du darfst drinsitzen.']],
    m: [
      { n: 'Drei Einstellungen', t: 'Fahr zu drei Aussichtspunkten und halte dort für das Bild an.', in: [['mertkaan', 'Erste Regel beim Film: erst der Ort, dann die Action. Ich brauche drei Bilder von deinem Auto. Riesenrad, Nordtor, Hafenkräne.'], ['mertkaan', 'Halt an jedem Punkt einfach kurz an. Den Rest mach ich. Und bitte einmal gucken, als wüsstest du, wo du hinfährst.']],
        steps: [{ k: 'stop', t: 'Drei Einstellungen', blitz: 1, pts: [{ x: -300, z: 1096 }, { x: 60, z: 170 }, { x: 1036, z: 900 }], n: ['Promenade am Riesenrad', 'Nordtor', 'Kai unter den Kränen'], say: ['Klick! Das Riesenrad genau über dem Dach. Kannst du das noch mal? Nein? Egal, war gut.', 'Stadt vorne, Berg hinten. Das wird das Plakat!', 'Und das ist die letzte. Die Kräne sehen aus, als würden sie zuschauen.'] }],
        out: [['mertkaan', 'Ich hab die Bilder nebeneinandergelegt. Weißt du, was da steht? Eine Geschichte. Ganz ohne Worte.'], ['kerim', 'Gut.'], ['mertkaan', 'Kerim hat es kommentiert! Mit einem ganzen Wort!']] },
      { n: 'Rauch im Bild', t: 'Hol in der Kurve 9 und im Promenadenbogen je zwei Sterne in einem Durchgang.', in: [['mertkaan', 'Jetzt Action. Zwei Szenen: einmal die Kurve 9, einmal der Bogen an der Promenade. Ich will Rauch, ich will Winkel, ich will Gegenlicht.'], ['mertkaan', 'Zwei Sterne in einem Durchgang, dann sitzt die Aufnahme.']],
        steps: [{ k: 'zone', ids: ['z7', 'z0'], star: 1, ok: 'Und danke, die ist im Kasten', t: 'Zwei Szenen mit Rauch' }],
        out: [['mertkaan', 'Bei der einen Stelle ist so viel Rauch, dass man dein Auto gar nicht mehr sieht. Beste Szene im ganzen Film.'], ['mertkaan', 'Fehlt nur noch das Finale. Ich hab da eine sehr dumme Idee.']] },
      { n: 'Ohne Schnitt', t: 'Schlag Mert Kaan auf einer einzigen Runde Autodrom, gedreht am Stück.', in: [['mertkaan', 'Letzte Szene: du gegen mich, eine Runde Autodrom, eine einzige Aufnahme. Keine Wiederholung im Schneideraum, weil es keinen Schneideraum gibt.'], ['mertkaan', 'Gewinnst du, ist der Film fertig. Gewinne ich, drehen wir noch mal. Ich hab Zeit.']],
        steps: [{ k: 'ev', t: 'Das Finale gegen Mert Kaan', e: { type: 'duel', n: 'Ohne Schnitt', road: 'Autodrom Kurve 9', f: [0, 1], laps: 1, tod: 18.4, d: 'Eine Runde, eine Aufnahme, ein Finale.', talk: 'Kamera läuft noch! Das ist immer noch dieselbe Einstellung!', win: 'Und … danke! Das war es! Niemand fasst die Kamera an!' } }],
        out: [['mertkaan', 'Gestern Abend war Premiere. Auf Emres Parkplatz, auf einem Bettlaken zwischen zwei Laternen. Alle waren da.'], ['emre', 'Ich hab Popcorn gemacht. In der Garage. Es schmeckte ein bisschen nach Garage.'], ['mertkaan', 'Und am Ende war es kurz ganz still. Dann haben sie geklatscht. {name}, die haben richtig geklatscht!'], ['mertkaan', 'Im Abspann steht dein Name ganz oben. Meiner auch. Ich hab die Zeile einfach breiter gemacht.']] }],
    klein: ['Teil zwei? Ich sag noch nichts. Aber ich hab schon ein Bettlaken gekauft. Ein größeres.', 'Das Licht heute! Schau dir dieses Licht an!', 'Jemand hat geschrieben, der Film sei zu kurz. Schönstes Kompliment überhaupt.'] },

  metehan: { ch: 2, ort: 'Metehans Messpunkt', wo: 'Drachenpass, Kehre 9', bay: ['Drachenpass', .46, -1], titel: 'Der fehlende Faktor', ruf: 'Hallo {name}. Meine Formel ist falsch, und das ist großartig. Komm bitte zum Messpunkt am Drachenpass.', andenken: 'Seite 28 aus dem Messheft',
    props: [[-2.5, .72, .4, 1.3, .06, .7, 0x8d9299, 0], [-3.05, .35, .15, .06, .7, .06, 0x55595e, 0], [-1.95, .35, .15, .06, .7, .06, 0x55595e, 0], [-3.05, .35, .65, .06, .7, .06, 0x55595e, 0], [-1.95, .35, .65, .06, .7, .06, 0x55595e, 0], [-2.6, .92, .3, .5, .34, .03, 0x7fd8ff, 1.1], [-2.6, .76, .5, .5, .03, .32, 0x202226, 0], [-2.05, .8, .5, .26, .06, .34, 0xf6ecd2, .2]],
    vor: [
      ['metehan', 'Du stehst 2,10 Meter neben der Linie. Kein Vorwurf. Eine Messung.'],
      ['metehan', 'Ich berechne hier die perfekte Fahrt über den Pass. 28 Kehren, jede hat eine eigene Seite im Heft. Es fehlt nur noch ein Faktor, und ich weiß nicht, welcher.'],
      ['metehan', 'Komm wieder, wenn du mich geschlagen hast. Die Wahrscheinlichkeit dafür behalte ich höflich für mich.']],
    auf: [
      ['metehan', 'Ich habe unser Duell vierzigmal nachgerechnet. Nach meiner Formel hätte ich gewinnen müssen. Habe ich nicht. Also ist die Formel falsch.'],
      ['metehan', 'Das ist die beste Nachricht seit Monaten. Endlich etwas, das ich nicht weiß.'],
      ['metehan', 'Fährst du ein paar Messungen für mich? Du fährst, ich schreibe. Umgekehrt haben wir es ja schon probiert.']],
    m: [
      { n: 'Messreihe A', t: 'Fahr mit 120 über die Passausfahrt und mit 165 durch die Rutsche an der Westabfahrt.', in: [['metehan', 'Zuerst das Tempo. Zwei Messpunkte: unten an der Passausfahrt 120, auf der Westabfahrt an der Rutsche 165.'], ['metehan', 'Schneller ist erlaubt. Langsamer ist auch ein Ergebnis, aber kein schönes.']],
        steps: [{ k: 'trap', ids: ['t6', 't7'], ok: 'Wert notiert', t: 'Zwei Messpunkte' }],
        out: [['metehan', 'Interessant. Du bist an beiden Punkten schneller, als es für dich sinnvoll wäre. Und trotzdem noch da.'], ['metehan', 'Ich habe eine neue Spalte angelegt. Sie heißt „Unklar“.']] },
      { n: 'Messreihe B', t: 'Fahr vom Messpunkt bergab durch die Blütenkehren und hol mindestens einen Stern.', in: [['metehan', 'Jetzt die Zeit. Von hier bergab bis unter die Blütenkehren. Ich stehe oben mit der Stoppuhr, Gökhan unten mit der zweiten.'], ['gokhan', 'Ich steh hier unten mit einem Tee. Aber ich drück auch, versprochen.']],
        steps: [{ k: 'ev', t: 'Zeitfahrt durch die Blütenkehren', e: { type: 'time', n: 'Messreihe B', road: 'Drachenpass', f: [.45, .07], tod: 16.5, d: 'Bergab gegen zwei Stoppuhren, von denen eine Pause macht.' } }],
        out: [['metehan', 'Die Zeit stimmt auf zwei Zehntel mit der Rechnung überein. Nur in Kehre 6 nicht. Da bist du kurz quer gefahren, obwohl es nichts bringt.'], ['du', 'Das hat Spaß gemacht.'], ['metehan', '… Sag das noch mal. Langsam. Ich schreibe mit.']] },
      { n: 'Ohne Heft', t: 'Fahr irgendwo eine einzige Driftkette mit 12.000 Punkten. Nur so, weil du Lust hast.', in: [['metehan', 'Letzter Versuch. Ich lege das Heft heute weg. Den Stift auch. Das fühlt sich ungewohnt an.'], ['metehan', 'Fahr eine Kette mit 12.000 Punkten, wo du willst und wie du willst. Ich schaue nur zu.']],
        steps: [{ k: 'chain', pts: 12000, t: 'Driftkette mit 12.000 Punkten' }],
        out: [['metehan', 'Ich habe ihn. Den fehlenden Faktor. Er steht jetzt ganz am Ende der Formel.'], ['du', 'Und wie heißt er?'], ['metehan', 'Freude. Die Einheit kläre ich noch.'], ['metehan', 'Morgen fahre ich eine Runde ohne Stoppuhr. Mit 62 Prozent Wahrscheinlichkeit. Nein. Ganz bestimmt.']] }],
    klein: ['Ich bin gestern ohne Stoppuhr gefahren. Ich kann nicht sagen, wie schnell. Es war wunderbar.', 'Kehre 9 ist heute trocken. Das ist keine Statistik, ich hab hingefasst.', 'Die Einheit für Freude ist übrigens der Querlenker. Abgekürzt Qt.', 'Mein Vater hat gefragt, ob er mein Auto leihen darf. Ich habe gesagt: Nur mit Abstand.'] },

  tarik: { ch: 3, ort: 'Tarıks Teeplatz', wo: 'Hafen, hinter der Einfahrt', pos: { x: 664, z: 872, yaw: 1.2 }, titel: 'Das Hafenfest', ruf: '{name}, Tarık hier. Der Tee ist fertig. Komm in den Hafen, ich muss was mit dir besprechen. Unter uns.', andenken: 'Ein Teeglas vom ersten Hafenfest',
    props: [[-2.5, .45, .4, 1.1, .9, 1.1, 0x9b6a3a, 0], [-2.5, 1, .4, .3, .26, .3, 0xc9ced3, .1], [-2.2, .96, .7, .1, .14, .1, 0xc8401c, .6], [-2.8, .96, .1, .1, .14, .1, 0xc8401c, .6], [-3.6, .3, 1.1, .6, .6, .6, 0x1f5f8b, 0]],
    vor: [
      ['tarik', 'Schönes Auto. Würde sich auf dem Schiff da hinten gut machen.'],
      ['tarik', 'War ein Witz. Größtenteils.'],
      ['tarik', 'Hier am Hafen kennt jeder jeden. Wer neu ist, fährt erst mal gegen mich. Eine Runde Ringallee, danach kriegst du einen Tee. Den besten der Stadt.']],
    auf: [
      ['tarik', 'Setz dich. Versprochen ist versprochen, der Tee ist fertig.'],
      ['tarik', 'Weißt du, alle denken, der Hafen ist gefährlich. Weil ich das seit Jahren erzähle. Hat super funktioniert. Jetzt kommt keiner mehr.'],
      ['tarik', 'Ich will ein Hafenfest. Lichter, Musik, Autos, alle eingeladen. Aber sag bitte keinem, dass das meine Idee war.']],
    m: [
      { n: 'Lichterketten', t: 'Bring die Lichterketten aus der Innenstadt in den Hafen, mit höchstens zwei Remplern.', in: [['tarik', 'Zuerst Licht. In der Innenstadt liegt eine Kiste mit vierhundert Metern Lichterkette. Handgeknotet. Frag nicht, von wem.'], ['tarik', 'Die Birnen sind aus Glas. Fahr schnell, aber fahr lieb.']],
        steps: [{ k: 'deliver', from: [-180, 480], to: [[180, 480], [420, 600], [572, 760], [605, 838], [668, 860]], n: ['Innenstadt', 'Osttor', 'Ringallee Ost', 'Hafenstraße', 'Tarıks Teeplatz'], sec: 78, hits: 3, t: 'Lichterketten in den Hafen', late: 'Die Leiter ist schon wieder abgebaut. Noch mal von vorn, ich halte sie diesmal fest.', broke: 'Das hat geklirrt. Zum Glück hab ich noch eine Kiste. Bitte lieber fahren.' }],
        out: [['tarik', 'Alle ganz! Schau mal nach oben. Das ist mein Hafen, und er sieht aus wie Geburtstag.'], ['gokhan', 'Tarık, hast du die Knoten gemacht? Die sind ja richtig schön.'], ['tarik', 'Kein Kommentar.']] },
      { n: 'Quer in die Lücke', t: 'Rutsch an drei Stellplätzen im Hafen quer hinein und bleib stehen.', in: [['tarik', 'Die Gäste brauchen Parkplätze. Ich hab drei Lücken markiert und will wissen, ob man da mit Stil reinkommt.'], ['tarik', 'Quer anfahren, reinrutschen, stehen. Wer langsam einparkt, bekommt kalten Tee.']],
        steps: [{ k: 'stop', quer: 1, t: 'Quer einparken', pts: [{ x: 788, z: 788 }, { x: 860, z: 888 }, { x: 932, z: 985 }], n: ['Lücke eins', 'Lücke zwei', 'Lücke drei'], say: ['Sauber! Der Reifen raucht noch, das bleibt so.', 'Da hätte ich mein Auto auch reingestellt. Mit mehr Rangieren.', 'Alle drei! Ich male Linien drumherum, genau so schief.'] }],
        out: [['tarik', 'Die Leute werden denken, ich hab das geplant. Hab ich ja auch.'], ['tarik', 'Bleibt nur noch die Eröffnung. Und die machen wir zwei.']] },
      { n: 'Eröffnungsrunde', t: 'Eröffne das Hafenfest mit einer Runde Ringallee gegen Tarık und gewinne sie.', in: [['tarik', 'Alle sind da. Alle! Sogar Samed, der steht hinten, wo es leise ist.'], ['tarik', 'Eine Runde um die Stadt, dann gibt es Essen. Ich fahr nicht extra langsam, nur weil Fest ist.']],
        steps: [{ k: 'ev', t: 'Eröffnungsrunde gegen Tarık', e: { type: 'duel', n: 'Eröffnungsrunde', road: 'Ringallee', f: [.3, 1.28], tod: 20.6, d: 'Eine Runde um die Stadt, dann ist das Hafenfest eröffnet.', talk: 'Halbzeit! Ich rieche schon das Essen!', win: 'Das Hafenfest ist eröffnet! Und du stehst als Erstes am Grill, verdient.' } }],
        out: [['tarik', 'Vierhundert Leute, {name}. Vierhundert! Und keiner hat geparkt, wo er sollte.'], ['tarik', 'Ein Kind hat mich gefragt, ob ich der Chef vom Hafen bin. Ich hab gesagt: Nein, ich mach hier nur den Tee.'], ['selim', 'Du hast den ganzen Abend gestrahlt, Tarık.'], ['tarik', 'Das waren die Lichterketten.'], ['kerim', 'Schönes Fest. Bruder.'], ['tarik', 'Habt ihr das gehört? Hat das jemand gehört?']] }],
    klein: ['Tee? Setz dich. Der Hafen läuft nicht weg.', 'Nächstes Jahr wieder. Dann mit fünfhundert Metern Lichterkette. Die sind schon in Arbeit.', 'Mein Bruder war hier. Zwei Stunden, drei Gläser Tee, vier Wörter. Schöner Abend.', 'Falls jemand fragt: Der Hafen ist gefährlich. Falls jemand Nettes fragt: Komm rein.'] },

  samed: { ch: 4, ort: 'Sameds Lauschplatz', wo: 'Nordwesttal', bay: ['Nordwesttal', .45, -1], titel: 'Was man nachts hört', ruf: '{name}. Samed. Komm ins Tal, wenn du Zeit hast. Ich will dir etwas zeigen. Ganz in Ruhe.', andenken: 'Die Aufnahme mit deinem Motor am Schluss',
    props: [[-2.4, .7, .5, .06, 1.4, .06, 0x202226, 0], [-2.4, 1.5, .5, .16, .4, .16, 0x44484d, .1], [-3.2, .3, .3, .7, .6, .5, 0x2b2e33, 0], [-3.2, .62, .5, .5, .04, .1, 0x7dffb0, 1.4], [-1.9, .2, 1.2, .24, .4, .24, 0xffb038, 2.4]],
    vor: [
      ['samed', 'Motor aus. … Hörst du das?'],
      ['du', 'Nein.'],
      ['samed', 'Eben. Das gibt es nur hier.'],
      ['samed', 'Fahr einmal mit mir durchs Tal. Danach zeig ich dir, was ich hier nachts wirklich mache.']],
    auf: [
      ['samed', 'Du wolltest wissen, was ich hier mache. Ich nehme Geräusche auf.'],
      ['samed', 'Wind an der Felswand. Regen auf Blech. Ein Motor, drei Kurven weiter. Jedes davon gibt es nur ein einziges Mal.'],
      ['samed', 'Daraus mache ich etwas für die anderen. Für Abende, an denen es in der Stadt zu laut ist. Hilfst du mir suchen?']],
    m: [
      { n: 'Vier Mikrofone', t: 'Sammle vier Mikrofone im Tal und an der Westabfahrt ein. Die Peilung führt dich hin.', in: [['samed', 'Vier Mikrofone stehen seit gestern draußen. Drei im Tal, eins an der Westabfahrt.'], ['samed', 'Hol sie bitte ab. Und wenn du bei einem anhältst, bleib ruhig einen Moment. Es lohnt sich.']],
        steps: [{ k: 'find', icon: 'mikro', t: 'Sameds Mikrofone', pts: [at('Nordwesttal', .28, 3), at('Nordwesttal', .62, -3), at('Nordwesttal', .82, 3), at('Westabfahrt', .72, -3)], say: ['Das hier hat eine Eule. Ganz am Ende, ganz leise.', 'Regen. Und dann hört er auf. Den Moment wollte ich.', 'Ein Fuchs, glaube ich. Oder Emre. Nein, ein Fuchs.', 'Wind in den Leitplanken. Klingt fast wie Musik. Danke.'] }],
        out: [['samed', 'Eule, Regen, Fuchs, Wind. Das ist der Anfang.'], ['samed', 'Du hast bei jedem kurz den Motor ausgemacht. Das hört man auf der Aufnahme. Das war nett von dir.']] },
      { n: 'Ohne einen Kratzer', t: 'Fahr das Tal bergab, ohne ein einziges Mal anzuecken.', in: [['samed', 'Das Gerät läuft mit, wenn du jetzt das Tal hinunterfährst. Ein sauberer Lauf, von hier bis zur Stadt.'], ['samed', 'Kein Anecken. Kein einziges. Du musst nicht schnell sein. Nur ganz da.']],
        steps: [{ k: 'deliver', from: at('Nordwesttal', .5), to: [at('Nordwesttal', .6), at('Nordwesttal', .72), at('Nordwesttal', .84), at('Nordwesttal', .97)], n: ['Talenge', 'Talsohle', 'Lange Gerade', 'Stadtrand'], sec: 85, hits: 1, t: 'Ein sauberer Lauf durchs Tal', late: 'Zu lange gewartet, das Band ist voll. Noch mal, ganz in Ruhe.', broke: 'Das hat das ganze Tal gehört. Nicht schlimm. Atme einmal durch und fang von vorn an.' }],
        out: [['samed', 'Neunzig Sekunden, und man hört nur Reifen und Wind.'], ['samed', 'Kerim hat es sich angehört. Danach saß er noch eine Weile da. Dann hat er gesagt: „Noch mal.“']] },
      { n: 'Nur die Rücklichter', t: 'Folge Samed nachts durch das ganze Tal und verlier die Rücklichter nicht.', in: [['samed', 'Ein Geräusch fehlt noch. Zwei Autos hintereinander, nachts, ohne Rennen.'], ['samed', 'Ich fahre vor. Schau nur auf meine Rücklichter, den Rest macht das Tal.']],
        steps: [{ k: 'ev', t: 'Nachtfahrt mit Samed', e: { type: 'folge', goal: [50, 70, 85], n: 'Nur die Rücklichter', tempo: 23, road: 'Nordwesttal', f: [.92, .06], tod: 1.2, d: 'Bleib näher als 35 Meter an Samed dran.', talk: 'Schön. Genau dieser Abstand. So klingt es richtig.' } }],
        out: [['samed', 'Es ist fertig. Zwölf Minuten.'], ['samed', 'Emre hat es gestern in der Unterstadt gehört, mit geschlossenen Augen. Er hat dreißig Sekunden lang nichts gesagt. Das ist sein Rekord.'], ['samed', 'Das letzte Geräusch bist du. Wie du in der letzten Kehre vom Gas gehst. Danach kommt nur noch Stille. Schöner kann man nicht aufhören.']] }],
    klein: ['Heute Nacht ist Neumond. Man hört dann weiter. Frag Metehan, warum.', 'Bleib ruhig ein bisschen stehen. Hier muss keiner irgendwohin.', 'Ich habe die Aufnahme Selçuk gegeben. Sie läuft jetzt jeden Abend im Auto, ganz leise.', 'Mein Bruder Selim war hier. Er wollte nur kurz etwas sagen. Dann hat er zugehört. Eine ganze Stunde.'] },

  kerim: { ch: 5, ort: 'Kerims Parkbucht', wo: 'Küstenautobahn West', bay: [CO, .3, -1], titel: 'Nie abgeschickt', ruf: 'Kerim. Parkbucht am Damm. Komm.', andenken: 'Eine Postkarte vom Damm, mit fünf Zeilen',
    props: [[-2.4, .45, .5, .6, .06, .55, 0x2f5f8b, 0], [-2.4, .8, .22, .6, .6, .05, 0x2f5f8b, 0], [-2.65, .22, .5, .04, .44, .5, 0x9aa0a6, 0], [-2.15, .22, .5, .04, .44, .5, 0x9aa0a6, 0], [-3.4, .25, .6, .5, .5, .5, 0x6b4a2c, 0], [-3.4, .52, .6, .3, .02, .2, 0xf6ecd2, .4]],
    vor: [
      ['–', 'Kerim sitzt neben dem Auto und schaut aufs Meer. Ein Nicken, das muss reichen.'],
      ['du', 'Schöner Platz.'],
      ['kerim', 'Meer.'],
      ['du', '… Fährst du mal gegen mich?'],
      ['kerim', 'Wenn du so weit bist.']],
    auf: [
      ['kerim', 'Du wieder. Gut.'],
      ['–', 'Kerim öffnet das Handschuhfach. Darin liegt ein dicker Stapel Postkarten. Alle beschrieben, keine mit Briefmarke.'],
      ['du', 'Die sind alle von dir?'],
      ['kerim', 'Reden ist nicht meins. Schreiben geht. Sind für die anderen. Nie abgeschickt.'],
      ['du', 'Dann bringen wir sie hin.'],
      ['kerim', 'Hm. … Ja.']],
    m: [
      { n: 'Fenster war offen', t: 'Der Wind hat vier Postkarten entlang der Küste verteilt. Finde sie mit der Peilung.', in: [['kerim', 'Fenster war offen. Vier Karten sind weg.'], ['du', 'Und wo?'], ['kerim', 'Küste. Wind kam von Westen.'], ['du', 'Und was steht drauf?'], ['kerim', 'Nicht lesen.']],
        steps: [{ k: 'find', icon: 'karte', t: 'Kerims Postkarten', pts: [at(CO, .36, -7), at(CO, .47, 7), at('Ringallee', .66, 4), at(CO, .6, -7)], say: ['Die an Emre. „Dein Parkplatz ist der beste Ort der Stadt.“ … Du hast gelesen.', 'Die an Metehan. „Du rechnest gut. Du fährst besser.“ Hör auf zu lesen.', 'Die an Mert Kaan. „Hab alle deine Videos gesehen. Zweimal.“ Verrat das nicht.', 'Die an Samed. Da steht nichts drauf. Er weiß schon.'] }],
        out: [['kerim', 'Alle vier.'], ['–', 'Kerim streicht jede Karte einzeln glatt, bevor sie wieder auf den Stapel kommt.'], ['kerim', 'Danke. Die an meinen Bruder bring ich selbst.']] },
      { n: 'Eilpost', t: 'Halte auf der Küstenautobahn 15 Sekunden am Stück mindestens 190 km/h.', in: [['kerim', 'Emre hat seine schon. Hat angerufen. Hat viel geredet.'], ['du', 'Und, war es schlimm?'], ['kerim', 'Nein.'], ['kerim', 'Die anderen auch. Heute noch. Linke Spur, 190, nicht vom Gas.']],
        steps: [{ k: 'hold', road: CO, kmh: 190, sec: 15, t: 'Eilpost auf der Küstenautobahn' }],
        out: [['kerim', 'Alle zugestellt.'], ['mertkaan', 'Kerim! Bruder! ZWEIMAL? Du hast alle meine Videos ZWEIMAL gesehen?'], ['kerim', '… War ein Fehler.'], ['–', 'Aber Kerim lächelt dabei. Ganz kurz. Mert Kaan hat es natürlich gefilmt.']] },
      { n: 'Die letzte Karte', t: 'Schlag Kerim im Morgenverkehr auf der Küstenautobahn, dann gehört die letzte Karte dir.', in: [['kerim', 'Eine ist noch da.'], ['du', 'Für wen?'], ['kerim', 'Für dich. Gewinn, dann kriegst du sie.']],
        steps: [{ k: 'ev', t: 'Morgenfahrt gegen Kerim', e: { type: 'duel', n: 'Die letzte Karte', road: CO, f: [.95, .32], lat: 6.5, traffic: 1, tod: 6.6, d: 'Die Küstenautobahn zurück, der Sonne davon.', talk: 'Du bist nah dran. Bleib da.', win: 'Hier. Lies sie später.' } }],
        out: [['–', 'Vorne auf der Karte ist der Damm bei Sonnenaufgang. Hinten stehen fünf Zeilen, sehr ordentlich geschrieben.'], ['–', '„{name}, auf der linken Spur ist man meistens allein. Ich dachte, das muss so sein. Jetzt fährt manchmal jemand neben mir. Das ist besser. Kerim.“'], ['du', 'Das ist das Längste, was du je gesagt hast.'], ['kerim', 'Geschrieben.']] }],
    klein: ['Du. Gut.', 'Hab neue Karten gekauft. Mit Briefmarken.', 'Tarık hat geantwortet. Neun Seiten.', 'Setz dich. Meer.', 'Samed hat bald Geburtstag. Bin eingeladen. Mit Aufpasser.'] },

  serdar: { ch: 6, ort: 'Die Wand am Gipfel', wo: 'Drachenpass, oben', bay: ['Drachenpass', .92, 1], titel: 'Farbe für die Wand', ruf: 'Hier ist Serdar. Komm noch mal hoch zur Wand, {name}. Es gibt Arbeit, und ich mach sie ungern allein.', andenken: 'Der Pinsel, mit dem alle zehn geschrieben haben', wand: 1,
    props: [[-2.2, .2, .7, .34, .4, .34, 0xd9dde2, .1], [-2.2, .41, .7, .3, .02, .3, 0xff4a12, .6], [-2.8, .2, 1.1, .34, .4, .34, 0xd9dde2, .1], [-2.8, .41, 1.1, .3, .02, .3, 0xffc227, .6]],
    vor: [
      ['serdar', 'Das ist sie, die Wand. Sieben Namen, und darüber alte Farbe. Frag nicht danach, ich hab versprochen, nichts zu sagen.'],
      ['serdar', 'Mein Name steht oben, weil an mir alle vorbeimüssen. Nicht, weil ich etwas Besseres bin. Der Unterschied ist mir wichtig.'],
      ['serdar', 'Fang unten an und arbeite dich hoch. Ich bin hier.']],
    auf: [
      ['serdar', 'Alle sieben. Ich hab hier oben jeden einzelnen mitgezählt.'],
      ['serdar', 'Und jetzt schau dir die Wand mal aus der Nähe an. Der Putz bröckelt, der Regen wäscht die Namen weg. Noch ein Winter, dann liest das keiner mehr.'],
      ['serdar', 'Sie soll bleiben. Nicht für uns, sondern für die, die nach uns hier hochfahren. Packst du mit an?']],
    m: [
      { n: 'Bergab gerollt', t: 'Finde vier Farbeimer, die vom Gipfel ins Tal gerollt sind.', in: [['serdar', 'Auf dem Weg nach oben ist mir der Kofferraum aufgegangen. Vier Farbeimer rollen jetzt irgendwo den Berg hinunter.'], ['serdar', 'Lach ruhig. Ich hab auch gelacht, beim ersten.']],
        steps: [{ k: 'find', icon: 'farbe', t: 'Serdars Farbeimer', pts: [at('Drachenpass', .84, 3), at('Westabfahrt', .12, -3), at('Kiefernweg', .1, 3), at('Drachenpass', .64, -3)], say: ['Orange! Die ist für die großen Buchstaben.', 'Weiß, für den Grund. Der Deckel hat gehalten, ein Wunder.', 'Gelb. Die hat Emre ausgesucht, das merkt man.', 'Schwarz, für die Ränder. Damit haben wir alles.'] }],
        out: [['serdar', 'Alle vier, und kein Tropfen auf deinen Sitzen? Respekt.'], ['serdar', 'Grundiert ist schon. Jetzt fehlt nur noch die Versiegelung, und die hat es eilig.']] },
      { n: 'Bevor es trocknet', t: 'Bring die Versiegelung vom Nordtor bis zum Gipfel, mit höchstens zwei Remplern.', in: [['serdar', 'Die Versiegelung steht unten am Nordtor. Ist sie einmal angerührt, wird sie hart. Du hast also nicht den ganzen Tag.'], ['serdar', 'Der ganze Pass, bergauf. Vorsichtig, das Zeug geht aus keinem Teppich mehr raus.']],
        steps: [{ k: 'deliver', from: at('Drachenpass', .012), to: [at('Drachenpass', .2), at('Drachenpass', .4), at('Drachenpass', .6), at('Drachenpass', .78), at('Drachenpass', .915)], n: ['Blütenkehren', 'Kehre 9', 'Drachenrücken', 'Obere Kehren', 'Die Wand'], sec: 170, hits: 3, t: 'Versiegelung zum Gipfel', late: 'Hart wie Beton. Ich stell das als Türstopper hin. Unten steht noch ein Eimer.', broke: 'Umgekippt? Mach dir nichts draus, wir haben noch einen. Etwas sanfter, bitte.' }],
        out: [['serdar', 'Noch flüssig! Komm, nimm den zweiten Pinsel.'], ['–', 'Ihr streicht, bis die Sonne untergeht. Geredet wird wenig, gelacht ziemlich viel.']] },
      { n: 'Der letzte Strich', t: 'Schlag Serdar auf der Westabfahrt. Wer gewinnt, zieht den letzten Strich.', in: [['serdar', 'Fertig. Fast. Ein Strich fehlt noch, ganz unten rechts. Und den will ich nicht einfach so verschenken.'], ['serdar', 'Einmal die Westabfahrt hinunter, im ersten Licht. Wer vorne ist, zieht ihn.']],
        steps: [{ k: 'ev', t: 'Westabfahrt gegen Serdar', e: { type: 'duel', n: 'Der letzte Strich', road: 'Westabfahrt', f: [.04, .95], tod: 6.4, d: 'Bergab im ersten Licht, um einen Pinselstrich.', talk: 'So hab ich mir das immer vorgestellt. Zwei Autos, ein Berg.', win: 'Der Pinsel gehört dir. Zieh ihn gerade, da schauen noch viele drauf.' } }],
        out: [['–', 'Die Wand leuchtet. Alle Namen sind frisch geschrieben, jeder in der eigenen Handschrift.'], ['–', 'Unten rechts steht jetzt eine kleine Zeile: „Mit Farbe und Geduld: {name}“.'], ['serdar', 'Oben stehen die, die gewonnen haben. Unten steht, wer geholfen hat. Wenn du mich fragst: Unten liest man länger.']] }],
    klein: ['Gestern waren zwei Neue hier oben. Die haben deinen Namen laut vorgelesen.', 'Die Farbe hält. Ich seh jeden Morgen nach.', 'Schöner Tag. Man sieht bis zum Damm. Da unten steht Kerim.', 'Mein Bruder Selçuk war gestern hier oben. Wir haben beide auf die Wand geschaut und nichts gesagt. War schön.', 'Ich schau heute noch zweimal nach, ob die Tasche da ist. Bei jedem Aussteigen.'] },

  selcuk: { ch: 7, ort: 'Selçuks Bucht', wo: 'Drachenpass, über dem Nordtor', bay: ['Drachenpass', .045, -1], titel: 'Das neue Fahrtenbuch', ruf: '{name}, ich bin unten am Pass. Ich hab mir etwas gekauft, das ich dir zeigen will. Kein Auto, keine Sorge.', andenken: 'Das neue Fahrtenbuch, erste Seite von dir',
    props: [[-2.6, .42, .4, 1.7, .08, .5, 0x8a5a32, 0], [-3.2, .2, .4, .1, .4, .44, 0x3a3f45, 0], [-2, .2, .4, .1, .4, .44, 0x3a3f45, 0], [-2.4, .49, .4, .34, .05, .26, 0xc0301c, .3], [-3.9, .5, .9, .4, 1, .4, 0x8f8a82, 0], [-3.9, 1.1, .9, .3, .3, .3, 0xffc060, 2.6], [-3.9, 1.35, .9, .56, .14, .56, 0x8f8a82, 0]],
    vor: [
      ['selcuk', 'Du hast mich gefunden. Hier unten stehe ich, wenn ich nachdenken will.'],
      ['selcuk', 'Von hier sieht jeder Pass einfach aus, weil man nur die ersten zwei Kehren sieht. Merk dir das, es gilt nicht nur für Berge.'],
      ['selcuk', 'Fahr deinen Weg, {name}. Wenn du mich brauchst, weißt du jetzt, wo ich bin.']],
    auf: [
      ['selcuk', 'Weißt du, was komisch ist? Seit unserem Duell schlafe ich wieder gut.'],
      ['selcuk', 'Im alten Fahrtenbuch steht nur, wie es früher war. Also hab ich mir ein neues gekauft. Es ist noch ganz leer.'],
      ['selcuk', 'Ich will es nicht allein vollschreiben. Drei Kapitel, dann ist der Anfang gemacht. Das erste gehört dir.']],
    m: [
      { n: 'Kapitel eins: Geduld', t: 'Fahr eine einzige Driftkette mit 30.000 Punkten.', in: [['selcuk', 'Kapitel eins heißt Geduld. Eine Kette mit 30.000 Punkten. Nicht die wildeste, die längste.'], ['selcuk', 'Früher hätte ich dir gesagt, wie. Heute schaue ich zu und lerne.']],
        steps: [{ k: 'chain', pts: 30000, t: 'Driftkette mit 30.000 Punkten' }],
        out: [['selcuk', 'Ich hab mitgeschrieben. Eine ganze Seite, ohne einmal abzusetzen.'], ['selcuk', 'Da ist ein Übergang drin, den hab ich noch nie gesehen. Ich hab ihn „{name}“ genannt.']] },
      { n: 'Kapitel zwei: Mut', t: 'Hol im Kiefernslalom und in der Talachter je drei Sterne in einem Durchgang.', in: [['selcuk', 'Kapitel zwei: Mut. Der Kiefernslalom und die Talachter. Drei Sterne, jeweils in einem Durchgang.'], ['selcuk', 'Mut heißt nicht, dass du keine Angst hast. Mut heißt, dass du trotzdem nicht vom Gas gehst.']],
        steps: [{ k: 'zone', ids: ['z5', 'z6'], star: 2, ok: 'Seite voll', t: 'Zwei Seiten Mut' }],
        out: [['selcuk', 'Zwei Seiten. Und auf beiden ist ein Teefleck, das war Gökhan.'], ['gokhan', 'Das ist kein Fleck, das ist ein Siegel!']] },
      { n: 'Kapitel drei: Zusammen', t: 'Fahr mit Selçuk die Westabfahrt im Drift-Duell und hol mehr Punkte.', in: [['selcuk', 'Das letzte Kapitel kann keiner allein schreiben. Die Westabfahrt, du und ich, Tür an Tür.'], ['selcuk', 'Bleib dicht bei mir, dann zählt es anderthalbfach. Und wenn du gewinnst, darfst du die Überschrift aussuchen.']],
        steps: [{ k: 'ev', t: 'Drift-Duell mit Selçuk', e: { type: 'battle', n: 'Kapitel drei: Zusammen', road: 'Westabfahrt', f: [.04, .94], tod: 18.5, d: 'Tür an Tür bergab. Es zählen die Punkte.', talk: 'Hörst du das? Zwei Motoren, ein Rhythmus.', win: 'Das war die schönste Abfahrt seit zehn Jahren. Für uns beide, glaube ich.' } }],
        out: [['selcuk', 'Kapitel drei: „Heute zu zweit gefahren. Keiner hat gezählt.“'], ['du', 'Doch, ich.'], ['selcuk', 'Ich auch. Aber das schreiben wir nicht rein.'], ['selcuk', 'Heute Abend um neun kommt jemand Neues auf den Parkplatz. Komm mit, {name}. Diesmal fragst du, ob das Auto gekauft oder gefunden ist.']] }],
    klein: ['Das Buch ist halb voll. Die Hälfte davon sind deine Kehren.', 'Mein Bruder Serdar hat eine Seite ins Buch geschrieben. Da steht: „War schneller.“ Ich lasse das so stehen. Vorerst.', 'Setz dich auf die Bank. Man muss nicht immer fahren.', 'Ich hab gestern jemandem beim Üben zugesehen. Schlecht losgefahren. Wird bestimmt gut.'] },

  gokhan: { ch: 8, ort: 'Gökhans Pausenecke', wo: 'Unterstadt, bei der Werkstatt', pos: { x: -49.6, z: 613, yaw: -1.57 }, titel: 'Motor Nummer Eins', ruf: '{name}! Komm an meine Pausenecke, neben der Werkstatt! In meiner Garage ist ein leerer Platz, und das halt ich nicht aus!', andenken: 'Die zehnte Schraube von Motor Nummer Eins',
    props: [[-2, .4, .1, .9, .8, .5, 0xd8322a, .15], [-2, .55, .36, .78, .04, .02, 0xdfe3e8, .2], [-2, .3, .36, .78, .04, .02, 0xdfe3e8, .2], [-2.1, .95, .1, .24, .3, .24, 0xc9ced3, .2], [-3, .14, .2, .66, .24, .66, 0x141416, 0], [-3, .38, .2, .66, .24, .66, 0x141416, 0]],
    vor: [
      ['gokhan', 'Nein, nicht reinkommen, hier draußen ist Pause! Zehn Minuten Sonne, hat mir der Motor verordnet.'],
      ['gokhan', 'Warte, bleib mal stehen, ich hör kurz hin. … Mhm. … Mhm. Klingt wie Gulasch. Aber gutes Gulasch.'],
      ['gokhan', 'Wenn was ist: Die Werkstatt ist gleich da drüben. Wenn nichts ist: Tee ist auch da.']],
    auf: [
      ['gokhan', 'Da kommt der Mensch, der mich in meiner eigenen Stadt geschlagen hat! Ich erzähl das jedem Kunden. Manchen zweimal.'],
      ['gokhan', 'Nummer Null fährt jetzt bei dir, und in meiner Werkstatt ist ein leerer Platz. Da kommt Nummer Eins hin.'],
      ['gokhan', 'Aber diesmal bau ich nicht allein und nicht nachts. Jeder von der Wand schraubt mit. Und du bist mein Fahrdienst.']],
    m: [
      { n: 'Tee für die Mannschaft', t: 'Bring eine volle Kanne Tee von der Werkstatt in die Boxengasse. Ein Rempler ist erlaubt.', in: [['gokhan', 'Metehan und Mert Kaan schleifen gerade die Zylinder in der Boxengasse. Einer misst, einer filmt. Und keiner hat Tee!'], ['gokhan', 'Volle Kanne. Wörtlich. Einmal anstoßen verzeiht sie dir, zweimal nicht.']],
        steps: [{ k: 'deliver', from: [-60, 660], to: [[-60, 600], [-300, 600], [-500, 600], [-572, 700], [-620, 764]], n: ['Werkstattkreuzung', 'Innenstadt West', 'Westtor', 'Ringallee West', 'Boxengasse'], sec: 58, hits: 2, t: 'Tee in die Boxengasse', late: 'Kalt! Kalter Tee ist nur braunes Wasser. Komm, ich setz neuen auf.', broke: 'Ich riech es bis hierher. Der ganze Fußraum ist jetzt Tee. Neue Kanne, neuer Versuch!' }],
        out: [['metehan', 'Der Tee hat 71 Grad. Perfekt. Ich habe gemessen.'], ['gokhan', 'Siehst du? Mit Tee schleift es sich gleich gerader.']] },
      { n: 'Hausbesuche', t: 'Hilf drei liegen gebliebenen Autos an Ringallee, Oststraße und Kiefernweg.', in: [['gokhan', 'Drei Anrufe, drei Pannen, ein Gökhan. Rechnen kann ich auch.'], ['gokhan', 'Fahr du hin. Halt bei jedem an, ich sag dir über Funk, was es ist. Ich hör das.']],
        steps: [{ k: 'stop', t: 'Pannenhilfe', pts: [at('Ringallee', .12, -5), at('Oststraße', .6, -3), at('Kiefernweg', .88, -2.4)], n: ['Ringallee Ost', 'Oststraße', 'Kiefernweg'], say: ['Mach mal Haube auf. … Batterie! Klemme lose, zweimal drauf klopfen, fertig.', 'Der hat Benzin vergessen. Gib ihm den Kanister. Und den Blick.', 'Das Klappern? Das ist eine Trinkflasche unter dem Sitz. Kostet nichts, wie immer bei so was.'] }],
        out: [['gokhan', 'Alle drei fahren wieder! Und alle drei wollen beim Motor mithelfen. So wird das was.'], ['gokhan', 'Übrigens, der mit dem Benzin war Emre. Von mir hast du das nicht.'], ['emre', 'Das hab ich gehört!']] },
      { n: 'Einfahren', t: 'Fahr Motor Nummer Eins mit Gökhan ein: zwei Runden Innenstadt, und du musst vorne sein.', in: [['gokhan', 'Er ist drin. Nummer Eins sitzt, alle Schrauben fest. Jetzt muss er lernen, wie sich die Stadt anfühlt.'], ['gokhan', 'Zwei Runden mit Verkehr. Ich fahr mit Nummer Eins, du mit dem, was ich dir gebaut hab. So oder so gewinnt meine Werkstatt!']],
        steps: [{ k: 'ev', t: 'Einfahren mit Gökhan', e: { type: 'duel', n: 'Einfahren', city: [[1, 1], [4, 1], [4, 2], [6, 2], [6, 5], [1, 5]], loop: 1, laps: 2, traffic: 1, tod: 21.6, d: 'Zwei Runden Innenstadt mit einem Motor, den zehn Leute gebaut haben.', talk: 'Er läuft! Hörst du, wie rund der läuft? Ich könnte heulen!', win: 'Geschlagen und trotzdem glücklich. Das schafft nur ein guter Motor!' } }],
        out: [['gokhan', 'Zehn Schrauben am Ventildeckel, und jede hat ein anderer von uns reingedreht. Metehan hat das Drehmoment dreimal geprüft, Mert Kaan hat seine gefilmt, Kerim hat seine beschriftet.'], ['selim', 'Und was soll der Motor kosten?'], ['gokhan', 'Unverkäuflich!'], ['gokhan', 'Die zehnte Schraube ist von dir, {name}. Wenn sie sich mal löst, weiß ich, wen ich anrufe. Tee?']] }],
    klein: ['Nummer Eins schnurrt. Ich sag ihm jeden Morgen Guten Tag. Er antwortet.', 'Hast du Öl geprüft? Nein? Ich seh das am Gesicht.', 'Tee ist fertig. Der ist immer fertig.'] },

  selim: { ch: 9, ort: 'Selims Strandfiliale', wo: 'Ringallee an der Promenade', bay: ['Ringallee', .62, -1], titel: 'Das erste Auto', ruf: '{name}, hier Selim. Ich brauch deine Hilfe, und ich will dir ausnahmsweise nichts verkaufen. Komm an die Promenade.', andenken: 'Der zweite Schlüssel zu Selims erstem Auto',
    props: [[-2.4, 1.6, .3, .06, 3.2, .06, 0xc9ced3, 0], [-2.05, 2.7, .3, .7, .9, .03, 0x4bb9ff, .7], [-3.6, 1.6, .3, .06, 3.2, .06, 0xc9ced3, 0], [-3.25, 2.7, .3, .7, .9, .03, 0xffc227, .7]],
    vor: [
      ['selim', 'Willkommen an meinem zweiten Standort! Frische Luft, Meerblick, und die Autos trocknen von allein.'],
      ['selim', 'Gekauft wird im Autohaus, hier wird nur geguckt. Obwohl, für dich könnte ich … nein. Heute ist Strandtag.'],
      ['selim', 'Falls du mal über die Autobahn reden willst: Ich kenne mich da aus. Von Probefahrten. Rein beruflich.']],
    auf: [
      ['selim', 'Mein Rekord ist weg, mein schnellstes Auto ist weg, und ich hab trotzdem gute Laune. Erklär mir das mal.'],
      ['selim', 'Weißt du noch, der Schlüssel, den du mir geholt hast? Der gehört zum ersten Auto, das ich je verkauft habe. Meinem eigenen.'],
      ['selim', 'Ich will es finden. Nicht zum Verkaufen. Ja, ich hab mich auch gewundert.']],
    m: [
      { n: 'Drei alte Zettel', t: 'Löse drei Rätsel aus dem alten Kaufvertrag und fahr zu den Orten.', in: [['selim', 'Ich hab den alten Kaufvertrag gefunden. Auf der Rückseite stehen drei Sätze. Da hatte jemand Humor.'], ['selim', 'Einer pro Vorbesitzer, glaube ich. Fahr die Orte ab, vielleicht erinnert sich jemand an das Auto.']],
        steps: [{ k: 'riddle', t: 'Drei Zettel', pts: [{ x: -120, z: 900, r: 42 }, { x: -760, z: 640, r: 34 }, { x: 60, z: 110, r: 28 }], q: ['Zwei offene Plätze hat die Stadt. Auf dem einen steht Emre. Ich stand auf dem anderen.', 'Dann fuhr ich lange im Kreis und kam trotzdem immer neunmal um die Ecke.', 'Zuletzt stand ich dort, wo die Stadt im Norden aufhört und der Berg noch nicht anfängt.'], say: ['Am Parkplatz im Süden erinnert sich jemand: „Der Beige? Der ist danach auf der Rennstrecke gelaufen.“', 'Am Autodrom hängt noch ein altes Foto. Er ist es! Startnummer 75, wie die PS.', 'Am Nordtor sagt jemand: „Der steht trocken in einer Halle an der Küste. Seit Jahren.“ Hast du das gehört? Er steht noch!'] }],
        out: [['selim', 'Er steht noch, {name}. In einer Halle, ganz im Osten der Küste. Zehn Jahre, und er steht einfach da und wartet.'], ['selim', 'Ich bin nicht aufgeregt. Ich hab nur schon viermal die Schuhe gebunden.']] },
      { n: 'Zur Halle', t: 'Folge Selim über die Küstenautobahn und bleib trotz Verkehr dicht dran.', in: [['selim', 'Ich fahr vor, du bleibst dran. Allein geh ich da nicht rein.'], ['selim', 'Falls ich zu schnell werde, sag Bescheid. Falls ich zu langsam werde, bin ich nervös.']],
        steps: [{ k: 'ev', t: 'Kolonne mit Selim', e: { type: 'folge', goal: [50, 70, 85], n: 'Zur Halle', tempo: 44, road: CO, f: [.33, .72], lat: 6.5, traffic: 1, tod: 9.5, d: 'Bleib näher als 45 Meter an Selim dran.', nah: 45, talk: 'Bist du noch da? Gut. Ich wollte nur mal fragen.' } }],
        out: [['–', 'Die Halle ist staubig. Ganz hinten steht etwas unter einer Plane. Selim steckt den alten Schlüssel ins Schloss, und er passt.'], ['selim', 'Er ist angesprungen. Beim ersten Mal. Ich hab … gib mir kurz einen Moment. Der Staub.']] },
      { n: 'Das Originalradio', t: 'Bring das empfindliche Originalradio vom Hafen an die Promenade. Ein Rempler ist erlaubt.', in: [['selim', 'Er steht jetzt hier bei mir. Fast komplett. Nur das Radio fehlt, das hat damals jemand ausgebaut und im Hafen eingelagert.'], ['selim', 'Tarık hat es gefunden und hält es im Arm wie ein Baby. Hol es bitte ab, und fahr bloß nicht über Bordsteine.']],
        steps: [{ k: 'deliver', from: [664, 850], to: [[605, 838], [565, 960], [500, 1072], [300, 1092], [115, 1094]], n: ['Hafenstraße', 'Ringallee Süd', 'Strandbogen', 'Promenade', 'Selims Strandfiliale'], sec: 62, hits: 2, t: 'Originalradio an die Promenade', late: 'Zu spät, Tarık hat mich schon dreimal angerufen und gefragt, ob es heil ist. Noch mal von vorn.', broke: 'Es rauscht nur noch. Das war hoffentlich nur die Verpackung. Noch ein Versuch, ganz sanft.' }],
        out: [['selim', 'Hör mal. … Es geht nur ein Sender. Derselbe wie damals. Das ist der beste Sender der Welt.'], ['selim', 'Heute war jemand da und hat gefragt, was der Beige kosten soll. Weißt du, was ich gesagt hab?'], ['du', 'Einen Preis?'], ['selim', 'Nichts! Ich hab zum ersten Mal in meinem Leben nichts gesagt. Das war herrlich.'], ['selim', 'Der zweite Schlüssel ist für dich, {name}. Falls ich ihn doch mal verkaufen will: Versteck meinen.']] }],
    klein: ['Der Beige läuft. 75 PS, und ich überhole damit jeden. Auf dem Parkplatz.', 'Heute kein Verkaufsgespräch. Heute nur Meer.', 'Mein Bruder Samed hat den Beigen aufgenommen. Er sagt, der klingt ehrlich. Schönstes Verkaufsargument, das ich nie benutzen werde.', 'Hast du den Schlüssel noch? Gut. Gib ihn mir nicht, egal, was ich sage.', 'Schau mich nicht so an. In der Tasche ist KEIN Schildkrötenpanzer.'] },
};
// Von früher: echte Geschichten der Familie als Zusatzmissionen (f), nach dem Sieg jederzeit spielbar und unabhängig von den drei Missionen oben. Ids p_<name>_f<n>
const FRUEHER = {
  selim: [
    { n: 'Freier Fall', t: 'Fahr die Westabfahrt gegen die Uhr hinunter und hol mindestens einen Stern.', in: [
      ['selim', 'Ich bin mal Fallschirm gesprungen. Freiwillig. Aus einem Flugzeug, das völlig in Ordnung war.', 0, 'gut'],
      ['du', 'Und wie war das?'],
      ['selim', 'Die Tür geht auf, und dein Kopf stellt sehr viele Fragen auf einmal. Dann springst du, und er stellt keine einzige mehr.', 0, 'wow'],
      ['samed', 'Selim, wie er nichts sagt. Das hätte ich gern aufgenommen.', 0, 'gut'],
      ['selim', 'Seitdem suche ich dieses Gefühl auf der Straße. Am nächsten kommt die Westabfahrt. Fahr sie von ganz oben bis ins Tal. Den Fallschirm lassen wir weg.']],
      steps: [{ k: 'ev', t: 'Die Westabfahrt im freien Fall', e: { type: 'time', n: 'Freier Fall', road: 'Westabfahrt', f: [.04, .95], tod: 8.4, d: 'Von ganz oben bis ins Tal. Einen Reserveschirm gibt es nicht.' } }],
      out: [['selim', 'Du hast unten genau das Gesicht, das ich nach der Landung hatte!', 0, 'wow'], ['du', 'Würdest du noch mal springen?'], ['selim', 'Sofort. Aber im Preis hätte ich noch verhandeln sollen.', 0, 'gut']] },
    { n: 'Auf der Pirsch', t: 'Finde die vier Laternen, die Selçuk im Kiefernwald und im Tal versteckt hat.', in: [
      ['selim', 'Früher war ich oft im Dorf in der Türkei, jagen. Mit Selçuks Onkel. Und manchmal war Selçuk auch dabei.'],
      ['selcuk', 'Manchmal? Ich war oft dabei!', 0, 'naja'],
      ['selim', 'Weißt du, was das Schwerste am Jagen ist? Still sein. Für mich! Stundenlang!', 0, 'schlecht'],
      ['selcuk', 'Mein Onkel musste nur schauen, dann war Ruhe. Diesen Blick übe ich bis heute.', 0, 'gut'],
      ['selim', 'Heute jagen wir ohne Tiere. Selçuk hat vier Laternen versteckt, zwischen Wald und Tal. Schleich dich an, {name}. Also, so leise ein Auto eben schleicht.']],
      steps: [{ k: 'find', icon: 'lampe', t: 'Selçuks Laternen', pts: [at('Kiefernweg', .12, -3), at('Kiefernweg', .3, -3), at('Nordwesttal', .28, 3), at('Nordwesttal', .82, 3)], say: ['Eine! Und kein Reh hat dich gehört. Oder alle.', 'Zwei! Du hast mehr Geduld als ich. Das ist nicht schwer, aber trotzdem.', 'Drei! Selçuk schaut schon ganz böse. Genau der Blick von seinem Onkel!', 'Alle vier! Waidmannsheil! Jetzt gibt es Tee, wie im Dorf.'] }],
      out: [['–', 'Am Abend stehen vier Laternen auf dem Tisch an der Promenade. Selçuk schenkt Tee ein.'], ['selcuk', 'Im Dorf hat keiner auf die Uhr geschaut. Weißt du noch?'], ['selim', 'Weiß ich noch. Das waren gute Tage.', 0, 'ruhig'], ['selcuk', 'Jetzt war Selim zehn Sekunden still. Mein Onkel wäre stolz.', 0, 'gut']] },
    { n: 'Nichts zu verzollen', t: 'Halte an drei Kontrollpunkten an: am Kai, am Nordtor und an der Promenade.', in: [
      ['selim', 'Ich erzähl dir jetzt, warum ich an Flughäfen immer so unschuldig schaue.'],
      ['selim', 'Ich komm aus dem Urlaub, bester Laune, und plötzlich zieht mich die Polizei zur Seite. „Kommen Sie bitte mal mit.“', 0, 'naja'],
      ['du', 'Was hattest du denn dabei?'],
      ['selim', 'Einen Schildkrötenpanzer.', 0, 'ruhig'],
      ['du', 'Einen WAS?'],
      ['selim', 'Einen Schildkrötenpanzer! Ich fand den schön! Woher soll ich wissen, dass der Zoll das nicht erlaubt?', 0, 'schlecht'],
      ['metehan', 'Schildkröten stehen unter Artenschutz. Das steht auf ungefähr jedem Plakat im Flughafen.'],
      ['selim', 'Ich lese keine Plakate, ich hänge welche auf! Komm, {name}, wir üben das. Drei Kontrollen, überall sauber anhalten und freundlich schauen.', 0, 'gut']],
      steps: [{ k: 'stop', t: 'Drei Kontrollen', pts: [{ x: 1036, z: 900 }, { x: 60, z: 170 }, { x: -300, z: 1096 }], n: ['Kontrolle am Kai', 'Kontrolle am Nordtor', 'Kontrolle an der Promenade'], say: ['Tarık spielt den Zoll. „Haben Sie etwas zu verzollen?“ Sag Nein. Nicht grinsen!', 'Hier kontrolliert Metehan. Er will den Kofferraum sehen und das Handschuhfach und deinen Reisepass von 2009.', 'Und Emre an der Promenade. „WAS IST DA DRIN?!“ Nichts, Emre. Es ist einfach nur ein Auto.'] }],
      out: [['selim', 'Dreimal kontrolliert, dreimal durchgewunken! Bei dir geht das!', 0, 'wow'], ['tarik', 'Selim, was liegt da auf deinem Rücksitz unter der Decke?', 0, 'naja'], ['selim', 'Eine Schildkröte aus Plüsch. Mit Kassenzettel! Diesmal hab ich ALLES dabei!', 0, 'gut']] }],
  serdar: [
    { n: 'Bis zur Endstation', t: 'Fahr die alte Buslinie ab, bevor das Fundbüro an der Endstation zumacht.', in: [
      ['serdar', 'Fünfte Klasse. Ich steige aus dem Bus, der Bus fährt weg, und ich merke: Mein Rücken ist so leicht.', 0, 'naja'],
      ['du', 'Die Schultasche.'],
      ['serdar', 'Die Schultasche. Und die fuhr jetzt ohne mich weiter, mit allen Heften.'],
      ['selcuk', 'Jedes andere Kind hätte geweint. Mein kleiner Bruder nicht.', 0, 'gut'],
      ['serdar', 'Ich hab gedacht: Ein Bus fährt nicht ewig. Irgendwo ist die letzte Haltestelle. Also bin ich hinterher. Allein, den ganzen Weg bis zum Endbahnhof.'],
      ['serdar', 'Fährst du die Strecke einmal mit mir nach? Haltestelle für Haltestelle. Und trödel nicht, das Fundbüro macht zu.']],
      steps: [{ k: 'deliver', from: [180, 480], to: [[-60, 660], [-300, 600], [-500, 600], [-572, 700], [-620, 764]], n: ['Haltestelle Werkstatt', 'Haltestelle Innenstadt', 'Haltestelle Westtor', 'Haltestelle Ringallee', 'Endstation, Fundbüro'], sec: 85, hits: 4, t: 'Dem Bus hinterher', late: 'Das Fundbüro hat schon zu. Damals war ich schneller, und ich war in der fünften Klasse. Noch mal von der Schule aus!', broke: 'So fährt kein Linienbus. Zurück zur Schule, wir fangen vorne an.' }],
      out: [['serdar', 'Und da lag sie. Beim Fundbüro, im Regal, zwischen Regenschirmen. Alle Hefte noch drin.', 0, 'gut'], ['selcuk', 'Jetzt erzähl auch den Rest, Serdar.'], ['serdar', '… Die Schulzeitung hat darüber geschrieben. Weil ich so klein war und mich den ganzen Weg getraut hab.', 0, 'ruhig'], ['emre', 'Du warst in der ZEITUNG?! In der FÜNFTEN KLASSE?!', 0, 'wow'], ['selcuk', 'Mein kleiner Bruder. Mutig, bevor er wusste, wie man das schreibt.', 0, 'gut']] }],
  kerim: [
    { n: 'Sameds Geburtstag', t: 'Bring den Kuchen aus der Innenstadt zu Samed ins Tal. Ein Rempler ist erlaubt.', in: [
      ['kerim', 'Kuchen. Für Samed.'],
      ['du', 'Hat er heute Geburtstag?'],
      ['kerim', 'Nein. Ich schulde ihm einen.', 0, 'naja'],
      ['samed', 'Meine Geburtstagsfeier, als wir klein waren. Es fing ganz normal an. Dann hat Kerim die Gäste verprügelt.'],
      ['du', 'Einen Gast?'],
      ['samed', 'Eine Menge Gäste.'],
      ['kerim', 'Einen am Kopf. Zu fest. Alle dachten, der fällt in Ohnmacht.', 0, 'schlecht'],
      ['selim', 'Unsere Mama und unser Papa sind AUSGERASTET! Ich hab die zwei noch nie so laut gehört. Und ich bin ihr Sohn!', 0, 'wow'],
      ['kerim', 'War falsch. Weiß ich.', 0, 'schlecht'],
      ['kerim', 'Kuchen steht in der Innenstadt. Fahr vorsichtig. Diesmal geht nichts kaputt.']],
      steps: [{ k: 'deliver', from: [-180, 480], to: [[-300, 600], [-500, 600], at('Nordwesttal', .97), at('Nordwesttal', .78), at('Nordwesttal', .6)], n: ['Innenstadt', 'Westtor', 'Eingang vom Tal', 'Lange Gerade', 'Sameds Lauschplatz'], sec: 130, hits: 2, t: 'Kuchen für Samed', late: 'Kerzen sind runtergebrannt. Noch mal.', broke: 'Kuchen kaputt. Hab noch einen. Vorsichtig.' }],
      out: [['–', 'Auf dem Kuchen steht mit Zuckerguss ein einziges Wort: „Entschuldigung“. Es ist ein bisschen schief.'], ['samed', 'Das ist lange her, Kerim.', 0, 'ruhig'], ['kerim', 'Trotzdem.'], ['samed', 'Komm, setz dich. Das ist die ruhigste Feier, die ich je hatte.', 0, 'gut'], ['tarik', 'Und mein Bruder hat heute NIEMANDEN gehauen!', 0, 'wow'], ['kerim', 'Abend ist noch lang.', 0, 'gut']] }],
  metehan: [
    { n: 'Aussage gegen Aussage', t: 'Gewinne die Revanche auf der Ringallee gegen Metehan. Diesmal mit genug Abstand.', in: [
      ['metehan', 'Ich erzähle dir jetzt von der teuersten Rechnung meines Lebens. Bezahlt hat sie mein Vater.', 0, 'naja'],
      ['metehan', 'Ich hatte sein Auto und bin gegen einen Kumpel gefahren. Ein Rennen. Und mein Kumpel hat mich gestreift.'],
      ['du', 'Habt ihr die Polizei gerufen?'],
      ['metehan', 'Nein. Er war mein Freund, und er hat geweint. Da ruft man keine Polizei.', 0, 'ruhig'],
      ['metehan', 'Danach hat sein Vater gesagt, sein Sohn sei nicht schuld gewesen. Es stand Aussage gegen Aussage, und die Versicherung hat nichts bezahlt.', 0, 'schlecht'],
      ['gokhan', 'Und sein Papa saß auf den Kosten. Der ganze Schaden! Mir tut das heute noch weh, und es war nicht mal meine Rechnung!', 0, 'schlecht'],
      ['metehan', 'Ich habe daraus zwei Dinge gelernt. Erstens: Rennen gehören nicht in Papas Auto. Zweitens: Abstand. Zeig mir, dass man auch ohne Kratzer gewinnen kann.']],
      steps: [{ k: 'ev', t: 'Revanche gegen Metehan', e: { type: 'duel', n: 'Aussage gegen Aussage', road: 'Ringallee', f: [.55, 1.2], tod: 19.2, d: 'Metehan fährt sein eigenes Auto. Mert Kaan filmt alles, nur für den Fall.', talk: 'Halbzeit. Abstand ausreichend, Zeugen vorhanden.', win: 'Du hast gewonnen. Diesmal gibt es nur eine Aussage.' } }],
      out: [['mertkaan', 'Ich hab das ganze Rennen gefilmt. Falls jemand fragt, wer schuld ist.', 0, 'gut'], ['metehan', 'Wäre das damals so gewesen, hätte mein Vater viel Geld gespart.', 0, 'naja'], ['du', 'Und würdest du heute die Polizei rufen?'], ['metehan', 'Ich habe lange gerechnet. … Nein. Er hat geweint. Dafür gibt es keine Formel.', 0, 'ruhig'], ['metehan', 'Aber den Tank von Papas Auto mache ich seitdem immer voll.', 0, 'gut']] }],
};
export const WHOS = Object.keys(PEOPLE), qid = (w, i) => `p_${w}_${i + 1}`;
// Szenen und Aufträge dort anmelden, wo das Spiel sie sucht
for (const w of WHOS) {
  const P = PEOPLE[w]; SCENES[`p_${w}_v`] = P.vor; SCENES[`p_${w}_a`] = P.auf;
  P.f = FRUEHER[w] || []; [...P.m, ...P.f].forEach((m, k) => { const f = k >= P.m.length, i = f ? k - P.m.length : k, id = m.id = f ? `p_${w}_f${i + 1}` : qid(w, i); SCENES[id + 'i'] = m.in; SCENES[id + 'o'] = m.out; for (const s of m.steps) if (s.e) Object.assign(s.e, { id, ch: P.ch, meet: w, ...(s.e.type === 'free' || s.e.type === 'time' ? {} : { ai: 1, boss: 1 }) }); QUESTS.push({ id, who: w, i, f, ch: P.ch, by: w, n: m.n, t: m.t, done: '', steps: m.steps }); });
}
