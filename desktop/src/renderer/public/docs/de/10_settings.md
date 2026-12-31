# 10. Einstellungen und Datenbank

Die **Einstellungen** öffnen Sie über die Seitenleiste oder über das Profilmenü oben rechts. Die Registerkarten sind: **Vereinsprofil**, **Finanzen**, **Allgemein**, **Register**, **Unterschriften**, **Datenbank**, **Suite**, **KI-Assistenten**, **Protokoll**, **Benutzer** und **Mein Konto**. Registerkarten, die Ihre Rolle nicht nutzen darf, erscheinen nicht (siehe 10.7).

## 10.1 Vereinsprofil

Um die Daten zu ändern, klicken Sie auf **Profil bearbeiten** und, wenn Sie fertig sind, auf **Änderungen speichern**.
- **Identität**: Vereinsname, Typ, Steuernummer, Umsatzsteuer-ID, Gründungsdatum.
- **Kontakte**: E-Mail, Telefon, Adresse, Stadt, Provinz, PLZ.
- **Organigramm**: Präsident, Vizepräsident, Sekretär, Schatzmeister. Diese Namen erscheinen in den offiziellen Dokumenten: Jahresabschluss und Unterzeichner der Bescheinigungen.
- **Dokumente**: Statut Pfad/Link und Satzung Pfad/Link.
- **Vereinslogo**: Klicken Sie auf **Neu hochladen** und wählen Sie eine PNG- oder JPG-Datei. Empfohlen sind 500×500 px.
- **Konfiguration**: Format der Mitgliedsnummer (`YYYY` für das Jahr, `####` für die fortlaufende Nummer) und Grundmitgliedsbeitrag.

> Das Format der Mitgliedsnummer und der Grundbeitrag werden gespeichert, aber das Mitgliedsformular wendet sie noch nicht automatisch an (siehe Kapitel 2).

## 10.2 Finanzen

Hier verwalten Sie die **Zahlungsmethoden** mit **Methode hinzufügen**:
- **Methodenname**;
- **Typ**: Bargeld, Banküberweisung, Online-Zahlung, Andere;
- **Aktiv**, also ob die Methode bei den Buchungen verfügbar ist;
- **Provision anwenden**, mit **Feste Provision (€)** und/oder **Prozentuale Provision (%)**.

Jede Methode kann bearbeitet oder gelöscht werden.

## 10.3 Allgemein

- **Sprache**: Italiano, English, Deutsch, Español, Français, Nederlands, Polski und Português, jede in ihrer eigenen Sprache geschrieben.
- **Thema**: Hell oder Dunkel. Die Auswahl gilt nach **Einstellungen speichern**. Die Sonne/Mond-Schaltfläche in der oberen Leiste wechselt das Thema sofort.
- **Oberflächenzoom**: 25 %, 50 %, 75 %, 100 %, 125 %, 150 % oder 200 %. Wird sofort angewendet und gespeichert. Auf sehr kleinen Bildschirmen oder bei großem Zoom erscheinen Bildlaufleisten, wenn das Fenster nicht ausreicht; es wird nichts abgeschnitten.
- **Dichte**: *Kompakt* (Standard) zeigt mehr Zeilen in Tabellen; *Großzügig* lässt mehr Abstand zwischen den Zeilen. Wird sofort angewendet und gespeichert.
- **Datenverwaltung**: **Jetzt sichern** (siehe 10.6).
- **App-Info**: Version, Lizenz, Hinweise, **Fehler melden** (öffnet eine vorausgefüllte E-Mail mit der Version) und das Feld **AssociaGo unterstützen** mit **Mit einer Spende unterstützen**.
- Die Schaltfläche **AssociaGo unterstützen** (das Herz unten in der Seitenleiste) öffnet jederzeit die Einladung zu einer freiwilligen Spende mit den vorgeschlagenen Beträgen; mit **Esc** schließen Sie sie und arbeiten weiter.

## 10.4 Register, Unterschriften und Protokoll

- **Register**: Standorte, Dokumente und Fristen des Vereins (siehe Kapitel 18).
- **Unterschriften**: die amtlichen Unterschriften (siehe Kapitel 16).
- **Protokoll**: die Liste der Erstellungen, Änderungen und Löschungen von Daten, mit Filtern nach Bereich, Aktion und Datum (siehe Kapitel 18).

