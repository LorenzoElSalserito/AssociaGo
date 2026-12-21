# 7. Zarządzanie inwentarzem

Otwórz **Inwentarz** z grupy **Administracja** na pasku bocznym. Tutaj rejestrujesz majątek i wyposażenie stowarzyszenia oraz wypożyczenia członkom.

## 7.1 Lista przedmiotów

Dla każdego przedmiotu tabela pokazuje:
- nazwę i numer inwentarzowy;
- kategorię;
- ilość;
- status.

**Szukaj przedmiotów...** filtruje według nazwy. Kliknij wiersz lub **Pokaż szczegóły**, aby otworzyć stronę szczegółów; pozostałe działania to **Edytuj** i **Usuń**.

## 7.2 Dodawanie przedmiotu

Naciśnij **Dodaj przedmiot** i wypełnij:
- **Nazwa przedmiotu** (wymagana) i **Numer inwentarzowy** (np. INV-001).
- **Opis**.
- **Kategoria**: dowolny tekst, kategorie wybierasz sam.
- **Ilość** i **Miejsce**.
- **Sposób nabycia**: Zakup, Darowizna, Wypożyczenie lub Nieznany.
- **Przypisane do**: opcjonalne, wybierz osobę ze stowarzyszenia z listy.
- **Bieżąca wartość** i **Okres amortyzacji (lata)**, opcjonalne.
- **Stan**: Nowy, Dobry, Dostateczny, Słaby lub Uszkodzony.
- **Status**: Dostępny, W użyciu, Wypożyczony, Zagubiony lub Zbyty.
- **Uwagi**.

Stan i status są od siebie niezależne: pierwszy opisuje stan fizyczny, drugi miejsce, w którym znajduje się przedmiot, lub sposób jego użycia.

### Zakup
Przy **Zakup** pojawiają się pola **Cena zakupu** i **Data zakupu**. Przy tworzeniu, jeśli cena jest większa od zera, AssociaGo automatycznie rejestruje w finansach wydatek w tej kwocie z datą zakupu (lub dzisiejszą datą).

> Wydatek powstaje tylko w chwili dodania przedmiotu: jeśli później zmienisz cenę, transakcja nie zostanie zaktualizowana.

### Wartość i amortyzacja
Bieżąca wartość jest przeliczana na podstawie ceny zakupu: jeśli podano cenę, datę zakupu i okres amortyzacji, za każdy upływający rok odejmowana jest stała kwota, aż wartość spadnie do zera; w przeciwnym razie jest równa cenie zakupu.

> Wartość wpisana ręcznie w polu **Bieżąca wartość** nie jest zachowywana: przy odczycie zastępuje ją wartość obliczona.

Naciśnij **Utwórz** (albo **Aktualizuj** przy edycji).

## 7.3 Strona szczegółów

U góry znajdziesz przycisk **Edytuj** i trzy wskaźniki: **Ilość**, **Stan** i **Status**. Pod nazwą widać kategorię i miejsce.

### Historia wypożyczeń
Naciśnij **Zarejestruj wypożyczenie** i podaj:
- **Wybierz członka** (wymagane);
- **Data wypożyczenia** i **Planowana data zwrotu**;
- **Stan przy wypożyczeniu**: Nowy, Dobry, Dostateczny, Słaby lub Uszkodzony;
- **Uwagi**.

Tabela pokazuje **Identyfikator członka**, **Data wypożyczenia**, **Data zwrotu** (albo planowaną datę z dopiskiem „(planowany)”, dopóki przedmiot nie wróci) i status. Przy trwających wypożyczeniach naciśnij **Zwrot** i potwierdź: zapisywana jest dzisiejsza data.

> Zarejestrowanie lub zamknięcie wypożyczenia nie zmienia statusu ani ilości przedmiotu: zaktualizuj je ręcznie przyciskiem **Edytuj**. Stan przy zwrocie nie jest zapisywany.
