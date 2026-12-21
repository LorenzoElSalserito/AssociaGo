# 1. AssociaGo: wprowadzenie, logowanie i interfejs

**AssociaGo** to aplikacja na komputer do zarządzania stowarzyszeniami (włoskie formy prawne APS, ASD, ODV i ETS). Twoje dane pozostają w lokalnej bazie danych SQLite albo w bazie danych MariaDB prowadzonej przez Twoją organizację (zob. rozdział 10).

Ten podręcznik opisuje funkcje w takiej postaci, w jakiej istnieją w aplikacji. Jeśli funkcja jest dostępna tylko częściowo, zaznaczamy to.

## 1.1 Pierwsze uruchomienie i logowanie

### Pierwsze uruchomienie: konfiguracja stowarzyszenia
Jeśli na komputerze nie ma jeszcze żadnego stowarzyszenia, AssociaGo otwiera formularz **Skonfiguruj nowe stowarzyszenie**, podzielony na dwie sekcje:

1. **Dane stowarzyszenia**: *Nazwa stowarzyszenia*, *Rodzaj* (APS, ASD, ODV, ETS, Inne) oraz *Kod podatkowy (C.F.)*, czyli włoski numer identyfikacji podatkowej (codice fiscale). Pod polem widzisz format oczekiwany dla wybranego języka: dla włoskiego jest to 11 cyfr.
2. **Dostęp administratora**: twoje *Imię i nazwisko*, *Nazwa użytkownika*, którą będziesz się logować (od 3 do 64 znaków: małe litery, cyfry, kropka, myślnik lub podkreślnik), *E-mail administratora* i *Hasło administratora* o długości co najmniej 10 znaków. Ikona oka pokazuje lub ukrywa hasło.

Zaznacz **Nie wylogowuj mnie**, jeśli chcesz następnym razem logować się automatycznie, a potem naciśnij **Zainicjuj bazę danych**. Jeśli brakuje pola lub jest ono nieprawidłowe, pojawia się podsumowanie błędów i nic nie zostaje utworzone. Na koniec wchodzisz od razu do aplikacji jako administrator.

### Logowanie
Przy kolejnych uruchomieniach widzisz **Wybierz stowarzyszenie** ze stowarzyszeniami używanymi już na tym komputerze. Możesz je wybrać myszą lub klawiaturą (Tab, a potem Enter).

- Wybierz stowarzyszenie, wpisz swoją **Nazwa użytkownika** i hasło, a potem naciśnij **Zaloguj się**. Nazwa użytkownika z ostatniego logowania na tym komputerze jest już wpisana.
- Każda osoba ma własne konto z rolą, która decyduje, co może zmieniać (zob. 10.7).
- Jeśli administrator nadał ci hasło tymczasowe, przy pierwszym logowaniu wybierasz własne (**Wybierz swoje hasło**), zanim wejdziesz dalej.
- **Nie wylogowuj mnie** zapamiętuje logowanie na tym komputerze przez 30 dni: następnym razem wchodzisz bez hasła. **Wyloguj się** albo zmiana hasła to anuluje.
- Po 30 minutach bez aktywności sesja wygasa i wracasz do ekranu logowania.
- Po pięciu kolejnych błędnych próbach na następną trzeba odczekać 30 sekund; czas oczekiwania podwaja się z każdym kolejnym błędem, maksymalnie do 15 minut.
- **Dodaj kolejne stowarzyszenie** ponownie otwiera formularz konfiguracji.
- Ikona kosza usuwa stowarzyszenie z listy tego komputera, po potwierdzeniu. Dane w bazie danych nie są usuwane.
- W prawym górnym rogu znajduje się przycisk języka z kulą ziemską i kodem używanego języka (na przykład PL). Otwiera on menu ośmiu języków, każdy zapisany we własnym języku: Italiano, English, Deutsch, Español, Français, Nederlands, Polski, Português. Używany język ma znacznik wyboru. Możesz go obsługiwać także klawiaturą: strzałki przesuwają po liście, Enter wybiera, Esc zamyka menu, a wpisanie litery przenosi do języka, który się na nią zaczyna.

Przy uruchomieniu AssociaGo sprawdza stowarzyszenia na liście i usuwa te, które nie istnieją już w używanej bazie danych, na przykład po przejściu na inną bazę danych.

### Z wcześniejszej wersji: twoje konto osobiste
Stowarzyszenia z wcześniejszych wersji miały jedno wspólne hasło dla wszystkich. Przy pierwszym logowaniu po aktualizacji ekran o tym informuje: wpisz to hasło jak zwykle, a potem otworzy się **Utwórz swoje konto osobiste**. Podaj *Imię i nazwisko*, *Nazwa użytkownika* i dwukrotnie hasło o długości co najmniej 10 znaków, a potem naciśnij **Utwórz konto i zaloguj się**. To pierwsze konto jest kontem administratora; od tej chwili stare hasło niczego już nie otwiera. Dane stowarzyszenia zostają na miejscu. Inne osoby dodasz w **Ustawienia › Użytkownicy** (zob. 10.7).

