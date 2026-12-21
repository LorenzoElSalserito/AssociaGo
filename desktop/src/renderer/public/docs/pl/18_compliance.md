# 18. Zgodność z przepisami i dziennik zmian

Dostępne obecnie narzędzia związane ze zgodnością z przepisami znajdują się na karcie **Ustawienia › Dane stowarzyszenia**: siedziby, dokumenty urzędowe i terminy stowarzyszenia oraz rejestr żądań dotyczących danych osobowych.

**Dziennik zmian.** AssociaGo automatycznie zapisuje każde **utworzenie**, **zmianę** i **usunięcie** głównych danych: członków i członkostw, transakcji i faktur, zajęć, wydarzeń i uczestników, zgromadzeń i uchwał, inwentarza i wypożyczeń, wolontariuszy, dyżurów i zwrotów wydatków, kodów rabatowych, budżetów, sprawozdań finansowych, zaświadczeń, wiadomości, profilu stowarzyszenia, podpisów i ustawień bazy danych.

Aby go przejrzeć, otwórz **Ustawienia › Dziennik zmian**. Tabela, zaczynając od najnowszego wpisu, pokazuje:
- **Data i godzina** operacji;
- **Obszar** (na przykład Członkowie, Finanse, Wydarzenia);
- **Działanie**: Utworzono, Zmieniono lub Usunięto;
- **Wpis**: rodzaj danych i ich numer identyfikacyjny;
- **Szczegóły**: w przypadku zmian nazwy zmienionych pól.

Możesz filtrować według pól **Obszar**, **Działanie** i zakresu dat (**Od**, **Do**); **Wyczyść filtry** wraca do pełnej listy. Wpisy są podzielone na strony po 25.

Czego się **nie** zapisuje:
- wartości pól, ani przed zmianą, ani po niej: tylko ich nazwy;
- haseł, kodów dostępu, danych logowania do bazy danych, obrazów logo i podpisów;
- tego, kto wykonał operację: dostęp jest przypisany do stowarzyszenia, a nie do poszczególnych użytkowników.

> Każde stowarzyszenie widzi tylko własny dziennik. Dziennika nie można edytować z poziomu aplikacji i jest on usuwany razem ze stowarzyszeniem.

**Wyeksportowane dokumenty.** Każdy plik PDF i Excel utworzony w aplikacji (legitymacje, pokwitowania, sprawozdania finansowe, listy, raporty, protokoły, zaświadczenia, sprawozdania roczne, księga członków) otrzymuje numer w formacie **ROK-NNNNNN**. W stopce każdego pliku PDF znajdują się dane stowarzyszenia, numer strony, ostrzeżenie o konieczności sprawdzenia dokumentu oraz, po prawej, jego numer i data oraz godzina utworzenia; w plikach Excel te same dane są w arkuszu **Uwaga**. Nazwa pliku podaje rodzaj, szczegół, datę i godzinę, na przykład *pokwitowanie_42_20261212_213005.pdf*.

Pod dziennikiem zmian lista **Wyeksportowane dokumenty** pokazuje dokumenty od najnowszego z kolumnami **Numer**, **Rodzaj**, **Nazwa pliku** i **Utworzono**. W polu **Sprawdź plik** wybierz plik PDF, Excel lub CSV: aplikacja oblicza jego cyfrowy odcisk (SHA-256) i porównuje go z zapisanymi. Jeśli plik jest identyczny z dokumentem wyeksportowanym przez stowarzyszenie, zobaczysz jego numer, typ i datę; jeśli został choćby trochę zmieniony, nie zostanie rozpoznany. Plik pozostaje na komputerze i nie jest nikomu wysyłany.

## 18.1 Siedziby

Wypełnij wiersz u góry i naciśnij **Dodaj**:
- rodzaj: **Siedziba statutowa**, **Siedziba operacyjna** lub **Miejsce realizacji projektu**;
- **Nazwa**, **Adres**, **Miejscowość** i prowincja (**Prow.**).

Tabela pokazuje **Rodzaj**, **Nazwa**, **Adres** i **Kontakt**. Kosz usuwa siedzibę.

> Kolumna **Kontakt** pozostaje pusta: formularz nie ma pól na telefon i e-mail siedziby.

## 18.2 Dokumenty

Aby zarchiwizować statut, regulaminy i inne akty:
1. wybierz rodzaj: **Statut**, **Regulamin** lub **Załącznik**;
2. wpisz **Tytuł**;
3. wybierz plik i naciśnij **Wgraj**.

Plik jest kopiowany do folderu danych AssociaGo. Tabela pokazuje **Rodzaj**, **Tytuł** oraz, w kolumnie **Plik**, ścieżkę, pod którą jest przechowywany. Kosz usuwa zarówno wiersz, jak i skopiowany plik.

> Dokumentu nie można otworzyć ani pobrać z poziomu aplikacji: aby go przejrzeć, otwórz plik z podanej ścieżki.

## 18.3 Terminy

Aby śledzić obowiązki, takie jak odnowienie ubezpieczeń, deklaracje podatkowe czy obowiązkowe zgromadzenia:
- **Tytuł** i termin;
- kategoria: **Podatki**, **Sprawy prawne**, **Zarządzanie**, **Ubezpieczenia** lub **Inne**;
- pole liczbowe, domyślnie ustawione na 30: liczba dni wcześniejszego przypomnienia.