## 10.5 Datenbank

AssociaGo kann mit zwei Datenbanktypen arbeiten:

| | **Lokales SQLite** (Standard) | **Remote-MariaDB** |
|---|---|---|
| Wo die Daten liegen | In einer Datei auf dem Computer | Auf einem MariaDB-Server Ihrer Organisation |
| Typische Nutzung | Ein einzelner Arbeitsplatz | Mehrere Arbeitsplätze mit denselben Daten |
| Konfiguration | Keine | Host, Port, Datenbank, Benutzer, Passwort |

Das Feld oben zeigt die verwendete Datenbank: **Aktiv: lokales SQLite** oder **Aktiv: MariaDB**.

### MariaDB-Datenbank anbinden
1. Bitten Sie den Administrator um eine **leere, eigens dafür vorgesehene Datenbank** und einen Benutzer mit Rechten zum Lesen, Schreiben und Anlegen von Tabellen.
2. Erstellen Sie eine Sicherung (siehe 10.6).
3. Aktivieren Sie **Remote-Datenbank verwenden** und füllen Sie **Host**, **Port** (meist 3306), **Datenbankname**, **Benutzername** und **Passwort** aus.
4. Wenn der Server es vorsieht, aktivieren Sie **SSL-Verbindung verwenden**. AssociaGo prüft das Zertifikat des Servers.
5. Klicken Sie auf **Verbindung testen**. AssociaGo öffnet die Verbindung und versucht, einen temporären Wert zu schreiben und wieder zu lesen. Bei Erfolg erscheint „Verbindung geprüft: Lesen und Schreiben erfolgreich.“
6. Klicken Sie auf **Datenbankeinstellungen speichern**. Beim Speichern wird die Prüfung wiederholt: Sind die Zugangsdaten falsch, wird die Konfiguration nicht gespeichert.
7. **Schließen Sie AssociaGo und öffnen Sie es erneut.** Die neue Verbindung wird erst beim erneuten Öffnen aktiv.

Beim ersten Öffnen einer leeren Datenbank legt AssociaGo die Tabellen an und zeigt das Formular für den ersten Start (Kapitel 1), um den Verein auf dem Server anzulegen.

### Wissenswertes
- **Die Daten werden nicht übertragen.** Lokales SQLite und MariaDB bleiben zwei getrennte Datenbestände. Um die Mitglieder von einem in den anderen zu übernehmen, verwenden Sie den CSV/JSON-Export und -Import (Kapitel 2).
- Um zu SQLite zurückzukehren, deaktivieren Sie **Remote-Datenbank verwenden**, speichern und öffnen die App erneut. Die lokalen Daten sind noch vorhanden.
- Das Datenbankpasswort wird nie wieder angezeigt. Lassen Sie das Feld leer und ändern Sie Host, Benutzer und Datenbank nicht, bleibt das gespeicherte Passwort gültig.
- Verbindungsfehler zeigen weder interne Adressen noch Zugangsdaten an.

## 10.6 Sicherung

**Jetzt sichern** (Einstellungen › Allgemein) speichert eine Kopie der Datenbank im Ordner `backups` der AssociaGo-Daten (standardmäßig `~/.associago/backups`). Am Ende wird der Pfad der Datei angezeigt.

- **SQLite**: eine konsistente Kopie der Datenbank (`.db`), die auch während der Nutzung der App erstellt wird.
- **MariaDB**: ein Snapshot im JSON-Format (`.json`) aller Tabellen.

Die Sicherung umfasst nur die Datenbank: Logos und externe Dateien sind nicht enthalten.


### Automatische Sicherung

Unter **Einstellungen › Allgemein**, unterhalb von **Jetzt sichern**, erstellt der Bereich **Automatische Sicherung** selbstständig eine Kopie der Datenbank:
- **Häufigkeit**: **Täglich**, **Wöchentlich** oder **Aus**;
- **Aufzubewahrende Kopien**: 1 bis 60; darüber hinaus werden die ältesten automatischen Kopien gelöscht.

