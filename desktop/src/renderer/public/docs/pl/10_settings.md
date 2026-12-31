# 10. Ustawienia i baza danych

**Ustawienia** otwierasz z paska bocznego albo z menu profilu w prawym górnym rogu. Karty to: **Profil stowarzyszenia**, **Finanse**, **Ogólne**, **Dane stowarzyszenia**, **Podpisy**, **Baza danych**, **Pakiet**, **Asystenci AI**, **Dziennik zmian**, **Użytkownicy** i **Moje konto**. Karty, z których twoja rola nie może korzystać, nie są wyświetlane (zob. 10.7).

## 10.1 Profil stowarzyszenia

Aby zmienić dane, naciśnij **Edytuj profil**, a po zakończeniu **Zapisz zmiany**.
- **Dane identyfikacyjne**: Nazwa stowarzyszenia, Rodzaj, Kod podatkowy, Numer VAT, Data założenia.
- **Kontakt**: E-mail, Telefon, Adres, Miejscowość, Prowincja, Kod pocztowy.
- **Struktura organizacyjna**: Prezes, Wiceprezes, Sekretarz, Skarbnik. Te nazwiska trafiają do dokumentów urzędowych: sprawozdania finansowego i podpisów na zaświadczeniach.
- **Dokumenty**: Ścieżka/odnośnik do statutu i Ścieżka/odnośnik do regulaminu.
- **Logo stowarzyszenia**: naciśnij **Wgraj nowe** i wybierz plik PNG lub JPG. Zalecany rozmiar to 500×500 px.
- **Konfiguracja**: Format numeru legitymacji (`YYYY` dla roku, `####` dla kolejnego numeru) i Podstawowa składka członkowska.

> Format legitymacji i podstawowa składka są zapisywane, ale formularz członka jeszcze ich automatycznie nie stosuje (zob. rozdział 2).

## 10.2 Finanse

Tutaj zarządzasz pozycją **Metody płatności** za pomocą **Dodaj metodę**:
- **Nazwa metody**;
- **Rodzaj**: Gotówka, Przelew bankowy, Płatność online, Inne;
- **Aktywny**, czyli czy metoda jest dostępna w transakcjach;
- **Nalicz prowizję**, z polami **Prowizja stała (€)** i/lub **Prowizja procentowa (%)**.

Każdą metodę można edytować lub usunąć.

## 10.3 Ogólne

- **Język**: Italiano, English, Deutsch, Español, Français, Nederlands, Polski i Português, każdy zapisany we własnym języku.
- **Motyw**: Jasny lub Ciemny. Wybór zaczyna obowiązywać po naciśnięciu **Zapisz preferencje**. Przycisk słońca/księżyca na górnym pasku przełącza motyw natychmiast.
- **Powiększenie interfejsu**: 25%, 50%, 75%, 100%, 125%, 150% lub 200%. Działa od razu i jest zapamiętywane. Na bardzo małych ekranach lub przy dużym powiększeniu pojawiają się paski przewijania, gdy okno jest za małe, więc nic nie zostaje obcięte.
- **Gęstość**: *Kompaktowa* (domyślna) pokazuje więcej wierszy w tabelach; *Wygodna* zostawia więcej miejsca między wierszami. Działa od razu i jest zapamiętywana.
- **Zarządzanie danymi**: **Utwórz kopię zapasową** (zob. 10.6).
- **Informacje o aplikacji**: wersja, licencja, zastrzeżenia, **Zgłoś błąd** (otwiera wstępnie wypełnioną wiadomość e-mail z numerem wersji) i ramka **Wesprzyj AssociaGo** z przyciskiem **Przekaż darowiznę**.
- Przycisk **Wesprzyj AssociaGo** (serce na dole paska bocznego) w każdej chwili otwiera zaproszenie do dobrowolnej darowizny z proponowanymi kwotami; zamknij je klawiszem **Esc**, aby wrócić do pracy.

## 10.4 Dane stowarzyszenia, Podpisy i Dziennik zmian

