# 2. Zarządzanie członkami

Sekcja **Członkowie** zawiera dane osobowe osób zapisanych do stowarzyszenia oraz ich członkostwa.

## 2.1 Lista członków

Tabela pokazuje imię i nazwisko, e-mail, funkcję, termin ważności i status każdego członka.
- **Szukaj członków...** filtruje według imienia, nazwiska lub adresu e-mail.
- Działania w każdym wierszu to **Edytuj**, **Odnów członkostwo** i **Zakończ członkostwo**; dla byłych członków **Przywróć**. Byli członkowie są ukryci: przełącznik **Pokaż … byłych członków** przywraca ich na listę.
- U góry znajdziesz **Rejestr członków**, **Informacja o prywatności** oraz, jeśli aktualizacja pozostawiła dane do uporządkowania, powiadomienie z przyciskiem **Rozpocznij** (zob. 2.6).
- W stowarzyszeniach **ASD** (włoskie amatorskie stowarzyszenia sportowe) pokazywany jest też status sportowego orzeczenia lekarskiego. U góry listy ostrzeżenie wskazuje orzeczenia wygasłe i te, które wygasają w ciągu 30 dni.

## 2.2 Nowy członek i edycja

Naciśnij **Dodaj członka** albo użyj *Zapisz nowego członka* na pulpicie lub „Nowy członek” w wyszukiwaniu funkcji (<kbd>Ctrl</kbd>+<kbd>K</kbd>).

### Dane osobowe
- **Imię**, **Nazwisko**, **Data urodzenia** i **Płeć** są wymagane.
- **Kod katastralny gminy (np. H501)** to kod gminy urodzenia (np. H501 dla Rzymu).
- **Kod podatkowy** jest wymagany. Chodzi o włoski numer identyfikacji podatkowej (codice fiscale). Przycisk **Oblicz** wylicza go z imienia, nazwiska, daty urodzenia, płci i kodu katastralnego.
- Dane kontaktowe: **E-mail**, **Telefon**, **Adres**, **Miejscowość**, **Kod pocztowy**.

> **Jedna kartoteka.** Każda osoba występuje tylko raz, nawet jeśli jest członkiem kilku stowarzyszeń lub wolontariuszem. Jeśli wpisany kod podatkowy jest już zarejestrowany, AssociaGo o tym informuje i używa tej samej osoby zamiast tworzyć duplikat; jeśli osoba jest już członkiem tego stowarzyszenia, zapis zostaje odrzucony.

### Członkostwo
- **Numer legitymacji**: pole dowolne, ale niepowtarzalne w obrębie stowarzyszenia: jeśli inny członek ma już ten numer, aplikacja o tym informuje i nie zapisuje. Jeśli pole pozostanie puste, członek nie ma legitymacji.
- **Data zapisu (po otrzymaniu płatności)**: wymagana, nie może być w przyszłości. Służy też jako data płatności.
- **Rodzaj / Funkcje**: możesz zaznaczyć więcej niż jedną (Członek zwyczajny, Członek założyciel, Członek honorowy, Prezes, Wiceprezes, Sekretarz, Skarbnik, Członek zarządu).

### Składka członkowska
Tylko dla nowego członka **Zarejestruj wpłatę składki członkowskiej** tworzy także zapis przychodu w finansach:
- proponowana kwota 20,00 €, do zmiany;
- sposób płatności do wyboru spośród: Gotówka, Przelew bankowy, Terminal / Karta i PayPal.

Przy edycji pole wyboru jest niedostępne: kolejne wpłaty rejestruje się w finansach. Format legitymacji i podstawowa składka z ustawień nie są jeszcze automatycznie stosowane w tym formularzu.

### Sportowe orzeczenie lekarskie (tylko ASD)
Sekcja **Orzeczenie lekarskie do celów sportowych** zbiera:
- rodzaj (Wyczynowe lub Niewyczynowe);
- datę wystawienia i datę ważności;
- lekarza wystawiającego, placówkę i uwagi.

### Zgody

Gdy edytujesz osobę, która jest już w rejestrze, pole **Zgody** pokazuje, na co się zgodziła: zgodę, **Podstawę prawną**, dzień jej udzielenia, **Ważna do** i stan (**Ważna**, **Wygasła** lub **Wycofana**). Aby dodać zgodę, wybierz **Zgodę** (E-maile informacyjne, Przetwarzanie danych w związku z członkostwem, Zdjęcia i filmy, Udostępnianie danych osobom trzecim), podstawę prawną i w razie potrzeby ostatni dzień ważności, a potem naciśnij **Zarejestruj zgodę**. **Wycofaj** po potwierdzeniu kończy zgodę od tej chwili: zostaje ona w historii z datą wycofania. Dla nowej osoby pole pojawia się po pierwszym zapisaniu. Wiadomości informacyjne (rozdział 15) trafiają tylko do osób z ważną zgodą na e-maile informacyjne.

