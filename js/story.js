// Figuren, Szenen, Tipps und Funksprüche. Zeile einer Szene: [Figur, Text]; du = Spieler, – = Erzähler, {name} = Fahrername
export const WHO = {
  selcuk: { n: 'Selçuk', r: 'Dein Berater', c: '#ff4a12' }, gokhan: { n: 'Gökhan', r: 'Chef der Werkstatt', c: '#57e08a' }, selim: { n: 'Selim', r: 'Chef vom Autohaus', c: '#4bb9ff' },
  emre: { n: 'Emre', r: 'Boss Level 1', c: '#ffc227' }, mertkaan: { n: 'Mert Kaan', r: 'Boss Level 2', c: '#b06bff' }, metehan: { n: 'Metehan', r: 'Boss Level 3', c: '#05d9e8' }, tarik: { n: 'Tarık', r: 'Boss Level 4', c: '#ff4f9a' },
  samed: { n: 'Samed', r: 'Boss Level 5', c: '#9ccfa4' }, kerim: { n: 'Kerim', r: 'Boss Level 6', c: '#ff7b4a' }, serdar: { n: 'Serdar', r: 'Boss Level 7', c: '#8fc4ee' }, du: { n: 'Du', r: '', c: '#f4efe8' }, '–': { n: '', r: '', c: '#a39c95' },
};
// Alle zehn sind Cousins, darunter drei Brüderpaare
export const PAARE = [['selcuk', 'serdar'], ['selim', 'samed'], ['tarik', 'kerim']], BRUDER = Object.fromEntries(PAARE.flatMap(([a, b]) => [[a, b], [b, a]]));
export const familie = w => BRUDER[w] ? `Bruder von ${WHO[BRUDER[w]].n}, Cousin der anderen acht` : 'Cousin der anderen neun';
// Halbzeit im Duell: ein Spruch vom Boss über Funk
export const TALK = { ab: 'Halbzeit! Das ist immer noch mein Parkplatz!', bb: 'Kamera läuft! Winken nicht vergessen!', cb: 'Interessant. Du liegst außerhalb der Fehlertoleranz.', db: 'Sieben Sitze, und alle fahren vor dir ins Ziel!', fb: 'Ruhig bleiben. Ich bin es auch.', gb: 'Platz da.', hb: 'Nicht schlecht. Aber die anderen sechs waren hier auch noch dabei.' };
export const SCENES = {
  // Wer schon vor der Story gespielt hat, lernt die drei hier kennen
  alt: [
    ['selcuk', 'Ich hab dir jetzt eine Weile zugesehen. Allein, ohne Hilfe, und du stehst trotzdem noch. Ich bin Selçuk.'],
    ['selcuk', 'Wie heißt du eigentlich?', 1],
    ['selcuk', 'Also, {name}: Ab heute fährst du nicht mehr allein. Das hier sind zwei von meinen Cousins.'],
    ['gokhan', 'Gökhan, Werkstatt. Ich hab schon an deinem Auto geschraubt, du hast nur nie hochgeguckt.'],
    ['selim', 'Selim, Autohaus. Bester Preis der Stadt, sagt jeder, der bei mir arbeitet.'],
    ['selcuk', 'In dieser Gegend haben sieben Fahrer das Sagen. Sieben Level, sieben Bosse, und alle sieben gehören auch zur Familie. Deinen Weg bis hierher kennen sie schon. Fahren wir weiter.'],
  ],
  // ---- Prolog und Levelanfänge ----
  k0: [
    ['–', 'Unterstadt, kurz nach neun. Ein leerer Parkplatz, eine flackernde Laterne und ein Auto, das bessere Tage gesehen hat. Deins.'],
    ['selcuk', 'Na, ist der gekauft oder hast du den gefunden?'],
    ['du', 'Der fährt.'],
    ['selcuk', 'Fahren tun viele. Ich bin Selçuk. Ich sehe hier jede Woche Leute, die quer fahren wollen, und fast alle fahren danach mit dem Abschleppwagen heim.'],
    ['selcuk', 'Wie heißt du?', 1],
    ['selcuk', '{name}. Gut. Du hast eben den Bordstein stehen lassen, das ist schon mal mehr, als die meisten schaffen. Ich helfe dir.'],
    ['selcuk', 'Komm, ich stell dir zwei Cousins von mir vor. Ohne die läuft in dieser Stadt kein Motor.'],
    ['gokhan', 'Gökhan. Werkstatt. Wenn es klappert, kommst du zu mir. Wenn es nicht klappert, kommst du auch, dann machen wir es schneller.'],
    ['selim', 'Und ich bin Selim, mir gehört das Autohaus. Schönes Auto, das du da hast. Also, es war bestimmt mal schön. Wenn du ein neues willst: Für dich mach ich einen Preis.'],
    ['selcuk', 'Selim macht für jeden einen Preis. Hör zu: Es gibt sieben Fahrer, die in dieser Gegend das Sagen haben. Sieben Level, sieben Bosse. Ihre Namen stehen oben am Gipfel an der Wand.'],
    ['gokhan', 'Und bevor du fragst: Ja, die sind auch alle mit uns verwandt. Zehn Cousins. Unsere Familienfeiern brauchen einen Parkplatzeinweiser.'],
    ['du', 'Und wenn ich alle sieben schlage?'],
    ['selcuk', '… Eins nach dem anderen. Der erste ist unser Cousin Emre, und der hält diesen Parkplatz für sein Wohnzimmer. Schaff vier Events oder Aufträge, dann stellt er sich.'],
  ],
  k1: [
    ['selcuk', 'Emre erzählt schon überall, du hättest Glück gehabt. So fängt Respekt an.'],
    ['selcuk', 'Als Nächstes das Autodrom, Kurve 9. Da fährt Mert Kaan. Auch ein Cousin, klar. Der redet viel, aber unterschätz ihn nicht, der wohnt auf der Strecke.'],
    ['gokhan', 'Bevor du da rausfährst: Reifen und Sperrdifferenzial. In der Reihenfolge. Alles andere ist Angeberei.'],
    ['mertkaan', 'Ist das die neue Nummer? {name}? Ich hab extra eine Kamera an Kurve 4 gehängt. Bitte nicht enttäuschen!'],
  ],
  k2: [
    ['selcuk', 'Ab jetzt geht es in die Berge. Der Drachenpass. Hier hab ich Fahren gelernt.'],
    ['du', 'Du bist hier gefahren? Gegen wen?'],
    ['selcuk', 'Lange her. Pass auf die Leitplanken auf, die sind älter als dein Auto.'],
    ['metehan', 'Statistisch gesehen verlieren 71 Prozent aller Fahrer am Drachenpass in Kehre 9. Ich sage das nur, damit du nachher nicht überrascht bist.'],
    ['selim', 'Falls du über was Leichteres nachdenkst: Am Berg zählt jedes Kilo. Ich hätte da was.'],
  ],
  k3: [
    ['selim', 'Der Hafen. Früher hab ich da Autos vom Schiff geholt. Ganz legal. Größtenteils.'],
    ['gokhan', 'Tarık fährt den Grand Scénic von seinem Vater. Lach nicht, den hab ich selbst umgebaut, da steckt ein Turbo drin. Komm vorbei, bevor du dich blamierst.'],
    ['tarik', 'Der ganze Hafen gehört uns. Wer hier quer parkt, parkt für immer.'],
    ['tarik', 'Und wenn du glaubst, mit mir wird es schwer: Warte, bis du meinen Bruder Kerim triffst. Der sagt dir das nur nicht vorher.'],
    ['selcuk', 'Lass ihn reden. Zwei Tonnen heißt viel Bremsweg. Da holst du ihn dir.'],
  ],
  k4: [
    ['selcuk', 'Vier von sieben. So weit ist lange niemand gekommen.'],
    ['gokhan', 'Zehn Jahre, Selçuk. Es ist genau zehn Jahre her.'],
    ['selcuk', 'Gökhan.'],
    ['gokhan', 'Was? Ich sag ja nichts.'],
    ['du', 'Was war vor zehn Jahren?'],
    ['selcuk', 'Erst Samed. Der fährt im Tal der Echos, bei Nacht, ohne Publikum. Ihn bringt nichts aus der Ruhe. Also lass dich auch nicht aus der Ruhe bringen.'],
    ['selim', 'Samed ist mein Bruder. Ich rede mit allen, er mit dem Tal. Zusammen sind wir ganz normal.'],
    ['samed', 'Wenn du bereit bist, komm. Ich warte nicht. Ich bin einfach da.'],
  ],
  k5: [
    ['selim', 'Endlich mal eine richtige Straße! Die Küstenautobahn. Kein Berg, kein Matsch, nur Tempo. Mein Revier.'],
    ['du', 'Dein Revier?'],
    ['selim', 'Beruflich! Für Probefahrten. Rein beruflich.'],
    ['kerim', 'Linke Spur. Meine.'],
    ['tarik', 'Das ist mein Bruder! Zwei ganze Sätze! Der muss dich mögen!'],
    ['selcuk', 'Ein Tipp für die Bahn: Häng dich dicht hinter andere Autos, dann zieht dich der Windschatten mit. Und schau weit nach vorn, die Laster bremsen nicht für dich.'],
  ],
  k6: [
    ['selcuk', 'Jetzt ist nur noch einer übrig. Serdar. Mein Bruder.'],
    ['du', 'Dein Bruder steht ganz oben an der Wand, und das sagst du mir erst jetzt?'],
    ['selcuk', 'Du hast nie gefragt. Und nein, von mir bekommst du keine Geheimnisse über ihn. Umgekehrt übrigens auch nicht.'],
    ['serdar', 'Sechs Leute haben mich angerufen, und alle haben dasselbe gesagt: Unterschätz {name} nicht. Mach ich nicht.'],
    ['gokhan', 'Alles, was wir haben, muss jetzt ins Auto. Motor, Turbo, Lachgas. Ich hab die Nacht frei gemacht.'],
    ['selim', 'Und wenn das nicht reicht: Im Hof steht noch was mit zwei Türen und sehr wenig Kofferraum.'],
    ['selcuk', 'Egal wie das ausgeht, {name}: Danach müssen wir reden. Wir alle.'],
  ],
  // ---- Zwischenszenen mitten im Level ----
  m0: [['emre', 'Hab gehört, du übst. Süß. Ich hab hier schon geübt, da war das noch ein Acker.'], ['selcuk', 'Er wird nervös. Gut so. Zieh im Duell früh in die Kurve und bleib am Gas.']],
  m1: [['mertkaan', 'Deine letzte Runde hat schon 4.000 Aufrufe! Okay, 3.900 davon bin ich.'], ['gokhan', 'Der hat ein gutes Auto, das hab ich selbst mal eingestellt. Bremst spät, lenkt spät. Geh innen rein.']],
  m2: [['metehan', 'Zwischenstand: Deine Quote gegen mich liegt bei 38 Prozent. Vorgestern waren es noch 12. Das stört mich.'], ['du', 'Selçuk, an der Wand am Gipfel stehen sieben Namen. Darunter ist etwas übermalt.'], ['selcuk', 'Alte Farbe. Schau lieber auf die Straße.']],
  m3: [['tarik', 'Letzte Chance: Verkauf mir dein Auto, dann musst du nicht zusehen, wie ich es gewinne.'], ['selim', 'Moment! Wenn hier jemand Autos kauft, dann ich. Fahr ihn in Grund und Boden, {name}. Cousin hin oder her.']],
  m4: [['samed', 'Früher sind drei hier gefahren. Jede Nacht. Einer quer, einer durch die Stadt, einer nur geradeaus. Danach war es lange still.'], ['du', 'Welche drei?'], ['samed', 'Frag die, die nie von sich erzählen.']],
  m5: [['kerim', 'Du bist noch da. Gut.'], ['selim', 'Das war für Kerim ein Liebesbrief. Übrigens, der Dammblitzer Ost: Mein Rekord steht da seit … also, irgendein Rekord steht da seit zehn Jahren.']],
  m6: [['serdar', 'Weißt du, warum meine Zeile an der Wand ganz oben steht? Weil die drei darüber sich selbst übermalt haben.'], ['du', 'Drei? Welche drei?'], ['serdar', 'Schlag mich, dann darfst du sie fragen. Du kennst sie schon.']],
  // ---- Nach den Bossen ----
  w0: [['emre', 'Hier, der Schlüssel. Und ein Tipp von mir: Der zweite Gang klemmt, wenn man ihn anschreit.'], ['selcuk', 'Einer weg, sechs übrig. Das hast du gut gemacht.']],
  w1: [['mertkaan', 'Ich stell das Video online. Titel: „Legende verliert mit Absicht“. Okay? Okay.'], ['selim', 'Der Wagen ist ein schönes Stück. Falls du ihn loswerden willst, du weißt, wo ich bin.']],
  w2: [['metehan', 'Ich habe nachgerechnet. Du fährst nicht nach Plan, deshalb passt du in kein Modell. Oben im Archiv gibt es nur eine Aufzeichnung, die deiner ähnelt. Sie ist zehn Jahre alt.'], ['du', 'Von wem?'], ['metehan', 'Die Datei heißt nur „S“.']],
  w3: [['tarik', 'Pass auf den Wagen auf, der ist von meinem Vater. Und falls mein Bruder fragt: Du hast geschummelt.'], ['gokhan', 'Geschlagen, und das mit sieben Sitzen! In der letzten Kurve saß Tarık auf allen gleichzeitig. Komm rein, wir feiern mit Tee.']],
  w4: [['samed', 'Die drei haben auch immer hier angehalten. Genau an dieser Stelle. Dann haben sie gestritten, wer der Beste ist.'], ['du', 'Und wer war es?'], ['samed', 'Das haben sie nie herausgefunden. Deshalb haben sie aufgehört, sagen sie.'], ['selim', 'Samed? Hier ist dein Bruder. Gut gefahren. … Er hat aufgelegt. Das heißt bei ihm danke.']],
  w5: [['tarik', 'Du hast uns beide geschlagen, mich und meinen Bruder! Das schafft sonst nur unser Navi!'], ['kerim', 'Mach Serdar fertig.'], ['du', 'Das waren drei Wörter mehr als sonst.'], ['kerim', 'Ich weiß.']],
  // ---- Die Enthüllung ----
  drei: [
    ['–', 'Der Gipfel, kurz vor Sonnenaufgang. Drei Autos stehen quer vor der Wand mit den Namen. Du kennst alle drei Fahrer.'],
    ['selcuk', 'Sieben Level. Sieben Bosse. Ich hab dir gesagt, danach müssen wir reden.'],
    ['du', 'Ihr seid das. Die drei übermalten Namen.'],
    ['gokhan', 'Hat gedauert, was? Ich hab dir drei Monate lang Hinweise in den Motorraum geschrieben.'],
    ['selcuk', 'Die ganze Wand ist Familie, {name}. Zehn Cousins, darunter drei Brüderpaare. Ganz oben standen wir drei.'],
    ['selim', 'Vor zehn Jahren waren wir die Schnellsten. Selçuk quer, Gökhan in der Stadt, ich auf der Bahn. Und wir konnten uns nie einigen, wer der Beste ist.'],
    ['selcuk', 'Also haben wir uns etwas versprochen: Wir hören auf und warten, bis jemand alle sieben schlägt. Der darf dann gegen uns drei fahren und es entscheiden.'],
    ['du', 'Ihr habt mir die ganze Zeit geholfen, damit ich gegen euch antrete?'],
    ['gokhan', 'Geholfen, ja. Geschenkt wird dir ab jetzt nichts mehr.'],
    ['selim', 'Und einfach so ein Rennen gibt es auch nicht. Jeder von uns hat noch etwas offen, das seit zehn Jahren herumliegt. Bring das in Ordnung, dann stellen wir uns.'],
    ['selcuk', 'Wir sind die letzten drei Bosse, {name}. Und wir sind deutlich besser als alles, was du bisher gesehen hast. Such dir aus, mit wem du anfängst.'],
  ],
  // ---- Endbosse: Aufträge und Duelle ----
  sel1: [['selcuk', 'Mein altes Fahrtenbuch. Jede Kehre, jeder Winkel, zehn Jahre Drachenpass. In der Nacht, als wir aufgehört haben, hab ich es aus dem Fenster geworfen.'], ['selcuk', 'Fünf Seiten hängen noch irgendwo in den Bergen, an Leitplanken und unter Kirschbäumen. Bring sie mir. Wer meine Linie fahren will, muss sie erst lesen.'], ['selcuk', 'Ich gebe dir eine Peilung. Je schneller sie blinkt, desto näher bist du. Auf der Karte steht nichts, ein bisschen Mühe muss sein.']],
  sel2: [['selcuk', 'Alle fünf. Du hast sie wirklich gefunden. … Meine Schrift war schlimm.'], ['selcuk', 'Lesen kann jeder. Jetzt setz deine Unterschrift daneben: drei Driftzonen, in jeder musst du in einem einzigen Durchgang mein altes Ziel schaffen. Blütenkehren, Drachenrücken, Kurve 9.']],
  sel3: [['selcuk', 'Drei Unterschriften. Deine sehen besser aus als meine damals.'], ['selcuk', 'Gut. Keine Ausreden mehr, auch nicht von mir. Der ganze Drachenpass, bergab, nur wir zwei. Es zählen die Punkte, nicht das Ziel.'], ['selcuk', 'Bleibst du beim Driften dicht an mir dran, zählt alles anderthalbfach. So haben wir früher geübt.']],
  selw: [['–', 'Unten am Nordtor stehen zwei Autos nebeneinander. Die Bremsen knistern. Eine Weile sagt niemand etwas.'], ['selcuk', 'Ich hab dir am ersten Abend gesagt, ich helfe dir. Weißt du, warum? Du bist genauso schlecht losgefahren wie ich damals.'], ['selcuk', 'Der rote Wagen gehört jetzt dir. Ich hab ihn nur für dieses eine Rennen aufgehoben. Fahr ihn quer, sonst bin ich beleidigt.'], ['serdar', 'Zehn Jahre hab ich meinen Bruder nicht mehr so fahren sehen. Danke, {name}.']],
  sell: [['selcuk', 'Schöne Winkel, aber zwischendurch lässt du die Kette abreißen. Übergänge, {name}! Von einer Kehre direkt in die nächste, nicht erst gerade ziehen.'], ['selcuk', 'Und komm näher. An meiner Tür gibt es die meisten Punkte. Ich beiße nicht.']],
  gok1: [['gokhan', 'Motor Nummer Null. Der erste, den ich je gebaut hab. Als wir aufgehört haben, hab ich ihn zerlegt und die Teile in der ganzen Stadt versteckt, damit ich nicht rückfällig werde.'], ['gokhan', 'Fünf Teile, irgendwo zwischen Innenstadt und Hafen. Frag mich nicht wo, ich hab es absichtlich vergessen. Die Peilung hilft dir.'], ['gokhan', 'Wenn du alle hast, baue ich ihn wieder zusammen. Und dann, mein Freund, wird es ungemütlich für dich.']],
  gok2: [['gokhan', 'Da ist er wieder. Guck dir das an, der Zylinderkopf, wie neu! Fast.'], ['gokhan', 'Eins fehlt noch: das Steuergerät. Das liegt in der Boxengasse an Kurve 9 und muss über die Hafenhalle zu mir in die Unterstadt. Die Dichtung ist frisch, du hast also nicht ewig Zeit.'], ['gokhan', 'Und es ist empfindlich. Dreimal anecken, dann ist es Schrott. Fahr, als säße deine Oma hinten.']],
  gok3: [['gokhan', 'Hörst du das? Hörst du, wie der läuft? Zehn Jahre hab ich das nicht gehört.'], ['gokhan', 'Drei Runden Innenstadt. Verkehr, nasse Straße, rechte Winkel. Nach jeder Runde drehe ich den Ladedruck eine Stufe höher. Hol also am Anfang raus, was geht.']],
  gokw: [['–', 'Vor der Werkstatt. Gökhan legt die Hand auf die warme Motorhaube und lacht so laut, dass im dritten Stock Licht angeht.'], ['gokhan', 'Ich hab dein Auto gebaut und ich hab mein Auto gebaut. Also hab ich eigentlich auch gewonnen.'], ['gokhan', 'Nimm ihn. Nummer Null gehört auf die Straße, nicht in meine Garage. Aber Ölwechsel nur bei mir, verstanden?']],
  gokl: [['gokhan', 'Du verlierst alles beim Anbremsen. Vor der Kreuzung gerade bremsen, dann rum, dann Gas. Und in der ersten Runde angreifen, da hab ich noch wenig Druck.'], ['gokhan', 'Komm vorher in die Werkstatt. Bremsen und Fahrwerk, da ist bei dir noch Luft. Ich darf das sagen, ich hab es ja eingebaut.']],
  sli1: [['selim', 'Ich verkaufe seit zehn Jahren jedem genau das Auto, das er verdient. Ein Rennen gegen mich muss man sich auch verdienen.'], ['selim', 'Drei Blitzer stehen auf der Küstenautobahn. Von allen dreien hängt ein Foto von mir im Büro. Ich will drei neue Fotos. Von dir.'], ['selim', 'Dammblitzer West mit 215, Mitte mit 230, Ost mit 245. Wenn dein Auto das nicht schafft, na ja. Ich kenne da ein gutes Autohaus.']],
  sli2: [['selim', 'Du bist auf keinem Foto zu erkennen. Perfekt, so muss das sein.'], ['selim', 'Jetzt etwas Persönliches. Das erste Auto, das ich je verkauft habe, war mein eigenes. Ich hab es sofort bereut. Die Käuferin hat mir damals einen Schlüssel versteckt, falls ich es zurückwill.'], ['selim', 'Dazu gab es drei Rätsel. Ich hab das erste in zehn Jahren nicht gelöst. Verkäufer, verstehst du? Ich höre nur Zahlen. Mach du das.']],
  sli3: [['selim', 'Der Schlüssel. Mein Schlüssel. … Mir ist was ins Auge geflogen, einen Moment.'], ['selim', 'So. Geschäft ist Geschäft: die ganze Küstenautobahn, von West nach Ost, mitten im Morgenverkehr. Ich fahre das schnellste Auto, das ich je in der Hand hatte.'], ['selim', 'Tipp zum Abschied: Windschatten kostet nichts. Alles andere bei mir schon.']],
  sliw: [['–', 'Die Sonne kommt über das Meer. Zwei Autos rollen auf dem Standstreifen aus.'], ['selim', 'Ich hab in zehn Jahren tausend Autos verkauft und kein einziges Mal so gegrinst wie gerade eben.'], ['selim', 'Das weiße Coupé ist deins. Kein Preis, keine Finanzierung, keine Fußmatten extra. Sag das bloß keinem Kunden.'], ['samed', 'Man hat euch bis ins Tal gehört. Mein Bruder hat gelacht. Das nehme ich auf, sobald er es noch mal macht.']],
  slil: [['selim', 'Auf der Bahn gewinnt der, der weniger lenkt. Such dir früh eine Lücke, nicht erst am Stoßfänger vom Laster.'], ['selim', 'Und ehrlich: Leistung hilft. Motor und Turbo bei Gökhan, oder gleich was Schnelleres bei mir. Ich rate dir nur, was ich dir auch verkaufen würde.']],
  // ---- Finale ----
  ende: [
    ['–', 'Noch einmal der Gipfel. Alle sind da: Emre, Mert Kaan, Metehan, Tarık, Samed, Kerim, Serdar. Und drei, die zehn Jahre lang nicht mehr hier oben standen. Zum ersten Mal seit damals stehen alle zehn Cousins an einem Ort.'],
    ['serdar', 'Du hast uns alle geschlagen. Ich hab Farbe mitgebracht.'],
    ['mertkaan', 'Und ich die Kamera! Bitte einmal so gucken, als wärst du nicht gerührt!'],
    ['metehan', 'Wahrscheinlichkeit für diesen Ausgang: 0,4 Prozent. Ich habe die Tabelle gelöscht.'],
    ['selim', 'Zehn Jahre haben wir gestritten, wer von uns dreien der Beste ist.'],
    ['gokhan', 'Jetzt wissen wir es. Keiner von uns.'],
    ['selcuk', 'Am ersten Abend hast du gefragt, was passiert, wenn du alle schlägst. Hier ist die Antwort.'],
    ['–', 'Selçuk drückt dir den Pinsel in die Hand. Ganz oben auf der Wand, über allen zehn Namen, ist noch Platz.'],
    ['selcuk', 'Schreib groß, {name}. Du bist der Querlenker. Und morgen Abend um neun stehst du wieder auf dem Parkplatz. Da kommt bestimmt jemand Neues mit einem schlechten Auto.'],
  ],
  // ---- Cousengs Rennen ----
  cou: [
    ['–', 'Ein paar Tage später. Dein Telefon brummt, und es hört nicht mehr auf. Jemand hat dich in eine Gruppe eingeladen. Sie heißt „Cousengs“.'],
    ['emre', 'Ist {name} drin? Schreib mal was, {name}! Schreib „Brumm“!'],
    ['mertkaan', 'Alle zehn auf einer Strecke, gleichzeitig! Das hat es noch nie gegeben! Ich brauche mehr Kameras!'],
    ['metehan', 'Es gibt einen Grund, warum es das nie gab. Bei zehn Cousins findet man statistisch alle elf Jahre einen gemeinsamen Termin.'],
    ['tarik', 'Kerim und ich fahren als Brüder. Er vorne, ich mit Ansage.'], ['kerim', 'Ohne Ansage.'],
    ['selim', 'Samed und ich sind auch Brüder. Wir brauchen keine Absprache. Er antwortet ja eh nicht.'], ['samed', 'Ich lese mit.'],
    ['serdar', 'Mein Bruder behauptet seit zehn Jahren, er sei der Schnellere von uns beiden.'], ['selcuk', 'Weil es stimmt, Serdar.'],
    ['du', 'Und was mache ich dabei? Ich bin doch gar kein Cousin.'],
    ['gokhan', 'Es heißt Cousengs Rennen. Da fahren nur Cousengs mit. Du fährst mit. Na? Rechnen kannst du selbst.'],
    ['selcuk', 'Autodrom, drei Runden, elf Autos. Wer neu in der Familie ist, startet ganz hinten. Das war schon immer so. Seit eben.'],
  ],
  coup: [['–', 'Auf dem Podest ist es eng. Neben dir reden sieben Leute gleichzeitig.'], ['emre', 'Podest beim ersten Familienrennen! Weißt du, wie lange ich darauf warte?'], ['selcuk', 'Stark gefahren, {name}. Aber ganz oben ist noch Platz. Wir fahren so oft, bis es passt. Wir haben ja uns.']],
  couw: [
    ['–', 'Zieldurchfahrt. Elf Autos rollen nebeneinander aus, und für einen Moment ist es fast still. Dann hupen alle gleichzeitig.'],
    ['tarik', 'Von ganz hinten! An mir vorbei! Und an meinem Bruder!'], ['kerim', 'Er hat gehupt. Ich auch.'],
    ['mertkaan', 'Ich hab alles drauf! Elf Kameras! Eine davon war leider Metehans Taschenrechner!'],
    ['samed', 'Das Hupen eben. Das ist das schönste Geräusch, das ich je aufgenommen habe.'], ['selim', 'Mein Bruder hat gerade zwei Sätze am Stück gesagt. Das ist auch ein Pokal.'],
    ['gokhan', 'Elf Autos, elf Motoren, keiner kaputt! Ich hab Tee für alle dabei. Viel Tee!'],
    ['serdar', 'Und wer von uns Brüdern war jetzt schneller?'], ['selcuk', 'Ist doch egal, Serdar. … Ich frag nachher Mert Kaan nach der Aufnahme.'],
    ['–', 'Emre stellt einen Pokal auf dein Dach. Er besteht aus einer Pylone und sehr viel Klebeband. Auf dem Schild stehen zehn Namen und darunter deiner.'],
    ['emre', '„Cousengs Rennen, Platz eins: {name}.“ Der Kleber ist noch feucht. Nicht schnell fahren!'],
    ['selcuk', 'Am ersten Abend hab ich gesagt, ich stell dir zwei Cousins vor. Ab heute sag ich das andersrum: Das hier ist {name}. Gehört zur Familie.'],
  ],
  // Tipps nach einem verpassten Podest
  coul: [['selcuk', 'Im Pulk nicht drängeln. Häng dich in den Windschatten, warte auf die Lücke und geh am Kurvenausgang vorbei.'], ['gokhan', 'Bremsen, Reifen, Fahrwerk! Wer später bremst als neun Cousins, hat nur noch einen vor sich.'], ['serdar', 'Teil dir das ein. In der ersten Runde nur nicht anecken, in der zweiten aufholen, in der dritten sind wir dran. Auch mein Bruder.']],
};
// Aufträge in der offenen Welt. Schritte: find (suchen), zone, trap, chain (eine Kette), deliver (Lieferung), rätsel
const at = (road, f, lat = 0) => ({ road, f, lat });
export const QUESTS = [
  { id: 'q0', ch: 0, by: 'selcuk', n: 'Die erste Kette', t: 'Fahr in der offenen Welt eine Driftkette mit 2.500 Punkten.', done: 'Siehst du? Das Heck ist kein Gegner, das ist ein Tanzpartner.', steps: [{ k: 'chain', pts: 2500, t: 'Driftkette mit 2.500 Punkten' }] },
  { id: 'q1', ch: 1, by: 'gokhan', n: 'Ersatzteile für Gökhan', t: 'Drei Kisten sind vom Laster gefallen, irgendwo rund um Arenaweg und Westtor. Finde sie mit der Peilung.', done: 'Alle drei, und nur eine hat eine Delle. Die war aber vorher schon drin. Glaub ich.', steps: [{ k: 'find', icon: 'kiste', t: 'Kisten', pts: [at('Arenaweg', .45, 3), at('Autodrom Kurve 9', .3, -4), at('Ringallee', .84, 5)], say: ['Kiste eins! Das sind die Zündkerzen.', 'Zwei. Fehlt nur noch die mit dem Turbo.', 'Hab ich dich! Bring sie rein.'] }] },
  { id: 'q2', ch: 2, by: 'selcuk', n: 'Kirschblüte', t: 'Hol in der Driftzone Blütenkehren mindestens zwei Sterne in einem Durchgang.', done: 'Genau so bin ich da früher auch durch. Also … hab ich gehört.', steps: [{ k: 'zone', ids: ['z2'], star: 1, t: 'Blütenkehren mit zwei Sternen' }] },
  { id: 'q3', ch: 3, by: 'selim', n: 'Überführung', t: 'Bring einen Kundenwagen-Schlüssel von der Hafenhalle 7 in die Unterstadt. Schnell und ohne Kratzer.', done: 'Pünktlich und ohne Beule. Ich könnte dich einstellen, aber dann müsste ich dich bezahlen.', steps: [{ k: 'deliver', from: [672, 806], to: [[565, 600], [300, 600], [-60, 585]], n: ['Osttor', 'Innenstadt', 'Werkstatt Unterstadt'], sec: 62, hits: 3, t: 'Von der Hafenhalle 7 zur Werkstatt' }] },
  { id: 'q4', ch: 4, by: 'gokhan', n: 'Glühwürmchen', t: 'Samed hat mir verraten, dass im Tal vier alte Signallampen liegen. Finde sie, die passen perfekt in meine Werkstatt.', done: 'Wunderschön. Die kommen übers Regal. Siehst du die Initialen auf der einen? G, S und S. … Vergiss, was ich gesagt hab.', steps: [{ k: 'find', icon: 'lampe', t: 'Signallampen', pts: [at('Nordwesttal', .2, 3), at('Nordwesttal', .5, -3), at('Kiefernweg', .4, 3), at('Westabfahrt', .55, -3)], say: ['Eine! Die leuchtet sogar noch.', 'Zwei. Vorsicht, Glas.', 'Drei. Eine noch.', 'Vier! Komm heim.'] }] },
  { id: 'q5', ch: 5, by: 'selim', n: 'Bitte lächeln', t: 'Fahr mit mindestens 215 am Dammblitzer West auf der Küstenautobahn vorbei.', done: 'Gestochen scharf. Das hänge ich ins Büro, neben … neben den Kalender.', steps: [{ k: 'trap', ids: ['t8'], t: 'Dammblitzer West mit 215 km/h' }] },
  { id: 'q6', ch: 6, by: 'selcuk', n: 'Generalprobe', t: 'Fahr eine einzige Driftkette mit 25.000 Punkten. Wo, ist mir egal.', done: 'Mehr kann ich dir nicht beibringen. Also doch, eine Sache noch. Aber dafür musst du erst Serdar schlagen.', steps: [{ k: 'chain', pts: 25000, t: 'Driftkette mit 25.000 Punkten' }] },
  // Endbosse
  { id: 'sel', ch: 7, by: 'selcuk', n: 'Das Fahrtenbuch', t: 'Finde fünf Seiten in den Bergen und setz danach in drei Driftzonen deine Unterschrift.', steps: [
    { k: 'find', icon: 'seite', scene: 'sel1', t: 'Seiten aus dem Fahrtenbuch', pts: [at('Drachenpass', .19, 3.4), at('Drachenpass', .47, -3.4), at('Drachenpass', .8, 3.4), at('Westabfahrt', .36, -3.6), at('Kiefernweg', .22, 3)], say: ['„Kehre 4: zu früh gebremst. Gökhan lacht immer noch.“', '„Mit Gökhan und Selim bis vier Uhr gefahren. Schönste Nacht des Jahres.“', '„Selim sagt, quer sei nur langsam mit Rauch. Muss ihm das Gegenteil beweisen.“', '„Heute Unentschieden. Schon wieder. Wir reden kaum noch.“', '„Wir hören auf. Falls das jemand findet: Fahr weiter als wir.“'] },
    { k: 'zone', ids: ['z2', 'z3', 'z7'], star: 2, scene: 'sel2', t: 'Drei Unterschriften' }], end: 'sel3' },
  { id: 'gok', ch: 8, by: 'gokhan', n: 'Motor Nummer Null', t: 'Such fünf Motorteile in Stadt und Hafen und bring das empfindliche Steuergerät heil in die Werkstatt.', steps: [
    { k: 'find', icon: 'teil', scene: 'gok1', t: 'Motorteile', pts: [{ x: -240, z: 420 }, { x: 240, z: 540 }, { x: 120, z: 780 }, { x: 893, z: 890 }, { x: 1040, z: 1015 }], say: ['Die Kurbelwelle! Ganz schön schwer, was?', 'Der Zylinderkopf. Den hab ich drei Nächte lang geschliffen.', 'Nockenwelle! Nicht fallen lassen!', 'Der Turbolader. Riech mal. Riecht nach früher.', 'Der letzte Kolben. Ich glaub es nicht. Alle fünf!'] },
    { k: 'deliver', scene: 'gok2', from: [-620, 764], to: [[-420, 600], [60, 600], [565, 600], [672, 806], [565, 830], [420, 600], [-60, 585]], n: ['Westtor', 'Innenstadt', 'Osttor', 'Hafenhalle 7', 'Ringallee', 'Innenstadt Ost', 'Werkstatt Unterstadt'], sec: 125, hits: 3, t: 'Steuergerät: Kurve 9, Hafen, Werkstatt' }], end: 'gok3' },
  { id: 'sli', ch: 9, by: 'selim', n: 'Der verlorene Schlüssel', t: 'Drei Blitzerfotos auf der Küstenautobahn, danach drei Rätsel quer über die Karte.', steps: [
    { k: 'trap', ids: ['t8', 't9', 't10'], scene: 'sli1', t: 'Drei Blitzerfotos' },
    { k: 'riddle', scene: 'sli2', t: 'Drei Rätsel', pts: [{ x: -300, z: 1118, r: 26 }, { road: 'Drachenpass', f: .975, lat: 0, r: 24 }, { x: 1040, z: 960, r: 26 }], q: ['Ich drehe mich den ganzen Tag und komme doch nie an. Such meinen Schlüssel dort, wo ich ins Meer schaue.', 'Ein Tor ohne Tür, rot wie dein Drehzahlmesser. Über mir ist nur noch Himmel.', 'Vier Beine, ein langer Arm, und ich hebe Kisten, die größer sind als dein Auto. Am Wasser stehe ich mit meinen Brüdern.'], say: ['Unter dem Riesenrad klebt ein Zettel: „Nicht schlecht. Jetzt nach oben.“', 'Am Torii hängt der zweite Zettel: „Schöne Aussicht, oder? Jetzt zu den Riesen am Hafen.“', 'Am Kranfuß klebt er: ein alter Schlüssel mit einem Anhänger. „Für Selim. Hat ja nur zehn Jahre gedauert.“'] }], end: 'sli3' },
];
// Einmalige Hinweise beim freien Fahren: [Schlüssel, Bedingung(G), Figur, Text für Tastatur, Text für Touch]
export const HINTS = [
  ['fahr', g => g.t > 4, 'selcuk', 'Fahr dich erst mal warm. WASD oder Pfeile zum Fahren, Leertaste ist die Handbremse.', 'Fahr dich erst mal warm. Links wischen zum Lenken, rechts sind Gas und Handbremse.'],
  ['quer', g => g.sim.speed > 13 && g.t > 16, 'selcuk', 'Jetzt quer: einlenken, kurz Handbremse, dann Gas stehen lassen und gegenlenken.'],
  ['kette', g => g.d.pts > 900, 'selcuk', 'Das ist eine Kette! Wechselst du die Richtung, ohne gerade zu ziehen, steigt der Multiplikator.'],
  ['zone', g => !!g.zone, 'selcuk', 'Gelbe Tore sind Driftzonen. Je mehr Punkte zwischen den Toren, desto mehr Sterne.'],
  ['garage', g => g.prompt?.kind === 'garage', 'gokhan', 'Komm rein, komm rein! An den hellen Säulen kannst du jederzeit in die Werkstatt.'],
  ['event', g => g.prompt?.kind === 'event', 'selcuk', 'An den bunten Säulen starten Events. Vier davon, dann meldet sich der Boss vom Level.'],
  ['wet', g => g.wet > .6 && g.sim.speed > 10, 'gokhan', 'Nasse Straße. Weniger Grip, mehr Spaß. Bessere Reifen helfen trotzdem.'],
  ['tempo', g => g.sim.speed * 3.6 > 190, 'selim', 'Fast zweihundert! Mit einem meiner Autos wärst du schon da, wo du hinwillst.'],
  ['crash', g => g.bumps > 3, 'gokhan', 'Das hab ich bis in die Werkstatt gehört. Kontakt kostet dich die Kette, also Abstand zu den Wänden.'],
  ['bahn', g => g.sim.g?.road?.r.name === 'Küstenautobahn' && g.sim.g.road.d < 13, 'selim', 'Willkommen auf der Küstenautobahn! Dicht hinter anderen Autos zieht dich der Windschatten mit.'],
  ['berg', g => g.sim.y > 60 && g.sim.z < 1400, 'selcuk', 'Drachenpass. Bergab bremst du früher, als du denkst. Und schau in die Kurve, nicht auf die Leitplanke.'],
  ['insel', g => g.t > 100 && g.sim.z < 1300 && g.sim.speed > 5, 'selim', 'Warst du schon auf der Südinsel? Von der Küstenautobahn über die rote Brücke. Vierzehn Kilometer Autobahnring, und in der Mitte Straßen nur zum Driften.'],
  ['ring', g => g.sim.g?.road?.r.name === 'Inselring' && g.sim.speed > 25, 'selim', 'Der Inselring! Fahr knapp an den anderen vorbei. Jede Lücke in Folge zählt mehr, und wer jemanden berührt, verliert die ganze Serie.'],
  ['feuer', g => g.sim.g?.road?.r.isle && g.sim.g.road.r.type === 2, 'selcuk', 'Hier fährt kein Verkehr. Nur du, die Kurven und viel Zeit zum Üben. Genau so habe ich es gelernt.'],
  ['nacht', g => g.lightsOn && g.t > 90, 'selcuk', 'Nachts sieht die Stadt am besten aus. Mit der Kamerataste findest du deinen Blickwinkel.'],
];
// Gelegentliche Funksprüche, ab Level
export const RADIO = [
  [0, 'selim', 'Ich hab dich gerade vorbeifahren sehen. Ein Kunde auch. Er hat gefragt, ob das so soll.'], [0, 'gokhan', 'Hörst du das Pfeifen beim Beschleunigen? Ich auch nicht. Dann fehlt dir ein Turbo.'], [0, 'selcuk', 'Auf der Karte liegen 30 Glücksmünzen herum. Wer alle findet, bekommt was Besonderes.'],
  [1, 'gokhan', 'Wer hat dir das Fahrwerk so eingestellt? Ach, ich. Dann ist gut.'], [1, 'selcuk', 'Beim Gegenlenken schaust du dahin, wo du hinwillst. Der Rest passiert von allein.'], [2, 'selim', 'Leichte Autos, enge Kurven. Schwere Autos, lange Geraden. Den Satz verkaufe ich sonst.'],
  [2, 'selcuk', 'Dicht an der Wand entlang gibt es Wandkuss-Punkte. Dicht. Nicht dran.'], [3, 'gokhan', 'Tarık war hier und wollte wissen, was in deinem Auto steckt. Ich hab gesagt: Herz. Er hat das Teil nicht gefunden.'], [3, 'selim', 'Kleiner Marktbericht: Allrad kommt besser weg, Heckantrieb kommt schöner an.'],
  [4, 'gokhan', 'Selçuk hat heute gepfiffen. Das hat er seit zehn Jahren nicht gemacht.'], [5, 'selim', 'Wenn du jemanden siehst, der auf der Bahn 250 fährt und dabei telefoniert: Das war ich nicht.'], [6, 'selcuk', 'Ich war gestern am Gipfel. Nur kurz. Schöne Wand.'],
  [1, 'gokhan', 'Zehn Cousins, zehn Autos, eine Werkstatt. Rate, wer an Feiertagen arbeitet.'], [2, 'selcuk', 'Drei Brüderpaare gibt es bei uns: Tarık und Kerim, Selim und Samed, und Serdar und mich. Frag nie, wer der Schnellere ist.'], [3, 'tarik', 'Kerim hat mir geschrieben, mein eigener Bruder! „Ok.“ Ich hab es ausgedruckt.'],
  [4, 'selim', 'Ich hab meinen Bruder Samed gefragt, ob er im Autohaus helfen will. Er hat genickt und ist ins Tal gefahren.'], [5, 'kerim', 'Tarık ruft wieder an. Geh du ran.'], [6, 'serdar', 'Das Driften hast du von meinem Bruder. Dann weiß ich ja, welche Fehler du machst.'],
];
