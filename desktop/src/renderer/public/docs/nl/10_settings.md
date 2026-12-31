# 10. Instellingen en database

**Instellingen** open je via de zijbalk of via het profielmenu rechtsboven. De tabbladen zijn: **Verenigingsprofiel**, **Financiën**, **Algemeen**, **Verenigingsgegevens**, **Handtekeningen**, **Database**, **Suite**, **AI-assistenten**, **Auditlogboek**, **Gebruikers** en **Mijn account**. Tabbladen die je rol niet mag gebruiken, worden niet getoond (zie 10.7).

## 10.1 Verenigingsprofiel

Om de gegevens te wijzigen druk je op **Profiel bewerken** en, als je klaar bent, op **Wijzigingen opslaan**.
- **Identiteit**: Naam van de vereniging, Type, Fiscale code, Btw-nummer, Oprichtingsdatum.
- **Contactgegevens**: E-mail, Telefoon, Adres, Plaats, Provincie, Postcode.
- **Organogram**: Voorzitter, Vicevoorzitter, Secretaris, Penningmeester. Deze namen komen in officiële documenten terecht: de jaarrekening en de ondertekenaars van certificaten.
- **Documenten**: Pad/link naar de statuten en Pad/link naar het reglement.
- **Logo van de vereniging**: druk op **Nieuwe uploaden** en kies een PNG of JPG. 500×500 px wordt aanbevolen.
- **Configuratie**: Formaat van het lidmaatschapsnummer (`YYYY` voor het jaar, `####` voor het volgnummer) en Basiscontributie.

> Het formaat van het lidmaatschapsnummer en de basiscontributie worden opgeslagen, maar het ledenformulier past ze nog niet automatisch toe (zie hoofdstuk 2).

## 10.2 Financiën

Hier beheer je de **Betaalmethoden** met **Methode toevoegen**:
- **Naam van de methode**;
- **Type**: Contant, Bankoverschrijving, Online betaling, Overig;
- **Actief**, dat wil zeggen of de methode in transacties beschikbaar is;
- **Kosten toepassen**, met **Vaste kosten (€)** en/of **Procentuele kosten (%)**.

Elke methode kan worden bewerkt of verwijderd.

## 10.3 Algemeen

- **Taal**: Italiano, English, Deutsch, Español, Français, Nederlands, Polski en Português, elk in de eigen taal geschreven.
- **Thema**: Licht of Donker. De keuze gaat in na **Voorkeuren opslaan**. De zon/maan-knop in de bovenbalk wisselt het thema meteen.
- **Zoom van de interface**: 25%, 50%, 75%, 100%, 125%, 150% of 200%. De zoom gaat meteen in en wordt onthouden. Op heel kleine schermen, of bij een grote zoom, verschijnen schuifbalken als het venster niet groot genoeg is, zodat er niets wordt afgesneden.
- **Dichtheid**: *Compact* (de standaard) toont meer rijen in tabellen; *Ruim* laat meer ruimte tussen de rijen. De dichtheid gaat meteen in en wordt onthouden.
- **Gegevensbeheer**: **Nu back-up maken** (zie 10.6).
- **Over de app**: versie, licentie, disclaimers, **Fout melden** (opent een al ingevulde e-mail met de versie) en het vak **Steun AssociaGo** met **Doneren als steun**.
- De knop **Steun AssociaGo** (het hart onderaan de zijbalk) opent op elk moment de uitnodiging voor een vrijwillige donatie, met de voorgestelde bedragen; sluit hem met **Esc** om verder te werken.

## 10.4 Verenigingsgegevens, Handtekeningen en Auditlogboek

- **Verenigingsgegevens**: de Locaties, Documenten en Termijnen van de vereniging (zie hoofdstuk 18).
- **Handtekeningen**: de officiële handtekeningen (zie hoofdstuk 16).
- **Auditlogboek**: de lijst van aangemaakte, gewijzigde en verwijderde gegevens, met filters op gebied, actie en datums (zie hoofdstuk 18).

## 10.5 Database

AssociaGo kan met twee soorten database werken:

| | **Lokale SQLite** (standaard) | **Externe MariaDB** |
|---|---|---|
| Waar de gegevens staan | In een bestand op de computer | Op een MariaDB-server die je organisatie beheert |
| Typisch gebruik | Eén werkplek | Meerdere werkplekken met dezelfde gegevens |
| Configuratie | Geen | Host, poort, database, gebruiker, wachtwoord |