Naciśnij **Dodaj**. Tabela pokazuje **Tytuł**, **Termin**, **Kategoria** i **Status**. Gdy obowiązek zostanie wypełniony, naciśnij **Oznacz jako wykonane**: termin zmienia status na wykonany, a przycisk znika. Kosz usuwa termin.

> Terminy są przypomnieniem do ręcznego sprawdzania. Liczba dni wcześniejszego przypomnienia jest zapisywana, ale aplikacja nie wysyła ostrzeżeń ani powiadomień, nie oznacza przekroczonych terminów i nie tworzy ponownie terminów cyklicznych.

> Usuwanie na tej karcie (siedziby, dokumenty, terminy) zawsze wymaga potwierdzenia, z nazwą usuwanego wiersza, i nie można go cofnąć.

## 18.4 Żądania dotyczące danych osobowych

Gdy ktoś prosi o wgląd w swoje dane, ich sprostowanie, usunięcie, ograniczenie lub przekazanie albo sprzeciwia się ich wykorzystaniu, zarejestruj żądanie na dole karty **Ustawienia › Dane stowarzyszenia**, w polu **Żądania dotyczące danych osobowych**:
- **Osoba**: kto złożył żądanie;
- **Rodzaj**: **Dostęp**, **Sprostowanie**, **Usunięcie**, **Ograniczenie**, **Przenoszenie** lub **Sprzeciw**;
- **Otrzymano**: data wpływu (nie przyszła);
- **Szczegóły**: czego dotyczy, opcjonalnie.

Kliknij **Dodaj**. Termin upływa miesiąc po otrzymaniu. Tabela pokazuje **Otrzymano**, **Osoba**, **Rodzaj**, **Termin** (lub datę zamknięcia) i **Status**: **Otwarte**, **Przedłużone**, **Po terminie** po upływie terminu, **Zrealizowane** lub **Odrzucone**. Liczba obok tytułu podaje żądania wciąż otwarte.

- **Przedłuż** (tylko raz): podaj powód; termin wydłuża się do trzech miesięcy od otrzymania. Powód trzeba przekazać osobie w ciągu pierwszego miesiąca.
- **Zamknij**: wybierz **Zrealizowane** lub **Odrzucone** i opisz, co zostało zrobione; przy odrzuceniu podaj powód i przepis, który go uzasadnia (na przykład dane, które prawo każe przechowywać, jak księga członków).
- **Anonimizuj teraz** (tylko administrator i prezes, tylko żądania usunięcia): jeśli osoba nie ma już aktywnego członkostwa w żadnym stowarzyszeniu, jej dane są anonimizowane od razu, bez czekania 15 lat (zob. 18.5). Wybierz osobę, jeśli żądanie nie jest jeszcze powiązane z kartoteką, sprawdź proponowany wynik i naciśnij **Anonimizuj i zamknij żądanie**: żądanie staje się **Zrealizowane**, a księga członków zachowuje nazwisko, jak wymaga prawo.

> Żądań nie można usunąć: rejestr pokazuje, jak i kiedy stowarzyszenie odpowiedziało. Każde dodanie i zmiana pojawia się w dzienniku zmian, w obszarze **Ochrona danych**. Aplikacja prowadzi rejestr; samą odpowiedź (kopię danych, poprawki, usunięcia) przygotowuje się osobno.

## 18.5 Przechowywanie danych osobowych

Osoby, które nie mają już żadnych związków ze stowarzyszeniem, pozostają w archiwum przez **15 lat** od końca ostatniego związku; potem ich dane należy zanonimizować. Koniec związku to najpóźniejsza z dat: wystąpienia, wygaśnięcia lub ostatniego odnowienia członkostwa oraz ostatniego zapisu na zajęcia lub wydarzenie, w każdym stowarzyszeniu prowadzonym w aplikacji. Osoba z członkostwem nadal aktywnym lub zawieszonym nigdy nie jest proponowana.

Panel **Przechowywanie danych osobowych** na dole karty **Ustawienia › Dane stowarzyszenia** pokazuje osoby, które osiągnęły ten termin, z datą **Koniec ostatniego związku**, i liczy gości wydarzeń zakończonych do tej samej daty. Nic nie dzieje się samo:
1. pozostaw zaznaczone osoby do anonimizacji (odznacz te, które trzeba przechowywać dłużej);
2. kliknij **Anonimizuj** i, aby potwierdzić, wpisz podaną liczbę.

Co się dzieje:
- imię i nazwisko zastępuje kod, np. *ANON-000042*; numer identyfikacyjny, dane kontaktowe, adres, data i miejsce urodzenia zostają usunięte;
- zaświadczenia lekarskie i ich pliki zostają usunięte; notatki o wolontariacie, członkostwie i zapisach zostają wyczyszczone;
- goście wydarzeń zachowują tylko kod i swój zapis, bez imienia i adresu e-mail;
- danych osoby nie można już edytować.

Co zostaje: **rejestr członków**, wymagany przez prawo, z nazwiskami; zapisy księgowe i pokwitowania; dziennik zmian, w którym operacja widnieje jako **Anonimizacja**.

> Anonimizacji nie można cofnąć. Utworzone już kopie zapasowe zawierają stare dane, dopóki rotacja ich nie zastąpi.