## 2.3 Odnowienie i zakończenie członkostwa

- **Odnów członkostwo** prosi o potwierdzenie i przesuwa termin ważności na **rok od dziś**. Odnowienie nie rejestruje żadnej płatności: zarejestruj składkę w finansach.
- **Zakończ członkostwo** otwiera formularz z przyczyną (**Rezygnacja**, **Wykluczenie**, **Zgon**), **datą wystąpienia** (nie wcześniejszą niż przyjęcie) i uwagami do rejestru. Członek nie zostaje usunięty: pozostaje w kartotece osób i w rejestrze członków z datą wystąpienia.
- **Przywróć** ponownie otwiera członkostwo byłego członka; rejestr odnotowuje przywrócenie.

## 2.4 Import i eksport (ODS, Excel, CSV, JSON)

Naciśnij **Importuj lub eksportuj członków**, aby otworzyć panel.

### Wczytywanie zbiorcze z arkusza kalkulacyjnego
1. Naciśnij **Pobierz szablon (.ods)**: jest w formacie OpenDocument, otwartym i wolnym, i otwiera się w LibreOffice oraz w każdym arkuszu kalkulacyjnym. Jeśli używasz Excela, naciśnij **Szablon Excel (.xlsx)**: zawartość jest taka sama. Plik ma trzy arkusze:
   - **members**: arkusz do wypełnienia, jeden wiersz na członka. Pierwszy wiersz zawiera nazwy kolumn (nie zmieniaj go), drugi czytelne opisy. Status i płeć mają listę rozwijaną.
   - **examples**: trzy gotowe przykłady do skopiowania, **nigdy nieimportowane**:
     - *Mario Rossi*, członek z pełnymi danymi i kodem podatkowym, aktywny;
     - *Giulia Bianchi*, bez kodu podatkowego, z dwiema funkcjami (`MEMBER,SECRETARY`, oddzielone przecinkiem);
     - *Luca Verdi*, członek, który **zrezygnował**: status `RESIGNED`, z datą i przyczyną wystąpienia.
   - **Instrukcje**: co wpisać w każdej kolumnie.
2. Wypełnij arkusz **members**, zapisz go i wybierz plik polem **Plik ODS, Excel, CSV lub JSON**.
3. Naciśnij **Wygeneruj podgląd**, sprawdź podsumowanie, a następnie **Potwierdź import**.

Zasady:
- imię, nazwisko i data przyjęcia są wymagane; przy statusach wystąpienia (`RESIGNED`, `EXCLUDED`, `DECEASED`) wymagana jest też **data wystąpienia**;
- daty w formacie `YYYY-MM-DD` lub `DD/MM/YYYY` albo jako daty arkusza kalkulacyjnego;
- osoba jest rozpoznawana **wyłącznie po kodzie podatkowym**. Jeśli wiersz ma ten sam e-mail co zarejestrowana osoba, ale nie ma wspólnego kodu podatkowego, zostaje zaimportowany jako nowa osoba i trafia do **Uzupełnij dane** jako możliwy duplikat do sprawdzenia;
- jeśli którykolwiek wiersz jest nieprawidłowy, import zostaje zablokowany i żadne dane nie są zapisywane;
- członkowie już zapisani są pomijani, bez nadpisywania danych;
- limit 5000 wierszy i 5 MB na plik.

### CSV i JSON
**Przykład CSV** / **Przykład JSON** pobierają te same przykłady w tych formatach; **Eksportuj** pobiera wszystkich obecnych członków jako ODS, Excel, CSV lub JSON. W eksporcie CSV komórki zaczynające się od `=`, `+`, `-` lub `@` są zabezpieczone, aby arkusze kalkulacyjne nie wykonywały ich jako formuł.

## 2.5 Rejestr członków

**Rejestr członków** (menu Osoby albo przycisk na stronie Członkowie) to wymagana prawem ewidencja przyjęć i wystąpień. AssociaGo zapisuje go przy każdym przyjęciu, zmianie danych, wystąpieniu i przywróceniu i nigdy nie pozwala usuwać jego wierszy.
- Każde członkostwo ma **kolejny numer**, dane osoby, legitymację, datę przyjęcia oraz datę wystąpienia z przyczyną.
- **Rok** pokazuje, kto był członkiem w danym roku (przyjęty do końca roku i nie odszedł przed jego początkiem).
- **Eksportuj PDF** tworzy rejestr do druku, **Eksportuj CSV** plik arkusza kalkulacyjnego.
- **Eksportuj do Excela** tworzy plik .xlsx z datami i liczbami gotowymi do sortowania i filtrowania; ostatni arkusz, **Uwaga**, podaje stowarzyszenie, datę utworzenia i prośbę o sprawdzenie dokumentu.
- Wiersze *przeniesione z poprzedniego archiwum* pochodzą z wersji AssociaGo używanej przed aktualizacją.

