# 18. Compliance und Audit

Die derzeit verfügbaren Compliance-Werkzeuge befinden sich in der Registerkarte **Einstellungen › Register**: Standorte, institutionelle Dokumente und Fristen des Vereins sowie das Register der Anfragen zu personenbezogenen Daten.

**Änderungsprotokoll.** AssociaGo erfasst automatisch jede **Erstellung**, **Änderung** und **Löschung** der wichtigsten Daten: Mitglieder und Mitgliedschaften, Buchungen und Rechnungen, Aktivitäten, Veranstaltungen und Teilnehmer, Versammlungen und Anträge, Inventar und Ausleihen, Ehrenamtliche, Schichten und Erstattungen, Gutscheine, Haushaltspläne, Jahresabschlüsse, Bescheinigungen, Mitteilungen, Vereinsprofil, Unterschriften und Datenbankeinstellungen.

Zum Einsehen öffnen Sie **Einstellungen › Protokoll**. Die Tabelle zeigt, beginnend mit dem neuesten Eintrag:
- **Datum und Uhrzeit** des Vorgangs;
- **Bereich** (zum Beispiel Mitglieder, Finanzen, Veranstaltungen);
- **Aktion**: Erstellt, Geändert oder Gelöscht;
- **Datensatz**: die Art der Daten und ihre Kennnummer;
- **Details**: bei Änderungen die Namen der geänderten Felder.

Sie können nach **Bereich**, **Aktion** und Datumsbereich (**Von**, **Bis**) filtern; **Filter zurücksetzen** kehrt zur vollständigen Liste zurück. Die Einträge sind in Seiten zu 25 aufgeteilt.

Was **nicht** erfasst wird:
- die Werte der Felder, weder vor noch nach der Änderung: nur ihre Namen;
- Passwörter, Zugangscodes, Datenbank-Zugangsdaten, Bilder von Logos und Unterschriften;
- wer den Vorgang ausgeführt hat: Die Anmeldung erfolgt pro Verein, nicht pro Benutzer.

> Jeder Verein sieht nur sein eigenes Protokoll. Das Protokoll kann in der App nicht bearbeitet werden und wird zusammen mit dem Verein gelöscht.

**Exportierte Dokumente.** Jedes PDF und jede Excel-Datei der App (Mitgliedsausweise, Quittungen, Finanzberichte, Listen, Berichte, Protokolle, Bescheinigungen, Jahresabschlüsse, Mitgliederbuch) erhält eine Nummer im Format **JAHR-NNNNNN**. In der Fußzeile jedes PDF stehen die Angaben des Vereins, die Seitenzahl, der Hinweis, das Dokument zu prüfen, und rechts die Nummer sowie Datum und Uhrzeit der Erstellung; in Excel-Dateien stehen dieselben Angaben im Blatt **Hinweis**. Der Dateiname nennt Art, Detail, Datum und Uhrzeit, zum Beispiel *quittung_42_20261212_213005.pdf*.

Unter dem Änderungsprotokoll listet **Exportierte Dokumente** die Dokumente vom neuesten an mit **Nummer**, **Typ**, **Dateiname** und **Erstellt am** auf. Wählen Sie unter **Datei prüfen** eine PDF-, Excel- oder CSV-Datei: Die App berechnet ihren digitalen Fingerabdruck (SHA-256) und vergleicht ihn mit den gespeicherten. Ist die Datei mit einem vom Verein exportierten Dokument identisch, sehen Sie Nummer, Typ und Datum; wurde sie auch nur geringfügig verändert, wird sie nicht erkannt. Die Datei bleibt auf dem Computer und wird an niemanden gesendet.

## 18.1 Standorte

Füllen Sie die Zeile oben aus und klicken Sie auf **Hinzufügen**:
- Typ: **Rechtssitz**, **Betriebssitz** oder **Projektsitz**;
- **Name**, **Adresse**, **Stadt** und Provinz (**Prov.**).

Die Tabelle zeigt **Typ**, **Name**, **Adresse** und **Kontakte**. Der Papierkorb löscht den Standort.

> Die Spalte **Kontakte** bleibt leer: Das Formular hat keine Felder für Telefon und E-Mail des Standorts.

## 18.2 Dokumente

Um Statut, Satzungen und andere Unterlagen zu archivieren:
1. Wählen Sie den Typ: **Statut**, **Satzung** oder **Anhang**;
2. geben Sie einen **Titel** ein;
3. wählen Sie die Datei und klicken Sie auf **Hochladen**.

Die Datei wird in den Datenordner von AssociaGo kopiert. Die Tabelle zeigt **Typ**, **Titel** und in der Spalte **Datei** den Pfad, unter dem sie gespeichert ist. Der Papierkorb löscht sowohl die Zeile als auch die kopierte Datei.

> In der App kann das Dokument nicht geöffnet oder heruntergeladen werden: Um es einzusehen, öffnen Sie die Datei über den angegebenen Pfad.

## 18.3 Fristen

Um Pflichten wie Versicherungsverlängerungen, Erklärungen oder Pflichtversammlungen festzuhalten:
- **Titel** und Fälligkeitsdatum;
- Kategorie: **Steuerlich**, **Rechtlich**, **Governance**, **Versicherung** oder **Andere**;
- ein Zahlenfeld, voreingestellt auf 30: die Tage der Vorwarnung.

Klicken Sie auf **Hinzufügen**. Die Tabelle zeigt **Titel**, **Fälligkeitsdatum**, **Kategorie** und **Status**. Ist die Pflicht erledigt, klicken Sie auf **Als erledigt markieren**: Die Frist wechselt auf erledigt und die Schaltfläche verschwindet. Der Papierkorb löscht sie.

