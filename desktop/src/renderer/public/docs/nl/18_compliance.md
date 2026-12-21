# 18. Naleving en audit

De hulpmiddelen voor naleving die vandaag beschikbaar zijn, staan in het tabblad **Instellingen › Verenigingsgegevens**: de locaties, de officiële documenten en de termijnen van de vereniging, en het register van verzoeken over persoonsgegevens.

**Auditlogboek.** AssociaGo legt automatisch elke **aanmaak**, **wijziging** en **verwijdering** van de belangrijkste gegevens vast: leden en lidmaatschappen, transacties en facturen, activiteiten, evenementen en deelnemers, vergaderingen en moties, inventaris en uitleningen, vrijwilligers, diensten en onkostenvergoedingen, kortingscodes, begrotingen, jaarrekeningen, certificaten, communicatie, verenigingsprofiel, handtekeningen en database-instellingen.

Om het te raadplegen open je **Instellingen › Auditlogboek**. De tabel, te beginnen bij de meest recente regel, toont:
- **Datum en tijd** van de handeling;
- **Onderdeel** (bijvoorbeeld Leden, Financiën, Evenementen);
- **Actie**: Aangemaakt, Bijgewerkt of Verwijderd;
- **Gegeven**: het soort gegeven en het identificatienummer;
- **Details**: bij wijzigingen de namen van de gewijzigde velden.

Je kunt filteren op **Onderdeel**, **Actie** en periode (**Van**, **Tot**); **Filters wissen** brengt je terug naar de volledige lijst. De regels zijn verdeeld over pagina's van 25.

Wat **niet** wordt vastgelegd:
- de waarden van de velden, niet vóór en niet na de wijziging: alleen hun namen;
- wachtwoorden, toegangscodes, inloggegevens van de database, afbeeldingen van logo en handtekeningen;
- wie de handeling heeft uitgevoerd: de toegang is per vereniging, niet per afzonderlijke gebruiker.

> Elke vereniging ziet alleen haar eigen logboek. Het logboek kan niet vanuit de app worden bewerkt en wordt samen met de vereniging verwijderd.

**Geëxporteerde documenten.** Elke pdf en elk Excel-bestand van de app (lidkaarten, ontvangstbewijzen, financiële verslagen, lijsten, verslagen, notulen, certificaten, jaarrekeningen, ledenregister) krijgt een nummer in de vorm **JAAR-NNNNNN**. In de voettekst van elke pdf staan de gegevens van de vereniging, het paginanummer, de waarschuwing om het document te controleren en rechts het nummer en de datum en tijd waarop het is gemaakt; in Excel-bestanden staan dezelfde gegevens op het blad **Let op**. De bestandsnaam vermeldt soort, detail, datum en tijd, bijvoorbeeld *ontvangstbewijs_42_20261212_213005.pdf*.

Onder het auditlogboek toont **Geëxporteerde documenten** de documenten, nieuwste eerst, met **Nummer**, **Type**, **Bestandsnaam** en **Gemaakt op**. Kies bij **Een bestand controleren** een pdf-, Excel- of csv-bestand: de app berekent de digitale vingerafdruk (SHA-256) en vergelijkt die met de vastgelegde. Is het bestand identiek aan een document dat de vereniging heeft geëxporteerd, dan zie je nummer, type en datum; is het ook maar een beetje gewijzigd, dan wordt het niet herkend. Het bestand blijft op de computer en wordt naar niemand gestuurd.

## 18.1 Locaties

Vul de rij bovenaan in en druk op **Toevoegen**:
- type: **Statutaire zetel**, **Vestiging** of **Projectlocatie**;
- **Naam**, **Adres**, **Plaats** en provincie (**Prov.**).

De tabel toont **Type**, **Naam**, **Adres** en **Contactgegevens**. De prullenbak verwijdert de locatie.

> De kolom **Contactgegevens** blijft leeg: het formulier heeft geen velden voor telefoon en e-mailadres van de locatie.

## 18.2 Documenten

Om de statuten, reglementen en andere akten te archiveren:
1. kies het type: **Statuten**, **Reglement** of **Bijlage**;
2. vul een **Titel** in;
3. kies het bestand en druk op **Uploaden**.

Het bestand wordt gekopieerd naar de gegevensmap van AssociaGo. De tabel toont **Type**, **Titel** en, in de kolom **Bestand**, het pad waar het is opgeslagen. De prullenbak verwijdert zowel de rij als het gekopieerde bestand.

> Je kunt het document niet vanuit de app openen of downloaden: om het te raadplegen, open je het bestand via het getoonde pad.

## 18.3 Termijnen

Om verplichtingen bij te houden, zoals het verlengen van verzekeringen, belastingaangiften of verplichte vergaderingen:
- **Titel** en vervaldatum;
- categorie: **Belastingen**, **Juridisch**, **Bestuur**, **Verzekering** of **Overig**;
- een numeriek veld, vooraf ingesteld op 30: het aantal dagen van tevoren dat je wilt worden herinnerd.