- **Dane stowarzyszenia**: Siedziby, Dokumenty i Terminy stowarzyszenia (zob. rozdział 18).
- **Podpisy**: podpisy urzędowe (zob. rozdział 16).
- **Dziennik zmian**: lista utworzeń, zmian i usunięć danych, z filtrami według obszaru, działania i dat (zob. rozdział 18).

## 10.5 Baza danych

AssociaGo może pracować z dwoma rodzajami bazy danych:

| | **Lokalna baza SQLite** (domyślna) | **Zdalna baza MariaDB** |
|---|---|---|
| Gdzie są dane | W pliku na komputerze | Na serwerze MariaDB prowadzonym przez Twoją organizację |
| Typowe zastosowanie | Jedno stanowisko | Kilka stanowisk pracujących na tych samych danych |
| Konfiguracja | Brak | Host, port, baza danych, użytkownik, hasło |

Ramka u góry pokazuje używaną bazę danych: **Aktywne: lokalna baza SQLite** lub **Aktywne: MariaDB**.

### Podłączanie bazy danych MariaDB
1. Poproś administratora o **pustą, przeznaczoną tylko do tego bazę danych** i użytkownika z uprawnieniami do odczytu, zapisu i tworzenia tabel.
2. Utwórz kopię zapasową (zob. 10.6).
3. Włącz **Użyj zdalnej bazy danych** i wypełnij **Host**, **Port** (zwykle 3306), **Nazwa bazy danych**, **Nazwa użytkownika** i **Hasło**.
4. Jeśli serwer tego wymaga, włącz **Użyj połączenia SSL**. AssociaGo weryfikuje certyfikat serwera.
5. Naciśnij **Sprawdź połączenie**. AssociaGo otwiera połączenie i próbuje zapisać, a następnie odczytać tymczasową wartość. Jeśli się to uda, pojawia się komunikat „Połączenie sprawdzone: odczyt i zapis zakończone powodzeniem.”.
6. Naciśnij **Zapisz ustawienia bazy danych**. Zapis powtarza test: jeśli dane logowania są błędne, konfiguracja nie zostaje zapisana.
7. **Zamknij i ponownie otwórz AssociaGo.** Nowe połączenie zaczyna działać dopiero po ponownym otwarciu.

Przy pierwszym otwarciu z pustą bazą danych AssociaGo tworzy tabele i wyświetla formularz pierwszego uruchomienia (rozdział 1), aby można było utworzyć stowarzyszenie na serwerze.

### Warto wiedzieć
- **Dane nie są przenoszone.** Lokalna baza SQLite i MariaDB pozostają dwoma oddzielnymi magazynami danych. Aby przenieść członków z jednej do drugiej, użyj eksportu i importu CSV/JSON (rozdział 2).
- Aby wrócić do SQLite, wyłącz **Użyj zdalnej bazy danych**, zapisz i ponownie otwórz aplikację. Dane lokalne nadal tam są.
- Hasło do bazy danych nigdy nie jest ponownie wyświetlane. Jeśli zostawisz pole puste i nie zmienisz hosta, użytkownika ani bazy danych, zapisane hasło pozostaje ważne.
- Błędy połączenia nie pokazują adresów wewnętrznych ani danych logowania.

## 10.6 Kopia zapasowa

**Utwórz kopię zapasową** (Ustawienia › Ogólne) zapisuje kopię bazy danych w folderze `backups` danych AssociaGo (domyślnie `~/.associago/backups`). Po zakończeniu wyświetlana jest ścieżka pliku.

- **SQLite**: spójna kopia bazy danych (`.db`), tworzona nawet podczas korzystania z aplikacji.
- **MariaDB**: migawka JSON (`.json`) wszystkich tabel.

Kopia zapasowa obejmuje tylko bazę danych: loga i pliki zewnętrzne nie są w niej uwzględniane.


### Automatyczna kopia zapasowa

