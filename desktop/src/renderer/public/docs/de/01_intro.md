# 1. AssociaGo: Einführung, Anmeldung und Oberfläche

**AssociaGo** ist die Desktop-Verwaltungssoftware für Vereine (APS, ASD, ODV, ETS). Die Daten bleiben in einer lokalen SQLite-Datenbank oder in einer MariaDB-Datenbank Ihrer Organisation (siehe Kapitel 10).

Dieses Handbuch beschreibt die Funktionen so, wie sie in der Anwendung vorhanden sind. Ist eine Funktion nur teilweise umgesetzt, wird darauf hingewiesen.

## 1.1 Erster Start und Anmeldung

### Erster Start: Verein einrichten
Gibt es auf dem Computer noch keinen Verein, öffnet AssociaGo das Formular **Neuen Verein einrichten**, das in zwei Abschnitte gegliedert ist:

1. **Vereinsdaten**: *Vereinsname*, *Typ* (APS, ASD, ODV, ETS, Andere) und *Steuernummer (C.F.)*. Unter dem Feld wird das für die gewählte Sprache erwartete Format angezeigt: für Italienisch sind es 11 Ziffern.
2. **Administratorzugang**: Ihr *Vor- und Nachname*, der *Benutzername* für die Anmeldung (3 bis 64 Zeichen: Kleinbuchstaben, Ziffern, Punkt, Bindestrich oder Unterstrich), die *Admin-E-Mail* und das *Administratorpasswort* mit mindestens 10 Zeichen. Das Augensymbol zeigt oder verbirgt das Passwort.

Wählen Sie **Angemeldet bleiben**, wenn Sie sich beim nächsten Start automatisch anmelden möchten, und drücken Sie dann **Datenbank initialisieren**. Fehlt ein Feld oder ist es ungültig, erscheint eine Übersicht der Fehler und es wird nichts angelegt. Danach gelangen Sie direkt als Administrator in die Anwendung.

### Anmeldung
Bei den folgenden Starts sehen Sie **Verein auswählen** mit den Vereinen, die auf diesem Computer bereits verwendet wurden. Sie können sie mit der Maus oder mit der Tastatur auswählen (Tab, dann Enter).

- Wählen Sie den Verein, geben Sie Ihren **Benutzername** und Ihr Passwort ein und drücken Sie **Anmelden**. Der Benutzername der letzten Anmeldung auf diesem Computer ist bereits ausgefüllt.
- Jede Person hat ihr eigenes Konto, mit einer Rolle, die bestimmt, was sie ändern darf (siehe 10.7).
- Hat Ihnen ein Administrator ein vorläufiges Passwort gegeben, wählen Sie bei der ersten Anmeldung Ihr eigenes (**Wählen Sie Ihr Passwort**), bevor die Anwendung öffnet.
- **Angemeldet bleiben** merkt sich die Anmeldung auf diesem Computer 30 Tage lang: Beim nächsten Start gelangen Sie ohne Passwort hinein. **Abmelden** oder eine Passwortänderung heben das auf.
- Nach 30 Minuten ohne Aktivität läuft die Sitzung ab und Sie kehren zur Anmeldung zurück.
- Nach fünf falschen Versuchen in Folge muss vor dem nächsten Versuch 30 Sekunden gewartet werden; die Wartezeit verdoppelt sich mit jedem weiteren Fehler, bis zu 15 Minuten.
- **Weiteren Verein hinzufügen** öffnet erneut das Einrichtungsformular.
- Das Papierkorbsymbol entfernt den Verein nach einer Bestätigung aus der Liste dieses Computers. Die Daten in der Datenbank werden nicht gelöscht.
- Oben rechts befindet sich die Sprachschaltfläche mit einem Globus und dem Code der aktuellen Sprache (zum Beispiel DE). Sie öffnet ein Menü mit den acht Sprachen, jede in ihrer eigenen Sprache geschrieben: Italiano, English, Deutsch, Español, Français, Nederlands, Polski, Português. Die aktuelle Sprache ist mit einem Häkchen markiert. Sie können das Menü auch mit der Tastatur bedienen: Die Pfeiltasten bewegen sich durch die Liste, Enter wählt aus, Esc schließt das Menü, und wenn Sie einen Buchstaben tippen, springt die Auswahl zur Sprache, die mit ihm beginnt.

