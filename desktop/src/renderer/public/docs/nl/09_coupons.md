# 9. Kortingscodes en kortingen

Kortingscodes geven korting op activiteiten en evenementen. Je beheert ze via het item **Kortingscodes** in de groep **Administratie** van de zijbalk.

Op de pagina van een activiteit of een evenement opent de knop **Geldige kortingscodes** de lijst van kortingscodes die voor die activiteit of dat evenement gelden (actief of niet: zie de kolom **Status**); **Alle kortingscodes tonen** brengt je terug naar de volledige lijst.

## 9.1 Lijst van kortingscodes

Voor elke kortingscode toont de tabel:
- **Code**;
- **Korting**: percentage of bedrag in euro, met het minimumbedrag als dat is ingesteld;
- **Geldigheid**: begin- en einddatum (∞ als de code niet verloopt);
- **Keren gebruikt**: inschrijvingen die met de kortingscode zijn opgeslagen, tegenover het toegestane maximum (∞ als er geen grens is);
- **Status**: **Actief** of **Inactief**.

De acties op elke rij zijn **Bewerken** en **Verwijderen**.

## 9.2 Een kortingscode aanmaken

Druk op **Kortingscode toevoegen** en vul in:
- **Kortingscode** (verplicht), bijv. ZOMER2026.
- **Beschrijving**.
- **Type korting**: Percentage of Vast bedrag.
- **Waarde van de korting** (verplicht).
- **Begindatum** (standaard vandaag) en **Einddatum**.
- **Max. aantal keren gebruik (0 voor onbeperkt)**.
- **Minimumbedrag**.
- **Geldige activiteiten** en **Geldige evenementen**: meervoudige keuze. Kies je ten minste één activiteit of evenement, dan geldt de kortingscode alleen voor de gekozen items; laat beide lijsten leeg om hem overal geldig te maken.
- **Actief**.

Druk op **Kortingscode opslaan**.

## 9.3 Gebruik

Je voert de code in het veld **Kortingscode** van het formulier **Deelnemer toevoegen** in, zowel bij activiteiten als bij evenementen (leden en gasten). Hoofdletters en kleine letters maken niet uit. Druk op **Toepassen** om prijs, korting en **te betalen bedrag** te zien voordat je opslaat.

De uitgangsprijs is:
- bij activiteiten de prijs van de activiteit;
- bij evenementen de prijs voor leden voor leden en de prijs voor niet-leden voor gasten.

Een procentuele korting wordt op de cent afgerond; een vaste korting is nooit hoger dan de prijs, zodat het te betalen bedrag nooit onder nul komt.

De kortingscode wordt met een melding geweigerd als:
- de code niet bestaat binnen de vereniging;
- ze niet **Actief** is;
- het vandaag vóór de **Begindatum** of na de **Einddatum** is (de einddatum telt mee);
- ze het **Max. aantal keren gebruik** heeft bereikt (0 = onbeperkt);
- de prijs lager is dan het **Minimumbedrag**;
- ze niet geldt voor de gekozen activiteit of het gekozen evenement (zie 9.2).

Bij het opslaan controleert het programma de kortingscode opnieuw: als ze intussen niet meer geldig is, wordt de inschrijving niet opgeslagen. Is ze geldig, dan houdt de deelnemer de kortingscode, de korting en het te betalen bedrag, en gaat **Keren gebruikt** met 1 omhoog. De kortingscode verschijnt als label in de tabel met deelnemers en **Opbrengst** gebruikt het verminderde bedrag.

> Een deelnemer verwijderen geeft het gebruik **niet** terug: de teller telt de gebruikte kortingscodes, ook voor inschrijvingen die later zijn verwijderd. Verhoog zo nodig het **Max. aantal keren gebruik** in het bewerkformulier.
