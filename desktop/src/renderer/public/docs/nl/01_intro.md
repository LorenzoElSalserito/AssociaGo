# 1. AssociaGo: inleiding, toegang en interface

**AssociaGo** is de desktopapp voor het beheer van verenigingen (de Italiaanse vormen APS, ASD, ODV en ETS). Je gegevens blijven in een lokale SQLite-database, of in een MariaDB-database die je organisatie zelf beheert (zie hoofdstuk 10).

Deze handleiding beschrijft de functies zoals ze in de applicatie bestaan. Als een functie maar gedeeltelijk beschikbaar is, staat dat erbij.

## 1.1 Eerste start en inloggen

### Eerste start: de vereniging instellen
Als er nog geen vereniging op de computer staat, opent AssociaGo het formulier **Nieuwe vereniging instellen**, verdeeld in twee secties:

1. **Gegevens van de vereniging**: *Naam van de vereniging*, *Type* (APS, ASD, ODV, ETS, Overig) en *Fiscale code (C.F.)*, de Italiaanse fiscale code (codice fiscale). Onder het veld zie je het verwachte formaat voor de gekozen taal: voor Italiaans zijn dat 11 cijfers.
2. **Toegang voor de beheerder**: je *Voor- en achternaam*, de *Gebruikersnaam* waarmee je inlogt (3 tot 64 tekens: kleine letters, cijfers, punt, koppelteken of liggend streepje), het *E-mailadres van de beheerder* en het *Wachtwoord van de beheerder*, van minstens 10 tekens. Het oogpictogram toont of verbergt het wachtwoord.

Vink **Ingelogd blijven** aan als je de volgende keer automatisch wilt inloggen en druk op **Database initialiseren**. Ontbreekt er een veld of is het ongeldig, dan verschijnt een overzicht van de fouten en wordt er niets aangemaakt. Daarna kom je direct als beheerder in de applicatie.

### Inloggen
Bij volgende starts zie je **Vereniging kiezen** met de verenigingen die al op deze computer zijn gebruikt. Je kiest ze met de muis of met het toetsenbord (Tab, daarna Enter).

- Kies de vereniging, vul je **Gebruikersnaam** en wachtwoord in en druk op **Inloggen**. De gebruikersnaam van de laatste aanmelding op deze computer is al ingevuld.
- Iedereen heeft een eigen account, met een rol die bepaalt wat iemand mag wijzigen (zie 10.7).
- Heeft een beheerder je een tijdelijk wachtwoord gegeven, dan kies je bij de eerste aanmelding je eigen wachtwoord (**Kies je wachtwoord**) voordat je verdergaat.
- **Ingelogd blijven** onthoudt de aanmelding op deze computer 30 dagen: de volgende keer kom je binnen zonder wachtwoord. **Uitloggen** of een nieuw wachtwoord heft dat op.
- Na 30 minuten zonder activiteit verloopt de sessie en kom je terug op het inlogscherm.
- Na vijf foute pogingen achter elkaar moet je voor de volgende poging 30 seconden wachten; de wachttijd verdubbelt bij elke nieuwe fout, tot 15 minuten.
- **Nog een vereniging toevoegen** opent opnieuw het formulier om een vereniging in te stellen.
- Het prullenbakpictogram haalt de vereniging, na bevestiging, uit de lijst van deze computer. De gegevens in de database worden niet verwijderd.
- Rechtsboven staat de taalknop, met een wereldbol en de code van de huidige taal: die opent een menu met de talen, elk in de eigen taal geschreven. De taal in gebruik is aangevinkt.

Bij het starten controleert AssociaGo de verenigingen in de lijst en haalt de verenigingen weg die niet meer in de gebruikte database bestaan, bijvoorbeeld nadat je bent overgestapt op een andere database.

### Vanuit een eerdere versie: je persoonlijke account
Verenigingen uit eerdere versies hadden één wachtwoord voor iedereen. Bij de eerste aanmelding na de update meldt het scherm dat: vul dat wachtwoord in zoals altijd, daarna opent **Maak je persoonlijke account aan**. Vul *Voor- en achternaam*, *Gebruikersnaam* en twee keer een wachtwoord van minstens 10 tekens in en druk op **Account aanmaken en inloggen**. Dit eerste account is beheerder; vanaf dan opent het oude wachtwoord niets meer. De gegevens van de vereniging blijven waar ze zijn. Andere personen voeg je toe via **Instellingen › Gebruikers** (zie 10.7).

### Wachtwoord herstellen
Druk op **Wachtwoord vergeten?** op het wachtwoordscherm. De procedure opent ook vanzelf na twee foute pogingen.