Beim Start prüft AssociaGo die Vereine in der Liste und entfernt diejenigen, die in der verwendeten Datenbank nicht mehr existieren, zum Beispiel nach dem Wechsel zu einer anderen Datenbank.

### Aus einer früheren Version: Ihr persönliches Konto
Vereine aus früheren Versionen hatten ein gemeinsames Passwort für alle. Bei der ersten Anmeldung nach dem Update weist die Anmeldeseite darauf hin: Geben Sie dieses Passwort wie gewohnt ein, danach öffnet sich **Erstellen Sie Ihr persönliches Konto**. Geben Sie *Vor- und Nachname*, *Benutzername* und zweimal ein Passwort mit mindestens 10 Zeichen ein und drücken Sie **Konto erstellen und anmelden**. Dieses erste Konto ist Administrator; ab dann öffnet das alte Passwort nichts mehr. Die Daten des Vereins bleiben, wo sie sind. Weitere Personen fügen Sie unter **Einstellungen › Benutzer** hinzu (siehe 10.7).

### Passwort-Wiederherstellung
Drücken Sie **Passwort vergessen?** auf der Passwortseite. Der Vorgang öffnet sich nach zwei falschen Versuchen auch von selbst.

1. **Gehören diese Vereine zu Ihnen?** Wählen Sie den Verein und bestätigen Sie mit **Ja**.
2. Geben Sie die **Steuernummer des Vereins** ein und drücken Sie **Weiter**.
3. Wählen Sie den Administrator, dessen Zugang Sie wiederherstellen, und geben Sie das neue Passwort zweimal ein (mindestens 10 Zeichen).
4. **Passwort zurücksetzen** speichert das neue Passwort und meldet Sie sofort an. Gespeicherte Anmeldungen dieses Kontos werden aufgehoben.

Die Wiederherstellung gilt nur für Administratoren: Mit einer anderen Rolle bitten Sie einen Administrator um ein vorläufiges Passwort. Bei einem Verein, der noch das gemeinsame Passwort verwendet, fragt Schritt 3 nur nach dem neuen Passwort; nach der Anmeldung erstellen Sie Ihr persönliches Konto.

> Die Wiederherstellung stützt sich auf die gespeicherte Steuernummer. Wer Zugang zum Computer hat und die Steuernummer kennt, kann das Passwort eines Administrators zurücksetzen: Schützen Sie das Benutzerkonto des Betriebssystems.

## 1.2 Oberfläche

### Navigation
Die Seitenleiste gruppiert die Bereiche in *Übersicht*, *Personen*, *Aktivitäten*, *Verwaltung*, *Governance* und *Hilfe*. Die Schaltfläche unten klappt sie auf die Symbole zusammen und wieder auf. Ebenfalls unten finden Sie die Version der Anwendung. In einem schmalen Fenster oder bei großem Zoom zeigt die Seitenleiste nur Symbole (der Name erscheint, wenn Sie darauf zeigen); in den schmalsten Fenstern bleibt sie bei den Symbolen, und die Schaltfläche unten öffnet sie vollständig über der Seite; Esc oder ein Klick daneben schließt sie. Mit der Tastatur wechseln Sie mit den Pfeiltasten, Pos1 und Ende zwischen den Einträgen. Die obere Leiste zeigt über dem Seitentitel, wo Sie sich befinden (Verein und Bereich). Oben in der Seitenleiste steht der Verein, mit dem Sie gerade arbeiten; wenn Sie auf diesem Computer mehrere verwenden, bringt Sie **Verein wechseln** zur Anmeldung zurück, um einen anderen zu wählen (in jedem melden Sie sich mit Ihrem Konto an). Auf jeder Seite stehen die Aktionsschaltflächen in einer Zeile, die Hauptaktion zuerst; reicht der Platz nicht, wandern die übrigen in das Menü **Weitere Aktionen** (die Schaltfläche mit den drei Punkten). In Listen erscheint während einer Suche neben dem Feld, wie viele Zeilen übrig bleiben (zum Beispiel „3 von 12“); findet die Suche nichts, bringt **Filter zurücksetzen** die vollständige Liste zurück. Wer mit der Tastatur arbeitet, kann beim Öffnen Tab drücken, um **Zum Inhalt** zu aktivieren.

