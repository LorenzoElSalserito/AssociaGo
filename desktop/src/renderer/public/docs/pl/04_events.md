# 4. Zarządzanie wydarzeniami

Strona **Wydarzenia** zbiera imprezy, spotkania, zbiórki funduszy i konferencje. Przycisk **Kody rabatowe** u góry otwiera kody rabatowe (zob. rozdział 9).

## 4.1 Lista wydarzeń

Dla każdego wydarzenia tabela pokazuje:
- tytuł;
- datę;
- miejsce;
- status.

**Szukaj wydarzeń...** filtruje listę. Każdy wiersz ma działania **Pokaż szczegóły**, **Edytuj** i **Usuń**.

## 4.2 Tworzenie wydarzenia

Naciśnij **Dodaj wydarzenie** i wypełnij:
- **Nazwa wydarzenia** i **Rodzaj**, oba wymagane. Rodzaje to Spotkanie / Zgromadzenie, Impreza, Zbiórka funduszy, Kongres, Konferencja, Inne.
- **Status**: Zaplanowane, Potwierdzone, W toku, Zakończone lub Odwołane. Odwołane wydarzenia nie pojawiają się wśród nadchodzących wydarzeń na pulpicie.
- **Data rozpoczęcia** (wymagana), **Godzina rozpoczęcia**, **Data zakończenia**, **Godzina zakończenia**.
- **Miejsce**, **Adres** i **Opis**.
- **Cena dla członków** i **Cena dla osób spoza stowarzyszenia**.
- **Maks. liczba uczestników**. Jeśli zostawisz to pole puste, liczba miejsc jest nieograniczona.
- Opcje **Wydarzenie otwarte**, **Wymagaj zapisów** i **Wystaw fakturę**.

## 4.3 Strona szczegółów

### Wskaźniki
- **Zapisani**: liczba zapisanych osób, bez anulowanych zgłoszeń i listy oczekujących.
- **Obecni**: liczba uczestników, którzy potwierdzili obecność.
- **Frekwencja**: obecni podzieleni przez zapisanych.
- **Przychód**: suma zarejestrowanych płatności; dla osób oznaczonych jako Opłacone bez zarejestrowanej kwoty liczy się należna opłata, już po rabacie.

### Uczestnicy
**Dodaj uczestnika** oferuje dwa **rodzaje uczestnika**:
- **Członek**: wybierany z listy członków.
- **Gość (spoza stowarzyszenia)**: wpisujesz imię i nazwisko oraz e-mail.

Należna opłata to **Cena dla członków** w przypadku członków i **Cena dla osób spoza stowarzyszenia** w przypadku gości. Opcjonalne pole **Kod rabatowy** nalicza rabat (zob. 9.3); tabela pokazuje należną opłatę oraz, jeśli go użyto, kod rabatowy z rabatem.

Dla każdego uczestnika tabela pokazuje status, obecność i płatność, wraz z działaniem usunięcia. Pole **Szukaj uczestnika po imieniu, nazwisku lub e-mailu** filtruje wiersze: przydaje się przy wejściu, gdy listy są długie.

W każdym wierszu:
- **Potwierdź obecność**: oznacza uczestnika jako obecnego i zapisuje godzinę przybycia, widoczną pod przyciskiem. Przycisk zmienia się na **Obecny**; naciśnij go ponownie, aby cofnąć potwierdzenie obecności. Uczestnicy, których zgłoszenie zostało anulowane, nie mogą potwierdzić obecności.
- **Status płatności**: z menu w wierszu wybierz Oczekuje, Opłacone, Zwolnione z opłaty lub Zwrócone. Zmiana zapisuje się od razu.

Po każdym działaniu wskaźniki u góry się aktualizują.

### Zaświadczenia
Wybierz szablon i naciśnij **Wydaj zbiorczo**: każdy uczestnik zapisany jako członek otrzymuje zaświadczenie. Goście spoza stowarzyszenia nie otrzymują imiennych zaświadczeń.

### Import CSV
Tutaj importujesz uczestników z pliku CSV. Przebieg (podgląd, a potem potwierdzenie) jest taki sam jak w przypadku zajęć: zob. rozdział 3.
