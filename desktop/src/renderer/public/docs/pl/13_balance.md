# 13. Sprawozdanie finansowe

Strona **Sprawozdanie finansowe** oblicza sprawozdanie finansowe za dany rok na podstawie transakcji zarejestrowanych w księgach.

## 13.1 Lista sprawozdań

Tabela pokazuje **Rok**, **Tytuł**, **Status** i **Wynik netto** (na zielono, jeśli dodatni, na czerwono, jeśli ujemny). Kliknij wiersz, aby otworzyć sprawozdanie. Ikona **kosza** je usuwa, po potwierdzeniu przyciskiem **Usuń sprawozdanie**. Zatwierdzone sprawozdanie to dokument przyjęty przez zgromadzenie: aby je usunąć, musisz też wpisać jego rok w oknie potwierdzenia.

## 13.2 Obliczanie sprawozdania

1. Naciśnij **Oblicz sprawozdanie**.
2. W oknie **Oblicz sprawozdanie finansowe** podaj **Rok**.
3. Naciśnij **Oblicz**.

System pobiera transakcje od 1 stycznia do 31 grudnia, grupuje je według kategorii (te bez kategorii trafiają do „Pozostałe przychody” lub „Pozostałe wydatki”) i tworzy sprawozdanie „Sprawozdanie finansowe ROK”. Tytuł i pozycje ogólne są zapisywane w języku interfejsu obowiązującym w chwili obliczenia.

> Jeśli sprawozdanie za ten rok już istnieje, zostaje przeliczone i nadpisane, nawet jeśli było zatwierdzone, i wraca do statusu niezatwierdzonego.

## 13.3 Szczegóły

U góry trzy pola: **Przychody razem**, **Wydatki razem** i **Wynik netto**. Poniżej dwie tabele, **Przychody** i **Wydatki**, z jednym wierszem na kategorię i sumą pogrubioną czcionką (PRZYCHODY RAZEM, WYDATKI RAZEM).

> Porównanie z poprzednim rokiem jest obliczane, ale nie jest pokazywane ani na stronie, ani w PDF.

## 13.4 Osoby podpisujące

Przy otwarciu system automatycznie sprawdza, czy **Prezes**, **Sekretarz** i **Skarbnik** mają nazwisko w **Ustawienia › Podpisy** lub w **Struktura organizacyjna** (**Ustawienia › Profil stowarzyszenia**). Jeśli kogoś brakuje, pojawia się ostrzeżenie **Brak osób podpisujących**, a po nim funkcje w postaci angielskich kodów (president, secretary, treasurer).

## 13.5 Zatwierdzenie

**Zatwierdź** zmienia status sprawozdania na zatwierdzone. Przycisk pozostaje nieaktywny, dopóki brakuje choćby jednej z trzech osób podpisujących; po zatwierdzeniu znika.

> Zatwierdzenie nie czyni sprawozdania niezmiennym: nadal można je usunąć lub przeliczyć.

## 13.6 PDF

**Pobierz PDF** jest dostępne w każdym statusie, także przed zatwierdzeniem, i zapisuje plik `bilancio_YEAR.pdf` w formacie A4, w języku interfejsu (etykiety, daty i kwoty). Zawiera:
- nazwę, adres, miejscowość i kod podatkowy stowarzyszenia;
- tytuł „SPRAWOZDANIE FINANSOWE ROK” i okres;
- przychody i wydatki według kategorii z sumami;
- „NADWYŻKA Z DZIAŁALNOŚCI” lub „DEFICYT Z DZIAŁALNOŚCI”, fundusz na początek i na koniec okresu;
- sekcję „Podpisy” dla prezesa, sekretarza i skarbnika: obraz podpisu z **Ustawienia › Podpisy** (rozdział 16), nazwisko i funkcję; bez zapisanego podpisu nazwisko ze struktury organizacyjnej i pustą linię;
- datę i godzinę wygenerowania oraz numer strony.

> PDF nie zawiera logo ani daty zatwierdzenia.

Przy każdym pobraniu obliczana jest suma kontrolna SHA-256 pliku PDF. Jej pierwsze 16 znaków pojawia się obok statusu po opuszczeniu i ponownym otwarciu strony.

> **Uwaga**: sprawozdanie finansowe jest obowiązkowe dla podmiotów włoskiego trzeciego sektora (Terzo Settore) i musi zostać zatwierdzone przez zgromadzenie w terminach ustawowych (zwykle do 30 kwietnia następnego roku).
