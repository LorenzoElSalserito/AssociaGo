# 11. Certificaten en verklaringen

De pagina **Certificaten** heeft twee tabbladen: **Sjablonen** en **Uitgegeven**. Bovenaan vind je de knoppen **Nieuw sjabloon** en **Certificaat uitgeven**.

## 11.1 Sjablonen

Voor elk sjabloon toont de tabel de naam, het type, de opmaak (afdrukstand / formaat) en de status **Actief** of **Inactief**. De acties zijn het **potlood**-pictogram (bewerken) en het **prullenbak**-pictogram (verwijderen, na bevestiging met **Sjabloon verwijderen**).

> Als het sjabloon al is gebruikt om certificaten uit te geven, mislukt het verwijderen en verschijnt er een foutmelding van de database. Er is geen aparte waarschuwing.

## 11.2 Een sjabloon aanmaken

Druk op **Nieuw sjabloon**. Links staan vier tabbladen, rechts het **Voorbeeld**.

### Algemeen
- **Naam** (verplicht: zonder naam blijft **Aanmaken** uitgeschakeld). De naam wordt ook de titel van het certificaat.
- **Type**: Deelname, Aanwezigheid, Opleiding, Lidmaatschap of Aangepast.
- **Actief**: schakelaar.
- **Minimale aanwezigheid (%)**: optioneel. Bij certificaten voor een activiteit krijgen alleen deelnemers die minstens dit deel van de bijeenkomsten in **Aanwezigheid** (hoofdstuk 14) bijwoonden er een; aanwezig en te laat tellen mee. Leeg betekent geen minimum.

> De status **Actief** is alleen informatief: inactieve sjablonen verschijnen ook bij het uitgeven en kunnen worden gebruikt.

### Tekst
Schrijf de tekst in **Sjabloon van de tekst**, met dezelfde opmaakknoppen als bij berichten. **Veld invoegen** voegt een dynamisch veld in op de plek van de cursor:

| Veld | Vervangen door |
|-------|----------------------|
| `{{firstName}}`, `{{lastName}}` | voornaam en achternaam van de ontvanger |
| `{{fiscalCode}}` | fiscale code van de ontvanger |
| `{{associationName}}` | naam van de vereniging |
| `{{date}}` | datum van uitgifte |
| `{{activityName}}`, `{{activityCategory}}` | naam en categorie van de activiteit (alleen bij uitgifte vanuit een activiteit) |
| `{{eventName}}`, `{{eventType}}` | naam en type van het evenement, als interne code (alleen bij uitgifte vanuit een evenement) |

Velden van activiteiten en evenementen blijven als letterlijke tekst staan als het certificaat niet vanuit een activiteit of een evenement wordt uitgegeven. In de pdf wordt de tekst platte tekst: koppen, vet en lijsten blijven niet behouden.

### Opmaak
- **Afdrukstand**: **Liggend** of **Staand**.
- **Papierformaat**: A4, A3 of Letter.

> Het papierformaat wordt opgeslagen maar niet gebruikt: de pdf is altijd A4, in de gekozen afdrukstand.

### Ondertekenaars
Vink de **Functies van de ondertekenaars** aan: Voorzitter (vooraf aangevinkt), Secretaris, Penningmeester. In de pdf heeft elke functie een handtekeningblok met de afbeelding, de naam en de functie uit **Instellingen › Handtekeningen** (hoofdstuk 16); is er voor een functie geen handtekening opgeslagen, dan verschijnt de naam uit het **Organogram** (**Instellingen › Verenigingsprofiel**) boven een lege regel.

### Voorbeeld
Toont de titel, de tekst met voorbeeldgegevens (bijv. "Mario Rossi") en een handtekeningregel voor elke aangevinkte functie. Het voorbeeld volgt de gekozen afdrukstand.

Druk op **Aanmaken** (of **Opslaan** bij het bewerken).

## 11.3 Certificaten uitgeven

Druk op **Certificaat uitgeven** en kies het **Sjabloon**.

### Aan een lid
1. Kies bij **Lid** een naam uit de ledenlijst van de vereniging.
2. Druk op **Uitgeven**.

