# 2. Mitgliederverwaltung

Der Bereich **Mitglieder** enthält die Stammdaten der im Verein eingeschriebenen Personen und ihre Mitgliedschaften.

## 2.1 Mitgliederliste

Die Tabelle zeigt Name, E-Mail, Rolle, Ablaufdatum und Status jedes Mitglieds.
- **Mitglieder suchen...** filtert nach Vorname, Nachname oder E-Mail.
- Die Aktionen jeder Zeile sind **Bearbeiten**, **Mitgliedschaft erneuern** und **Mitgliedschaft beenden**; für ehemalige Mitglieder **Wieder aufnehmen**. Ehemalige Mitglieder sind ausgeblendet: Der Schalter **… ehemalige Mitglieder anzeigen** blendet sie ein.
- Oben finden Sie **Mitgliederbuch**, **Datenschutzhinweis** und, falls das Update Daten zum Klären hinterlassen hat, einen Hinweis mit der Schaltfläche **Beginnen** (siehe 2.6).
- Bei Vereinen des Typs **ASD** wird auch der Status des sportärztlichen Attests angezeigt. Oben in der Liste weist ein Hinweis auf abgelaufene und innerhalb von 30 Tagen ablaufende Atteste hin.

## 2.2 Neues Mitglied und Bearbeiten

Klicken Sie auf **Mitglied hinzufügen** oder verwenden Sie *Neues Mitglied registrieren* im Dashboard bzw. „Neues Mitglied“ in der Funktionssuche (<kbd>Ctrl</kbd>+<kbd>K</kbd>).

### Stammdaten
- **Vorname**, **Nachname**, **Geburtsdatum** und **Geschlecht** sind Pflichtfelder.
- **Katastercode (z. B. H501)** ist der Code der Geburtsgemeinde (H501 steht für Rom).
- **Steuernummer** ist Pflicht. Die Schaltfläche **Berechnen** ermittelt sie aus Vorname, Nachname, Geburtsdatum, Geschlecht und Katastercode.
- Kontakt: **E-Mail**, **Telefon**, **Adresse**, **Stadt**, **PLZ**.

> **Ein Personenverzeichnis.** Jede Person erscheint nur einmal, auch wenn sie Mitglied mehrerer Vereine oder freiwillig tätig ist. Ist die eingegebene Steuernummer bereits erfasst, meldet AssociaGo das und verwendet dieselbe Person statt ein Duplikat anzulegen; ist sie bereits Mitglied dieses Vereins, wird das Speichern abgelehnt.

### Mitgliedschaft
- **Ausweisnummer**: freies Feld, aber im Verein eindeutig: Hat bereits ein anderes Mitglied diese Nummer, meldet die App das und speichert nicht. Leer gelassen, hat das Mitglied keinen Ausweis.
- **Registrierungsdatum (Zahlungseingang)**: Pflicht, darf nicht in der Zukunft liegen. Gilt auch als Zahlungsdatum.
- **Art / Ämter**: Sie können mehrere ankreuzen (Ordentliches Mitglied, Gründungsmitglied, Ehrenmitglied, Vorsitzende/r, Stellv. Vorsitzende/r, Schriftführer/in, Kassenwart/in, Vorstandsmitglied).

### Mitgliedsbeitrag
Nur bei einem neuen Mitglied legt **Zahlung des Mitgliedsbeitrags erfassen** auch die Einnahme in Finanzen an:
- vorgeschlagener Betrag 20,00 €, änderbar;
- Zahlungsmethode wählbar zwischen Bargeld, Banküberweisung, Kartenterminal / Karte und PayPal.

Beim Bearbeiten ist das Kästchen nicht verfügbar: Spätere Zahlungen werden in Finanzen erfasst. Das Format der Mitgliedsnummer und der Grundmitgliedsbeitrag aus den Einstellungen werden in diesem Formular noch nicht automatisch angewendet.

### Sportärztliches Attest (nur ASD)
Der Abschnitt **Sportärztliches Attest** erfasst:
- Art (Wettkampfmäßig oder Nicht-wettkampfmäßig);
- Ausstellungs- und Ablaufdatum;
- ausstellenden Arzt, Einrichtung und Notizen.

### Einwilligungen

Wenn Sie eine bereits erfasste Person bearbeiten, zeigt der Bereich **Einwilligungen**, worin sie eingewilligt hat: die Einwilligung, die **Rechtsgrundlage**, den Tag der Erteilung, **Gültig bis** und den Status (**Gültig**, **Abgelaufen** oder **Widerrufen**). Um eine hinzuzufügen, wählen Sie die **Einwilligung** (Informative E-Mails, Datenverarbeitung für die Mitgliedschaft, Fotos und Videos, Weitergabe der Daten an Dritte), die Rechtsgrundlage und bei Bedarf den letzten Gültigkeitstag und klicken dann auf **Einwilligung erfassen**. **Widerrufen** beendet die Einwilligung nach einer Bestätigung ab diesem Moment: Sie bleibt mit dem Widerrufsdatum im Verlauf. Bei einer neuen Person erscheint der Bereich nach dem ersten Speichern. Informative Nachrichten (Kapitel 15) erhalten nur Personen mit einer gültigen Einwilligung in informative E-Mails.