## 2.6 Uzupełnianie danych po aktualizacji

Wcześniejsze wersje przechowywały członków, wolontariuszy i użytkowników w osobnych archiwach. Aktualizacja łączy je w jedną kartotekę osób **bez utraty czegokolwiek**: sama łączy osoby tylko wtedy, gdy zgadza się kod podatkowy. To, czego nie potrafi przypisać z pewnością, trafia do **Uzupełnij dane** (menu Osoby), po jednym przypadku naraz, z zawartością starego archiwum po lewej i wstępnie wypełnionym formularzem po prawej.

Przykłady:
- **Członek do uzupełnienia**: *Anna Neri* była na starej liście członków bez ważnego członkostwa. Sprawdź dane, wybierz status i datę przyjęcia i naciśnij **Zarejestruj członkostwo**; jeśli nie była członkinią, **Zostaw tylko w kartotece osób**.
- **Możliwy duplikat**: *Marco Gialli* występuje dwa razy z tym samym adresem e-mail i bez kodu podatkowego. Jeśli to różne osoby, naciśnij **To różne osoby**.
- **Orzeczenie lekarskie do sprawdzenia**: orzeczenie może być przypisane do niewłaściwej osoby. Potwierdź albo naciśnij **Powiąż z: …**.
- **Wolontariusz bez stowarzyszenia** i **Uczestnik zgromadzenia**: potwierdź lub popraw powiązanie.

Od wersji 0.2.3 aktualizacja sprawdza też powiązania między danymi oraz numery legitymacji:
- **Powtórzona legitymacja**: dwa członkostwa miały ten sam numer. Numer zostaje przy pierwszym; drugiemu nadaj nowy albo na razie zostaw je bez numeru.
- **Powiązanie usunięte**: wpis wskazywał na coś, co już nie istnieje (na przykład transakcja powiązana z usuniętym członkostwem). Powiązanie zostało usunięte, a poprzednia wartość jest wyświetlana; naciśnij **Sprawdzone**.
- **Wpis odłożony**: wpis pozostał bez elementu, do którego należał (na przykład głos w sprawie usuniętej uchwały). Nie został usunięty: znajdziesz go w całości w **Zachowane dane**.
- **Brak stowarzyszenia**: zgromadzenie lub element inwentarza zapisany bez stowarzyszenia. Przypisz go do otwartego stowarzyszenia.

**Później** odkłada przypadek. Rozwiązane przypadki pozostają na dole listy wraz z wynikiem.

**Scalenie dwóch wpisów to ostateczność.** Znajduje się w **Inne możliwości**: używaj go tylko wtedy, gdy dwa wpisy naprawdę dotyczą tej samej osoby i nie możesz poprawić danych w inny sposób. Wybierz wpis do zachowania i potwierdź; powiązania drugiego wpisu przechodzą do zachowanego, a kopia usuniętego wpisu pozostaje w historii. Scalenie jest odrzucane, jeśli oba wpisy mają różne kody podatkowe albo oba są członkami tego samego stowarzyszenia.

## 2.7 Informacja o prywatności

Każda osoba w kartotece musi otrzymać informację o prywatności (art. 13-14 RODO) i podpisać ją w zakresie zgód. **AssociaGo nie zrobi tego za Ciebie: to obowiązek Twój i Twojej organizacji.**
- Przy pierwszym otwarciu strony Członkowie każdego stowarzyszenia pojawia się powiadomienie: zaznacz potwierdzenie, aby przejść dalej.
- Za każdym razem, gdy zapisujesz w ustawieniach **zdalną bazę danych**, powiadomienie pojawia się ponownie, ponieważ dane będą przechowywane na serwerze podmiotu zewnętrznego: wskaż to w informacji i powierz dostawcy przetwarzanie danych jako podmiotowi przetwarzającemu (art. 28 RODO).
- **Pobierz szablon (.odt)** daje Ci informację do dostosowania (otwiera się w LibreOffice lub Word): zastąp tekst w [nawiasach kwadratowych] i daj go do sprawdzenia osobie odpowiedzialnej za ochronę danych. Przycisk **Informacja o prywatności** na stronie Członkowie otwiera ją ponownie w dowolnym momencie. Szablon jest w języku włoskim.

> Legitymacja członkowska do druku nie jest jeszcze dostępna z poziomu interfejsu.
