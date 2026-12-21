# 11. Zaświadczenia

Strona **Zaświadczenia** ma dwie karty: **Szablony** i **Wydane**. U góry znajdziesz przyciski **Nowy szablon** i **Wydaj zaświadczenie**.

## 11.1 Szablony

Dla każdego szablonu tabela pokazuje nazwę, rodzaj, układ (orientacja / rozmiar) i status **Aktywny** lub **Nieaktywny**. Działania to ikona **ołówka** (edycja) i ikona **kosza** (usunięcie, po potwierdzeniu przyciskiem **Usuń szablon**).

> Jeśli szablon był już używany do wydawania zaświadczeń, usunięcie się nie powiedzie i pojawi się komunikat o błędzie bazy danych. Nie ma osobnego ostrzeżenia.

## 11.2 Tworzenie szablonu

Naciśnij **Nowy szablon**. Po lewej znajdują się cztery karty, po prawej **Podgląd**.

### Ogólne
- **Nazwa** (wymagana: bez nazwy przycisk **Utwórz** pozostaje nieaktywny). Staje się też tytułem zaświadczenia.
- **Rodzaj**: Uczestnictwo, Obecność, Szkolenie, Członkostwo lub Własne.
- **Aktywny**: przełącznik.
- **Minimalna frekwencja (%)**: opcjonalna. Zaświadczenia wydawane dla zajęć otrzymują tylko osoby obecne co najmniej na takim odsetku spotkań zapisanych w **Obecność** (rozdział 14); liczą się oznaczenia obecności i spóźnienia. Puste pole oznacza brak minimum.

> Status **Aktywny** ma charakter wyłącznie informacyjny: nieaktywne szablony też pojawiają się przy wydawaniu i można ich używać.

### Treść
Napisz tekst w polu **Szablon treści**, z tymi samymi przyciskami formatowania co w wiadomościach. **Wstaw pole** dodaje pole dynamiczne w miejscu kursora:

| Pole | Zastępowane przez |
|-------|----------------------|
| `{{firstName}}`, `{{lastName}}` | imię i nazwisko odbiorcy |
| `{{fiscalCode}}` | kod podatkowy odbiorcy |
| `{{associationName}}` | nazwę stowarzyszenia |
| `{{date}}` | datę wydania |
| `{{activityName}}`, `{{activityCategory}}` | nazwę i kategorię zajęć (tylko przy wydawaniu z zajęć) |
| `{{eventName}}`, `{{eventType}}` | nazwę i rodzaj wydarzenia, w postaci kodu wewnętrznego (tylko przy wydawaniu z wydarzenia) |

Pola zajęć i wydarzeń pozostają dosłownym tekstem, jeśli zaświadczenie nie jest wydawane z zajęć lub wydarzenia. W PDF treść staje się zwykłym tekstem: nagłówki, pogrubienia i listy nie są zachowywane.

### Układ
- **Orientacja**: **Pozioma** lub **Pionowa**.
- **Rozmiar papieru**: A4, A3 lub Letter (USA).

> Rozmiar papieru jest zapisywany, ale nieużywany: PDF ma zawsze format A4, w wybranej orientacji.

### Osoby podpisujące
Zaznacz **Funkcje osób podpisujących**: Prezes (zaznaczony domyślnie), Sekretarz, Skarbnik. W PDF każda funkcja ma blok podpisu z obrazem, nazwiskiem i funkcją pobranymi z **Ustawienia › Podpisy** (rozdział 16); jeśli dla danej funkcji nie ma zapisanego podpisu, nad pustą linią pojawia się nazwisko ze **Struktura organizacyjna** (**Ustawienia › Profil stowarzyszenia**).

### Podgląd
Pokazuje tytuł, treść z przykładowymi danymi (np. „Mario Rossi”) i linię podpisu dla każdej zaznaczonej funkcji. Uwzględnia wybraną orientację.

Naciśnij **Utwórz** (albo **Zapisz** przy edycji).

## 11.3 Wydawanie zaświadczeń

Naciśnij **Wydaj zaświadczenie** i wybierz **Szablon**.

### Dla członka
1. W polu **Członek** wybierz osobę z listy członków stowarzyszenia.
2. Naciśnij **Wydaj**.