W **Ustawienia › Ogólne**, pod **Utwórz kopię zapasową**, pole **Automatyczna kopia zapasowa** samo kopiuje bazę danych:
- **Częstotliwość**: **Codziennie**, **Co tydzień** lub **Wyłączona**;
- **Liczba przechowywanych kopii**: od 1 do 60; powyżej tej liczby najstarsze kopie automatyczne są usuwane.

Kliknij **Zapisz**. Poniżej widać datę ostatniej kopii, datę następnej i liczbę przechowywanych kopii. Kopie automatyczne trafiają do `backups` pod nazwami zaczynającymi się od `associago_auto_…`; kopie ręczne i te sprzed aktualizacji nigdy nie są usuwane.

Pierwsza kopia powstaje około dziesięciu minut po uruchomieniu, potem z wybraną częstotliwością, dopóki aplikacja jest otwarta. Przy lokalnej bazie danych kopia automatyczna działa codziennie, z 7 kopiami, dopóki tego nie zmienisz; przy serwerze MariaDB jest wyłączona, bo kopie zapasowe to zadanie serwera. Jeśli kopia się nie uda, pojawi się ostrzeżenie: sprawdź wolne miejsce i uprawnienia folderu danych.

### Kopia zdalna

Również w **Ustawienia › Ogólne** panel **Kopia zdalna** wysyła kopię kopii zapasowych i wyeksportowanych dokumentów poza komputer. W **Gdzie kopiować** wybierz:
- **Serwer WebDAV (Nextcloud, ownCloud, NAS, pCloud, Koofr…)**: własny serwer lub usługę obsługującą WebDAV. Wybierz ją w **Usługa** i uzupełnij **Adres WebDAV**, potem **Nazwa użytkownika** i **Hasło aplikacji** (najlepiej hasło utworzone dla aplikacji w ustawieniach serwera). Adres musi zaczynać się od `https://`; `http://` jest dozwolone tylko na tym komputerze lub w sieci lokalnej. Jeśli serwer używa własnego certyfikatu, **Sprawdź połączenie** pokazuje jego odcisk: porównaj go z odciskiem na serwerze i zaznacz **Ufam temu certyfikatowi**.
- **Synchronizowany folder chmury (Google Drive, OneDrive, Dropbox, iCloud Drive…)**: wybierz folder synchronizowany przez aplikację chmury, spośród znalezionych na komputerze lub przez **Przeglądaj…**. AssociaGo zapisuje tylko pliki na dysku: aplikacja chmury je wysyła, bez haseł i dostępu dla AssociaGo.

W **Folder docelowy** (zwykle `Suite`) AssociaGo używa tylko `Suite/AssociaGo`: kopie zapasowe trafiają do `backups`, dokumenty do folderu dla każdego stowarzyszenia i roku. Wybierz **Kopiuj kopie zapasowe** i **Kopiuj wyeksportowane dokumenty**, naciśnij **Sprawdź połączenie**, a potem **Zapisz i włącz**.

Kopia startuje po kopii zapasowej lub eksporcie i ich nie spowalnia. Obok każdego pliku jest plik `.sha256` z jego odciskiem; plik o tej samej nazwie nigdy nie jest nadpisywany. Na serwerze zostaje tyle kopii automatycznych, ile na komputerze; nic innego nie jest usuwane. Jeśli kopia się nie powiedzie, panel to pokaże, a kopia zapasowa zostanie ponowiona przy następnym sprawdzeniu. **Wstrzymaj kopie** je zatrzymuje; **Zapomnij serwer** usuwa ustawienia i hasło, nie ruszając już skopiowanych plików. Hasło jest zapisane w postaci zaszyfrowanej i nigdy nie jest pokazywane.

### Eksportowanie bazy danych

**Eksportuj bazę danych** (na tej samej karcie) pobiera spójną kopię bazy danych do wybranego miejsca: plik `.db` dla SQLite, migawkę `.json` dla MariaDB. To bezpieczny sposób na przeniesienie danych na inny komputer: nie kopiuj ręcznie używanego pliku.