### LibrePM
Ist auf demselben Computer auch LibrePM installiert, erscheint unter dem Vereinsnamen **LibrePM öffnen**: Es startet LibrePM oder holt es in den Vordergrund. Ist LibrePM nicht installiert, erscheint die Schaltfläche nicht. `associago://`-Links, die aus LibrePM oder anderen Programmen geöffnet werden, führen nach der Anmeldung zum genannten Datensatz.

### Funktionssuche (Befehlspalette)
Klicken Sie in der oberen Leiste auf **Funktion suchen** oder drücken Sie <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> unter macOS). Geben Sie den Namen eines Bereichs ein oder „Neues Mitglied“, um sofort das Anmeldeformular zu öffnen. Mit den Pfeiltasten bewegen Sie sich, mit Enter öffnen und mit Esc schließen Sie.

### Listen
Die Listen der Mitglieder, das Mitgliederbuch, die Listen der Ehrenamtlichen, Anwesenheiten, Aktivitäten, Veranstaltungen, Versammlungen, des Inventars und der Gutscheine sowie die Buchungen, die ausgestellten Bescheinigungen, die Nachrichten und die Teilnehmenden einer Veranstaltung funktionieren gleich:
- Klicken Sie auf eine Spaltenüberschrift, um zu sortieren; ein zweiter Klick kehrt die Reihenfolge um. Mitglieder sind nach Nachnamen sortiert, das Mitgliederbuch nach Nummer, Veranstaltungen, Versammlungen, Anwesenheiten, Buchungen, Bescheinigungen und Nachrichten mit den neuesten zuerst;
- bei mehr als 25 Zeilen wählen Sie unten in der Liste, wie viele Zeilen pro Seite angezeigt werden (25, 50 oder 100), und blättern mit den Pfeilen;
- der Name öffnet den Datensatz, auch über die Tastatur mit <kbd>Tab</kbd> und <kbd>Eingabe</kbd>. Reihenfolge und Seite bleiben erhalten, wenn Sie zur Liste zurückkehren.

### Helles und dunkles Thema
Die Sonne/Mond-Schaltfläche in der oberen Leiste wechselt das Thema und merkt es sich. Sie können es auch unter **Einstellungen › Allgemein** wählen: Dort muss die Auswahl mit **Einstellungen speichern** bestätigt werden.

### Profilmenü
Der Kreis mit den Initialen oben rechts zeigt Ihren Namen, Ihre Rolle und den Verein. Er enthält:
- **Mein Konto**: Name, Benutzername, Rolle und die Änderung Ihres Passworts (siehe 10.7);
- **Einstellungen**;
- **App-Info**: Version, Lizenz AGPLv3, Hinweise und die Schaltfläche **Mit einer Spende unterstützen**;
- **Abmelden**, womit die Sitzung beendet wird. Hatten Sie *Angemeldet bleiben* gewählt, wird diese automatische Anmeldung entfernt.

### Verbindung zur Daten-Engine
AssociaGo verwendet eine lokale Engine, die zusammen mit der Anwendung startet.
- Antwortet die Engine beim Start nicht, erscheint ein Bildschirm mit **Erneut versuchen**.
- Bricht die Verbindung während der Arbeit ab, erscheint der Hinweis „Backend nicht erreichbar“ mit **Erneut versuchen**. Lesevorgänge werden wiederholt, Speichervorgänge nicht: Prüfen Sie vor dem erneuten Speichern, ob der Vorgang bereits erfolgreich war.

## 1.3 Dashboard

Das **Dashboard** ist die erste Seite nach der Anmeldung.