### Odzyskiwanie hasła
Na ekranie hasła naciśnij **Nie pamiętasz hasła?**. Procedura otwiera się też sama po dwóch błędnych próbach.

1. **Czy to są Twoje stowarzyszenia?** Wybierz stowarzyszenie i potwierdź przyciskiem **Tak**.
2. Wpisz **kod podatkowy stowarzyszenia** i naciśnij **Dalej**.
3. Wybierz administratora, którego dostęp odzyskujesz, i dwukrotnie wpisz nowe hasło (co najmniej 10 znaków).
4. **Zresetuj hasło** zapisuje nowe hasło i od razu loguje. Zapamiętane logowania tego konta zostają anulowane.

Odzyskiwanie dotyczy tylko administratorów: z inną rolą poproś administratora o hasło tymczasowe. W stowarzyszeniu, które wciąż używa wspólnego hasła, krok 3 prosi tylko o nowe hasło; po zalogowaniu tworzysz swoje konto osobiste.

> Odzyskiwanie opiera się na zapisanym kodzie podatkowym. Każdy, kto ma dostęp do komputera i zna kod podatkowy, może zresetować hasło administratora: chroń konto systemu operacyjnego.

## 1.2 Interfejs

### Nawigacja
Pasek boczny grupuje sekcje w *Przegląd*, *Osoby*, *Działalność*, *Administracja*, *Zarządzanie* i *Wsparcie*. Przycisk na dole zwija go do samych ikon i rozwija z powrotem. Na dole znajdziesz też wersję aplikacji. W wąskim oknie lub przy dużym powiększeniu pasek boczny pokazuje tylko ikony (nazwa pojawia się po wskazaniu ikony); w najwęższych oknach pasek zostaje przy ikonach, a przycisk na jego dole otwiera go w całości nad stroną; Esc lub kliknięcie poza nim go zamyka. Klawiaturą przechodzisz między pozycjami strzałkami oraz klawiszami Home i End. Górny pasek pokazuje nad tytułem strony, gdzie jesteś (stowarzyszenie i sekcja). U góry paska bocznego widzisz stowarzyszenie, w którym pracujesz; jeśli na tym komputerze używasz więcej niż jednego, **Zmień stowarzyszenie** przenosi Cię z powrotem do ekranu logowania, aby wybrać inne (w każdym logujesz się swoim kontem). Na każdej stronie przyciski działań stoją w jednym rzędzie, z głównym działaniem na początku; gdy brakuje miejsca, pozostałe trafiają do menu **Więcej działań** (przycisk z trzema kropkami). Na listach podczas wyszukiwania obok pola pojawia się liczba pozostałych wierszy (na przykład „3 z 12”); jeśli wyszukiwanie nic nie znajdzie, **Wyczyść filtry** przywraca pełną listę. Osoby korzystające z klawiatury mogą po otwarciu nacisnąć Tab, aby uaktywnić **Przejdź do treści**.

### LibrePM
Jeśli na tym samym komputerze zainstalowany jest także LibrePM, pod nazwą stowarzyszenia pojawia się **Otwórz LibrePM**: uruchamia LibrePM albo przenosi go na pierwszy plan. Jeśli LibrePM nie jest zainstalowany, przycisk się nie pojawia. Linki `associago://` otwarte z LibrePM lub innych programów prowadzą, po zalogowaniu, do wskazanego w nich rekordu.

### Wyszukiwanie funkcji (paleta poleceń)
Naciśnij **Znajdź funkcję** na górnym pasku albo <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> w macOS). Wpisz nazwę sekcji albo „Nowy członek”, aby od razu otworzyć formularz zapisu. Strzałkami się przesuwasz, Enter otwiera, a Esc zamyka.

### Listy
Listy członków, rejestru członków, wolontariuszy, obecności, zajęć, wydarzeń, zgromadzeń, inwentarza i kodów rabatowych, a także transakcje w finansach, wydane zaświadczenia, wiadomości i uczestnicy wydarzenia działają tak samo:
- kliknij nagłówek kolumny, aby posortować; drugie kliknięcie odwraca kolejność. Członkowie są sortowani według nazwiska, rejestr według numeru, a wydarzenia, zgromadzenia, obecności, transakcje, zaświadczenia i wiadomości od najnowszych;
- przy ponad 25 wierszach wybierz na dole listy, ile wierszy pokazywać na stronie (25, 50 lub 100), i przechodź między stronami strzałkami;
- nazwa otwiera rekord, także z klawiatury za pomocą <kbd>Tab</kbd> i <kbd>Enter</kbd>. Kolejność i strona zostają zachowane, gdy wracasz do listy.

### Motyw jasny i ciemny
Przycisk słońca/księżyca na górnym pasku przełącza motyw i go zapamiętuje. Możesz go też wybrać w **Ustawienia › Ogólne**: tam wybór trzeba potwierdzić przyciskiem **Zapisz preferencje**.