Klicken Sie auf **Speichern**. Darunter stehen das Datum der letzten Kopie, das der nächsten und die Zahl der aufbewahrten Kopien. Automatische Kopien liegen in `backups` mit Namen, die mit `associago_auto_…` beginnen; manuelle Sicherungen und die vor einem Update erstellten werden nie gelöscht.

Die erste Kopie entsteht etwa zehn Minuten nach dem Start, danach in der gewählten Häufigkeit, solange die App geöffnet ist. Bei einer lokalen Datenbank ist die automatische Sicherung täglich mit 7 Kopien aktiv, bis Sie sie ändern; bei einem MariaDB-Server ist sie ausgeschaltet, weil Sicherungen Aufgabe des Servers sind. Schlägt eine Kopie fehl, erscheint ein Hinweis: Prüfen Sie den freien Speicherplatz und die Berechtigungen des Datenordners.

### Externe Kopie

Ebenfalls unter **Einstellungen › Allgemein** sendet der Bereich **Externe Kopie** eine Kopie der Sicherungen und exportierten Dokumente außerhalb des Computers. Unter **Wohin kopieren** wählen Sie:
- **WebDAV-Server (Nextcloud, ownCloud, NAS, pCloud, Koofr…)**: Ihr eigener Server oder ein Dienst mit WebDAV. Wählen Sie ihn unter **Dienst** und vervollständigen Sie die **WebDAV-Adresse**, dann **Benutzername** und **App-Passwort** (am besten ein eigens in den Servereinstellungen erstelltes Passwort). Die Adresse muss mit `https://` beginnen; `http://` ist nur auf diesem Computer oder im lokalen Netz erlaubt. Verwendet der Server ein selbst erstelltes Zertifikat des Servers, zeigt **Verbindung testen** dessen Fingerabdruck: Vergleichen Sie ihn mit dem auf dem Server und setzen Sie das Häkchen bei **Ich vertraue diesem Zertifikat des Servers**.
- **Synchronisierter Cloud-Ordner (Google Drive, OneDrive, Dropbox, iCloud Drive…)**: Wählen Sie den Ordner, den das Programm Ihrer Cloud synchronisiert, aus den auf dem Computer gefundenen oder mit **Durchsuchen…**. AssociaGo schreibt nur Dateien auf die Festplatte: Das Cloud-Programm lädt sie hoch, ohne dass AssociaGo ein Passwort oder einen Zugang erhält.

Im **Zielordner** (meist `Suite`) verwendet AssociaGo nur `Suite/AssociaGo`: Sicherungen landen in `backups`, Dokumente in einem Ordner je Verein und Jahr. Wählen Sie **Sicherungen kopieren** und **Exportierte Dokumente kopieren**, drücken Sie **Verbindung testen** und dann **Speichern und aktivieren**.

Die Kopie beginnt nach der Sicherung oder dem Export und verlangsamt sie nicht. Neben jeder Datei liegt eine Datei `.sha256` mit ihrem Fingerabdruck; eine Datei mit demselben Namen wird nie überschrieben. Auf dem Server bleiben so viele automatische Kopien wie auf dem Computer; sonst wird nichts gelöscht. Schlägt eine Kopie fehl, zeigt der Bereich das an, und die Sicherung wird bei der nächsten Prüfung erneut versucht. **Kopien aussetzen** hält sie an; **Server vergessen** löscht Einstellungen und Passwort, ohne die bereits kopierten Dateien anzurühren. Das Passwort wird verschlüsselt gespeichert und nie angezeigt.

### Datenbank exportieren

**Datenbank exportieren** (gleicher Reiter) lädt eine konsistente Kopie der Datenbank an einen Ort Ihrer Wahl herunter: eine `.db`-Datei für SQLite, einen `.json`-Snapshot für MariaDB. So übertragen Sie die Daten sicher auf einen anderen Computer: Kopieren Sie die verwendete Datei nicht von Hand.

### Aus einer Sicherung wiederherstellen

**Aus einer Sicherung wiederherstellen…** (nur lokale SQLite-Datenbank) ersetzt die aktuellen Daten Schritt für Schritt durch die einer AssociaGo-`.db`-Datei:

1. Wählen Sie die Datei. AssociaGo prüft sie, bevor etwas geändert wird: Sie muss eine intakte AssociaGo-Datenbank sein und darf nicht neuer als die installierte Version sein. Eine beschädigte, fremde oder neuere Datei wird mit Begründung abgelehnt.
2. Ein Fenster zeigt den Inhalt der Datei (Vereine, Personen, Datenversion). Brechen Sie ab oder bestätigen Sie.
3. Nach der Bestätigung speichert AssociaGo eine Kopie der aktuellen Daten in `backups` (Datei `pre-restore_…`), hält den internen Dienst an, ersetzt die Datenbank und startet ihn neu. Die Wiederherstellung wird im Aktivitätsprotokoll vermerkt.
4. Startet der Dienst mit den wiederhergestellten Daten nicht, stellt AssociaGo die vorherigen Daten selbst wieder her und teilt es Ihnen mit.

Drücken Sie danach **AssociaGo neu laden** und melden Sie sich erneut an. Der JSON-Snapshot von MariaDB dient als Archiv und kann nicht über die Oberfläche wiederhergestellt werden.

### Aktualisierungen und automatische Kopie

Wenn eine neue Version von AssociaGo die Datenbank aktualisieren muss, speichert sie vorher selbst eine Kopie Ihrer Daten in `backups` (Dateien `pre-migration_…`; die letzten fünf bleiben erhalten). Schlägt die Kopie fehl, startet die Aktualisierung nicht und Ihre Daten bleiben unverändert.

Schlägt die Aktualisierung fehl, wird die Änderung rückgängig gemacht und Ihre Daten ändern sich nicht. AssociaGo öffnet ein Fenster mit vier Möglichkeiten:

- **Kopie von vor der Aktualisierung wiederherstellen**: stellt Ihre Daten so wieder her, wie sie vor der Aktualisierung waren, um zur vorherigen Version von AssociaGo zurückzukehren. Die aktuelle Datenbank bleibt in `backups` (Datei `failed-upgrade_…`).
- **Protokollordner öffnen**: zeigt die Protokolldateien.
- **Diagnose exportieren**: speichert eine Textdatei für den Support mit Versionen, Fehler und Warnzeilen des Protokolls; E-Mail-Adressen, Steuernummern, IBANs, Nummern und Werte in Anführungszeichen werden entfernt.
- **Beenden**.

## 10.7 Benutzer und Rollen

Jede Person, die für den Verein arbeitet, hat ihr eigenes Konto: Sie meldet sich mit Benutzername und Passwort an, und das **Protokoll** zeigt, wer welche Änderung vorgenommen hat (Spalte **Wer**), einschließlich Anmeldungen, Abmeldungen und fehlgeschlagener Versuche.

### Mein Konto
**Mein Konto** (im Profilmenü oder unter den Registerkarten der **Einstellungen**) zeigt Name, Benutzername und Rolle. Um das Passwort zu ändern, geben Sie das aktuelle und zweimal das neue mit mindestens 10 Zeichen ein. Mit *Angemeldet bleiben* gespeicherte Anmeldungen müssen wiederholt werden.

### Benutzer verwalten
Die Registerkarte **Benutzer** ist Administratoren vorbehalten.
- **Neuer Benutzer**: Vor- und Nachname, Benutzername, Rolle und ein vorläufiges Passwort mit mindestens 10 Zeichen. Geben Sie es an die Person weiter: Bei der ersten Anmeldung wählt sie ein eigenes.
- Die Schaltfläche mit dem Stift ändert Name und Rolle; der Benutzername bleibt. Die neue Rolle gilt sofort, auch für jemanden, der gerade arbeitet.
- Die Schaltfläche mit dem Schlüssel vergibt ein neues vorläufiges Passwort und schließt die offenen Sitzungen der Person.
- **Deaktivieren** schließt sofort die Sitzungen der Person und sperrt ihre Anmeldung; **Reaktivieren** gibt den Zugang zurück. Konten werden nie gelöscht, damit das Protokoll die Namen behält.
- Ihre eigene Rolle können Sie nicht ändern und Ihr eigenes Konto nicht deaktivieren: Das übernimmt ein anderer Administrator. Mindestens ein aktiver Administrator bleibt immer.

