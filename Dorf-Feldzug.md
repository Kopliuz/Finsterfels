# Finsterfels · Dörfer hinter dem Riss

## Ziel und Spielrhythmus

Die Heldin führt eine frei vorrückende Truppe von einer befestigten Ortschaft zur nächsten. Der Spieler entscheidet, wann er die Front unterstützt und wann er in Deckung bleibt. Der Übergang durch das besiegte Tor und die Ankunft in einem Dorf sind Teil der Spielwelt. Die bisherige seitliche Steuerung, die Endlosstruktur, Horden, Waffen, Musik und modulare Abwehr bleiben erhalten.

Ein Abschnitt umfasst fünf Wellen mit jeweils mehreren Horden. Ein Boss führt die letzte Horde der fünften Welle an. Sein Fall deaktiviert den Nachschub, zerreißt den Riss und beendet die Schlacht. Die Heldin läuft unter Kamerabegleitung automatisch zum zerfallenden Tor. Dahinter liegt der nächste begehbare Ort. Die bisherige Entscheidung für längere Landschaftsabschnitte bleibt bestehen. Nach drei Ortschaften, also 15 Wellen, wechselt die größere Region.

## Dorf und Festungsbau

- Die Dorfphase ist sicher und hat kein Zeitlimit. Laufen und Springen bleiben möglich. Der Spieler geht zu Werkstätten und Wehrbauten oder klickt sie an, um automatisch hinzulaufen. Eine kurze Aktion öffnet das zugehörige Angebot. Preise, fehlende Mittel, aktive Perks und gesperrte Technologien sind sichtbar.
- Fünf verstreute, frei stehende Turmplätze werden durch eine zusammenhängende Siedlung aus Wohnhäusern, Schmiede, Burg und zwei ausbaubaren Wehrbauten ersetzt. Der Burgfried sichert die linke Seite. Beide Geschütze stehen sichtbar auf ihren Bauwerken. Die Bauten im Dorf bleiben während des Angriffs erhalten.
- Der Ort entwickelt sich vom strohgedeckten Weiler zur Zitadelle. Der Ausbau verändert die Silhouette, verbessert die Haltbarkeit und verstärkt die Verteidigung. Es gibt unterschiedliche Burgfähigkeiten, Geschütze und sichtbare Aufsätze.
- Die drei wiederkehrenden Ortstypen sind Mühlheim, Eisenfurt und Falkenwacht. Die Gebiete Sonnau, Eisgrat und Bernsteinküste liefern jeweils den größeren landschaftlichen Rahmen. Neu eroberte Dörfer erweitern den Vorrat an verfügbaren Waffen, Burgformen und Rekruten.
- Zwischen den Wellen wartet eine begehbare Schmiede. Hier können die Helfer gegen Eisen und Stahl dauerhaft für diesen Feldzug verbessert werden. Angeworbene und künftige Einheiten profitieren von den passenden Verbesserungen. Rohstoffe bleiben auch für Burg, Geschütze und Nachschub wertvoll.

## Feldzug und Sicherung

Eine Karte zeigt erreichte Wegpunkte, die aktuelle Stellung und das nächste Ziel. Beim Betreten eines neuen Dorfes wird ein eigener Spielstand mit Ressourcen, Ausbauten, Heldentalenten, Schmiedestufen und überlebenden Einheiten im Browserprofil angelegt. Die Rückkehr zu einer früheren Stellung erfolgt bewusst über die Karte. Erreichte spätere Wegpunkte bleiben anwählbar. Bei einer Niederlage kann der Spieler am letzten Dorf wieder einsetzen. Ein Neuladen darf freigespielte Stellungen nicht löschen. Speicherprobleme werden sichtbar gemeldet.

## Bewegung und Kampf

- Die Truppe marschiert selbstständig rechts zur Front. Eine wartende Heldin setzt keine unsichtbare Leine. Fernkämpfer halten Abstand, Nahkämpfer greifen an, Verwundete ziehen sich zurück. Ein Haltebefehl unterbricht den Vormarsch und ein weiterer Befehl setzt ihn fort.
- Laufen zeigt erkennbare, unterschiedliche Kontakt-, Belastungs-, Durchgangs- und Abstoßphasen beider Beine. Ruhende Figuren nehmen eine Standhaltung ein. Die Schrittweite folgt dem tatsächlich zurückgelegten Weg. Rückwärtslaufen, Schießen im Laufen und unabhängige Waffenbewegungen werden geprüft.
- Schildwache, Feldschütze und Jägerin sind ab Mühlheim verfügbar. Eisenfurt bringt den Bombardier und die Alchemistin. Falkenwacht bringt den Runenmagier und den Ordensheiler. Die Bewegungsentscheidungen berücksichtigen ihre unterschiedlichen Reichweiten und Aufgaben.
- Im Wechsel erscheinen der Glutkönig und drei neu entworfene Gegnerführer. Jeder besitzt mehrere lesbar angekündigte Angriffe mit verschiedenen sicheren Zonen. Der Spieler kann springen, rollen oder ausweichen. Eine zweite Kampfphase verändert das Tempo oder Angriffsmuster unter halbem Leben. Neue normale Gegner ergänzen den Hordenmix.
- Die Lebenspunkte der Bosse steigen mit einem exponentiellen Faktor pro Tor. Angriffsfrequenz und Laufgeschwindigkeit haben spielbare Obergrenzen. Die ersten Gebiete bleiben mit geschickter Waffenwahl und Truppennutzung erreichbar. Die schwierigeren Stufen behalten höhere Startwerte.

