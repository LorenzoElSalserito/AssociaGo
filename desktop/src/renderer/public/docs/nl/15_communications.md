# 15. Communicatie

Op de pagina **Communicatie** (zijbalk, groep **Bestuur**) stel je e-mails aan leden op en verstuur je ze. De pagina heeft twee tabbladen: **Berichten** en **Sjablonen**; naast elk tabblad toont een teller hoeveel items het bevat.

## 15.1 Sjablonen

Druk in het tabblad **Sjablonen** op **Nieuw sjabloon** en vul in:
- **Naam** (verplicht; zonder naam blijft de knop **Aanmaken** uitgeschakeld);
- **Onderwerp**;
- **Berichttekst**: het bericht, geschreven met de opmaakknoppen erboven: kop, vet, cursief, lijst met opsommingstekens en genummerde lijst, link (alleen web- of e-mailadressen) en opmaak wissen. **Veld invoegen** zet `{{name}}` (voornaam en achternaam van de ontvanger) of `{{associationName}}` (naam van de vereniging) op de plek van de cursor; ze worden bij het verzenden ingevuld. Geplakte tekst komt zonder opmaak binnen, en vanuit de tekst brengt Alt+F10 je naar de knoppen.

De tabel toont **Naam van het sjabloon** en **Onderwerp**. De acties op elke rij zijn bewerken (potlood, daarna **Opslaan**) en verwijderen (prullenbak, met bevestiging).

## 15.2 Een bericht opstellen

Druk in het tabblad **Berichten** op **Nieuw bericht**.
- **Sjabloon toepassen**: verschijnt alleen als er ten minste één sjabloon bestaat en alleen bij nieuwe berichten. Kopieert het onderwerp en de tekst van het sjabloon naar het bericht.
- **Onderwerp** (verplicht).
- **Naam van de afzender** en **E-mailadres van de afzender**. Het e-mailadres wordt de afzender van het bericht; laat je het leeg, dan wordt `noreply@associago.local` gebruikt. De naam van de afzender wordt opgeslagen, maar verschijnt niet in de e-mail.
- **Filter op groep**: vrij tekstveld. Bevat het het woord `active`, dan gaat het bericht alleen naar leden met een actief lidmaatschap; elke andere tekst, of een leeg veld, betekent alle leden van de vereniging met een e-mailadres.
- **Doel van het bericht**: een **Verenigingsbericht** (uitnodigingen, contributie, termijnen en het verenigingsleven) gaat naar alle leden; **Informatief of promotioneel** (nieuwsbrieven en promoties) gaat alleen naar wie een geldige toestemming voor informatieve e-mails heeft (hoofdstuk 2, Toestemmingen). Een nieuw bericht begint als Verenigingsbericht. Verander je het doel of het filter van een concept, dan worden de ontvangers opnieuw bepaald.
- **Berichttekst**, met dezelfde editor en dezelfde velden als bij sjablonen.

Druk op **Aanmaken**. Het bericht begint met de status **Concept**.

De tabel met berichten toont **Onderwerp**, **Status**, het aantal **Ontvangers** en de **Datum** van aanmaak. Alleen concepten kunnen worden bewerkt (potlood); de prullenbak verwijdert het bericht na bevestiging.

## 15.3 Ontvangers en verzenden

Klik op een bericht om de details te openen. Bij een concept:
1. druk op **Ontvangers bepalen**: de app stelt de lijst samen uit de leden van de vereniging, op basis van het Filter op groep, en toont hoeveel ontvangers er zijn gevonden. Elk e-mailadres komt maar één keer voor; druk je er nog eens op, dan wordt de lijst helemaal opnieuw opgebouwd. Bij een informatief bericht blijft wie geen geldige toestemming heeft in de lijst staan met de status **Uitgesloten: geen toestemming** en ontvangt niets; de toestemming wordt bij het verzenden opnieuw gecontroleerd. Onder aan een informatieve e-mail voegt de app een regel toe die uitlegt waarom de persoon die ontvangt en hoe die te stoppen;
2. druk op **Verzenden** (pas actief nadat de ontvangers zijn bepaald) en bevestig.

De e-mail wordt als platte tekst verzonden: de inhoud uit de editor wordt omgezet met behoud van alinea's en regeleinden, zonder opmaak. Stuur vóór een belangrijke mededeling eerst een proefbericht naar je eigen adres.

## 15.4 Details en statistieken

Bovenaan staan vier vakken: **Totaal aantal ontvangers**, **Afgeleverd**, **Mislukt** en **Verzonden op**. Daaronder vind je de **Inhoud van het bericht** en de tabel **Ontvangers** met naam, e-mailadres, status (Openstaand, Verzonden, Mislukt of Uitgesloten: geen toestemming) en tijdstip van verzending.

"Afgeleverd" betekent dat de mailserver de e-mail heeft aanvaard, niet dat hij in de inbox van het lid is aangekomen.

Als het verzenden klaar is, gaat het bericht naar **Verzonden**; heeft de server geen enkele e-mail aanvaard, dan gaat het naar **Mislukt**. Bij een gedeeltelijke verzending controleer je het vak **Mislukt** en de statuskolom van de ontvangers.

## 15.5 De mailserver instellen

De app heeft geen scherm voor de mailserver: je beheerder stelt hem in door deze omgevingsvariabelen te zetten voordat AssociaGo wordt gestart.

| Variabele | Waarvoor | Waarde als ze ontbreekt |
|---|---|---|
| `SMTP_HOST` | adres van de server voor uitgaande mail | `localhost` |
| `SMTP_PORT` | poort van de server (meestal 587 of 25) | `25` |
| `SMTP_USER` | gebruikersnaam van de mailbox | leeg |
| `SMTP_PASSWORD` | wachtwoord van de mailbox | leeg |
| `SMTP_AUTH` | `true` als de server gebruikersnaam en wachtwoord vereist | `false` |
| `SMTP_TLS` | `true` om de versleutelde STARTTLS-verbinding te gebruiken | `false` |

Zonder deze instellingen zoekt de app een mailserver op de computer zelf: die is er bijna nooit, dus alle e-mails eindigen als **Mislukt**.