### Aan alle deelnemers
Onder **Of geef in bulk uit voor alle deelnemers:**
- kies een **Activiteit** en druk op **In bulk uitgeven voor een activiteit**: actieve deelnemers die als lid zijn ingeschreven, krijgen het certificaat;
- of kies een **Evenement** en druk op **In bulk uitgeven voor een evenement**: deelnemers die als lid zijn ingeschreven, krijgen het certificaat; gasten worden overgeslagen.

De knoppen verschijnen pas nadat je een sjabloon en een activiteit of evenement hebt gekozen. Je kunt ook in bulk uitgeven vanuit het tabblad **Certificaten** van een activiteit (hoofdstuk 3).

Heeft het sjabloon een minimale aanwezigheid, dan verschijnt na de keuze van de activiteit een overzicht: hoeveel deelnemers die halen en wie zonder certificaat zou blijven, met het percentage. Bij uitgifte in bulk wordt wie het minimum niet haalt overgeslagen.

> Er is geen controle op dubbele certificaten: als je de uitgifte herhaalt, krijgt elke ontvanger een nieuw certificaat.

Elk certificaat krijgt een volgnummer in het formaat **CERT-JAAR-NNNN**. De tekst en de titel liggen vast op het moment van uitgifte: als je het sjabloon later wijzigt, veranderen al uitgegeven certificaten niet. De handtekeningen worden daarentegen bij elke download opnieuw gelezen, volgens de functies van het sjabloon.

## 11.4 Uitgegeven certificaten en pdf

Het tabblad **Uitgegeven** (met de teller) toont **Certificaat** (nummer), **Ontvanger** (naam van het lid) en **Uitgegeven op**. Het **download**-pictogram downloadt de pdf (A4, met nummer en datum in de taal van de interface), met daarin:
- titel (naam van het sjabloon), nummer en datum van uitgifte;
- de tekst met de ingevulde gegevens;
- een handtekeningblok voor elke functie van een ondertekenaar (afbeelding, naam en functie);
- rechtsonder een QR-code met nummer, vereniging, datum en verificatiecode;
- linksonder de **Verificatiecode**; is het certificaat ingetrokken of vervangen, dan staat onder het nummer een rode melding met de datum en de reden, of met het nummer van het nieuwe certificaat.

> Bij elke download wordt een SHA-256-controlegetal van de pdf berekend en opgeslagen, maar het wordt niet op het document gedrukt en ook niet in de interface getoond.

De kolom **Status** toont of het certificaat **Geldig**, **Ingetrokken** of **Vervangen** is. Het nummer van het certificaat is een link: die opent de gegevens met titel, ontvanger, datum, status en **Verificatiecode**.

## 11.5 Een certificaat intrekken of vervangen

Een per vergissing uitgegeven certificaat wordt niet verwijderd: het wordt ingetrokken of vervangen en blijft met de reden in het register.

1. Open op het tabblad **Uitgegeven** het certificaat via het nummer.
2. Vul de **Reden voor intrekking of vervanging** in (verplicht: zonder reden blijven de knoppen uitgeschakeld).
3. Druk op **Intrekken** om het in te trekken, of op **Vervangen** om het in te trekken en meteen een nieuw uit te geven, met een nieuw nummer, uit hetzelfde sjabloon voor dezelfde persoon. Bevestig.

Het nieuwe certificaat gebruikt de huidige tekst van het sjabloon: corrigeer eerst het sjabloon als de fout daar zat. Een ingetrokken of vervangen certificaat kan niet opnieuw worden ingetrokken of vervangen.

## 11.6 Een certificaat controleren

Op het tabblad **Uitgegeven** controleert het vak **Certificaat controleren** een certificaat dat iemand laat zien. Vul het **Nummer** en de **Verificatiecode** in die op het document staan (beide staan ook in de QR-code) en druk op **Controleren**. Het antwoord zegt of het certificaat geldig is, op wiens naam het staat en welke vereniging het heeft uitgegeven, of dat het is ingetrokken (met datum en reden) of vervangen (met het nieuwe nummer).

> Het antwoord toont de gegevens die de vereniging heeft vastgelegd: vergelijk ze met het document. Wijken ze af, dan is het document gewijzigd. Certificaten uit eerdere versies van de app krijgen hun code bij de eerste download van de pdf.