### Przywracanie z kopii zapasowej

**Przywróć z kopii zapasowej…** (tylko lokalna baza SQLite) zastępuje bieżące dane danymi z pliku `.db` AssociaGo, krok po kroku:

1. Wybierz plik. AssociaGo sprawdza go, zanim cokolwiek zmieni: musi to być nienaruszona baza danych AssociaGo, nie nowsza niż zainstalowana wersja. Plik uszkodzony, obcy lub nowszy zostaje odrzucony z podaniem przyczyny.
2. Okno pokazuje zawartość pliku (stowarzyszenia, osoby, wersja danych). Anuluj albo potwierdź.
3. Po potwierdzeniu AssociaGo zapisuje kopię bieżących danych w `backups` (plik `pre-restore_…`), zatrzymuje usługę wewnętrzną, zastępuje bazę danych i uruchamia usługę ponownie. Przywrócenie zostaje zapisane w dzienniku zmian.
4. Jeśli usługa nie uruchomi się z przywróconymi danymi, AssociaGo samo przywraca poprzednie dane i Cię o tym informuje.

Po zakończeniu naciśnij **Uruchom ponownie AssociaGo** i zaloguj się ponownie. Migawka JSON z MariaDB służy jako archiwum i nie można jej przywrócić z poziomu interfejsu.

### Aktualizacje i automatyczna kopia

Gdy nowa wersja AssociaGo musi zaktualizować bazę danych, najpierw sama zapisuje kopię Twoich danych w `backups` (pliki `pre-migration_…`; zachowywanych jest pięć ostatnich). Jeśli utworzenie kopii się nie powiedzie, aktualizacja się nie rozpoczyna, a Twoje dane pozostają bez zmian.

Jeśli aktualizacja się nie powiedzie, zmiana zostaje wycofana, a Twoje dane się nie zmieniają. AssociaGo otwiera okno z czterema możliwościami:

- **Przywróć kopię sprzed aktualizacji**: przywraca dane do stanu sprzed aktualizacji, aby można było wrócić do poprzedniej wersji AssociaGo. Bieżąca baza danych zostaje w `backups` (plik `failed-upgrade_…`).
- **Otwórz folder dzienników**: pokazuje pliki dziennika.
- **Eksportuj diagnostykę**: zapisuje plik tekstowy do wysłania do wsparcia technicznego, z wersjami, błędem i wierszami ostrzeżeń z dziennika; adresy e-mail, kody podatkowe, numery IBAN, numery i wartości w cudzysłowach są usuwane.
- **Zakończ**.

## 10.7 Użytkownicy i role

Każda osoba pracująca dla stowarzyszenia ma własne konto: loguje się nazwą użytkownika i hasłem, a **Dziennik zmian** pokazuje, kto wprowadził każdą zmianę (kolumna **Kto**), łącznie z logowaniami, wylogowaniami i nieudanymi próbami.

### Moje konto
**Moje konto** (w menu profilu lub wśród kart w sekcji **Ustawienia**) pokazuje imię i nazwisko, nazwę użytkownika i rolę. Aby zmienić hasło, wpisz obecne i dwukrotnie nowe, o długości co najmniej 10 znaków. Logowania zapamiętane opcją *Nie wylogowuj mnie* trzeba będzie powtórzyć.

### Zarządzanie użytkownikami
Karta **Użytkownicy** jest dostępna tylko dla administratorów.
- **Nowy użytkownik**: imię i nazwisko, nazwa użytkownika, rola i hasło tymczasowe o długości co najmniej 10 znaków. Przekaż je tej osobie: przy pierwszym logowaniu wybierze własne.
- Przycisk z ołówkiem zmienia imię i nazwisko oraz rolę; nazwa użytkownika pozostaje bez zmian. Nowa rola obowiązuje od razu, także dla osoby, która właśnie pracuje.
- Przycisk z kluczem nadaje nowe hasło tymczasowe i zamyka otwarte sesje tej osoby.
- **Wyłącz** od razu zamyka sesje osoby i blokuje jej logowanie; **Włącz ponownie** przywraca dostęp. Konta nigdy nie są usuwane, dzięki temu dziennik zachowuje nazwiska.
- Nie możesz zmienić własnej roli ani wyłączyć własnego konta: musi to zrobić inny administrator. Zawsze zostaje co najmniej jeden aktywny administrator.