## Umsetzung mit Subagenten

1. Boss- und Feindgrafiken, zugeschnittene Sprites, Bossangriffe und Warnflächen.
2. Eigenständige Ortsgrafiken und sichtbare Festungsstufen mit einer für beide Waffenplätze abgestimmten Silhouette.
3. Neue Figuren- und Laufanimationen der Heldin und ihrer vier Helfertypen mit Bewegungsprüfung.
4. Integration durch die Hauptentwicklung. Dorfinteraktion, Schmiede, Frontverhalten, Bossübergang, Freischaltungen, Speicherstände, Karte, Skalierung, Bedienung und gemeinsamer Spieltest.

Die Grafiken werden als eigene Comic-Entwürfe mit schwarzen Konturen, kräftigen Materialien und leuchtenden Farbakzenten umgesetzt. Die Offline-Fassung muss weiterhin per Doppelklick auf index.html starten. Die vorherige Fassung bleibt separat erhalten.

## Abnahme

Kontrolliert werden die Laufbilder im Stand und während des Gefechts, autonome Truppen bei stehender Heldin, Halten und Weiterziehen, mehrere Attacken jedes Bosses, Portalzerfall mit automatischem Einmarsch, Beschaffung und Schmiede, Dorf- und Kartenwechsel nach Neuladen, Wiederanlauf nach Niederlage und Ressourcen gegen doppelte Belohnung. Sichtprüfung bei 1280 × 720 und Lasttest in Full HD. Die Endfassung enthält die neue Anleitung, die Quellgrafiken und den spielbaren Offline-Ordner.

## Erweiterung · Truppenauswahl und Helden

Vor jeder Welle sind genau zwei aktive Truppentypen für die Befehle T und V wählbar. Bereits angeworbene Einheiten anderer Typen warten mit ihren Lebenspunkten in der Reserve. Die Schmiede verbessert jede Klasse für den laufenden Feldzug. Neue Waffenstufen verändern Aussehen und Kampfverhalten, zusätzliche Ränge erhöhen die Werte. Die Auswahl der beiden Typen bleibt im Kampf gesperrt.

Arthur und Merlin können jeweils einmal pro Feldzug aus dem Heldenrat gerufen werden. Sie zählen nicht zu den vier regulären Plätzen, laufen selbst zur Front und verwenden eigene, sichtbare Spezialattacken mit Abklingzeit gegen Gegnergruppen. Fallen sie im Kampf, kehren sie zu Beginn der nächsten Welle zurück. Freischaltungen, Reserve und Waffenausbau werden mit den Dorfständen gesichert.

## Ausbau, Weitsicht und Balance

Jedes neu erreichte Dorf startet als Weiler. Die Folge lautet Weiler, Bauerndorf, Marktflecken, Bürgerstadt, Wehrdorf, Wehrstadt, Burg und Zitadelle. Die ersten Stufen verwenden Stroh, einfache Holzgerüste und später Fachwerk. Ab der fünften Stufe beginnt der steinerne Ausbau. Die zwei Geschütze, ihre Module und die Ränge der Truppe reisen mit. Der Ausbaugrad eines früheren Dorfes bleibt mit dem jeweiligen Kartenstand verknüpft.

Auf dem Weg zum Riss laufen Burg, Vorland und Gebirge unterschiedlich schnell an der Kamera vorbei. Im letzten Abschnitt ist nur noch die Landschaft der Region sichtbar. Tageslicht, Nachtfärbung und Partikeleffekte folgen der aktuellen Region.

Die vier Bossgegner wechseln mit jedem fünften Wellenabschluss. Der erste hat 2.600 Lebenspunkte auf Normal. Jedes weitere Tor multipliziert den ungerundeten Wert mit 1,68. Veteran erhöht den Wert um 22 Prozent, Albtraum um 48 Prozent. Die Heldin, die Truppe und die Geschütze erhalten beim Fortschritt eigene Schadensboni.

