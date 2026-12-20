# Wie Java – Silent Learning Aufgaben auswählt

## Was die Lernenden sehen

Der Einstieg „Anfänger“ beginnt mit einer Java-Anweisung wie `int punkte = 3;`. Darauf folgen Ausdrücke mit Variablen. „Fortgeschritten“ beginnt mit mehreren Variablen in einem gemeinsamen Programm. „Profi“ setzt bei Verzweigungen und Schleifen an. Die Einstiegswahl lässt bisherige Nachweise erhalten. Sie stellt eine Ausgangsschwierigkeit ein und gewährt für sich allein keine Freischaltungen.

Bei der Division vergleichen die Lernenden zwei Ausdrücke mit denselben Zahlen. `float x = 7 / 2;` speichert `3.0`, weil bereits die ganzzahlige Division die Nachkommastellen abschneidet. `float y = 7 / 2.0f;` speichert `3.5`. Bei Modulo gehört auch eine Division mit Rest null zu den Pflichtfällen. Die Aufgaben zu [`random()` in Processing](https://processing.org/reference/random_) fragen nach der kleinsten und größten möglichen ganzen Zahl. Zum Beispiel kann `(int) random(1, 7)` die Werte 1 bis 6 liefern. Die Untergrenze ist eingeschlossen, die Obergrenze ausgeschlossen.

Der eingerückte Block enthält Java-Anweisungen oder Methoden. Darunter steht der auszuwertende Ausdruck. Pfeil, Fragezeichen und das abgesetzte Gleichheitszeichen gehören zur Frage. Bei einer falschen Antwort stehen Eingabe, Lösung und Zwischenschritt zusammen. Erst „Weiter“ wechselt die Aufgabe. Die Glühbirne zeigt eine andere gelöste Variante, möglichst mit demselben Fall. Es gibt keine Uhr und kein Ausscheiden.

## Modell und Progression

[Der Katalog](src/catalog.ts) gruppiert 70 Kompetenzen. Jede hat eine stabile ID, eine Liste direkter Voraussetzungen, einen Generator und bei Bedarf Pflichtfälle. In den [Generatoren](src/generators) steht zum Beispiel bei der Summenbildung `for plusEq le`. Auf dem regulären Anfängerweg müssen zuerst die for-Schleife, die Kurzschreibweise für Addition und der Vergleich mit eingeschlossener Grenze sicher sein. Die Tests prüfen, dass alle Voraussetzungen in der Lernreihenfolge früher erreichbar sind.

| Bereich | Anzahl | Entwicklung |
| --- | ---: | --- |
| Zahlen & Rechnen | 5 | Multiplikation, Ganzzahldivision, Vergleich mit float, Modulo und Grenzen von random() |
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

„Zufall“ mischt alle Themen des Kurses. Jedes Thema kommt pro Durchgang einmal vor. Die gespeicherte Reihenfolge der verbleibenden Themen gilt auch nach dem Laden. An der Grenze zwischen zwei Durchgängen wechselt das Thema ebenfalls. Auch nach einem Fehler folgt das nächste Thema. Die gewählte Stufe bleibt fest. Die üblichen Nachweise für sichere Kompetenzen gelten weiterhin, einschließlich eines Treffers auf mindestens mittlerer Stufe. Wer ausschließlich auf „Anfänger“ übt, kann deshalb allein mit diesen Aufgaben keine neue Kompetenz sichern.

„Themen wählen“ begrenzt den Kurs auf ganze Bereiche oder einzelne Kompetenzen. Zunächst werden offene Themen geübt. Nach ihrer Sicherung folgen Wiederholungen, bevorzugt fällige und länger zurückliegende Themen. Die Auswahl bleibt aktiv, bis die Lernenden „Ganzer Kurs“ wählen oder über den Fortschritt aus der Auswahl herausspringen. Ein übersprungenes Thema innerhalb der Auswahl lässt die übrigen Kursbereiche unverändert. Bei Fehlermustern kann auch eine kurze Grundlage außerhalb der Auswahl vorkommen.

Über „Fortschritt“ können Lernende direkt zu jeder Kompetenz springen. Beim Sprung nach vorn werden alle davor liegenden, noch nicht sicheren Kompetenzen der Kursreihenfolge als übersprungen vermerkt. „Thema überspringen“ wählt das nächste offene Thema in dieser Reihenfolge. Die Zähler und Nachweise bleiben beim Wechsel unverändert. Im gewählten Thema zählen Antworten wie im regulären Kurs. Bereits sichere Kompetenzen werden als Wiederholung geöffnet.

Eine übersprungene Kompetenz blockiert keine nachfolgende Aufgabe und wird bei der Auswahl von Grundlagen ausgelassen. Sie bleibt im Lernstand offen. Ein Klick auf eine ihrer Zeilen nimmt diese Kompetenz wieder auf. „Übersprungene nachholen“ entfernt alle Markierungen und führt zur ersten offenen Kompetenz. Solange nur noch übersprungene Themen offen sind, bietet die automatische Auswahl weiter Wiederholungen an.

Beim manuellen Wechsel merkt sich die Anwendung je Kompetenz die bisherige ungeprüfte Aufgabe und die Eingabe. Kurze, eingeschobene Grundlagen werden nicht zwischengespeichert. Speicherdateien enthalten die pausierten Aufgaben und die übersprungenen Kompetenzen. Bei älteren Dateien startet beides leer.

## Was eine Antwort verändert

1. [Die Prüfung](src/check.ts) akzeptiert eine Zahl mit Punkt oder Komma, exakten Text mit oder ohne äußere doppelte Anführungszeichen oder einen der beiden Wahrheitswerte. Klick und Touch auf eine Antwort lösen die Prüfung unmittelbar aus. Mit der Tastatur wird erst bei Enter oder Leertaste gewertet. Leere und formal ungültige Antworten zählen nicht. Eine geprüfte Aufgabe kann nur einmal gewertet werden.
2. Pro Kompetenz werden Treffer, Fehler, aktuelle Treffer- und Fehlerserie, letzte Bearbeitung, Fälligkeit, Intervall und Fehlerkategorien gespeichert. Die letzten fünf unterschiedlichen Aufgaben und höchstens zehn unterschiedliche richtig gelöste Aufgaben bleiben für die Auswahl verfügbar. Eine Aufgabe wird durch Methoden, Anweisungen und Abfrage identifiziert. Ein wiederholter Treffer ersetzt den alten Eintrag.
3. Bei einem Fehler endet die Trefferfolge. Manche Generatoren liefern zusätzlich typische falsche Ergebnisse. Entspricht die Antwort etwa dem alten Variablenwert, erfasst die Anwendung „Startwert“. Sonst unterscheidet sie bei Zahlen eine Abweichung um eins und übrige Fehler. Diese Zuordnung ist eine Arbeitshypothese. Bei mehreren passenden Mustern zählt das erste.
4. Eine richtige Antwort beendet die Fehlerfolge. Die Musterhäufigkeiten bleiben erhalten. Die nächste Auswahl erfolgt erst nach der Rückmeldung.

## Wann gilt eine Kompetenz als sicher?

Für eine einzeln geprüfte Kompetenz müssen **alle** Bedingungen gleichzeitig erfüllt sein.

- Mindestens zwei unterschiedliche Aufgaben wurden richtig beantwortet, darunter mindestens eine auf mittlerer oder höherer Stufe.
- Mindestens zwei Antworten derselben Kompetenz waren zuletzt in Folge richtig. Eingeschobene Grundlagen werden separat gezählt.
- Mindestens zwei unterschiedliche Ergebniswerte kommen in den gespeicherten Treffern vor.
- Bei Wahrheitswerten und Ja/Nein müssen beide Ergebnisse vorkommen. Für einfache Aufgaben reichen standardmäßig zwei richtige Antworten hintereinander. Bei Wahrheitswerten und Negation wechselt auch die Form der Aufgabe, etwa zwischen einer negierten Zuweisung und der negierten Abfrage einer Variablen.
- Alle definierten Pflichtfälle müssen richtig gelöst worden sein. Das umfasst bei den vier Ordnungsvergleichen kleiner, gleich und größer, bei Und und Oder die vier Kombinationen, bei Verzweigungen die möglichen Wege, beim Cast beide Vorzeichen, bei gemischten Summen Text und Zahl am Anfang und beim neuen Array gesetzte und voreingestellte Elemente.

Über „Lernmodus → Lernkriterien“ lassen sich die Anzahl verschiedener Treffer von 2 bis 7, die Trefferfolge von 2 bis 6 und der früheste Abstand für Wiederholungen von 3 bis 20 Aufgaben ändern. Die effektive Mindestzahl unterschiedlicher Beispiele ist das Maximum aus Sollzahl, Serienlänge und Zahl der Pflichtfälle. Die Balken zeigen gesammelte unterschiedliche Treffer. Für den Aufstieg gelten zusätzlich die anderen Bedingungen. Änderungen werden bei den folgenden Wertungen wirksam. Vorher gesicherte Kompetenzen bleiben erhalten.

**Kombiaufgaben** verbinden mehrere Rechenschritte. Die erste Variante umfasst unter anderem das Initialisieren, Zuweisen und Überschreiben von Variablen. Die zweite verwendet eine Kopie, `++`, Multiplikation und `+=`. Wenn die geforderten unterschiedlichen Nachweise aus solchen Aufgaben stammen, können die enthaltenen Grundlagen gemeinsam gesichert werden. Frühere Fehler, ausgelassene Themen oder pausierte Aufgaben schließen diese Gutschrift für die jeweilige Grundlage aus. „Im Mix gelöst“ kennzeichnet den Nachweis, bis die einzelne Wiederholung gelingt. Bei einer falschen Wiederholung wird die Kompetenz wieder offen. Die Anzahl abgegebener Antworten bleibt unverändert.

## Auswahl der nächsten Aufgabe

[Die Lernsteuerung](src/learning.ts) verwendet folgende Priorität.

1. **Rückkehr.** Nach einer einzelnen eingeschobenen Grundlage folgt immer wieder das Ziel. Auch ein Fehler in der Grundlage löst keine weitere Kette von Rücksprüngen aus. Die Grundlage wird dann zur Wiederholung vorgemerkt.
2. **Fehler.** Beim ersten Fehler sinkt die Schwierigkeit nach Möglichkeit um eine Stufe. Nach zwei Fehlern folgt eine leichte Aufgabe. Kombiaufgaben werden wieder in Einzelschritte zerlegt. Bei zweimal demselben erkennbaren Fehlermuster und nach jedem dritten Fehler folgt, soweit vorhanden, eine leichte Aufgabe aus den Voraussetzungen. Das Beispiel wird ab dem zweiten Fehler hervorgehoben.
3. **Grundlage auswählen.** Sofern sie direkte Voraussetzung ist, passt beispielsweise zu einem Indexfehler der Indexzugriff und zur Verwechslung von Rest und Quotient die ganzzahlige Division. Sonst hat die schwächste direkte Voraussetzung Vorrang. Dafür zählt der höchste Wert von `Fehler / (Fehler + Treffer + 1) − min(Trefferserie, 5) / 10`. Bei Gleichstand wird die am längsten nicht bearbeitete gewählt.
4. **Weiter festigen.** Fehlt noch ein Nachweis, bleibt die Kompetenz aktiv. Die gewählte Einstiegsstufe und der bisherige Verlauf bestimmen die Schwierigkeit. Ein Treffer im Thema oder drei richtige Antworten in Folge führen mindestens zur mittleren Stufe. Nach zwei Treffern im Thema oder zehn richtigen Antworten in Folge ist die hohe Stufe erreicht. Je nach Konzept ändern sich Wertebereiche, Anzahl von Schritten, verwendete Namen oder Kombinationen.
5. **Wiederholen oder aufsteigen.** Nach der Sicherung haben fällige Wiederholungen mit genügend Abstand Vorrang. Danach gelten die gewählten Schwerpunkte. Im ganzen Kurs bevorzugt der Anfängerweg nach vier Treffern in Folge anspruchsvollere, bereits erreichbare Themen. Die beiden höheren Einstiege können direkt zu schwierigeren Themen springen. Offene Grundlagen bleiben nachholbar.

Der Generator bevorzugt noch fehlende Pflichtfälle. Sind alle Pflichtfälle abgedeckt, sucht er bereits nach dem ersten Treffer nach einem anderen Ergebnis. Er versucht bis zu 256 Startwerte und meidet die letzten Aufgaben und bisherigen Nachweise. Bei kleinen Aufgabenräumen darf ein älteres Beispiel zurückkehren. Die direkte Vorgängeraufgabe desselben Konzepts ist ausgeschlossen. Ein Anfangswert von 32 Bit, Kompetenz und Stufe reproduzieren das aktuelle Beispiel nach dem Laden.

## Wiederholung und Pausen

Bei der ersten Sicherung beträgt das Intervall einen Tag oder zwölf weitere Antworten. Wer mindestens drei Treffer in Folge, mindestens viermal so viele Treffer wie Fehler und einen Treffer auf hoher Stufe hat, startet bei zwei Tagen oder 24 Antworten. Das jeweils frühere Ereignis löst die Fälligkeit aus. Erfolgreicher Abruf verdoppelt das Intervall auf höchstens 32 Tage oder 384 Antworten.

Während noch neue Konzepte offen sind, liegen standardmäßig mindestens sechs Antworten außerhalb des Wiederholungsmodus zwischen Wiederholungsblöcken. An der nächsten Kompetenzgrenze wird die fällige Aufgabe mit dem frühesten Kalendertermin gewählt, danach entscheidet der Aufgabenzähler. Nach mehr als sieben Tagen seit der letzten Bearbeitung startet dieser Abruf leicht, sonst auf mittlerer Stufe. Eine angefangene Aufgabe bleibt auch nach einer Pause erhalten.

Bei einer falschen regulären Wiederholung wird die Kompetenz wieder offen, die bisherigen Einzelnachweise werden geleert und das Intervall auf eins gesetzt. Zur erneuten Sicherung genügen grundsätzlich zwei verschiedene Treffer. Die höheren Schwellen für Serien und Pflichtfälle, verschiedene Ergebnisse und mindestens mittlere Schwierigkeit gelten weiter. Ein Erfolg beim kurzen Grundlagenabstecher verschiebt keinen bereits fälligen regulären Abruf.

## Grenzen und Überprüfung

Freies Üben rotiert in Katalogreihenfolge durch die ausgewählten Kompetenzen und lässt die Kompetenzstatistik und die aktuelle reguläre Aufgabe unverändert. Je drei Treffer in Folge erhöhen die Stufe, Fehler erleichtern das jeweilige Thema. Im Lernmodus kannst du die Lösung anzeigen und neue Aufgaben anfordern. Die Übersicht und die exportierten Daten sind für das Lernen gedacht. Sie sind lokal veränderbar und eignen sich nicht als manipulationssicherer Leistungsnachweis.

**Münzen.** Die erste richtige Antwort merkt je nach Stufe 1, 2 oder 3 Münzen vor. Die nächste richtige Antwort mit einem anderen Ergebnis zahlt beide Beträge aus. Maßgeblich ist der Lösungswert, sodass etwa `7` und `07` gleich zählen. Dieselbe Antwort auf weitere Aufgaben erhöht die Vormerkung und die Serie nicht. Bei einem Fehler endet die Serie und die Vormerkung bleibt bestehen. Für fünf Treffer gibt es 5 zusätzliche Münzen, für zehn weitere 10. Dann beginnt die Serie neu. Kurs und freies Üben teilen sich diese Werte. Das erste Sichern des unmittelbar geprüften Kursthemas bringt 10 zusätzliche Münzen. Weitere im Mix gesicherte Grundlagen zählen für den Lernfortschritt und die Erfahrungspunkte des Tiers. Die aktuelle Musterlösung beendet die Serie und nimmt die Aufgabe aus der Wertung. Das separate gelöste Beispiel bleibt ohne Abzug verfügbar.

**Zauberfutter.** Die fünf Sorten haben fest zugeordnete Wirkungen. Jede Portion verwandelt das Tier für fünf Minuten und verändert die Landschaft hinter den Aufgaben. Wer in dieser Zeit mehr Aufgaben löst, kann den Effekt genauso lange sehen. Die Anzeige wechselt nur einmal pro Minute. Die Bewegungen bleiben im Hintergrund und entfallen bei reduzierter Bewegung. Die gewählte Einrichtung bleibt erhalten.

**Lernhilfe.** Nach einer falschen Antwort erstellt die Seite einen Textprompt mit Thema, Aufgabe und eigenem Versuch. Der Megaprompt in fobizz legt fest, dass die Lernhilfe höchstens einen kurzen Hinweis gibt, eine Frage zum nächsten Schritt stellt und die Lösung offenlässt. Die Lernenden entscheiden selbst, ob und wo sie den Text einfügen.

**Erfahrung.** Jedes erstmals gesicherte Thema bringt dem Haustier 10 XP. Beim Füttern kommen je nach Sorte 3 bis 10 XP hinzu. Diese Punkte bleiben nach dem Ende der Verwandlung erhalten. Die fünf Aufstiege vom Baby bis zur legendären Form sind bei 50, 150, 300, 500 und 700 XP möglich. So können Lernende alle Stufen allein durch den Kurs erreichen. Füttern beschleunigt das Wachstum des Haustiers.

**Erfolge sichtbar machen.** Jeder der zehn Themenbereiche hat ein festes Abzeichen. Es wird automatisch vergeben, sobald alle Kompetenzen dieses Bereichs mindestens einmal sicher waren. Die Reihenfolge spielt keine Rolle. Übersprungene Themen müssen nachgeholt werden. Alle verdienten Abzeichen erscheinen auf der Hauptseite, auch ohne Haustier. Ein Klick öffnet den Stand jedes Abschnitts. Lernende können einzelne Abzeichen hervorheben und im Zuhause ausstellen. Beim freien Üben bleibt der Stand der Abzeichen erhalten.

**Wiederholen.** Im Lernfortschritt zählt der aktuelle Stand. Bei den Abzeichen zählt, was schon einmal erreicht wurde. Ein späterer Fehler lässt die Kompetenz wieder offen, das Abzeichen bleibt erhalten. Für die erneute Sicherung gibt es ein goldenes Herz.

**Lernziele.** Zwei besondere Kleidungsstücke und zwölf Tricks richten sich nach den Kompetenzen, die mindestens einmal sicher waren. Dafür zählt ein positives Wiederholungsintervall. So kann eine Kompetenz wieder zum Üben offen sein und der zugehörige Trick bleibt erhalten. Freies Üben, Überspringen und Zauberfutter schalten keine Kompetenzen frei. Die Themen spiegeln sich in den Bewegungen wider. Bei Schleifen wiederholt das Tier einen Sprung dreimal, bei Arrays sammelt es Sterne der Reihe nach ein.

**Eigene Gestaltung.** Körper- und Augenfarben stehen von Anfang an zur Wahl. Mit gesicherten Themen kommen Muster, zwei unterschiedliche Augenfarben und weitere Farbpaletten hinzu. Das Aussehen bleibt für jede Tierart erhalten.

**Entdeckungen.** 16 feste Kombinationen aus Haustier, Gegenstand oder Landschaft schalten nach drei richtigen Antworten jeweils eine kleine Szene frei. Das Entdeckerbuch gibt Hinweise und zeigt den Fortschritt. Fehler kosten keine Treffer. Die Szenen starten erst beim Antippen im Buch. Es gibt weder Zufallsgewinne noch einen Zeitdruck.

**Lernstände.** Die App überprüft Dateien auf Beschädigungen und begrenzt unplausible Altguthaben. Rechnerisch mögliche Einnahmen sind kein Nachweis dafür, wer Aufgaben gelöst hat. Münzen und Entdeckungen dienen der Motivation und eignen sich nicht zur Leistungsbewertung.

**Ruhe beim Arbeiten.** Aufgaben lösen nur kurze, lautlose Reaktionen aus und wecken das Tier nicht. Wer auf der Spielwiese einen Gegenstand antippt oder den Ball wirft, startet eine kurze Spielszene. Sie bringt keine Münzen oder Erfahrungspunkte. Auch ein verbrannter Marshmallow kostet nichts. Das Tier kehrt von selbst zum Schlafplatz zurück. Es lässt sich ausblenden und braucht auch nach einer längeren Pause keine Versorgung. Die Anwendung berücksichtigt die Systemeinstellung für reduzierte Bewegung. Über **Hintergrundanimationen ausschalten** lassen sich die Landschaft und das Lagerfeuer auch unabhängig davon beruhigen.

[Automatisierte Verläufe](tests/course.test.ts) prüfen durchgehend richtige und gelegentlich falsche Antworten, eine anhaltende Verwechslung, Raten und die Rückkehr nach 40 Tagen. Die Schwellen sind begründete Entwurfsentscheidungen. Die Wirksamkeit im Unterricht muss sich im Einsatz zeigen.
