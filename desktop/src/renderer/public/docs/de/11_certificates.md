# 11. Bescheinigungen

Die Seite **Bescheinigungen** hat zwei Registerkarten: **Vorlagen** und **Ausgestellt**. Oben finden Sie die Schaltflächen **Neue Vorlage** und **Bescheinigung ausstellen**.

## 11.1 Vorlagen

Die Tabelle zeigt für jede Vorlage Name, Typ, Layout (Ausrichtung / Format) und Status **Aktiv** oder **Inaktiv**. Die Aktionen sind das **Stift**-Symbol (bearbeiten) und das **Papierkorb**-Symbol (löschen, nach der Bestätigung mit **Vorlage löschen**).

> Wurde die Vorlage bereits zum Ausstellen von Bescheinigungen verwendet, schlägt das Löschen fehl und es erscheint eine Fehlermeldung der Datenbank. Es gibt keinen eigenen Hinweis.

## 11.2 Vorlage anlegen

Klicken Sie auf **Neue Vorlage**. Links gibt es vier Registerkarten, rechts die **Vorschau**.

### Allgemein
- **Name** (Pflicht: ohne Namen bleibt **Erstellen** deaktiviert). Er wird auch zum Titel der Bescheinigung.
- **Typ**: Teilnahme, Anwesenheit, Schulung, Mitgliedschaft oder Benutzerdefiniert.
- **Aktiv**: Schalter.
- **Mindestanwesenheit (%)**: optional. Bei Bescheinigungen für eine Aktivität erhalten nur Teilnehmende eine, die mindestens diesen Anteil der unter **Anwesenheiten** (Kapitel 14) erfassten Termine besucht haben; es zählen die Markierungen anwesend und verspätet. Leer bedeutet kein Minimum.

> Der Status **Aktiv** dient nur der Information: Auch inaktive Vorlagen erscheinen bei der Ausstellung und können verwendet werden.

### Inhalt
Schreiben Sie den Text in **Textvorlage**, mit denselben Formatierungsschaltflächen wie bei Nachrichten. **Feld einfügen** fügt an der Cursorposition ein dynamisches Feld ein:

| Feld | Wird ersetzt durch |
|-------|----------------------|
| `{{firstName}}`, `{{lastName}}` | Vor- und Nachname des Empfängers |
| `{{fiscalCode}}` | Steuernummer des Empfängers |
| `{{associationName}}` | Name des Vereins |
| `{{date}}` | Ausstellungsdatum |
| `{{activityName}}`, `{{activityCategory}}` | Name und Kategorie der Aktivität (nur bei Ausstellung für eine Aktivität) |
| `{{eventName}}`, `{{eventType}}` | Name und Typ der Veranstaltung, als interner Code (nur bei Ausstellung für eine Veranstaltung) |

Die Felder für Aktivität und Veranstaltung bleiben als wörtlicher Text stehen, wenn die Bescheinigung nicht aus einer Aktivität oder Veranstaltung heraus ausgestellt wird. Im PDF wird der Inhalt zu einfachem Text: Überschriften, Fettdruck und Listen bleiben nicht erhalten.

### Layout
- **Ausrichtung**: **Querformat** oder **Hochformat**.
- **Papierformat**: A4, A3 oder Letter.

> Das Papierformat wird gespeichert, aber nicht verwendet: Das PDF ist immer A4, in der gewählten Ausrichtung.

### Unterzeichner
Kreuzen Sie die **Unterzeichnerrollen** an: Präsident (vorausgewählt), Sekretär, Schatzmeister. Im PDF hat jede Rolle einen Unterschriftsblock mit Bild, Name und Amt aus **Einstellungen › Unterschriften** (Kapitel 16); ist für eine Rolle keine Unterschrift gespeichert, erscheint der Name aus dem **Organigramm** (**Einstellungen › Vereinsprofil**) über einer leeren Zeile.

### Vorschau
Zeigt den Titel, den Inhalt mit Beispieldaten (z. B. „Mario Rossi“) und eine Unterschriftslinie für jede angekreuzte Rolle. Folgt der gewählten Ausrichtung.

Klicken Sie auf **Erstellen** (bzw. **Speichern** beim Bearbeiten).

## 11.3 Bescheinigungen ausstellen

Klicken Sie auf **Bescheinigung ausstellen** und wählen Sie die **Vorlage**.

### An ein Mitglied
1. Wählen Sie unter **Mitglied** einen Namen aus der Mitgliederliste des Vereins.
2. Klicken Sie auf **Ausstellen**.

