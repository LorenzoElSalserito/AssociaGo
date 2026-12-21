# 7. Inventarisbeheer

Open **Inventaris** in de groep **Administratie** van de zijbalk. Hier leg je de bezittingen en uitrusting van de vereniging vast, en de uitleningen aan leden.

## 7.1 Lijst van artikelen

Voor elk artikel toont de tabel:
- naam en inventariscode;
- categorie;
- aantal;
- status.

**Artikelen zoeken...** filtert op naam. Klik op een rij of op **Details bekijken** om de detailpagina te openen; de andere acties zijn **Bewerken** en **Verwijderen**.

## 7.2 Een artikel toevoegen

Druk op **Artikel toevoegen** en vul in:
- **Naam van het artikel** (verplicht) en **Inventariscode** (bijv. INV-001).
- **Beschrijving**.
- **Categorie**: vrije tekst, je kiest de categorieën zelf.
- **Aantal** en **Locatie**.
- **Wijze van verwerving**: Aankoop, Schenking, Uitlening of Onbekend.
- **Toegewezen aan**: optioneel, kies een persoon van de vereniging uit de lijst.
- **Huidige waarde** en **Afschrijvingsjaren**, optioneel.
- **Staat**: Nieuw, Goed, Redelijk, Slecht of Kapot.
- **Status**: Beschikbaar, In gebruik, Uitgeleend, Verloren of Afgevoerd.
- **Opmerkingen**.

Staat en status staan los van elkaar: de eerste beschrijft de fysieke toestand, de tweede waar het artikel is of hoe het wordt gebruikt.

### Aankoop
Bij **Aankoop** verschijnen **Aankoopprijs** en **Aankoopdatum**. Als de prijs bij het aanmaken groter is dan nul, registreert AssociaGo automatisch een uitgave in Financiën met dat bedrag en de aankoopdatum (of de datum van vandaag).

> De uitgave wordt alleen aangemaakt wanneer je het artikel toevoegt: als je later de prijs wijzigt, wordt de transactie niet bijgewerkt.

### Waarde en afschrijving
De huidige waarde wordt opnieuw berekend op basis van de aankoopprijs: als prijs, aankoopdatum en afschrijvingsjaren allemaal zijn ingevuld, gaat er voor elk verstreken jaar een vast bedrag af tot de waarde nul bereikt; anders is ze gelijk aan de aankoopprijs.

> Een waarde die je met de hand invult bij **Huidige waarde** wordt niet bewaard: bij het lezen wordt ze vervangen door de berekende waarde.

Druk op **Aanmaken** (of **Bijwerken** bij het bewerken).

## 7.3 Detailpagina

Bovenaan vind je de knop **Bewerken** en drie indicatoren: **Aantal**, **Staat** en **Status**. Onder de naam staan de categorie en de locatie.

### Geschiedenis van uitleningen
Druk op **Uitlening registreren** en vul in:
- **Lid kiezen** (verplicht);
- **Uitleendatum** en **Verwachte retourdatum**;
- **Staat bij uitlening**: Nieuw, Goed, Redelijk, Slecht of Kapot;
- **Opmerkingen**.

De tabel toont **Lid-ID**, **Uitleendatum**, **Retourdatum** (of de verwachte datum gevolgd door "(verwacht)" zolang het artikel niet terug is) en status. Druk bij lopende uitleningen op **Terugbrengen** en bevestig: de datum van vandaag wordt vastgelegd.

> Een uitlening registreren of afsluiten verandert de status of het aantal van het artikel niet: werk die met de hand bij via **Bewerken**. De staat bij terugbrengen wordt niet vastgelegd.