1. **Zijn dit jouw verenigingen?** Kies de vereniging en bevestig met **Ja**.
2. Vul de **fiscale code van de vereniging** in en druk op **Doorgaan**.
3. Kies de beheerder van wie je de toegang herstelt en vul twee keer het nieuwe wachtwoord in (minstens 10 tekens).
4. **Wachtwoord opnieuw instellen** slaat het nieuwe wachtwoord op en logt je meteen in. Onthouden aanmeldingen van dat account vervallen.

Herstellen kan alleen voor beheerders: met een andere rol vraag je een beheerder om een tijdelijk wachtwoord. Bij een vereniging die nog het gedeelde wachtwoord gebruikt, vraagt stap 3 alleen het nieuwe wachtwoord; na het inloggen maak je je persoonlijke account aan.

> Het herstel steunt op de geregistreerde fiscale code. Wie toegang heeft tot de computer en de fiscale code kent, kan het wachtwoord van een beheerder opnieuw instellen: beveilig het account van het besturingssysteem.

## 1.2 Interface

### Navigatie
De zijbalk verdeelt de secties in de groepen *Overzicht*, *Personen*, *Activiteiten*, *Administratie*, *Bestuur* en *Ondersteuning*. Met de knop onderaan klap je hem in tot alleen pictogrammen, en weer uit. Ook onderaan staat de versie van de applicatie. In een smal venster of bij een grote zoom toont de zijbalk alleen pictogrammen (de naam verschijnt als je de aanwijzer erop zet); in de smalste vensters blijft de zijbalk bij pictogrammen en opent de knop onderaan hem volledig over de pagina; Esc of een klik ernaast sluit hem weer. Met het toetsenbord ga je met de pijltjestoetsen, Home en End van item naar item. De bovenbalk toont boven de paginatitel waar je bent (vereniging en sectie). Bovenaan in de zijbalk zie je de vereniging waarmee je werkt; gebruik je er meer dan één op deze computer, dan brengt **Andere vereniging kiezen** je terug naar het inlogscherm om een andere te kiezen (bij elke vereniging log je in met je account). Op elke pagina staan de actieknoppen op één rij, met de hoofdactie eerst; als er niet genoeg ruimte is, gaan de andere naar het menu **Meer acties** (de knop met drie puntjes). In lijsten verschijnt tijdens het zoeken naast het veld het aantal overgebleven rijen (bijvoorbeeld "3 van 12"); vindt de zoekopdracht niets, dan haalt **Filters wissen** de volledige lijst terug. Wie met het toetsenbord werkt, kan bij het openen op Tab drukken om **Naar de inhoud** te activeren.

### LibrePM
Als LibrePM ook op dezelfde computer is geïnstalleerd, verschijnt onder de naam van de vereniging **LibrePM openen**: daarmee start je LibrePM of breng je het naar de voorgrond. Is LibrePM niet geïnstalleerd, dan verschijnt de knop niet. `associago://`-links die vanuit LibrePM of andere programma's worden geopend, leiden na het inloggen naar het record dat ze noemen.

### Functies zoeken (opdrachtenpalet)
Druk op **Een functie zoeken** in de bovenbalk of op <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> op macOS). Typ de naam van een sectie, of "Nieuw lid" om meteen het inschrijfformulier te openen. Gebruik de pijltjestoetsen om te bewegen, Enter om te openen en Esc om te sluiten.

### Lijsten
De lijsten van leden, het ledenregister, vrijwilligers, aanwezigheid, activiteiten, evenementen, vergaderingen, inventaris en kortingscodes, en ook de transacties in Financiën, de uitgegeven certificaten, de berichten en de deelnemers aan een evenement werken allemaal op dezelfde manier:
- klik op een kolomkop om te sorteren; een tweede klik draait de volgorde om. Leden staan op achternaam, het ledenregister op nummer, evenementen, vergaderingen, aanwezigheid, transacties, certificaten en berichten met de nieuwste eerst;
- bij meer dan 25 rijen kies je onderaan de lijst hoeveel rijen er per pagina te zien zijn (25, 50 of 100) en blader je met de pijlen tussen de pagina's;
- de naam opent het record, ook met het toetsenbord via <kbd>Tab</kbd> en <kbd>Enter</kbd>. De volgorde en de pagina blijven bewaard als je terugkeert naar de lijst.

### Licht en donker thema
De zon/maan-knop in de bovenbalk wisselt het thema en onthoudt je keuze. Je kunt het ook kiezen in **Instellingen › Algemeen**: daar moet je de keuze bevestigen met **Voorkeuren opslaan**.