### Dla wszystkich uczestników
W sekcji **Albo wydaj zbiorczo dla wszystkich uczestników:**
- wybierz **Zajęcia** i naciśnij **Wydaj zbiorczo dla zajęć**: zaświadczenie otrzymują aktywni uczestnicy zapisani jako członkowie;
- albo wybierz **Wydarzenie** i naciśnij **Wydaj zbiorczo dla wydarzenia**: zaświadczenie otrzymują uczestnicy zarejestrowani jako członkowie; goście są pomijani.

Przyciski pojawiają się dopiero po wybraniu szablonu oraz zajęć lub wydarzenia. Zaświadczenia możesz też wydawać zbiorczo z karty **Zaświadczenia** w zajęciach (rozdział 3).

Jeśli szablon ma minimalną frekwencję, po wybraniu zajęć pojawia się podsumowanie: ile osób ją osiąga i kto zostałby bez zaświadczenia, wraz z odsetkiem. Wydanie zbiorcze pomija osoby poniżej minimum.

> Nie ma kontroli duplikatów: jeśli powtórzysz wydanie, każdy odbiorca otrzyma nowe zaświadczenie.

Każde zaświadczenie otrzymuje kolejny numer w formacie **CERT-ROK-NNNN**. Tekst i tytuł są utrwalane w chwili wydania: późniejsza zmiana szablonu nie zmienia już wydanych zaświadczeń. Podpisy natomiast są odczytywane przy każdym pobraniu, zgodnie z funkcjami w szablonie.

## 11.4 Wydane zaświadczenia i PDF

Karta **Wydane** (z licznikiem) wyświetla **Zaświadczenie** (numer), **Odbiorca** (imię i nazwisko członka) i **Data wydania**. Ikona **pobierania** pobiera PDF (A4, z numerem i datą w języku interfejsu), który zawiera:
- tytuł (nazwa szablonu), numer i datę wydania;
- treść z uzupełnionymi danymi;
- blok podpisu dla każdej funkcji osoby podpisującej (obraz, nazwisko i funkcja);
- kod QR w prawym dolnym rogu z numerem, stowarzyszeniem, datą i kodem weryfikacyjnym;
- **Kod weryfikacyjny** w lewym dolnym rogu; jeśli zaświadczenie zostało unieważnione lub zastąpione, pod numerem pojawia się czerwona informacja z datą i powodem albo z numerem nowego zaświadczenia.

> Przy każdym pobraniu obliczana i zapisywana jest suma kontrolna SHA-256 pliku PDF, ale nie jest ona drukowana na dokumencie ani pokazywana w interfejsie.

Kolumna **Status** pokazuje, czy zaświadczenie jest **Ważne**, **Unieważnione** czy **Zastąpione**. Numer zaświadczenia jest odnośnikiem: otwiera jego szczegóły z tytułem, odbiorcą, datą, statusem oraz polem **Kod weryfikacyjny**.

## 11.5 Unieważnianie lub zastępowanie zaświadczenia

Zaświadczenia wydanego przez pomyłkę się nie usuwa: unieważnia się je lub zastępuje, a ono pozostaje w rejestrze z powodem.

1. Na karcie **Wydane** otwórz zaświadczenie, klikając jego numer.
2. Wpisz **Powód unieważnienia lub zastąpienia** (wymagany: bez powodu przyciski pozostają nieaktywne).
3. Naciśnij **Unieważnij**, aby je wycofać, lub **Zastąp**, aby je wycofać i od razu wydać nowe, z nowym numerem, z tego samego szablonu dla tej samej osoby. Potwierdź.

Nowe zaświadczenie używa bieżącej treści szablonu: jeśli błąd był w szablonie, najpierw go popraw. Unieważnionego lub zastąpionego zaświadczenia nie można ponownie unieważnić ani zastąpić.

## 11.6 Sprawdzanie zaświadczenia

Na karcie **Wydane** pole **Sprawdź zaświadczenie** pozwala sprawdzić okazane zaświadczenie. Wpisz **Numer** i **Kod weryfikacyjny** wydrukowane na dokumencie (oba są też w kodzie QR) i naciśnij **Sprawdź**. Odpowiedź mówi, czy zaświadczenie jest ważne, dla kogo zostało wystawione i które stowarzyszenie je wydało, albo czy zostało unieważnione (z datą i powodem) lub zastąpione (z nowym numerem).

> Odpowiedź pokazuje dane zapisane przez stowarzyszenie: porównaj je z dokumentem. Jeśli się różnią, dokument został zmieniony. Zaświadczenia wydane we wcześniejszych wersjach aplikacji otrzymują kod przy pierwszym pobraniu pliku PDF.