### Role
| Rola | Co może |
|---|---|
| Administrator | Wszystko, łącznie z użytkownikami, kopiami zapasowymi i bazą danych. |
| Prezes | Wszystkie dane i ustawienia stowarzyszenia oraz dziennik zmian; bez użytkowników i bazy danych. |
| Sekretariat | Członkowie, zaświadczenia lekarskie, prywatność, zajęcia, wydarzenia, zgromadzenia i komunikaty. |
| Skarbnik | Przychody i wydatki, budżety, sprawozdania roczne, metody płatności i zwroty kosztów wolontariuszy. |
| Operator | Zajęcia, wydarzenia, obecności, inwentarz i wolontariusze; resztę przegląda. |
| Audytor | Przegląda wszystko, także prywatność i dziennik zmian; niczego nie zmienia. |
| Tylko odczyt | Przegląda dane stowarzyszenia; niczego nie zmienia. |

Każda rola przegląda dane stowarzyszenia, z kilkoma wyjątkami: zaświadczenia lekarskie widzą tylko administrator, prezes i sekretariat; wnioski dotyczące prywatności i przechowywanie danych także audytor; dziennik zmian administrator, prezes i audytor. Użytkownicy i baza danych pozostają w rękach administratorów. Przy rolach audytor i tylko odczyt pasek u góry przypomina, że dane można przeglądać, ale nie zmieniać. AssociaGo sprawdza rolę przy każdej operacji, więc działanie, na które rola nie pozwala, zostaje odrzucone, nawet jeśli uruchomiono je w inny sposób.

## 10.8 Pakiet: połączenie z LibrePM

Karta **Pakiet** (tylko administratorzy) łączy stowarzyszenie z LibrePM otwartym na tym samym komputerze albo, przy włączonej sieci lokalnej, na innym komputerze w tej samej sieci. Obie aplikacje wymieniają tylko odwołania (kod, nazwę i stan projektów, wydarzeń, zajęć); numery podatkowe, dane kontaktowe i dane o zdrowiu nigdy nie opuszczają AssociaGo. Każda działa dalej także samodzielnie.

Naciśnij **Powiąż i zaimportuj** i wykonaj kroki:
1. **Powiąż obie aplikacje**: pokaż kod do wpisania w LibrePM albo wpisz tutaj kod pokazany przez LibrePM. Kod działa jeden raz, przez pięć minut; po pięciu błędnych kodach trzeba odczekać pięć minut.
2. **Przenieś dane z LibrePM**: AssociaGo odczytuje to, co LibrePM już zawiera, i pyta, które rodzaje przejrzeć.
3. Każda wybrana pozycja staje się krokiem w **Uzupełnij dane**: **Powiąż** z osobą z rejestru (sugerowana jest osoba o tej samej nazwie) albo **Zachowaj jako odwołanie**. Nic nie jest łączone samo.

Panel pokazuje, z kim powiązane jest stowarzyszenie, ostatni kontakt i oczekujące powiadomienia. Jeśli LibrePM długo pozostaje zamknięty, niedoręczone powiadomienie pojawia się w **Uzupełnij dane** z przyciskiem **Spróbuj ponownie**. **Odłącz** kończy połączenie: dane każdej aplikacji zostają na miejscu. Powiązania i odłączenia widać w **Dzienniku zmian**, obszar **Pakiet**.

### W sieci lokalnej