Druk op **Toevoegen**. De tabel toont **Titel**, **Vervaldatum**, **Categorie** en **Status**. Als de verplichting is vervuld, druk je op **Markeren als afgerond**: de termijn wordt afgerond en de knop verdwijnt. De prullenbak verwijdert de termijn.

> Termijnen zijn een geheugensteun die je met de hand controleert. Het aantal dagen van tevoren wordt opgeslagen, maar de app stuurt geen waarschuwingen of meldingen, wijst niet op verlopen termijnen en maakt terugkerende termijnen niet opnieuw aan.

> Verwijderen in dit tabblad (locaties, documenten, termijnen) vraagt altijd om bevestiging, met de naam van de rij die je verwijdert, en kan niet ongedaan worden gemaakt.

## 18.4 Verzoeken over persoonsgegevens

Vraagt iemand zijn of haar gegevens in te zien, te corrigeren, te wissen, te beperken of te ontvangen, of maakt iemand bezwaar tegen het gebruik, leg het verzoek dan vast onderaan het tabblad **Instellingen › Verenigingsgegevens**, in het vak **Verzoeken over persoonsgegevens**:
- **Persoon**: wie het verzoek deed;
- **Type**: **Inzage**, **Rectificatie**, **Wissing**, **Beperking**, **Overdraagbaarheid** of **Bezwaar**;
- **Ontvangen op**: de datum van ontvangst (niet in de toekomst);
- **Details**: wat er gevraagd wordt, optioneel.

Klik op **Toevoegen**. De termijn verloopt een maand na ontvangst. De tabel toont **Ontvangen op**, **Persoon**, **Type**, **Termijn** (of de afsluitdatum) en **Status**: **Open**, **Verlengd**, **Te laat** zodra de termijn verstreken is, **Afgehandeld** of **Afgewezen**. Het getal naast de titel telt de verzoeken die nog open zijn.

- **Verlengen** (één keer): geef de reden; de termijn wordt drie maanden na ontvangst. De reden moet binnen de eerste maand aan de persoon worden meegedeeld.
- **Afsluiten**: kies **Afgehandeld** of **Afgewezen** en beschrijf wat er gedaan is; bij een afwijzing de reden en de regel die haar rechtvaardigt (bijvoorbeeld gegevens die wettelijk bewaard moeten worden, zoals het ledenregister).
- **Nu anonimiseren** (alleen beheerder en voorzitter, alleen verzoeken om wissing): heeft de persoon bij geen enkele vereniging nog een actief lidmaatschap, dan worden de gegevens meteen geanonimiseerd, zonder de 15 jaar af te wachten (zie 18.5). Kies de persoon als het verzoek nog niet aan een kaart gekoppeld is, controleer de voorgestelde uitkomst en druk op **Anonimiseren en verzoek afsluiten**: het verzoek wordt **Afgehandeld** en het ledenregister bewaart de naam, zoals de wet vereist.

> Verzoeken kunnen niet verwijderd worden: het register toont hoe en wanneer de vereniging heeft geantwoord. Elke vastlegging en wijziging staat in het auditlogboek, gebied **Privacy**. De app houdt het register bij; het antwoord zelf (kopie van de gegevens, correcties, wissingen) bereid je apart voor.

## 18.5 Bewaren van persoonsgegevens

Wie met geen enkele vereniging meer een band heeft, blijft **15 jaar** na het einde van de laatste band bewaard; daarna worden de gegevens geanonimiseerd. Het einde van de band is het laatste van: vertrek, verlopen of laatste verlenging van het lidmaatschap en laatste inschrijving voor een activiteit of evenement, bij elke vereniging die de app beheert. Wie nog een actief of geschorst lidmaatschap heeft, wordt nooit voorgesteld.

Het blok **Bewaren van persoonsgegevens**, onderaan **Instellingen › Verenigingsgegevens**, toont de personen die die termijn hebben bereikt met de datum **Einde van de laatste band**, en telt de gasten van evenementen die uiterlijk op die datum eindigden. Niets gebeurt vanzelf:
1. laat de te anonimiseren personen geselecteerd (vink wie langer bewaard moet worden uit);
2. klik op **Anonimiseren** en typ ter bevestiging het getoonde getal.

Wat er gebeurt:
- voor- en achternaam worden een code zoals *ANON-000042*; fiscale code, contactgegevens, adres, geboortedatum en -plaats worden verwijderd;
- medische attesten en hun bestanden worden verwijderd; notities bij vrijwilligerswerk, lidmaatschappen en inschrijvingen worden leeggemaakt;
- gasten van evenementen houden alleen een code en hun inschrijving, zonder naam of e-mail;
- de gegevens van de persoon kunnen niet meer worden gewijzigd.

Wat blijft: het **ledenregister**, dat de wet verplicht stelt, met de namen; de boekingen en ontvangstbewijzen; het auditlogboek, waarin de handeling verschijnt als **Anonimisering**.

> Anonimiseren kan niet ongedaan worden gemaakt. Bestaande back-ups bevatten de oude gegevens tot de rotatie ze vervangt.