Het vak bovenaan toont de database in gebruik: **Actief: lokale SQLite** of **Actief: MariaDB**.

### Een MariaDB-database koppelen
1. Vraag je beheerder om een **lege, aparte database** en een gebruiker met rechten om te lezen, te schrijven en tabellen aan te maken.
2. Maak een back-up (zie 10.6).
3. Zet **Externe database gebruiken** aan en vul **Host**, **Poort** (meestal 3306), **Databasenaam**, **Gebruikersnaam** en **Wachtwoord** in.
4. Als de server het vereist, zet je **SSL-verbinding gebruiken** aan. AssociaGo controleert het servercertificaat.
5. Druk op **Verbinding testen**. AssociaGo opent de verbinding en probeert een tijdelijke waarde te schrijven en terug te lezen. Als dat lukt, verschijnt "Verbinding gecontroleerd: lezen en schrijven gelukt.".
6. Druk op **Database-instellingen opslaan**. Bij het opslaan wordt de test herhaald: als de inloggegevens verkeerd zijn, wordt de configuratie niet opgeslagen.
7. **Sluit AssociaGo en open het opnieuw.** De nieuwe verbinding wordt pas actief als je de app opnieuw opent.

De eerste keer dat de app een lege database opent, maakt AssociaGo de tabellen aan en toont het formulier voor de eerste start (hoofdstuk 1), zodat je de vereniging op de server kunt aanmaken.

### Goed om te weten
- **Gegevens worden niet overgezet.** Lokale SQLite en MariaDB blijven twee aparte opslagplaatsen. Om leden van de ene naar de andere over te brengen, gebruik je export en import via CSV/JSON (hoofdstuk 2).
- Om terug te gaan naar SQLite zet je **Externe database gebruiken** uit, sla je op en open je de app opnieuw. De lokale gegevens zijn er nog.
- Het wachtwoord van de database wordt nooit meer getoond. Laat je het veld leeg en wijzig je host, gebruiker en database niet, dan blijft het opgeslagen wachtwoord geldig.
- Verbindingsfouten tonen geen interne adressen of inloggegevens.

## 10.6 Back-up

**Nu back-up maken** (Instellingen › Algemeen) slaat een kopie van de database op in de map `backups` van de gegevens van AssociaGo (standaard `~/.associago/backups`). Als het klaar is, wordt het pad van het bestand getoond.

- **SQLite**: een consistente kopie van de database (`.db`), ook gemaakt terwijl de app in gebruik is.
- **MariaDB**: een JSON-momentopname (`.json`) van alle tabellen.

De back-up bevat alleen de database: logo's en externe bestanden zitten er niet in.


### Automatische back-up

In **Instellingen › Algemeen**, onder **Nu back-up maken**, maakt het vak **Automatische back-up** zelf een kopie van de database:
- **Frequentie**: **Elke dag**, **Elke week** of **Uit**;
- **Te bewaren kopieën**: van 1 tot 60; boven dit aantal worden de oudste automatische kopieën verwijderd.

Klik op **Opslaan**. Daaronder staan de datum van de laatste kopie, die van de volgende en hoeveel kopieën bewaard zijn. Automatische kopieën staan in `backups` met namen die beginnen met `associago_auto_…`; handmatige back-ups en die van vóór een update worden nooit verwijderd.

De eerste kopie komt ongeveer tien minuten na het starten, daarna met de gekozen frequentie, zolang de app open is. Met een lokale database staat de automatische back-up dagelijks aan, met 7 kopieën, tot je dat wijzigt; met een MariaDB-server staat hij uit, omdat back-ups de taak van de server zijn. Mislukt een kopie, dan verschijnt een waarschuwing: controleer de vrije ruimte en de rechten van de gegevensmap.

### Externe kopie