### Wichtigste Kennzahlen
Drei Karten, jeweils mit einem Link zum zugehörigen Bereich:
1. **Aktive Mitglieder**: Anzahl der Mitglieder mit Status *aktiv* und Anzahl der neuen Mitglieder im laufenden Monat. Maßgeblich ist der bei der Mitgliedschaft hinterlegte Status: Das Ablaufdatum wird nicht automatisch erneut geprüft.
2. **Kassenbestand**: in Finanzen erfasste Einnahmen minus Ausgaben, mit der Summe der Einnahmen (grün) und der Ausgaben (rot) des laufenden Monats.
3. **Kommende Veranstaltungen**: künftige, nicht abgesagte Veranstaltungen, mit Name und Datum der nächsten.

### Letzte Aktivitäten
Zeigt die letzten 5 Vorgänge: neue Mitglieder, Zahlungen, Veranstaltungen. **Alle anzeigen** zeigt bis zu 20 an. Der Pfeil neben jeder Zeile öffnet den zugehörigen Bereich.

### Schnellaktionen
- **Neues Mitglied registrieren** öffnet das Anmeldeformular.
- **Veranstaltung erstellen** öffnet das Formular für eine neue Veranstaltung.
- **Zahlung erfassen** führt zu Finanzen.

Lassen sich die Daten nicht laden, erscheint eine Meldung mit **Erneut versuchen**.

### Handbuch
Dieses Handbuch öffnen Sie über den Eintrag **Benutzerhandbuch** in der Seitenleiste; es folgt der Sprache der Oberfläche.

## 1.4 Installation und Aktualisierung

Laden Sie AssociaGo nur von der offiziellen Release-Seite des Projekts herunter. Die Pakete für Windows und macOS sind derzeit nicht digital signiert: Das Betriebssystem erkennt den Herausgeber nicht und zeigt beim ersten Öffnen eine Warnung. Das ist zu erwarten; so geht es weiter.

### Windows
1. Starten Sie das Installationsprogramm (`.exe`).
2. Wenn **Der Computer wurde durch Windows geschützt** erscheint, wählen Sie **Weitere Informationen**.
3. Wählen Sie **Trotzdem ausführen**.

### macOS
1. Laden Sie die passende `.dmg`-Datei für Ihren Mac herunter (`arm64` für Macs mit Apple-Chip, `x64` für Intel-Macs), öffnen Sie sie und ziehen Sie AssociaGo in den Ordner **Programme**.
2. Öffnen Sie AssociaGo. Wenn macOS meldet, dass der Entwickler nicht überprüft werden kann, wählen Sie **Fertig** (oder **OK**).
3. Öffnen Sie **Systemeinstellungen › Datenschutz & Sicherheit**, scrollen Sie zur Meldung über AssociaGo, wählen Sie **Dennoch öffnen** und bestätigen Sie mit dem Passwort Ihres Mac.

Meldet macOS stattdessen, dass AssociaGo „beschädigt ist und nicht geöffnet werden kann“, öffnen Sie das **Terminal**, führen Sie `xattr -cr /Applications/AssociaGo.app` aus und öffnen Sie die App erneut.

Das ist nur einmal nötig: Danach öffnet sich AssociaGo normal. Nach einer Aktualisierung kann die Warnung noch einmal erscheinen.

### Linux
- **AppImage**: Machen Sie die Datei ausführbar (*Eigenschaften › Berechtigungen* im Menü der Datei, oder `chmod +x associago_v*.AppImage`) und starten Sie sie.
- **Debian, Ubuntu und Derivate**: `sudo apt install ./associago_v*.deb`
- **Fedora, openSUSE und Derivate**: `sudo dnf install ./associago-desktop-*.x86_64.rpm` (unter openSUSE `sudo zypper install --allow-unsigned-rpm ./associago-desktop-*.x86_64.rpm`).

### Aktualisieren
Installieren Sie die neue Version über die bestehende: Daten und Einstellungen bleiben erhalten. Bevor sich die Struktur der Datenbank ändert, speichert AssociaGo selbst eine Kopie davon.
