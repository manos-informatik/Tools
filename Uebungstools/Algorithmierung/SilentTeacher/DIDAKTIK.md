# Wie Java – Silent Learning Aufgaben auswählt

## Was die Lernenden sehen

Die ersten Aufgaben fragen nach einem Wert. Am Anfang steht eine kleine Addition. Sobald sie sicher gelingt, erhält ein Summand einen Namen. Es folgen das Lesen, Kombinieren und Verändern von Variablen. Rechenoperationen kehren mit bekannten Variablen wieder. Zwischen Inkrement und Dekrement liegen das Kopieren und Tauschen von Variablenwerten. Auf die Schleifen folgen die Flussdiagramme, danach Funktionen und Arrays. Vertraute Namen, kurze Ausdrücke und kleine Zahlen halten die Aufmerksamkeit bei der neuen Regel.

Bei der Division vergleichen die Lernenden zwei Ausdrücke mit denselben Zahlen. `float x = 7 / 2;` speichert `3.0`, weil bereits die ganzzahlige Division die Nachkommastellen abschneidet. `float y = 7 / 2.0f;` speichert `3.5`. Bei Modulo gehört auch eine Division mit Rest null zu den Pflichtfällen. Die Aufgaben zu [`random()` in Processing](https://processing.org/reference/random_) fragen nach der kleinsten und größten möglichen ganzen Zahl. Zum Beispiel kann `(int) random(1, 7)` die Werte 1 bis 6 liefern. Die Untergrenze ist eingeschlossen, die Obergrenze ausgeschlossen.

Der eingerückte Block enthält Java-Anweisungen oder Methoden. Darunter steht der auszuwertende Ausdruck. Pfeil, Fragezeichen und das abgesetzte Gleichheitszeichen gehören zur Frage. Bei einer falschen Antwort stehen Eingabe, Lösung und Zwischenschritt zusammen. Erst „Weiter“ wechselt die Aufgabe. Die Glühbirne zeigt eine andere gelöste Variante, möglichst mit demselben Fall. Es gibt keine Uhr und kein Ausscheiden.

## Modell und Progression

[Der Katalog](src/catalog.ts) gruppiert 71 Kompetenzen. Jede hat eine stabile ID, eine Liste direkter Voraussetzungen, einen Generator und bei Bedarf Pflichtfälle. In den [Generatoren](src/generators) steht zum Beispiel bei der Summenbildung `for plusEq le`. Im automatischen Ablauf müssen zuerst die for-Schleife, die Kurzschreibweise für Addition und der Vergleich mit eingeschlossener Grenze sicher sein. Die Tests prüfen, dass alle Voraussetzungen in der Lernreihenfolge früher erreichbar sind.

| Bereich | Anzahl | Entwicklung |
| --- | ---: | --- |
| Zahlen & Rechnen | 6 | Addition, Multiplikation, Ganzzahldivision, Vergleich mit float, Modulo und Grenzen von random() |
| Variablen | 13 | int, getrennte Deklaration, zweite Variable, Überschreiben, Kopie, Tausch, Selbstbezug und Kurzformen |
| Datentypen | 7 | float, Cast, String, Verkettung und boolean |
| Vergleiche | 6 | Gleichheit, Ungleichheit und vier Ordnungsvergleiche |
| Logik | 5 | Negation, Und, Oder, Bereich und kombinierte Bedingung |
| Verzweigungen | 4 | if, else, Fallkette, Verschachtelung |
| Schleifen | 9 | while, Schritte, Zähler, for, Rückwärtslauf, Summe, Filter und Verschachtelung |
| Flussdiagramme | 5 | Symbole erkennen, Bedeutung zuordnen und Ausgaben von Sequenzen, Verzweigungen und Schleifen vergleichen |
| Funktionen | 9 | Aufruf, Parameter, Rückgabe, lokale und globale Namen, void und Verkettung |
| Arrays | 7 | Initialisierung, Index, Länge, Änderung, Standardwert, Durchlaufen und Auswählen |

Die beiden Symbolthemen verlangen jeweils fünf Fälle. Dazu zählen Start und Ende als gemeinsames Symbol, die Anweisung, die Entscheidung, die Ein- und Ausgabe sowie der Ablaufpfeil. Bei einer Verzweigung führen die dargestellten Zweige wieder zusammen. Bei einer Schleife führt ein Ablaufpfeil zurück zur Schleifenbedingung. Bei den drei Vergleichsthemen zählt die Ausgabefolge für die konkreten Startwerte. Daraus lässt sich keine Gleichheit für beliebige Eingaben ableiten. Die Ja/Nein-Fragen haben dieselben Aufstiegskriterien wie Wahrheitswerte.

## Wenn Lernende selbst ein Thema wählen

Über „Fortschritt“ können Lernende direkt zu jeder Kompetenz springen. Beim Sprung nach vorn werden alle davor liegenden, noch nicht sicheren Kompetenzen der Kursreihenfolge als übersprungen vermerkt. „Thema überspringen“ wählt das nächste offene Thema in dieser Reihenfolge. Die Zähler und Nachweise bleiben beim Wechsel unverändert. Im gewählten Thema zählen Antworten wie im regulären Kurs. Bereits sichere Kompetenzen werden als Wiederholung geöffnet.

Eine übersprungene Kompetenz blockiert keine nachfolgende Aufgabe und wird bei der Auswahl von Grundlagen ausgelassen. Sie bleibt im Lernstand offen. Ein Klick auf eine ihrer Zeilen nimmt diese Kompetenz wieder auf. „Übersprungene nachholen“ entfernt alle Markierungen und führt zur ersten offenen Kompetenz. Solange nur noch übersprungene Themen offen sind, bietet die automatische Auswahl weiter Wiederholungen an.

Beim manuellen Wechsel merkt sich die Anwendung je Kompetenz die bisherige ungeprüfte Aufgabe und die Eingabe. Kurze, eingeschobene Grundlagen werden nicht zwischengespeichert. Speicherdateien enthalten die pausierten Aufgaben und die übersprungenen Kompetenzen. Bei älteren Dateien startet beides leer.

## Was eine Antwort verändert

1. [Die Prüfung](src/check.ts) akzeptiert eine Zahl mit Punkt oder Komma, exakten Text mit oder ohne äußere doppelte Anführungszeichen oder einen der beiden Wahrheitswerte. Leere und formal ungültige Antworten zählen nicht. Eine geprüfte Aufgabe kann nur einmal gewertet werden.
2. Pro Kompetenz werden Treffer, Fehler, aktuelle Treffer- und Fehlerserie, letzte Bearbeitung, Fälligkeit, Intervall und Fehlerkategorien gespeichert. Die letzten fünf unterschiedlichen Aufgaben und höchstens zehn unterschiedliche richtig gelöste Aufgaben bleiben für die Auswahl verfügbar. Eine Aufgabe wird durch Methoden, Anweisungen und Abfrage identifiziert. Ein wiederholter Treffer ersetzt den alten Eintrag.
3. Bei einem Fehler endet die Trefferfolge. Manche Generatoren liefern zusätzlich typische falsche Ergebnisse. Entspricht die Antwort etwa dem alten Variablenwert, erfasst die Anwendung „Startwert“. Sonst unterscheidet sie bei Zahlen eine Abweichung um eins und übrige Fehler. Diese Zuordnung ist eine Arbeitshypothese. Bei mehreren passenden Mustern zählt das erste.
4. Eine richtige Antwort beendet die Fehlerfolge. Die Musterhäufigkeiten bleiben erhalten. Die nächste Auswahl erfolgt erst nach der Rückmeldung.

## Wann gilt eine Kompetenz als sicher?

Im normalen Einstieg müssen **alle** Bedingungen gleichzeitig erfüllt sein.

- Mindestens zwei unterschiedliche Aufgaben wurden richtig beantwortet, darunter mindestens eine auf mittlerer oder höherer Stufe.
- Mindestens zwei Antworten derselben Kompetenz waren zuletzt in Folge richtig. Eingeschobene Grundlagen werden separat gezählt.
- Mindestens zwei unterschiedliche Ergebniswerte kommen in den gespeicherten Treffern vor.
- Bei Wahrheitswerten sind mindestens vier Treffer in Folge erforderlich. Beide Wahrheitswerte müssen vorkommen.
- Alle definierten Pflichtfälle müssen richtig gelöst worden sein. Das umfasst bei den vier Ordnungsvergleichen kleiner, gleich und größer, bei Und und Oder die vier Kombinationen, bei Verzweigungen die möglichen Wege, beim Cast beide Vorzeichen, bei gemischten Summen Text und Zahl am Anfang und beim neuen Array gesetzte und voreingestellte Elemente.

Über „Lernmodus → Lernkriterien“ lassen sich die Anzahl verschiedener Treffer von 2 bis 7, die Trefferfolge von 2 bis 6 und der früheste Abstand für Wiederholungen von 3 bis 20 Aufgaben ändern. Die effektive Mindestzahl unterschiedlicher Beispiele ist das Maximum aus Sollzahl, Serienlänge und Zahl der Pflichtfälle. Die Balken zeigen gesammelte unterschiedliche Treffer. Für den Aufstieg gelten zusätzlich die anderen Bedingungen. Änderungen werden bei den folgenden Wertungen wirksam. Vorher gesicherte Kompetenzen bleiben erhalten.

## Auswahl der nächsten Aufgabe

[Die Lernsteuerung](src/learning.ts) verwendet folgende Priorität.

1. **Rückkehr.** Nach einer einzelnen eingeschobenen Grundlage folgt immer wieder das Ziel. Auch ein Fehler in der Grundlage löst keine weitere Kette von Rücksprüngen aus. Die Grundlage wird dann zur Wiederholung vorgemerkt.
2. **Fehler.** Beim ersten Fehler kommt dasselbe Konzept auf derselben Stufe mit anderen Werten. Nach zwei Fehlern sinkt die Stufe auf leicht. Bei zweimal demselben erkennbaren Fehlermuster und nach jedem dritten Fehler folgt, soweit vorhanden, eine leichte Aufgabe aus den Voraussetzungen. Das Beispiel wird ab dem zweiten Fehler hervorgehoben.
3. **Grundlage auswählen.** Sofern sie direkte Voraussetzung ist, passt beispielsweise zu einem Indexfehler der Indexzugriff und zur Verwechslung von Rest und Quotient die ganzzahlige Division. Sonst hat die schwächste direkte Voraussetzung Vorrang. Dafür zählt der höchste Wert von `Fehler / (Fehler + Treffer + 1) − min(Trefferserie, 5) / 10`. Bei Gleichstand wird die am längsten nicht bearbeitete gewählt.
4. **Weiter festigen.** Fehlt noch ein Nachweis, bleibt die Kompetenz aktiv. Die erste Aufgabe ist leicht, nach einem Treffer folgt die mittlere Stufe. Ab zwei Treffern in Folge und mindestens dreimal so vielen richtigen wie falschen Antworten wird die höhere Stufe genutzt. Je nach Konzept ändern sich Wertebereiche, Anzahl von Schritten, Anzahl verwendeter Namen oder Kombinationen. Bei einfachen Konzepten bleiben die drei Stufen bewusst ähnlich.
5. **Wiederholen oder aufsteigen.** Erst nach Sicherung wird eine fällige Wiederholung eingeschoben oder die erste offene, nicht ausgelassene Kompetenz aus der Lernreihenfolge mit sicheren oder manuell übersprungenen Voraussetzungen gewählt. Es gibt keine zufällige Freischaltung. Sind alle Kompetenzen sicher, bleibt freies Weiterlernen über fällige oder am längsten nicht gesehene Kompetenzen möglich.

Der Generator bevorzugt noch fehlende Pflichtfälle. Sind alle Pflichtfälle abgedeckt, sucht er bereits nach dem ersten Treffer nach einem anderen Ergebnis. Er versucht bis zu 256 Startwerte und meidet die letzten Aufgaben und bisherigen Nachweise. Bei kleinen Aufgabenräumen darf ein älteres Beispiel zurückkehren. Die direkte Vorgängeraufgabe desselben Konzepts ist ausgeschlossen. Ein Anfangswert von 32 Bit, Kompetenz und Stufe reproduzieren das aktuelle Beispiel nach dem Laden.

## Wiederholung und Pausen

Bei der ersten Sicherung beträgt das Intervall einen Tag oder zwölf weitere Antworten. Wer mindestens drei Treffer in Folge, mindestens viermal so viele Treffer wie Fehler und einen Treffer auf hoher Stufe hat, startet bei zwei Tagen oder 24 Antworten. Das jeweils frühere Ereignis löst die Fälligkeit aus. Erfolgreicher Abruf verdoppelt das Intervall auf höchstens 32 Tage oder 384 Antworten.

Während noch neue Konzepte offen sind, liegen standardmäßig mindestens sechs Antworten außerhalb des Wiederholungsmodus zwischen Wiederholungsblöcken. An der nächsten Kompetenzgrenze wird die fällige Aufgabe mit dem frühesten Kalendertermin gewählt, danach entscheidet der Aufgabenzähler. Nach mehr als sieben Tagen seit der letzten Bearbeitung startet dieser Abruf leicht, sonst auf mittlerer Stufe. Eine angefangene Aufgabe bleibt auch nach einer Pause erhalten.

Bei einer falschen regulären Wiederholung wird die Kompetenz wieder offen, die bisherigen Einzelnachweise werden geleert und das Intervall auf eins gesetzt. Zur erneuten Sicherung genügen grundsätzlich zwei verschiedene Treffer. Die höheren Schwellen für Serien und Pflichtfälle, verschiedene Ergebnisse und mindestens mittlere Schwierigkeit gelten weiter. Ein Erfolg beim kurzen Grundlagenabstecher verschiebt keinen bereits fälligen regulären Abruf.

## Grenzen und Überprüfung

Freies Üben rotiert in Katalogreihenfolge durch die ausgewählten Kompetenzen und lässt die Kompetenzstatistik und die aktuelle reguläre Aufgabe unverändert. Im Lernmodus kannst du die Lösung anzeigen und neue Aufgaben anfordern. Die Übersicht und die exportierten Daten sind für das Lernen gedacht. Sie sind lokal veränderbar und eignen sich nicht als manipulationssicherer Leistungsnachweis.

Das freiwillige Haustier hat keinen Einfluss auf Aufgabenwahl oder Aufstieg im Kurs. Jeder Treffer bringt je nach Aufgabenstufe 1, 2 oder 3 Münzen, auch nach Fehlern. Für eine erstmals gesicherte Kompetenz kommen 5 Münzen hinzu. Ein späterer Fehler bei einer Wiederholung löscht das Wiederholungsintervall nicht. Daran erkennt die Anwendung, dass der Bonus bereits vergeben wurde. Im freien Üben gibt es nach jeweils fünf richtigen Antworten weitere 2 Münzen. Der Zähler bleibt bei Fehlern und Unterbrechungen erhalten. Wer im freien Üben auf der leichten Stufe bei null anfängt und alle Münzen spart, kann nach 22 Treffern eine Regenbogenfrucht oder nach 72 Treffern Sternenfutter kaufen.

**Zauberfutter.** Die fünf Sorten haben fest zugeordnete Wirkungen. Jede Portion verwandelt das Tier für fünf Minuten und verändert die Landschaft hinter den Aufgaben. Wer in dieser Zeit mehr Aufgaben löst, kann den Effekt genauso lange sehen. Die Anzeige wechselt nur einmal pro Minute. Die Bewegungen bleiben im Hintergrund und entfallen bei reduzierter Bewegung. Die gewählte Einrichtung bleibt erhalten.

**Lernhilfe.** Nach einer falschen Antwort erstellt die Seite einen Textprompt mit Thema, Aufgabe und eigenem Versuch. Der Megaprompt in fobizz legt fest, dass die Lernhilfe höchstens einen kurzen Hinweis gibt, eine Frage zum nächsten Schritt stellt und die Lösung offenlässt. Die Lernenden entscheiden selbst, ob und wo sie den Text einfügen.

**Erfahrung.** Jedes erstmals gesicherte Thema bringt dem Haustier 10 XP. Beim Füttern kommen je nach Sorte 3 bis 10 XP hinzu. Diese Punkte bleiben nach dem Ende der Verwandlung erhalten. Die fünf Aufstiege vom Baby bis zur legendären Form sind bei 50, 150, 300, 500 und 700 XP möglich. So können Lernende alle Stufen allein durch den Kurs erreichen. Füttern beschleunigt das Wachstum des Haustiers.

**Erfolge sichtbar machen.** Jeder der zehn Themenbereiche hat ein festes Abzeichen. Es wird automatisch vergeben, sobald alle Kompetenzen dieses Bereichs mindestens einmal sicher waren. Die Reihenfolge spielt keine Rolle. Übersprungene Themen müssen nachgeholt werden. Auch ohne Haustier können Lernende unter „Fortschritt → Erfolge“ den Stand jedes Abschnitts sehen und selbst auswählen, welche Abzeichen sie ausstellen. Freies Üben und das Testguthaben verändern diese Ziele nicht.

**Wiederholen.** Im Lernfortschritt zählt der aktuelle Stand. Bei den Abzeichen zählt, was schon einmal erreicht wurde. Ein späterer Fehler lässt die Kompetenz wieder offen, das Abzeichen bleibt erhalten. Für die erneute Sicherung gibt es ein goldenes Herz.

**Lernziele.** Zwei besondere Kleidungsstücke und zwölf Tricks richten sich nach den Kompetenzen, die mindestens einmal sicher waren. Dafür zählt ein positives Wiederholungsintervall. So kann eine Kompetenz wieder zum Üben offen sein und der zugehörige Trick bleibt erhalten. Freies Üben, Überspringen, Zauberfutter und das Testguthaben schalten keine Kompetenzen frei. Die Themen spiegeln sich in den Bewegungen wider. Bei Schleifen wiederholt das Tier einen Sprung dreimal, bei Arrays sammelt es Sterne der Reihe nach ein.

**Ruhe beim Arbeiten.** Große Spielszenen und gezielt abrufbare Tricks bleiben im Haustierfenster. Während der Aufgaben erscheinen kurze, lautlose Reaktionen. Sie verändern weder die Eingabe noch die Schlafenszeit. Das Tier lässt sich ausblenden und braucht auch nach einer längeren Pause keine Versorgung. Die Anwendung berücksichtigt die Systemeinstellung für reduzierte Bewegung.

[Automatisierte Verläufe](tests/course.test.ts) prüfen durchgehend richtige und gelegentlich falsche Antworten, eine anhaltende Verwechslung, Raten und die Rückkehr nach 40 Tagen. Die Schwellen sind begründete Entwurfsentscheidungen. Die Wirksamkeit im Unterricht muss sich im Einsatz zeigen.