Ook in **Instellingen › Algemeen** stuurt het paneel **Externe kopie** een kopie van back-ups en geëxporteerde documenten buiten de computer. Kies bij **Waarheen kopiëren**:
- **WebDAV-server (Nextcloud, ownCloud, NAS, pCloud, Koofr…)**: je eigen server of een dienst die WebDAV spreekt. Kies die van jou bij **Dienst** en vul het **WebDAV-adres** aan, daarna **Gebruikersnaam** en **App-wachtwoord** (liefst een wachtwoord dat in de serverinstellingen voor de app is aangemaakt). Het adres moet beginnen met `https://`; `http://` is alleen toegestaan op deze computer of het lokale netwerk. Gebruikt de server een zelfgemaakt certificaat, dan toont **Verbinding testen** de vingerafdruk: vergelijk die met die op de server en vink **Ik vertrouw dit certificaat** aan.
- **Gesynchroniseerde cloudmap (Google Drive, OneDrive, Dropbox, iCloud Drive…)**: kies de map die de app van je cloud synchroniseert, uit de mappen die op de computer zijn gevonden of met **Bladeren…**. AssociaGo schrijft alleen bestanden naar de schijf: de cloud-app uploadt ze, zonder wachtwoord of toegang voor AssociaGo.

In **Doelmap** (meestal `Suite`) gebruikt AssociaGo alleen `Suite/AssociaGo`: back-ups gaan naar `backups`, documenten naar een map per vereniging en jaar. Kies **Back-ups kopiëren** en **Geëxporteerde documenten kopiëren**, druk op **Verbinding testen** en daarna op **Opslaan en inschakelen**.

De kopie start na de back-up of export en vertraagt die niet. Naast elk bestand staat een bestand `.sha256` met de vingerafdruk; een bestand met dezelfde naam wordt nooit overschreven. Op de server blijven evenveel automatische kopieën als op de computer; verder wordt niets verwijderd. Mislukt een kopie, dan meldt het paneel dat en wordt de back-up bij de volgende controle opnieuw geprobeerd. **Kopieën pauzeren** stopt ze; **Server vergeten** wist de instellingen en het wachtwoord zonder de al gekopieerde bestanden aan te raken. Het wachtwoord wordt versleuteld opgeslagen en nooit getoond.

### De database exporteren

**Database exporteren** (zelfde tabblad) downloadt een consistente kopie van de database naar een plek die je zelf kiest: een `.db`-bestand voor SQLite, een `.json`-momentopname voor MariaDB. Zo verplaats je je gegevens veilig naar een andere computer: kopieer het bestand dat in gebruik is niet met de hand.

### Herstellen vanaf een back-up

**Herstellen vanaf een back-up…** (alleen bij een lokale SQLite-database) vervangt de huidige gegevens door die van een `.db`-bestand van AssociaGo, stap voor stap:

1. Kies het bestand. AssociaGo controleert het voordat er iets wordt aangeraakt: het moet een intacte AssociaGo-database zijn, niet nieuwer dan de geïnstalleerde versie. Een beschadigd, vreemd of nieuwer bestand wordt geweigerd, met de reden.
2. Een venster toont wat het bestand bevat (verenigingen, personen, gegevensversie). Annuleer, of bevestig.
3. Na bevestiging slaat AssociaGo een kopie van de huidige gegevens op in `backups` (bestand `pre-restore_…`), stopt de interne dienst, vervangt de database en start de dienst opnieuw. Het herstel wordt vastgelegd in het activiteitenlogboek.
4. Als de dienst niet start met de herstelde gegevens, zet AssociaGo zelf de vorige gegevens terug en laat het je dat weten.

Als het klaar is, druk je op **AssociaGo opnieuw laden** en log je opnieuw in. De JSON-momentopname van MariaDB dient als archief en kan niet vanuit de interface worden hersteld.

### Updates en de automatische kopie

Als een nieuwe versie van AssociaGo de database moet bijwerken, slaat ze eerst zelf een kopie van je gegevens op in `backups` (bestanden `pre-migration_…`; de laatste vijf worden bewaard). Als de kopie mislukt, begint het bijwerken niet en blijven je gegevens zoals ze waren.

Als het bijwerken mislukt, wordt de wijziging ongedaan gemaakt en veranderen je gegevens niet. AssociaGo opent een venster met vier keuzes:

- **De kopie van vóór de update herstellen**: zet je gegevens terug zoals ze waren vóór het bijwerken, om terug te gaan naar de vorige versie van AssociaGo. De huidige database blijft in `backups` (bestand `failed-upgrade_…`).
- **De logmap openen**: toont de logbestanden.
- **Diagnose exporteren**: slaat een tekstbestand op om naar de ondersteuning te sturen, met de versies, de fout en de waarschuwingsregels uit het logboek; e-mailadressen, fiscale codes, IBAN's, nummers en waarden tussen aanhalingstekens worden verwijderd.
- **Afsluiten**.

