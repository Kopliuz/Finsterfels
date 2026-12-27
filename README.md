# Finsterfels · Rissfeuer

Verteidige ein Dorf gegen Horden aus dem Riss. Baue einen strohgedeckten Weiler zur Zitadelle aus, führe zwei Truppengattungen ins Feld und rufe Arthur und Merlin an deine Seite. Nach jeder fünften Welle führt der Weg durch das zerbrochene Tor in die nächste Siedlung.

## Spielen

Lade das [Spiel als ZIP](https://github.com/Kopliuz/Finsterfels/archive/refs/heads/main.zip) herunter und entpacke es vollständig. Öffne **index.html** in einem aktuellen Edge oder Chrome mit WebGL 2. Der Ordner **riss** muss neben der HTML-Datei liegen. Die Offline-Fassung braucht weder einen Server noch eine Installation.

Für den Einstieg lohnt sich eine Gatling auf dem Ostturm. Lege in der Kaserne die Jägerin auf einen der beiden Plätze und rufe sie mit der zugewiesenen Taste. Mit **G** übernimmt die Heldin das Schießen auf nahe Gegner. Das Portal liegt rechts hinter dem ersten Bildschirm.

## Bedienung

| Aktion | Taste |
| --- | --- |
| Laufen und springen | A / D und W oder Leertaste, zweimal für Doppelsprung |
| Ducken, Plattform verlassen | S oder Strg, S + W |
| Ausweichrolle | Umschalt oder im Kampf E |
| Gebäude betreten | Im Dorf E oder auf das Gebäude klicken |
| Dorf, Westturm, Schmiede, Kaserne, Ostturm, Heldenrat | Im Dorf 1 bis 6 |
| Landkarte, Welle beginnen | K, Eingabe |
| Truppe rufen | T und V |
| Front halten oder weitermarschieren | H |
| Zielen und feuern | Maus und linke Maustaste |
| Waffen wechseln, nachladen | 1 bis 3 oder Mausrad, R |
| Automatik wechseln, vorübergehend automatisch feuern | G, F halten |
| Sternennova bei voller Ladung | Q |
| Baupause, Pause, Ton | B, Esc, M |

## Vom Weiler zur Zitadelle

Jedes Dorf startet auf Stufe 1. Im linken Hauptgebäude kannst du befestigen, reparieren und heilen. Ab Stufe 5 gibt es einen Burgfried. Jede Ausbaustufe bringt 95 zusätzliche Lebenspunkte und stärkt deine Begleiter. Die zwei Wehrplätze haben je fünf Geschützstufen, zwei Spezialisierungen ab Stufe 3 sowie getrennte Angriffs- und Abwehrmodule.

| Ort | Neue Klassen | Neue Verteidigung |
| --- | --- | --- |
| Mühlheim | Schildwache, Feldschütze, Jägerin | Balliste, Gatling und Uhrturm |
| Eisenfurt | Bombardier und Alchemistin | Mörser und Feuerburg |
| Falkenwacht | Runenmagier und Ordensheiler | Frostturm und Sturmburg |

**Kaserne.** Wähle vor einer Welle den Platz T oder V und weise eine freie Klasse zu. Klicke auf eine aktive Klasse, um sie gegen Eisen oder Stahl anzuwerben. Vier reguläre Helfer können gleichzeitig kämpfen. Nicht ausgewählte Klassen warten in der Reserve. Während der Welle bleibt die Auswahl fest.

**Schmiede.** Jeder Rang erhöht den Grundschaden um 27 Prozent und die Basis-LP um 22 Prozent. Die ersten beiden Verbesserungen wechseln die Waffe und schalten neue Fähigkeiten frei. Zum Beispiel wird die Armbrust der Jägerin erst zum Doppelbogen und dann zum Drachenjäger mit Durchschlag und Bossbonus.

**Heldenrat.** Arthur kostet 54 Eisen und 2 Stahl. Mit Excalibur setzt er den Königsschlag gegen Gruppen ein. Merlin ist ab Eisenfurt für 72 Eisen und 4 Stahl verfügbar. Er beschießt auch fliegende Ziele und ruft fünf Kometen. Beide kämpfen selbstständig, brauchen keinen Truppenplatz und kehren nach einem Fall zur nächsten Welle zurück. Eine Anwerbung gilt für den gesamten Feldzug.

## Tore und Spielstände

Glutkönig, Dornmatriarchin, Reifschmied und Sturmorakel wechseln sich ab. Jeder besitzt drei angekündigte Angriffe und geht unter halbem Leben in die zweite Phase. Nach dem Sieg läuft die Heldin automatisch zum Portal. Waffen, Helfer, Schmiedestufen und Helden bleiben beim Übergang erhalten. Der nächste Ort beginnt als Weiler. Nach drei Dörfern wechselt die Region.

Das Spiel speichert im Browserprofil. Benutze möglichst denselben Browser und denselben Dateipfad. Die Karte lädt den letzten friedlichen Stand des gewählten Ortes. Frühere Dorfstände enthalten die damaligen Vorräte und Ausbauten. Spätere Orte bleiben zugänglich. Ein bereits bezwungenes Tor führt wieder zum dort gesicherten Stand. Beim Verlust der Burg lässt sich die Welle wiederholen oder der Abschnitt ab Dorfeingang neu spielen. **Neuer Feldzug** ersetzt alle Dorfstände nach Bestätigung.

## Technik und Musik

Three.js rendert Licht, Kristalle und Partikel. Die übrigen Ebenen verwenden Canvas und animierte Sprites. Unter Optionen lässt sich zwischen automatischer, hoher und sparsamer Grafik wählen. Dort können auch die vier Titel Zinnenwacht, Stahlwacht, Sturmwall und Aschenkrone direkt angehört werden. In der Einstellung Dynamisch blendet das Spiel passend zur Kampflage über.

Das [Designbriefing](Dorf-Feldzug.md) beschreibt den Aufbau. Die Quellgrafiken und die für den Offline-Start eingebetteten Daten liegen unter **riss**. Für Änderungen an den eingebetteten Grafik-, Musik- und Effektdateien stehen die Node-Skripte `riss/atlas-bauen.cjs`, `riss/musik-bauen.cjs` und `riss/klang/packen.cjs` bereit. Die Lizenzen für [Three.js](riss/three-LICENSE.txt), [Bangers](riss/bangers-LICENSE.txt) und [Barlow Condensed](riss/barlow-condensed-LICENSE.txt) liegen bei.