### Rollen
| Rolle | Was sie darf |
|---|---|
| Administrator | Alles, einschließlich Benutzer, Sicherungen und Datenbank. |
| Vorsitz | Alle Daten und Einstellungen des Vereins sowie das Änderungsprotokoll; keine Benutzer und keine Datenbank. |
| Sekretariat | Mitglieder, ärztliche Atteste, Datenschutz, Aktivitäten, Veranstaltungen, Versammlungen und Mitteilungen. |
| Kassenführung | Einnahmen und Ausgaben, Haushaltspläne, Jahresabschlüsse, Zahlungsarten und Auslagen der Ehrenamtlichen. |
| Operator | Aktivitäten, Veranstaltungen, Anwesenheit, Inventar und Ehrenamtliche; sieht den Rest ein. |
| Rechnungsprüfung | Sieht alles ein, auch Datenschutz und Änderungsprotokoll; ändert nichts. |
| Nur Lesen | Sieht die Daten des Vereins ein; ändert nichts. |

Jede Rolle kann die Daten des Vereins einsehen, mit einigen Ausnahmen: Ärztliche Atteste sehen nur Administrator, Vorsitz und Sekretariat; Datenschutzanfragen und Aufbewahrung zusätzlich die Rechnungsprüfung; das Protokoll Administrator, Vorsitz und Rechnungsprüfung. Benutzer und Datenbank bleiben bei den Administratoren. Bei den Rollen Rechnungsprüfung und Nur Lesen erinnert ein Hinweis oben daran, dass die Daten nur eingesehen werden können. AssociaGo prüft die Rolle bei jedem Vorgang, daher wird eine nicht erlaubte Aktion auch dann abgelehnt, wenn sie auf anderem Weg gestartet wird.

## 10.8 Suite: Verbindung mit LibrePM

Die Registerkarte **Suite** (nur Administratoren) verbindet den Verein mit LibrePM, das auf demselben Computer oder, bei eingeschaltetem lokalem Netzwerk, auf einem anderen Computer im selben Netzwerk geöffnet ist. Die beiden Apps tauschen nur Verweise aus (Code, Name und Status von Projekten, Veranstaltungen, Aktivitäten); Steuernummern, Kontaktdaten und Gesundheitsdaten verlassen AssociaGo nie. Jede App arbeitet auch allein weiter.

Drücken Sie **Koppeln und importieren** und folgen Sie den Schritten:
1. **Die beiden Apps koppeln**: einen Code anzeigen, der in LibrePM eingegeben wird, oder hier den Code eingeben, den LibrePM anzeigt. Der Code gilt einmal, fünf Minuten lang; nach fünf falschen Codes müssen Sie fünf Minuten warten.
2. **Daten aus LibrePM übernehmen**: AssociaGo liest, was LibrePM bereits enthält, und fragt, welche Arten Sie prüfen möchten.
3. Jeder gewählte Eintrag wird ein Schritt unter **Daten vervollständigen**: mit einer Person des Mitgliederverzeichnisses **Verknüpfen** (die Person mit demselben Namen wird vorgeschlagen) oder **Als Verweis behalten**. Nichts wird von allein zusammengeführt.

Der Bereich zeigt, mit wem der Verein gekoppelt ist, den letzten Kontakt und die wartenden Hinweise. Bleibt LibrePM lange geschlossen, erscheint ein nicht zugestellter Hinweis unter **Daten vervollständigen** mit **Erneut versuchen**. **Kopplung aufheben** beendet die Verbindung: Jede App behält ihre Daten. Kopplungen und deren Aufhebung erscheinen im **Protokoll**, Bereich **Suite**.

### Im lokalen Netzwerk

Läuft LibrePM auf einem anderen Computer im selben Netzwerk, schaltet eine Administratorin oder ein Administrator unten auf der Registerkarte **Suite** das **Lokale Netzwerk** ein: Adresse dieses Computers wählen, den empfohlenen Port (47811) behalten oder einen anderen wählen, den Hinweis lesen und **Lokales Netzwerk einschalten** drücken. Der Schalter gilt für die ganze Installation und bleibt aus, bis jemand ihn einschaltet. AssociaGo antwortet den anderen Computern dann nur für die Suite, über eine verschlüsselte Verbindung und nur einer App, die mit einem Code gekoppelt ist.