## 10.7 Gebruikers en rollen

Iedereen die voor de vereniging werkt, heeft een eigen account: inloggen gaat met gebruikersnaam en wachtwoord, en het **Auditlogboek** toont wie welke wijziging deed (kolom **Wie**), inclusief aanmeldingen, afmeldingen en mislukte pogingen.

### Mijn account
**Mijn account** (in het profielmenu of tussen de tabbladen van **Instellingen**) toont je naam, gebruikersnaam en rol. Om je wachtwoord te wijzigen vul je het huidige in en twee keer het nieuwe, van minstens 10 tekens. Aanmeldingen die met *Ingelogd blijven* onthouden zijn, moeten opnieuw.

### Gebruikers beheren
Het tabblad **Gebruikers** is alleen voor beheerders.
- **Nieuwe gebruiker**: voor- en achternaam, gebruikersnaam, rol en een tijdelijk wachtwoord van minstens 10 tekens. Geef het door aan de persoon: bij de eerste aanmelding kiest die een eigen wachtwoord.
- De knop met het potlood wijzigt naam en rol; de gebruikersnaam blijft gelijk. De nieuwe rol geldt meteen, ook voor wie al aan het werk is.
- De knop met de sleutel stelt een nieuw tijdelijk wachtwoord in en sluit de open sessies van de persoon.
- **Deactiveren** sluit meteen de sessies van de persoon en blokkeert het inloggen; **Heractiveren** geeft de toegang terug. Accounts worden nooit verwijderd, zodat het logboek de namen bewaart.
- Je kunt je eigen rol niet wijzigen en je eigen account niet deactiveren: dat doet een andere beheerder. Er blijft altijd minstens één actieve beheerder.

### Rollen
| Rol | Wat de rol mag |
|---|---|
| Beheerder | Alles, inclusief gebruikers, back-ups en de database. |
| Voorzitter | Alle gegevens en instellingen van de vereniging en het wijzigingslogboek; geen gebruikers of database. |
| Secretariaat | Leden, medische verklaringen, privacy, activiteiten, evenementen, vergaderingen en berichten. |
| Penningmeester | Inkomsten en uitgaven, begrotingen, jaarrekeningen, betaalmethoden en onkosten van vrijwilligers. |
| Medewerker | Activiteiten, evenementen, aanwezigheid, inventaris en vrijwilligers; bekijkt de rest. |
| Controleur | Bekijkt alles, ook privacy en het wijzigingslogboek; wijzigt niets. |
| Alleen lezen | Bekijkt de gegevens van de vereniging; wijzigt niets. |

Elke rol bekijkt de gegevens van de vereniging, met enkele uitzonderingen: medische verklaringen zien alleen beheerder, voorzitter en secretariaat; privacyverzoeken en het bewaren van gegevens ook de controleur; het auditlogboek beheerder, voorzitter en controleur. Gebruikers en database blijven bij de beheerders. Bij de rollen controleur en alleen lezen herinnert een balk bovenaan eraan dat je de gegevens kunt bekijken maar niet wijzigen. AssociaGo controleert de rol bij elke bewerking, dus een actie die de rol niet toestaat, wordt geweigerd, ook als die op een andere manier wordt gestart.

## 10.8 Suite: koppeling met LibrePM

Het tabblad **Suite** (alleen beheerders) koppelt de vereniging aan LibrePM, geopend op dezelfde computer of, met het lokale netwerk aan, op een andere computer in hetzelfde netwerk. De twee apps wisselen alleen verwijzingen uit (code, naam en status van projecten, evenementen, activiteiten); fiscale nummers, contactgegevens en gezondheidsgegevens verlaten AssociaGo nooit. Elke app blijft ook alleen werken.

Druk op **Koppelen en importeren** en volg de stappen:
1. **Koppel de twee apps**: toon een code om in LibrePM in te typen, of typ hier de code die LibrePM toont. De code werkt één keer, vijf minuten lang; na vijf verkeerde codes moet je vijf minuten wachten.
2. **Haal de gegevens van LibrePM op**: AssociaGo leest wat LibrePM al bevat en vraagt welke soorten je wilt nakijken.
3. Elk gekozen gegeven wordt een stap in **Gegevens aanvullen**: **Koppelen** aan een persoon uit het register (wie dezelfde naam heeft, wordt voorgesteld) of **Bewaren als verwijzing**. Niets wordt vanzelf samengevoegd.