### Menu profilu
Kółko z inicjałami w prawym górnym rogu pokazuje twoje imię i nazwisko, rolę i stowarzyszenie. Zawiera:
- **Moje konto**: imię i nazwisko, nazwa użytkownika, rola i zmiana hasła (zob. 10.7);
- **Ustawienia**;
- **Informacje o aplikacji**: wersja, licencja AGPLv3, zastrzeżenia i przycisk **Przekaż darowiznę**;
- **Wyloguj się**, co kończy sesję. Jeśli wybrano *Nie wylogowuj mnie*, to automatyczne logowanie zostaje usunięte.

### Połączenie z serwerem aplikacji
AssociaGo korzysta z lokalnego serwera aplikacji, który uruchamia się razem z aplikacją.
- Jeśli serwer nie odpowiada przy uruchomieniu, pojawia się ekran z przyciskiem **Ponów**.
- Jeśli połączenie zostanie przerwane w trakcie pracy, pojawia się ostrzeżenie „Serwer aplikacji jest nieosiągalny” z przyciskiem **Ponów**. Odczyty są powtarzane, zapisy nie: zanim powtórzysz zapis, sprawdź, czy się już nie powiódł.

## 1.3 Pulpit

**Pulpit** to pierwsza strona po zalogowaniu.

### Główne wskaźniki
Trzy karty, każda z linkiem do swojej sekcji:
1. **Aktywni członkowie**: liczba członków ze statusem *Aktywny* i liczba nowych członków w bieżącym miesiącu. Liczy się status zapisany w członkostwie: data wygaśnięcia nie jest automatycznie sprawdzana ponownie.
2. **Stan środków**: przychody minus wydatki zarejestrowane w finansach, z łącznymi przychodami (na zielono) i wydatkami (na czerwono) bieżącego miesiąca.
3. **Nadchodzące wydarzenia**: przyszłe wydarzenia, które nie zostały odwołane, z nazwą i datą najbliższego.

### Ostatnia aktywność
Pokazuje 5 ostatnich operacji: nowi członkowie, płatności, wydarzenia. **Pokaż wszystko** pokazuje do 20. Strzałka obok każdego wiersza otwiera powiązaną sekcję.

### Szybkie działania
- **Zapisz nowego członka** otwiera formularz zapisu.
- **Utwórz wydarzenie** otwiera formularz nowego wydarzenia.
- **Zarejestruj płatność** przenosi Cię do finansów.

Jeśli dane się nie wczytują, pojawia się komunikat z przyciskiem **Ponów**.

### Podręcznik
Ten podręcznik otwierasz pozycją **Podręcznik użytkownika** na pasku bocznym; jest w języku interfejsu.

## 1.4 Instalacja i aktualizacja

Pobieraj AssociaGo wyłącznie z oficjalnej strony wydań projektu. Na razie pakiety dla Windows i macOS nie są podpisane cyfrowo: system operacyjny nie rozpoznaje wydawcy i przy pierwszym otwarciu wyświetla ostrzeżenie. Tak ma być; oto jak kontynuować.

### Windows
1. Uruchom instalator (`.exe`).
2. Jeśli pojawi się **System Windows ochronił ten komputer**, wybierz **Więcej informacji**.
3. Wybierz **Uruchom mimo to**.

### macOS
1. Pobierz plik `.dmg` odpowiedni dla Twojego Maca (`arm64` dla Maców z układem Apple, `x64` dla Maców z procesorem Intel), otwórz go i przeciągnij AssociaGo do folderu **Aplikacje**.
2. Otwórz AssociaGo. Jeśli macOS informuje, że nie może zweryfikować dewelopera, wybierz **Gotowe** (lub **OK**).
3. Otwórz **Ustawienia systemowe › Prywatność i ochrona**, przewiń do komunikatu o AssociaGo, wybierz **Otwórz mimo to** i potwierdź hasłem do Maca.

Jeśli zamiast tego macOS informuje, że AssociaGo „jest uszkodzona i nie można jej otworzyć”, otwórz **Terminal**, wykonaj `xattr -cr /Applications/AssociaGo.app` i ponownie otwórz aplikację.

Wystarczy zrobić to raz: od tej pory AssociaGo otwiera się normalnie. Po aktualizacji ostrzeżenie może pojawić się jeszcze raz.

### Linux
- **AppImage**: nadaj plikowi prawo wykonywania (*Właściwości › Uprawnienia* w menu pliku albo `chmod +x associago_v*.AppImage`) i uruchom go.
- **Debian, Ubuntu i pochodne**: `sudo apt install ./associago_v*.deb`
- **Fedora, openSUSE i pochodne**: `sudo dnf install ./associago-desktop-*.x86_64.rpm` (w openSUSE `sudo zypper install --allow-unsigned-rpm ./associago-desktop-*.x86_64.rpm`).

### Aktualizacja
Zainstaluj nową wersję na istniejącej: Twoje dane i ustawienia pozostają na miejscu. Zanim AssociaGo zmieni strukturę bazy danych, samo zapisuje jej kopię.