Jeśli LibrePM działa na innym komputerze w tej samej sieci, administrator włącza **Sieć lokalną** na dole karty **Pakiet**: wybiera adres tego komputera, zostawia zalecany port (47811) albo wybiera inny, czyta ostrzeżenie i naciska **Włącz sieć lokalną**. Przełącznik dotyczy całej instalacji i pozostaje wyłączony, dopóki ktoś go nie włączy. AssociaGo odpowiada wtedy innym komputerom tylko dla pakietu, przez szyfrowane połączenie, i tylko aplikacji powiązanej kodem.

Aby powiązać aplikacje, pokaż kod jak zwykle: ramka pokazuje też adres i **odcisk** certyfikatu tego komputera, które wpisuje się i porównuje w LibrePM. Aby zamiast tego wpisać tutaj kod LibrePM, podaj adres https pokazany przez LibrePM, naciśnij **Odczytaj odcisk** i porównaj go grupa po grupie z tym, który pokazuje LibrePM: jeśli choć jeden znak się różni, nie wiąż aplikacji. Od tej chwili każda aplikacja ufa tylko porównanemu certyfikatowi. Jeśli certyfikat drugiej aplikacji się zmieni, ramka to zgłosi i nic nie będzie wymieniane, dopóki nie odłączysz i nie powiążesz aplikacji ponownie.

Certyfikat jest ważny pięć lat, a na miesiąc przed wygaśnięciem ramka o tym przypomina. **Nowy certyfikat** zastępuje go i kończy powiązania w sieci lokalnej zawarte ze starym; potem tworzy się je ponownie. Włączenie, wyłączenie i każdy nowy certyfikat widać w **Dzienniku zmian**.

## 10.9 Asystenci AI

Asystent AI zainstalowany na tym komputerze (Claude Code, Claude Desktop, Codex, Gemini CLI lub inny, który używa MCP) może czytać dane stowarzyszenia i przygotowywać szkice. Funkcja jest **wyłączona**, dopóki administrator jej nie włączy, a AssociaGo nigdy nie uruchamia asystenta samodzielnie.

> To, co czyta asystent, trafia do firmy, która go prowadzi. Przed włączeniem funkcji sprawdź, czy stowarzyszenie się zgadza.

### Włączanie funkcji
Administrator otwiera **Ustawienia › Asystenci AI** i włącza **Zezwól na asystentów AI w tym stowarzyszeniu**. Przełącznik **Zezwól także na nazwiska, dane kontaktowe i dowolne teksty** jest osobny: bez niego asystent widzi daty, miejsca, stany, sumy i liczbę członków, ale nie osoby. Wyłączenie działa od razu dla wszystkich i cofa też zgodę na dane osób.

Numery podatkowe, zaświadczenia lekarskie, wnioski dotyczące danych osobowych, pojedyncze operacje, głosy i obecności nigdy nie opuszczają AssociaGo, niezależnie od wyboru.

### Łączenie asystenta
Każdy użytkownik tworzy własne połączenia:
1. Kliknij **Nowe połączenie** i wybierz asystenta.
2. Wybierz, co **Może czytać** i co **Może tworzyć**. Widać tylko pozycje dozwolone dla twojej roli.
3. Wybierz **Czas trwania** (7, 30, 90 lub 365 dni) i kliknij **Utwórz połączenie**.
4. Kliknij **Kopiuj** i wklej tekst we wskazanym miejscu. Zawiera klucz, którego nie będzie można ponownie zobaczyć: jeśli go zgubisz, unieważnij połączenie i utwórz inne.

Asystent działa, gdy AssociaGo jest otwarte. Wydarzenia i wiadomości, które tworzy, są zawsze **szkicami**: sprawdź je, a potem potwierdź lub wyślij. Termin utworzony przez asystenta to zwykły otwarty termin.

**Unieważnij** od razu zamyka połączenie. Zmiana hasła także zamyka wszystkie; jeśli zmieni się twoja rola, utracone uprawnienia przestają działać. Każdy odczyt, każde utworzenie i każda odrzucona prośba trafia do **Dziennika zmian**, obszar **Asystenci AI**, z nazwą połączenia.