### An alle Teilnehmer
Unter **Oder Sammelausstellung für alle Teilnehmer:**
- wählen Sie eine **Aktivität** und klicken Sie auf **Sammelausstellung für Aktivität**: Die Bescheinigung erhalten die aktiven, als Mitglied eingeschriebenen Teilnehmer;
- oder wählen Sie eine **Veranstaltung** und klicken Sie auf **Sammelausstellung für Veranstaltung**: Die Bescheinigung erhalten die als Mitglied angemeldeten Teilnehmer; Gäste werden übersprungen.

Die Schaltflächen erscheinen erst, nachdem Vorlage und Aktivität bzw. Veranstaltung gewählt wurden. Sie können auch über die Registerkarte **Bescheinigungen** einer Aktivität gesammelt ausstellen (Kapitel 3).

Hat die Vorlage eine Mindestanwesenheit, erscheint nach der Wahl der Aktivität eine Übersicht: wie viele Teilnehmende sie erreichen und wer ohne Bescheinigung bliebe, mit dem jeweiligen Prozentsatz. Die Sammelausstellung überspringt alle, die darunter liegen.

> Es gibt keine Prüfung auf Duplikate: Wiederholen Sie die Ausstellung, erhält jeder Empfänger eine neue Bescheinigung.

Jede Bescheinigung erhält eine fortlaufende Nummer im Format **CERT-JAHR-NNNN**. Text und Titel werden zum Zeitpunkt der Ausstellung festgeschrieben: Spätere Änderungen an der Vorlage ändern bereits ausgestellte Bescheinigungen nicht. Die Unterschriften werden dagegen bei jedem Download gemäß den Rollen der Vorlage gelesen.

## 11.4 Ausgestellte Bescheinigungen und PDF

Die Registerkarte **Ausgestellt** (mit Zähler) listet **Bescheinigung** (Nummer), **Empfänger** (Name des Mitglieds) und **Ausgestellt am** auf. Das **Download**-Symbol lädt das PDF herunter (A4, mit Nummer und Datum in der Sprache der Oberfläche), das enthält:
- Titel (Name der Vorlage), Nummer und Ausstellungsdatum;
- Inhalt mit den ausgefüllten Daten;
- einen Unterschriftsblock für jede Unterzeichnerrolle (Bild, Name und Amt);
- einen QR-Code unten rechts mit Nummer, Verein, Datum und Prüfcode;
- den **Prüfcode** unten links; wurde die Bescheinigung widerrufen oder ersetzt, steht unter der Nummer ein roter Hinweis mit Datum und Grund oder mit der Nummer der neuen Bescheinigung.

> Bei jedem Download wird eine SHA-256-Prüfsumme des PDF berechnet und gespeichert, aber weder auf das Dokument gedruckt noch in der Oberfläche angezeigt.

Die Spalte **Status** zeigt, ob die Bescheinigung **Gültig**, **Widerrufen** oder **Ersetzt** ist. Die Nummer der Bescheinigung ist ein Link: Er öffnet ihre Details mit Titel, Empfänger, Datum, Status und **Prüfcode**.

## 11.5 Bescheinigung widerrufen oder ersetzen

Eine irrtümlich ausgestellte Bescheinigung wird nicht gelöscht: Sie wird widerrufen oder ersetzt und bleibt mit dem Grund im Register.

1. Öffnen Sie auf der Registerkarte **Ausgestellt** die Bescheinigung über ihre Nummer.
2. Geben Sie den **Grund für Widerruf oder Ersatz** ein (Pflichtangabe: Ohne Grund bleiben die Schaltflächen deaktiviert).
3. Klicken Sie auf **Widerrufen**, um sie zurückzuziehen, oder auf **Ersetzen**, um sie zurückzuziehen und sofort eine neue mit neuer Nummer aus derselben Vorlage für dieselbe Person auszustellen. Bestätigen Sie.

Die neue Bescheinigung verwendet den aktuellen Text der Vorlage: Korrigieren Sie zuerst die Vorlage, wenn der Fehler dort lag. Eine widerrufene oder ersetzte Bescheinigung kann nicht erneut widerrufen oder ersetzt werden.

## 11.6 Bescheinigung prüfen

Auf der Registerkarte **Ausgestellt** prüft der Bereich **Bescheinigung prüfen** eine Bescheinigung, die Ihnen vorgelegt wird. Geben Sie die **Nummer** und den **Prüfcode** ein, die auf dem Dokument stehen (beide sind auch im QR-Code), und klicken Sie auf **Prüfen**. Die Antwort zeigt, ob die Bescheinigung gültig ist, für wen sie ausgestellt wurde und welcher Verein sie ausgestellt hat, oder ob sie widerrufen (mit Datum und Grund) oder ersetzt (mit der neuen Nummer) wurde.

> Die Antwort zeigt die vom Verein erfassten Daten: Vergleichen Sie sie mit dem Dokument. Weichen sie ab, wurde das Dokument verändert. Bescheinigungen aus früheren Versionen der App erhalten ihren Prüfcode beim ersten Download des PDF.
