# 2. Ledenbeheer

De sectie **Leden** bevat de persoonsgegevens van de mensen die bij de vereniging zijn ingeschreven en hun lidmaatschappen.

## 2.1 Ledenlijst

De tabel toont van elk lid de naam, het e-mailadres, de functie, de vervaldatum en de status.
- **Leden zoeken...** filtert op voornaam, achternaam of e-mailadres.
- De acties op elke rij zijn **Bewerken**, **Lidmaatschap verlengen** en **Lidmaatschap beëindigen**; voor oud-leden **Opnieuw toelaten**. Oud-leden zijn verborgen: de schakelaar **… oud-leden tonen** haalt ze terug.
- Bovenaan vind je **Ledenregister**, **Privacyverklaring** en, als de update gegevens heeft achtergelaten die nog uitgezocht moeten worden, een melding met de knop **Beginnen** (zie 2.6).
- Bij een **ASD** (Italiaanse amateursportvereniging) wordt ook de status van de sportmedische verklaring getoond. Bovenaan de lijst wijst een waarschuwing op verlopen verklaringen en verklaringen die binnen 30 dagen verlopen.

## 2.2 Nieuw lid en bewerken

Druk op **Lid toevoegen**, of gebruik *Nieuw lid inschrijven* op het Dashboard of "Nieuw lid" in de functiezoeker (<kbd>Ctrl</kbd>+<kbd>K</kbd>).

### Persoonsgegevens
- **Voornaam**, **Achternaam**, **Geboortedatum** en **Geslacht** zijn verplicht.
- **Kadastrale code (bijv. H501)** is de code van de Italiaanse geboortegemeente (bijv. H501 voor Rome).
- **Fiscale code** (de Italiaanse codice fiscale) is verplicht. De knop **Berekenen** leidt hem af uit voornaam, achternaam, geboortedatum, geslacht en kadastrale code.
- Contactgegevens: **E-mail**, **Telefoon**, **Adres**, **Plaats**, **Postcode**.

> **Eén personenbestand.** Elke persoon komt maar één keer voor, ook als die lid is van meerdere verenigingen of vrijwilliger is. Als de fiscale code die je invoert al geregistreerd is, meldt AssociaGo dat en gebruikt het dezelfde persoon opnieuw in plaats van een dubbel record aan te maken; is de persoon al lid van deze vereniging, dan wordt het opslaan geweigerd.

### Lidmaatschap
- **Lidmaatschapsnummer**: vrij veld, maar uniek binnen de vereniging: als een ander lid het nummer al heeft, meldt de app dat en wordt er niet opgeslagen. Laat je het leeg, dan heeft het lid geen lidmaatschapskaart.
- **Inschrijvingsdatum (betaling ontvangen)**: verplicht, mag niet in de toekomst liggen. Geldt ook als betaaldatum.
- **Type / functies**: je kunt er meer dan één aanvinken (Gewoon lid, Stichtend lid, Erelid, Voorzitter, Vicevoorzitter, Secretaris, Penningmeester, Bestuurslid).

### Contributie
Alleen bij een nieuw lid maakt **Betaling van de contributie registreren** ook de inkomstenpost in Financiën aan:
- voorgesteld bedrag € 20,00, aan te passen;
- betaalwijze te kiezen uit Contant, Bankoverschrijving, Pin / kaart en PayPal.

Bij het bewerken is het selectievakje niet beschikbaar: latere betalingen registreer je in Financiën. Het formaat van het lidmaatschapsnummer en de basiscontributie uit Instellingen worden in dit formulier nog niet automatisch toegepast.

### Sportmedische verklaring (alleen ASD)
De sectie **Sportmedische verklaring** bevat:
- het type (Wedstrijdsport of Niet-wedstrijdsport);
- de datum van afgifte en de vervaldatum;
- de verklarende arts, de instelling en notities.

### Toestemmingen

Als je een persoon bewerkt die al bekend is, toont het vak **Toestemmingen** waarvoor die toestemming gaf: de toestemming, de **Rechtsgrond**, de dag waarop die gegeven is, **Geldig tot en met** en de status (**Geldig**, **Verlopen** of **Ingetrokken**). Om er een toe te voegen kies je de **Toestemming** (Informatieve e-mails, Verwerking van gegevens voor het lidmaatschap, Foto's en video's, Gegevens delen met derden), de rechtsgrond en zo nodig de laatste geldige dag, en druk je op **Toestemming vastleggen**. **Intrekken** beëindigt de toestemming na een bevestiging vanaf dat moment: ze blijft in de geschiedenis met de datum van intrekking. Bij een nieuwe persoon verschijnt het vak na de eerste keer opslaan. Informatieve berichten (hoofdstuk 15) gaan alleen naar wie een geldige toestemming voor informatieve e-mails heeft.