> Die Fristen sind eine Erinnerung, die von Hand eingesehen werden muss. Die Tage der Vorwarnung werden gespeichert, aber die App verschickt weder Hinweise noch Benachrichtigungen, markiert keine überschrittenen Fristen und legt wiederkehrende Fristen nicht neu an.

> Löschvorgänge in dieser Registerkarte (Standorte, Dokumente, Fristen) fragen immer nach einer Bestätigung, die die zu löschende Zeile nennt, und können nicht rückgängig gemacht werden.

## 18.4 Anfragen zu personenbezogenen Daten

Wenn eine Person verlangt, ihre Daten einzusehen, zu berichtigen, zu löschen, einzuschränken oder zu erhalten, oder der Verwendung widerspricht, erfassen Sie die Anfrage unten im Reiter **Einstellungen › Register**, im Bereich **Anfragen zu personenbezogenen Daten**:
- **Person**: wer die Anfrage gestellt hat;
- **Typ**: **Auskunft**, **Berichtigung**, **Löschung**, **Einschränkung**, **Übertragbarkeit** oder **Widerspruch**;
- **Eingegangen am**: das Eingangsdatum (nicht in der Zukunft);
- **Details**: worum es geht, optional.

Klicken Sie auf **Hinzufügen**. Die Frist endet einen Monat nach Eingang. Die Tabelle zeigt **Eingegangen am**, **Person**, **Typ**, **Frist** (oder das Abschlussdatum) und **Status**: **Offen**, **Verlängert**, **Überfällig** nach Ablauf der Frist, **Erledigt** oder **Abgelehnt**. Die Zahl neben dem Titel zählt die noch offenen Anfragen.

- **Verlängern** (nur einmal): Geben Sie den Grund an; die Frist verschiebt sich auf drei Monate nach Eingang. Der Grund muss der Person innerhalb des ersten Monats mitgeteilt werden.
- **Abschließen**: Wählen Sie **Erledigt** oder **Abgelehnt** und beschreiben Sie, was getan wurde; bei einer Ablehnung den Grund und die Vorschrift, die ihn rechtfertigt (zum Beispiel Daten, die gesetzlich aufzubewahren sind, wie das Mitgliederbuch).
- **Jetzt anonymisieren** (nur Administrator und Vorsitz, nur bei Löschanfragen): Hat die Person in keinem Verein mehr eine aktive Mitgliedschaft, werden ihre Daten sofort anonymisiert, ohne die 15 Jahre abzuwarten (siehe 18.5). Wählen Sie die Person, falls die Anfrage noch keinem Datensatz zugeordnet ist, prüfen Sie das vorgeschlagene Ergebnis und drücken Sie **Anonymisieren und Anfrage abschließen**: Die Anfrage wird **Erledigt**, und das Mitgliederverzeichnis behält den Namen, wie es das Gesetz verlangt.

> Anfragen lassen sich nicht löschen: Das Register belegt, wie und wann der Verein geantwortet hat. Jede Erfassung und Änderung erscheint im Änderungsprotokoll, Bereich **Datenschutz**. Die App führt das Register; die Antwort selbst (Kopie der Daten, Berichtigungen, Löschungen) wird separat vorbereitet.

## 18.5 Aufbewahrung personenbezogener Daten

Wer mit keinem Verein mehr verbunden ist, bleibt **15 Jahre** nach dem Ende der letzten Beziehung gespeichert; danach werden die Daten anonymisiert. Das Ende der Beziehung ist das späteste von: Austritt, Ablauf oder letzte Verlängerung der Mitgliedschaft und letzte Anmeldung zu einer Aktivität oder Veranstaltung, in jedem Verein, den die App verwaltet. Wer noch eine aktive oder ruhende Mitgliedschaft hat, wird nie vorgeschlagen.

Der Bereich **Aufbewahrung personenbezogener Daten** unten in **Einstellungen › Register** listet die Personen auf, die diesen Zeitpunkt erreicht haben, mit dem **Ende der letzten Beziehung**, und zählt die Gäste von Veranstaltungen, die bis zu diesem Datum endeten. Nichts geschieht von selbst:
1. Lassen Sie die zu anonymisierenden Personen ausgewählt (entfernen Sie das Häkchen bei allen, die länger aufbewahrt werden müssen);
2. Klicken Sie auf **Anonymisieren** und geben Sie zur Bestätigung die angezeigte Zahl ein.

Was geschieht:
- Vor- und Nachname werden zu einem Code wie *ANON-000042*; Steuernummer, Kontaktdaten, Anschrift, Geburtsdatum und -ort werden gelöscht;
- ärztliche Bescheinigungen und ihre Dateien werden gelöscht; Notizen zu Ehrenamt, Mitgliedschaften und Anmeldungen werden geleert;
- Gäste von Veranstaltungen behalten nur einen Code und ihre Anmeldung, ohne Namen und E-Mail;
- der Datensatz der Person kann nicht mehr bearbeitet werden.

Was bleibt: das gesetzlich vorgeschriebene **Mitgliederverzeichnis** mit den Namen; Buchungen und Quittungen; das Änderungsprotokoll, in dem der Vorgang als **Anonymisierung** erscheint.

> Die Anonymisierung lässt sich nicht rückgängig machen. Bereits erstellte Sicherungen enthalten die alten Daten, bis die Rotation sie ersetzt.
