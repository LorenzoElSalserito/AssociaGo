# 13. Jaarrekening

De pagina **Jaarrekening** berekent de jaarrekening van een jaar op basis van de transacties die in de boekhouding zijn geregistreerd.

## 13.1 Lijst van jaarrekeningen

De tabel toont **Jaar**, **Titel**, **Status** en **Nettoresultaat** (groen als het positief is, rood als het negatief is). Klik op een rij om de jaarrekening te openen. Het **prullenbak**-pictogram verwijdert haar, na bevestiging met **Jaarrekening verwijderen**. Een goedgekeurde jaarrekening is het document dat de vergadering heeft goedgekeurd: om haar te verwijderen typ je ook het jaar in het bevestigingsvenster.

## 13.2 Een jaarrekening berekenen

1. Druk op **Jaarrekening berekenen**.
2. Vul in het venster **Jaarrekening berekenen** het **Jaar** in.
3. Druk op **Berekenen**.

Het systeem neemt de transacties van 1 januari tot en met 31 december, groepeert ze per categorie (transacties zonder categorie gaan naar "Overige inkomsten" of "Overige uitgaven") en maakt de jaarrekening "Jaarrekening JAAR" aan. De titel en de algemene posten worden geschreven in de taal die de interface heeft op het moment van de berekening.

> Als er voor dat jaar al een jaarrekening bestaat, wordt die opnieuw berekend en overschreven, ook als ze al was goedgekeurd, en gaat ze terug naar een niet-goedgekeurde status.

## 13.3 Details

Bovenaan staan drie vakken: **Totale inkomsten**, **Totale uitgaven** en **Nettoresultaat**. Daaronder twee tabellen, **Inkomsten** en **Uitgaven**, met één rij per categorie en het totaal vetgedrukt (TOTALE INKOMSTEN, TOTALE UITGAVEN).

> De vergelijking met het vorige jaar wordt berekend, maar niet getoond, niet op de pagina en niet in de pdf.

## 13.4 Ondertekenaars

Bij het openen controleert het systeem automatisch of **Voorzitter**, **Secretaris** en **Penningmeester** een naam hebben in **Instellingen › Handtekeningen** of in het **Organogram** (**Instellingen › Verenigingsprofiel**). Ontbreekt er een, dan verschijnt de waarschuwing **Ondertekenaars ontbreken**, gevolgd door de functies als Engelse codes (president, secretary, treasurer).

## 13.5 Goedkeuring

**Goedkeuren** zet de jaarrekening op de status goedgekeurd. De knop blijft uitgeschakeld zolang er ook maar één van de drie ondertekenaars ontbreekt; na de goedkeuring verdwijnt hij.

> Goedkeuring maakt de jaarrekening niet onveranderlijk: ze kan nog steeds worden verwijderd of opnieuw berekend.

## 13.6 Pdf

**PDF downloaden** is in elke status beschikbaar, ook vóór de goedkeuring, en slaat het bestand `bilancio_YEAR.pdf` op in A4-formaat, in de taal van de interface (labels, datums en bedragen). Het bevat:
- de naam, het adres, de plaats en de fiscale code van de vereniging;
- de titel "JAARREKENING JAAR" en de periode;
- inkomsten en uitgaven per categorie met totalen;
- "EXPLOITATIEOVERSCHOT" of "EXPLOITATIETEKORT", beginvermogen en eindvermogen;
- een sectie "Handtekeningen" voor Voorzitter, Secretaris en Penningmeester: afbeelding van de handtekening uit **Instellingen › Handtekeningen** (hoofdstuk 16), naam en functie; zonder opgeslagen handtekening de naam uit het Organogram en een lege regel;
- datum en tijd van aanmaak en paginanummer.

> De pdf bevat geen logo en geen datum van goedkeuring.

Bij elke download wordt een SHA-256-controlegetal van de pdf berekend. De eerste 16 tekens verschijnen naast de status nadat je de pagina hebt verlaten en opnieuw hebt geopend.

> **Let op**: de jaarrekening is verplicht voor organisaties van de Italiaanse derde sector (Terzo Settore) en moet binnen de wettelijke termijnen door de ledenvergadering worden goedgekeurd (meestal vóór 30 april van het volgende jaar).