Het kader toont met wie de vereniging gekoppeld is, het laatste contact en de wachtende meldingen. Blijft LibrePM lang gesloten, dan verschijnt een niet-afgeleverde melding in **Gegevens aanvullen** met **Opnieuw proberen**. **Ontkoppelen** beëindigt de koppeling: de gegevens van elke app blijven waar ze zijn. Koppelingen en ontkoppelingen verschijnen in het **Auditlogboek**, onderdeel **Suite**.

### In het lokale netwerk

Staat LibrePM op een andere computer in hetzelfde netwerk, dan zet een beheerder onderaan het tabblad **Suite** het **Lokaal netwerk** aan: kies het adres van deze computer, houd de aanbevolen poort (47811) of kies een andere, lees de waarschuwing en druk op **Lokaal netwerk aanzetten**. De schakelaar geldt voor de hele installatie en blijft uit totdat iemand hem aanzet. AssociaGo antwoordt de andere computers dan alleen voor de suite, via een versleutelde verbinding, en alleen aan een app die met een code is gekoppeld.

Om te koppelen toon je de code zoals altijd: het kader toont ook het adres en de **vingerafdruk** van het certificaat van deze computer, om in LibrePM in te typen en te vergelijken. Wil je hier juist de code van LibrePM typen, vul dan het https-adres in dat LibrePM toont, druk op **Vingerafdruk lezen** en vergelijk hem groep voor groep met die in LibrePM: wijkt ook maar één teken af, koppel dan niet. Vanaf dan vertrouwt elke app alleen het vergeleken certificaat. Verandert het certificaat van de andere app, dan meldt het kader dat en wordt er niets uitgewisseld totdat je ontkoppelt en opnieuw koppelt.

Het certificaat is vijf jaar geldig; een maand voor het verloopt waarschuwt het kader. **Nieuw certificaat** vervangt het en beëindigt de koppelingen in het lokale netwerk die met het oude zijn gemaakt; die maak je daarna opnieuw. Aan- en uitzetten en elk nieuw certificaat verschijnen in het **Auditlogboek**.

## 10.9 AI-assistenten

Een AI-assistent op deze computer (Claude Code, Claude Desktop, Codex, Gemini CLI of een andere die MCP gebruikt) kan de gegevens van de vereniging lezen en concepten voorbereiden. De functie staat **uit** tot een beheerder haar aanzet, en AssociaGo start nooit zelf een assistent.

> Wat een assistent leest, gaat naar het bedrijf dat hem beheert. Ga voor het aanzetten na of de vereniging akkoord is.

### De functie aanzetten
Een beheerder opent **Instellingen › AI-assistenten** en zet **AI-assistenten toestaan in deze vereniging** aan. De schakelaar **Ook namen, contactgegevens en vrije teksten toestaan** staat los: zonder die schakelaar ziet een assistent datums, plaatsen, statussen, totalen en het aantal leden, maar geen personen. Uitzetten geldt meteen voor iedereen en trekt ook de toestemming voor gegevens over personen in.

Fiscale nummers, medische verklaringen, verzoeken over persoonsgegevens, afzonderlijke boekingen, stemmen en aanwezigheid verlaten AssociaGo nooit, wat je ook kiest.

### Een assistent koppelen
Elke gebruiker maakt eigen koppelingen:
1. Klik op **Nieuwe koppeling** en kies de assistent.
2. Kies wat hij **Mag lezen** en wat hij **Mag aanmaken**. Je ziet alleen wat je rol toestaat.
3. Kies de **Duur** (7, 30, 90 of 365 dagen) en klik op **Koppeling maken**.
4. Klik op **Kopiëren** en plak de tekst op de aangegeven plaats. Hij bevat de sleutel, die niet opnieuw wordt getoond: raak je hem kwijt, trek de koppeling dan in en maak een andere.

De assistent werkt zolang AssociaGo open is. Evenementen en berichten die hij aanmaakt zijn altijd **concepten**: controleer ze zelf en bevestig of verstuur ze daarna. Een termijn die een assistent aanmaakt is een gewone open termijn.

**Intrekken** sluit een koppeling meteen. Ook een nieuw wachtwoord sluit ze allemaal; verandert je rol, dan gelden de vervallen rechten niet meer. Elke lezing, aanmaak of geweigerde aanvraag staat in het **Auditlogboek**, gebied **AI-assistenten**, met de naam van de koppeling.