## 2.3 Verlenging en einde van het lidmaatschap

- **Lidmaatschap verlengen** vraagt om bevestiging en zet de vervaldatum op **één jaar vanaf vandaag**. Bij een verlenging wordt geen betaling geregistreerd: registreer de contributie in Financiën.
- **Lidmaatschap beëindigen** opent een formulier met de reden (**Opzegging**, **Uitsluiting**, **Overlijden**), de **datum van uittreding** (niet vóór de toelating) en notities voor het register. Het lid wordt niet verwijderd: de persoon blijft in het personenbestand en in het ledenregister met de datum van uittreding.
- **Opnieuw toelaten** heropent het lidmaatschap van een oud-lid; het register legt de heropname vast.

## 2.4 Importeren en exporteren (ODS, Excel, CSV, JSON)

Druk op **Leden importeren of exporteren** om het paneel te openen.

### Bulkimport met een spreadsheet
1. Druk op **Sjabloon downloaden (.ods)**: het is in OpenDocument-formaat, open en vrij, en opent in LibreOffice en elk spreadsheetprogramma. Gebruik je Excel, druk dan op **Excel-sjabloon (.xlsx)**: de inhoud is dezelfde. Het bestand heeft drie tabbladen:
   - **members**: het tabblad om in te vullen, één rij per lid. De eerste rij bevat de kolomnamen (niet wijzigen), de tweede leesbare labels. Status en geslacht hebben een keuzelijst.
   - **examples**: drie kant-en-klare voorbeelden om over te nemen, die **nooit worden geïmporteerd**:
     - *Mario Rossi*, volledig lid met fiscale code, actief;
     - *Giulia Bianchi*, zonder fiscale code en met twee functies (`MEMBER,SECRETARY`, gescheiden door een komma);
     - *Luca Verdi*, **opgezegd** lid: status `RESIGNED`, met datum en reden van uittreding.
   - **instructions**: wat je in elke kolom schrijft.
2. Vul het tabblad **members** in, sla op en kies het bestand met **ODS-, Excel-, CSV- of JSON-bestand**.
3. Druk op **Voorbeeld maken**, controleer de samenvatting en druk daarna op **Import bevestigen**.

Regels:
- voornaam, achternaam en datum van toelating zijn verplicht; bij een status van uittreding (`RESIGNED`, `EXCLUDED`, `DECEASED`) ook de **datum van uittreding**;
- datums als `YYYY-MM-DD` of `DD/MM/YYYY`, of als spreadsheetdatums;
- een persoon wordt **alleen op fiscale code** herkend. Heeft een rij hetzelfde e-mailadres als een geregistreerde persoon maar geen gemeenschappelijke fiscale code, dan wordt ze als nieuwe persoon geïmporteerd en komt ze in **Gegevens aanvullen** terecht als mogelijk dubbel record dat je zelf controleert;
- als een rij ongeldig is, wordt de import geblokkeerd en worden er geen gegevens geschreven;
- leden die al ingeschreven zijn, worden overgeslagen, zonder dat gegevens worden overschreven;
- maximaal 5000 rijen en 5 MB per bestand.

### CSV en JSON
**CSV-voorbeeld** / **JSON-voorbeeld** downloaden dezelfde voorbeelden in die formaten; **Exporteren** downloadt alle huidige leden als ODS, Excel, CSV of JSON. In de CSV-export zijn cellen die beginnen met `=`, `+`, `-` of `@` beveiligd, zodat spreadsheets ze niet als formules uitvoeren.

## 2.5 Ledenregister

Het **Ledenregister** (menu Personen, of de knop op de pagina Leden) is de wettelijk verplichte registratie van toelatingen en uittredingen. AssociaGo schrijft erin bij elke toelating, gegevenswijziging, uittreding en heropname, en laat nooit toe dat regels worden verwijderd.
- Elk lidmaatschap heeft een **volgnummer**, de gegevens van de persoon, de lidmaatschapskaart, de datum van toelating en de datum van uittreding met de reden.
- **Jaar** toont wie in dat jaar lid was (toegelaten vóór het einde van het jaar en niet eerder vertrokken).
- **PDF exporteren** maakt het afdrukbare register, **CSV exporteren** het spreadsheetbestand.
- **Excel exporteren** maakt een .xlsx-bestand met datums en getallen die je meteen kunt sorteren en filteren; het laatste blad, **Let op**, vermeldt de vereniging, de aanmaakdatum en het verzoek het document te controleren.
- Regels die *overgenomen uit het vorige archief* zijn, komen uit de versie van AssociaGo die je vóór de update gebruikte.