### Profielmenu
De cirkel met de initialen rechtsboven toont je naam, je rol en de vereniging. Hij bevat:
- **Mijn account**: je naam, gebruikersnaam, rol en het wijzigen van je wachtwoord (zie 10.7);
- **Instellingen**;
- **Over de app**: versie, AGPLv3-licentie, disclaimers en de knop **Doneren als steun**;
- **Uitloggen**, waarmee je de sessie beëindigt. Had je *Ingelogd blijven* gekozen, dan wordt die automatische aanmelding verwijderd.

### Verbinding met de data-engine
AssociaGo gebruikt een lokale engine die samen met de applicatie start.
- Als de engine bij het starten niet reageert, verschijnt een scherm met **Opnieuw proberen**.
- Als de verbinding tijdens het werk wegvalt, verschijnt de waarschuwing "Backend niet bereikbaar" met **Opnieuw proberen**. Leesacties worden herhaald, opslagacties niet: controleer voordat je opnieuw opslaat of het opslaan al gelukt was.

## 1.3 Dashboard

Het **Dashboard** is de eerste pagina na het inloggen.

### Belangrijkste indicatoren
Drie kaarten, elk met een link naar de eigen sectie:
1. **Actieve leden**: het aantal leden met de status *actief* en het aantal nieuwe leden in de lopende maand. Het gaat om de status die bij het lidmaatschap is vastgelegd: de vervaldatum wordt niet automatisch opnieuw gecontroleerd.
2. **Kassaldo**: inkomsten min uitgaven die in Financiën zijn geregistreerd, met de totale inkomsten (groen) en uitgaven (rood) van de lopende maand.
3. **Komende evenementen**: toekomstige evenementen die niet zijn geannuleerd, met de naam en datum van het eerstvolgende.

### Recente activiteit
Toont de laatste 5 handelingen: nieuwe leden, betalingen, evenementen. **Alles bekijken** toont er maximaal 20. De pijl naast elke rij opent de bijbehorende sectie.

### Snelle acties
- **Nieuw lid inschrijven** opent het inschrijfformulier.
- **Evenement aanmaken** opent het formulier voor een nieuw evenement.
- **Betaling registreren** brengt je naar Financiën.

Als de gegevens niet laden, verschijnt een bericht met **Opnieuw proberen**.

### Handleiding
Deze handleiding open je via het item **Handleiding** in de zijbalk; ze volgt de taal van de interface.

## 1.4 Installeren en bijwerken

Download AssociaGo alleen van de officiële releasepagina van het project. Voorlopig zijn de pakketten voor Windows en macOS niet digitaal ondertekend: het besturingssysteem herkent de uitgever niet en toont de eerste keer dat je ze opent een waarschuwing. Dat is te verwachten; zo ga je verder.

### Windows
1. Start het installatieprogramma (`.exe`).
2. Als **Windows heeft uw pc beveiligd** verschijnt, kies je **Meer informatie**.
3. Kies **Toch uitvoeren**.

### macOS
1. Download het `.dmg`-bestand (`arm64`, voor Macs met Apple silicon, M1 of nieuwer; Intel-Macs worden niet ondersteund), open het en sleep AssociaGo naar de map **Apps**.
2. Open AssociaGo. Als macOS meldt dat de ontwikkelaar niet kan worden geverifieerd, kies je **Gereed** (of **OK**).
3. Open **Systeeminstellingen › Privacy en beveiliging**, scrol naar het bericht over AssociaGo, kies **Open toch** en bevestig met het wachtwoord van je Mac.

Meldt macOS in plaats daarvan dat AssociaGo "beschadigd is en niet kan worden geopend", open dan **Terminal**, voer `xattr -cr /Applications/AssociaGo.app` uit en open de app opnieuw.

Dit hoef je maar één keer te doen: daarna opent AssociaGo gewoon. Na een update kan de waarschuwing nog één keer verschijnen.

### Linux
- **AppImage**: maak het bestand uitvoerbaar (*Eigenschappen › Toegangsrechten* in het menu van het bestand, of `chmod +x associago_v*.AppImage`) en start het.
- **Debian, Ubuntu en afgeleiden**: `sudo apt install ./associago_v*.deb`
- **Fedora, openSUSE en afgeleiden**: `sudo dnf install ./associago-desktop-*.x86_64.rpm` (op openSUSE `sudo zypper install --allow-unsigned-rpm ./associago-desktop-*.x86_64.rpm`).

### Bijwerken
Installeer de nieuwe versie over de bestaande heen: je gegevens en instellingen blijven waar ze zijn. Voordat de structuur van de database verandert, maakt AssociaGo er zelf een kopie van.