Zum Koppeln zeigen Sie wie gewohnt den Code an: Der Bereich zeigt auch die Adresse und den **Fingerabdruck** dieses Computers, die Sie in LibrePM eingeben und vergleichen. Wenn Sie stattdessen hier den Code von LibrePM eingeben, tragen Sie die https-Adresse ein, die LibrePM anzeigt, drücken **Fingerabdruck lesen** und vergleichen ihn Gruppe für Gruppe mit dem in LibrePM angezeigten: Weicht auch nur ein Zeichen ab, koppeln Sie nicht. Von da an vertraut jede App nur dem verglichenen Fingerabdruck. Ändert er sich bei der anderen App, meldet der Bereich das, und es wird nichts ausgetauscht, bis Sie die Kopplung aufheben und erneut koppeln.

Das Zertifikat des Servers gilt fünf Jahre; einen Monat vor Ablauf weist der Bereich darauf hin. **Neues Zertifikat des Servers** ersetzt es und beendet die Kopplungen im lokalen Netzwerk, die mit dem alten gemacht wurden; Sie koppeln dann erneut. Ein- und Ausschalten sowie jedes neue Zertifikat des Servers erscheinen im **Protokoll**.

## 10.9 KI-Assistenten

Ein KI-Assistent auf diesem Computer (Claude Code, Claude Desktop, Codex, Gemini CLI oder ein anderer, der MCP verwendet) kann die Daten des Vereins lesen und Entwürfe vorbereiten. Die Funktion ist **aus**, bis die Administration sie einschaltet, und AssociaGo startet nie von selbst einen Assistenten.

> Was ein Assistent liest, geht an das Unternehmen, das ihn betreibt. Klären Sie vor dem Einschalten, ob der Verein einverstanden ist.

### Die Funktion einschalten
Die Administration öffnet **Einstellungen › KI-Assistenten** und aktiviert **KI-Assistenten in diesem Verein erlauben**. Der Schalter **Auch Namen, Kontaktdaten und freie Texte erlauben** ist getrennt: Ohne ihn sieht ein Assistent Daten, Orte, Zustände, Summen und die Zahl der Mitglieder, aber keine Personen. Das Ausschalten gilt sofort für alle und hebt auch die Erlaubnis für Daten über Personen auf.

Steuernummern, ärztliche Atteste, Anfragen zu personenbezogenen Daten, einzelne Buchungen, Stimmen und Anwesenheiten verlassen AssociaGo nie, was auch immer Sie wählen.

### Einen Assistenten verbinden
Jede Person erstellt ihre eigenen Verbindungen:
1. Klicken Sie auf **Neue Verbindung** und wählen Sie den Assistenten.
2. Wählen Sie, was er **lesen** und was er **anlegen** darf. Angezeigt wird nur, was Ihre Rolle erlaubt.
3. Wählen Sie die **Dauer** (7, 30, 90 oder 365 Tage) und klicken Sie auf **Verbindung erstellen**.
4. Klicken Sie auf **Kopieren** und fügen Sie den Text an der angegebenen Stelle ein. Er enthält den Schlüssel, der nicht noch einmal angezeigt wird: Geht er verloren, widerrufen Sie die Verbindung und erstellen Sie eine andere.

Der Assistent arbeitet, solange AssociaGo geöffnet ist. Veranstaltungen und Nachrichten, die er anlegt, sind immer **Entwürfe**: Prüfen Sie sie selbst und bestätigen oder senden Sie sie dann. Eine von einem Assistenten angelegte Frist ist eine normale offene Frist.

**Widerrufen** beendet eine Verbindung sofort. Auch eine Passwortänderung beendet alle; ändert sich Ihre Rolle, gelten die weggefallenen Rechte nicht mehr. Jedes Lesen, jedes Anlegen und jede abgewiesene Anfrage erscheint im **Protokoll**, Bereich **KI-Assistenten**, mit dem Namen der Verbindung.
