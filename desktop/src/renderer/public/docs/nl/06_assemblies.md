# 6. Vergaderbeheer

Open **Vergaderingen** in de groep **Bestuur** van de zijbalk. Hier leg je de ledenvergaderingen, de aanwezigheid en de moties vast en download je de notulen.

## 6.1 Lijst van vergaderingen

Voor elke vergadering toont de tabel:
- titel en type;
- datum en tijd;
- quorum bij de eerste oproeping (als percentage);
- status.

**Vergaderingen zoeken...** filtert op titel. Klik op een rij of op **Details bekijken** om de detailpagina te openen; de andere acties zijn **Bewerken** en **Verwijderen**.

## 6.2 Een vergadering aanmaken

Druk op **Nieuwe vergadering** en vul in:
- **Titel** (verplicht) en **Beschrijving**.
- **Datum** (verplicht, met de tijd), **Begintijd** en **Eindtijd**.
- **Locatie**.
- **Type**: Gewoon of Buitengewoon.
- **Status**: Concept, Bijeengeroepen, Bezig, Afgesloten of Geannuleerd. De status wijzig je met de hand, door de vergadering te bewerken.
- **Voorzitter** en **Secretaris**: vrije tekst, niet gekoppeld aan de ledenlijst.
- **Quorum eerste oproeping (%)** en **Quorum tweede oproeping (%)**: standaardwaarden 50 en 33.
- **Opmerkingen**.

Druk op **Aanmaken** (of **Bijwerken** bij het bewerken).

## 6.3 Detailpagina

Bovenaan vind je de knoppen **Notulen** en **Bewerken** en vier indicatoren:
- **Status**;
- **Aanwezig**: deelnemers die als aanwezig zijn geregistreerd;
- **Volmacht**: deelnemers die met een volmacht zijn geregistreerd;
- **Quorum**: **Bereikt** of **Niet bereikt**.

Het quorum wordt berekend door de aanwezigen en de volmachten op te tellen en het totaal te vergelijken met het aantal actieve leden. Het is bereikt als het percentage de drempel van de eerste of van de tweede oproeping haalt: in de praktijk volstaat de laagste drempel.

Daaronder staan drie tabbladen.

### Deelnemers
Druk op **Aanwezigheid registreren** en vul in:
- **Lid kiezen** (verplicht);
- **Type deelname**: Aanwezig, Volmacht of Afwezig;
- **Rol**: Lid, Voorzitter, Secretaris of Stemopnemer;
- **Gevolmachtigde**: verschijnt alleen bij het type Volmacht; kies het lid dat de volmacht ontvangt;
- **Opmerkingen**.

Het tijdstip van registratie wordt automatisch opgeslagen. De tabel toont de naam van het lid, het type deelname, de rol en de gevolmachtigde. Met **Bewerken** (potloodpictogram) wijzig je lid, type, rol, gevolmachtigde en opmerkingen; met **Verwijderen** haal je de registratie weg.

> Aanwezigen en volmachten bepalen het quorum en het maximale aantal stemmen dat je bij elke motie kunt registreren: werk de aanwezigheid bij voordat je stemmen registreert.

### Moties
Druk op **Motie toevoegen** en vul in:
- **Titel** (verplicht) en **Beschrijving**;
- **Type stemming**: Gewone meerderheid, Gekwalificeerde meerderheid, Unanimiteit of Raadplegend;
- **Volgnummer**;
- **Gepland (op de agenda)**;
- **Opmerkingen**.

Druk op **Motie opslaan**. De tabel, gesorteerd op volgnummer, toont het type stemming, de stemmen en de **Uitslag**. De acties zijn **Stemming registreren**, **Bewerken** (alle velden van de motie) en **Verwijderen**.

**Stemming registreren** opent een venster met **Voor**, **Tegen** en **Onthoudingen**. Terwijl je typt, zie je de uitgebrachte stemmen tegenover het aantal stemgerechtigden (aanwezigen + volmachten) en de berekende uitslag. De getallen moeten geheel en niet negatief zijn, en het totaal mag niet groter zijn dan aanwezigen plus volmachten; als er niemand aanwezig is en er geen volmachten zijn, kan de stemming niet worden geregistreerd. Druk op **Stemming opslaan**; **Stemming wissen** zet de motie terug op **In behandeling**.

Het programma berekent de uitslag op basis van het type stemming:
- **Gewone meerderheid**: aangenomen als er meer stemmen voor dan tegen zijn (bij gelijke stemmen verworpen);
- **Gekwalificeerde meerderheid**: aangenomen met ten minste 2/3 stemmen voor van de uitgebrachte stemmen, onthoudingen meegerekend;
- **Unanimiteit**: aangenomen als er geen stemmen tegen zijn en ten minste één stem voor;
- **Raadplegend**: geen bindende uitslag; de motie wordt getoond als **Kennis genomen**.

Als je het type stemming wijzigt van een motie waarover al is gestemd, wordt de uitslag opnieuw berekend met de geregistreerde stemmen.

### Documenten
Druk op **Document toevoegen** en vul **Naam van het document** (verplicht), **Documenttype** (Notulen, Oproeping, Bijlage, Begroting), **Beschrijving** en **Verplicht document** in.

> Het veld **Bestand** is uitgeschakeld: bestanden uploaden is nog niet mogelijk, dus alleen de naam van het document wordt vastgelegd.

## 6.4 Notulen

**Notulen** downloadt een A4-pdf, in de taal van de interface, met:
- titel, type, datum, locatie, voorzitter en secretaris van de vergadering;
- quorum bij de eerste en tweede oproeping en of het is bereikt;
- de namen van de aanwezigen en van wie met een volmacht deelneemt, met wie de volmacht heeft ontvangen;
- voor elke motie, op volgorde: type stemming, stemmen voor, tegen en onthoudingen, uitslag (Aangenomen, Verworpen, Kennis genomen of Stemming volgt) en een eventueel besluit;
- de handtekeningen van de voorzitter en de secretaris.

Lange moties lopen door op de volgende pagina's. Voor de handtekeningen geldt wat hoofdstuk 16 beschrijft: de afbeelding uit **Instellingen › Handtekeningen** verschijnt alleen als de naam die bij de vergadering is ingevuld overeenkomt met die van de opgeslagen handtekening; anders blijft de lege regel staan om met de hand te ondertekenen.
