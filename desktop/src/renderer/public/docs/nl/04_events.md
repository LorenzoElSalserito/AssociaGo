# 4. Evenementenbeheer

De pagina **Evenementen** verzamelt feesten, bijeenkomsten, inzamelingsacties en conferenties. De knop **Kortingscodes** bovenaan opent de kortingscodes (zie hoofdstuk 9).

## 4.1 Lijst van evenementen

Voor elk evenement toont de tabel:
- titel;
- datum;
- locatie;
- status.

**Evenementen zoeken...** filtert de lijst. Elke rij heeft de acties **Details bekijken**, **Bewerken** en **Verwijderen**.

## 4.2 Een evenement aanmaken

Druk op **Evenement toevoegen** en vul in:
- **Naam van het evenement** en **Type**, allebei verplicht. De types zijn Bijeenkomst / vergadering, Feest, Inzamelingsactie, Congres, Conferentie, Overig.
- **Status**: Gepland, Bevestigd, Bezig, Afgerond of Geannuleerd. Geannuleerde evenementen staan niet bij de komende evenementen op het Dashboard.
- **Begindatum** (verplicht), **Begintijd**, **Einddatum**, **Eindtijd**.
- **Locatie**, **Adres** en **Beschrijving**.
- **Prijs voor leden** en **Prijs voor niet-leden**.
- **Max. aantal deelnemers**. Laat je het leeg, dan zijn de plaatsen onbeperkt.
- De opties **Openbaar evenement**, **Inschrijving vereist** en **Factuur aanmaken**.

## 4.3 Detailpagina

### Indicatoren
- **Ingeschreven**: aantal inschrijvingen, zonder de geannuleerde en de wachtlijst.
- **Aangemeld**: aantal deelnemers dat zich bij aankomst heeft aangemeld.
- **Opkomstpercentage**: aangemeld gedeeld door ingeschreven.
- **Opbrengst**: som van de geregistreerde betalingen; voor wie als Betaald is gemarkeerd zonder geregistreerd bedrag telt het verschuldigde bedrag, al verminderd met de korting.

### Deelnemers
**Deelnemer toevoegen** biedt twee **soorten deelnemers**:
- **Lid**: gekozen uit de ledenlijst.
- **Gast (extern)**: je voert naam en e-mailadres in.

Het verschuldigde bedrag is de **Prijs voor leden** voor leden en de **Prijs voor niet-leden** voor gasten. Het optionele veld **Kortingscode** past een korting toe (zie 9.3); de tabel toont het verschuldigde bedrag en, als er een is gebruikt, de kortingscode met de korting.

Voor elke deelnemer toont de tabel status, aanwezigheid en betaling, met de actie om te verwijderen. Het veld **Deelnemer zoeken op naam of e-mailadres** filtert de rijen: handig bij de ingang met lange lijsten.

Op elke rij:
- **Aanmelden**: markeert de deelnemer als aanwezig en legt het tijdstip van aankomst vast, dat onder de knop wordt getoond. De knop wordt **Aangemeld**; druk er nog eens op om de aanmelding ongedaan te maken. Deelnemers van wie de inschrijving is geannuleerd, kunnen zich niet aanmelden.
- **Betaalstatus**: kies in het menu op de rij Openstaand, Betaald, Kwijtgescholden of Terugbetaald. De wijziging wordt meteen opgeslagen.

Na elke actie worden de indicatoren bovenaan bijgewerkt.

### Certificaten
Kies een sjabloon en druk op **In bulk uitgeven**: elke deelnemer die als lid is ingeschreven, krijgt een certificaat. Externe gasten krijgen geen certificaat op naam.

### CSV-import
Hier importeer je deelnemers uit een CSV-bestand. De werkwijze (voorbeeld, daarna bevestigen) is dezelfde als bij activiteiten: zie hoofdstuk 3.