## 2.3 Erneuerung und Austritt

- **Mitgliedschaft erneuern** fragt nach Bestätigung und verschiebt den Ablauf auf **ein Jahr ab heute**. Die Erneuerung erfasst keine Zahlung: Den Beitrag in Finanzen erfassen.
- **Mitgliedschaft beenden** öffnet ein Formular mit dem Grund (**Austritt**, **Ausschluss**, **Tod**), dem **Austrittsdatum** (nicht vor der Aufnahme) und Anmerkungen für das Mitgliederbuch. Das Mitglied wird nicht gelöscht: Es bleibt im Verzeichnis und im Mitgliederbuch mit dem Austrittsdatum.
- **Wieder aufnehmen** öffnet die Mitgliedschaft eines ehemaligen Mitglieds erneut; das Mitgliederbuch vermerkt die Wiederaufnahme.

## 2.4 Import und Export (ODS, Excel, CSV, JSON)

Drücken Sie **Mitglieder importieren oder exportieren**, um das Panel zu öffnen.

### Massenimport mit einer Tabelle
1. Drücken Sie **Vorlage herunterladen (.ods)**: Sie ist im offenen, freien OpenDocument-Format und öffnet in LibreOffice und jeder Tabellenkalkulation. Wenn Sie Excel verwenden, drücken Sie **Excel-Vorlage (.xlsx)**: Der Inhalt ist derselbe. Die Datei hat drei Blätter:
   - **members**: das auszufüllende Blatt, eine Zeile pro Mitglied. Die erste Zeile enthält die Spaltennamen (nicht ändern), die zweite lesbare Bezeichnungen. Status und Geschlecht haben eine Auswahlliste.
   - **examples**: drei fertige Beispiele zum Kopieren, **werden nie importiert**:
     - *Mario Rossi*, vollständiges Mitglied mit Steuernummer, aktiv;
     - *Giulia Bianchi*, ohne Steuernummer und mit zwei Ämtern (`MEMBER,SECRETARY`, durch Komma getrennt);
     - *Luca Verdi*, **ausgetretenes** Mitglied: Status `RESIGNED`, mit Austrittsdatum und Grund.
   - **Anleitung**: was in jede Spalte gehört.
2. Füllen Sie das Blatt **members** aus, speichern Sie und wählen Sie die Datei unter **ODS-, Excel-, CSV- oder JSON-Datei**.
3. Drücken Sie **Vorschau erstellen**, prüfen Sie die Zusammenfassung und dann **Import bestätigen**.

Regeln:
- Pflicht sind Vorname, Nachname und Aufnahmedatum; bei Austrittsstatus (`RESIGNED`, `EXCLUDED`, `DECEASED`) auch das **Austrittsdatum**;
- Datumsangaben als `JJJJ-MM-TT` oder `TT/MM/JJJJ` oder als Datum der Tabellenkalkulation;
- eine Person wird **nur an der Steuernummer** erkannt. Hat eine Zeile dieselbe E-Mail wie eine erfasste Person, aber keine gemeinsame Steuernummer, wird sie als neue Person importiert und landet als mögliches Duplikat unter **Daten vervollständigen** zur Prüfung;
- ist eine Zeile ungültig, wird der Import blockiert und nichts geschrieben;
- bereits eingeschriebene Mitglieder werden übersprungen, ohne Daten zu überschreiben;
- höchstens 5000 Zeilen und 5 MB pro Datei.

### CSV und JSON
**CSV-Beispiel** / **JSON-Beispiel** laden dieselben Beispiele in diesen Formaten; **Exportieren** lädt alle aktuellen Mitglieder als ODS, Excel, CSV oder JSON. Im CSV-Export sind Zellen, die mit `=`, `+`, `-` oder `@` beginnen, geschützt, damit Tabellenkalkulationen sie nicht als Formeln ausführen.

## 2.5 Mitgliederbuch

Das **Mitgliederbuch** (Menü Personen oder Schaltfläche auf der Seite Mitglieder) ist das gesetzlich vorgeschriebene Verzeichnis der Aufnahmen und Austritte. AssociaGo schreibt es bei jeder Aufnahme, Datenänderung, jedem Austritt und jeder Wiederaufnahme selbst und lässt keine Zeilen löschen.
- Jede Mitgliedschaft hat eine **fortlaufende Nummer**, die Personendaten, den Ausweis, das Aufnahme- und das Austrittsdatum mit Grund.
- **Jahr** zeigt, wer in diesem Jahr Mitglied war (bis Jahresende aufgenommen und nicht vorher ausgetreten).
- **PDF exportieren** erzeugt das druckbare Verzeichnis, **CSV exportieren** die Datei für die Tabellenkalkulation.
- **Excel exportieren** erzeugt eine .xlsx-Datei, deren Daten und Zahlen sich sofort sortieren und filtern lassen; das letzte Blatt, **Hinweis**, nennt den Verein, das Erstellungsdatum und die Bitte, das Dokument zu prüfen.
- Zeilen *aus dem bisherigen Archiv übernommen* stammen aus der AssociaGo-Version vor dem Update.