## 2.6 Gegevens aanvullen na de update

Eerdere versies bewaarden leden, vrijwilligers en gebruikers in aparte archieven. De update brengt ze samen in één personenbestand **zonder iets te verliezen**: personen worden alleen vanzelf gekoppeld als de fiscale code overeenkomt. Wat niet met zekerheid kan worden geplaatst, komt in **Gegevens aanvullen** (menu Personen), één geval tegelijk, met links wat het oude archief bevatte en rechts het formulier dat al is ingevuld.

Voorbeelden:
- **Lid om aan te vullen**: *Anna Neri* stond in de oude ledenlijst zonder geldig lidmaatschap. Controleer de gegevens, kies status en datum van toelating en druk op **Lidmaatschap vastleggen**; was ze geen lid, kies dan **Alleen in het personenbestand houden, zonder lidmaatschap**.
- **Mogelijk dubbel**: *Marco Gialli* komt twee keer voor met hetzelfde e-mailadres en zonder fiscale code. Zijn het verschillende mensen, druk dan op **Het zijn verschillende personen**.
- **Medische verklaring om te controleren**: de verklaring staat misschien bij de verkeerde persoon. Bevestig, of druk op **Koppelen aan …**.
- **Vrijwilliger zonder vereniging** en **Deelnemer aan vergadering**: bevestig of corrigeer de koppeling.

Vanaf versie 0.2.3 controleert de update ook de koppelingen tussen gegevens en de lidmaatschapsnummers:
- **Herhaalde kaart**: twee lidmaatschappen hadden hetzelfde nummer. Het nummer blijft bij het eerste; geef het andere een nieuw nummer of laat het voorlopig zonder nummer.
- **Koppeling verwijderd**: een gegeven verwees naar iets dat niet meer bestaat (bijvoorbeeld een transactie die gekoppeld was aan een verwijderd lidmaatschap). De koppeling is verwijderd en de vorige waarde wordt getoond; druk op **Ik heb het gecontroleerd**.
- **Gegeven apart gezet**: een gegeven bleef achter zonder het item waar het bij hoorde (bijvoorbeeld een stemming over een verwijderde motie). Het is niet verwijderd: je vindt het volledig terug onder **Bewaarde gegevens**.
- **Geen vereniging**: een vergadering of inventarisitem dat zonder vereniging is opgeslagen. Wijs het toe aan de geopende vereniging.

**Later** stelt een geval uit. Afgehandelde gevallen blijven onderaan in de lijst staan met hun uitkomst.

**Twee gegevens samenvoegen is het laatste redmiddel.** Het staat onder **Andere opties**: gebruik het alleen als twee gegevens echt dezelfde persoon zijn en je de gegevens niet op een andere manier kunt rechtzetten. Kies het gegeven dat je wilt houden en bevestig; de koppelingen van het andere gaan over naar het bewaarde gegeven en een kopie van het verwijderde gegeven blijft in de geschiedenis. Samenvoegen wordt geweigerd als de twee gegevens verschillende fiscale codes hebben of allebei lid zijn van dezelfde vereniging.

## 2.7 Privacyverklaring

Elke persoon in het personenbestand moet de privacyverklaring krijgen (AVG, art. 13-14) en die voor de toestemmingen ondertekenen. **AssociaGo doet dat niet voor je: het is de verantwoordelijkheid van jou en je organisatie.**
- De eerste keer dat je de pagina Leden van een vereniging opent, verschijnt een melding: vink de bevestiging aan om verder te gaan.
- Telkens als je in Instellingen een **externe database** opslaat, verschijnt de melding opnieuw, omdat de gegevens dan op de server van een derde staan: vermeld dat in de verklaring en stel de aanbieder aan als verwerker (AVG, art. 28).
- **Sjabloon downloaden (.odt)** geeft je een verklaring om aan te passen (opent in LibreOffice of Word): vervang de tekst tussen [vierkante haken] en laat hem controleren door wie de privacy beheert. Met de knop **Privacyverklaring** op de pagina Leden open je hem op elk moment opnieuw. Het sjabloon is in het Italiaans.

> De afdrukbare lidmaatschapskaart is nog niet beschikbaar vanuit de interface.