## 2.6 Daten nach dem Update vervollständigen

Frühere Versionen führten Mitglieder, Ehrenamtliche und Benutzer in getrennten Archiven. Das Update fasst sie **ohne Datenverlust** in einem Verzeichnis zusammen: Personen werden nur dann selbst verknüpft, wenn die Steuernummer übereinstimmt. Was nicht sicher zugeordnet werden kann, landet unter **Daten vervollständigen** (Menü Personen), ein Fall nach dem anderen, links die Daten des alten Archivs, rechts das vorausgefüllte Formular.

Beispiele:
- **Mitglied vervollständigen**: *Anna Neri* stand in der alten Mitgliederliste ohne gültige Mitgliedschaft. Daten prüfen, Status und Aufnahmedatum wählen und **Mitgliedschaft erfassen** drücken; war sie kein Mitglied, **Nur im Personenverzeichnis, ohne Mitgliedschaft**.
- **Mögliches Duplikat**: *Marco Gialli* erscheint zweimal mit derselben E-Mail und ohne Steuernummer. Sind es verschiedene Personen, **Es sind verschiedene Personen** drücken.
- **Ärztliches Attest prüfen**: Das Attest ist eventuell der falschen Person zugeordnet. Bestätigen oder **Mit … verknüpfen** drücken.
- **Ehrenamtliche Person ohne Verein** und **Versammlungsteilnehmer**: Verknüpfung bestätigen oder korrigieren.

Ab Version 0.2.3 prüft das Update auch die Verknüpfungen zwischen den Daten und die Ausweisnummern:
- **Doppelter Ausweis**: Zwei Mitgliedschaften hatten dieselbe Nummer. Die Nummer bleibt bei der ersten; vergeben Sie der anderen eine neue oder lassen Sie sie vorerst ohne Nummer.
- **Verknüpfung entfernt**: Ein Datensatz verwies auf etwas, das nicht mehr existiert (zum Beispiel eine Buchung zu einer gelöschten Mitgliedschaft). Die Verknüpfung wurde entfernt und der bisherige Wert wird angezeigt; drücken Sie **Geprüft**.
- **Beiseitegelegt**: Ein Datensatz war ohne das Element geblieben, zu dem er gehörte (zum Beispiel eine Stimme zu einem gelöschten Antrag). Er wurde nicht gelöscht: Sie finden ihn vollständig unter **Aufbewahrte Daten**.
- **Ohne Verein**: Eine Versammlung oder ein Inventargegenstand ohne Verein gespeichert. Ordnen Sie ihn dem geöffneten Verein zu.

**Später** verschiebt einen Fall. Gelöste Fälle bleiben unten mit ihrem Ergebnis aufgelistet.

**Zwei Einträge zusammenzuführen ist der letzte Ausweg.** Es steht unter **Weitere Optionen**: Nur verwenden, wenn zwei Einträge wirklich dieselbe Person sind und sich die Daten nicht anders korrigieren lassen. Den zu behaltenden Eintrag wählen und bestätigen; die Verknüpfungen des anderen gehen auf ihn über, eine Kopie des entfernten Eintrags bleibt im Verlauf. Abgelehnt wird die Zusammenführung bei unterschiedlichen Steuernummern oder wenn beide Mitglied desselben Vereins sind.

## 2.7 Datenschutzhinweis

Jede erfasste Person muss den Datenschutzhinweis (Art. 13-14 DSGVO) erhalten und ihn für die Einwilligungen unterschreiben. **AssociaGo erledigt das nicht für Sie: Es liegt in Ihrer Verantwortung und der Ihres Vereins.**
- Beim ersten Öffnen der Seite Mitglieder eines Vereins erscheint ein Hinweis: Zum Fortfahren die Kenntnisnahme ankreuzen.
- Bei jedem Speichern einer **entfernten Datenbank** in den Einstellungen erscheint der Hinweis erneut, weil die Daten auf dem Server eines Dritten liegen: im Hinweis angeben und den Anbieter als Auftragsverarbeiter benennen (Art. 28 DSGVO).
- **Vorlage herunterladen (.odt)** liefert einen anpassbaren Hinweis (öffnet in LibreOffice oder Word): Texte in [eckigen Klammern] ersetzen und von Ihrer Datenschutzstelle prüfen lassen. Die Schaltfläche **Datenschutzhinweis** auf der Seite Mitglieder öffnet ihn jederzeit. Die Vorlage ist auf Italienisch.

> Der druckbare Mitgliedsausweis ist in der Oberfläche noch nicht verfügbar.
