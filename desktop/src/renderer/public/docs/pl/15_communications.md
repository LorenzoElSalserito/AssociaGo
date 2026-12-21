# 15. Komunikacja

Strona **Komunikacja** (pasek boczny, grupa **Zarządzanie**) służy do przygotowywania i wysyłania wiadomości e-mail do członków. Ma dwie karty: **Wiadomości** i **Szablony**; obok każdej licznik pokazuje, ile zawiera elementów.

## 15.1 Szablony

Na karcie **Szablony** naciśnij **Nowy szablon** i wypełnij:
- **Nazwa** (wymagana; bez niej przycisk **Utwórz** pozostaje nieaktywny);
- **Temat**;
- **Treść wiadomości**: wiadomość pisana z przyciskami formatowania nad polem: nagłówek, pogrubienie, kursywa, lista punktowana i numerowana, link (tylko adresy WWW lub e-mail) oraz wyczyść formatowanie. **Wstaw pole** dodaje `{{name}}` (imię i nazwisko odbiorcy) lub `{{associationName}}` (nazwa stowarzyszenia) w miejscu kursora; są uzupełniane przy wysyłce. Wklejony tekst trafia bez formatowania, a z tekstu Alt+F10 przenosi do przycisków.

Tabela pokazuje **Nazwa szablonu** i **Temat**. Działania w każdym wierszu to edycja (ołówek, a potem **Zapisz**) i usunięcie (kosz, z potwierdzeniem).

## 15.2 Tworzenie wiadomości

Na karcie **Wiadomości** naciśnij **Nowa wiadomość**.
- **Zastosuj szablon**: pojawia się tylko wtedy, gdy istnieje co najmniej jeden szablon, i tylko dla nowych wiadomości. Kopiuje temat i treść szablonu do wiadomości.
- **Temat** (wymagany).
- **Nazwa nadawcy** i **E-mail nadawcy**. Adres e-mail staje się nadawcą wiadomości; jeśli zostawisz go pusty, używany jest `noreply@associago.local`. Nazwa nadawcy jest zapisywana, ale nie pojawia się w wiadomości e-mail.
- **Filtr odbiorców**: pole tekstowe. Jeśli zawiera słowo `active`, wiadomość trafia tylko do członków z aktywnym członkostwem; każdy inny tekst lub puste pole oznacza wszystkich członków stowarzyszenia, którzy mają adres e-mail.
- **Cel wiadomości**: **Komunikat stowarzyszenia** (zaproszenia na zebrania, składki, terminy i życie stowarzyszenia) trafia do wszystkich członków; **Informacja lub promocja** (biuletyny i promocje) trafia tylko do osób z ważną zgodą na e-maile informacyjne (rozdział 2, Zgody). Nowa wiadomość zaczyna jako Komunikat stowarzyszenia. Jeśli zmienisz cel lub filtr wersji roboczej, odbiorcy zostaną ustaleni od nowa.
- **Treść wiadomości**, z tym samym edytorem i tymi samymi polami co w szablonach.

Naciśnij **Utwórz**. Wiadomość powstaje ze statusem **Wersja robocza**.

Tabela wiadomości pokazuje **Temat**, **Status**, liczbę w kolumnie **Odbiorcy** i **Data** utworzenia. Edytować (ołówek) można tylko wersje robocze; kosz usuwa wiadomość po potwierdzeniu.

## 15.3 Odbiorcy i wysyłka

Kliknij wiadomość, aby otworzyć jej szczegóły. W przypadku wersji roboczej:
1. naciśnij **Ustal odbiorców**: aplikacja tworzy listę z członków stowarzyszenia na podstawie filtra odbiorców i pokazuje, ilu odbiorców znalazła. Każdy adres e-mail pojawia się tylko raz; jeśli naciśniesz przycisk ponownie, lista jest tworzona od nowa. W wiadomości informacyjnej osoby bez ważnej zgody zostają na liście ze stanem **Pominięto: brak zgody** i nic nie otrzymują; zgoda jest sprawdzana ponownie przy wysyłce. Na końcu e-maila informacyjnego aplikacja dodaje wiersz, który wyjaśnia, dlaczego osoba go otrzymuje i jak przestać go otrzymywać;
2. naciśnij **Wyślij** (aktywne dopiero po ustaleniu odbiorców) i potwierdź.

Wiadomość e-mail jest wysyłana jako zwykły tekst: treść napisana w edytorze jest przekształcana z zachowaniem akapitów i podziałów wierszy, bez formatowania. Przed ważną wiadomością wyślij próbną na własny adres.

## 15.4 Szczegóły i statystyki

U góry cztery pola: **Liczba odbiorców**, **Dostarczone**, **Niedostarczone** i **Wysłano**. Poniżej znajdziesz **Treść wiadomości** i tabelę **Odbiorcy** z imieniem i nazwiskiem, adresem e-mail, statusem (Oczekuje, Wysłano, Niepowodzenie lub Pominięto: brak zgody) i godziną wysłania.

„Dostarczone” oznacza, że serwer pocztowy przyjął wiadomość, a nie że dotarła ona do skrzynki członka.

Po zakończeniu wysyłki wiadomość przechodzi do statusu **Wysłano**; jeśli serwer nie przyjął żadnej wiadomości, przechodzi do statusu **Niepowodzenie**. Przy wysyłce częściowej sprawdź pole **Niedostarczone** i kolumnę statusu odbiorców.

## 15.5 Konfiguracja serwera pocztowego

W aplikacji nie ma ekranu do ustawień serwera pocztowego: konfiguruje go administrator, ustawiając te zmienne środowiskowe przed uruchomieniem AssociaGo.

| Zmienna | Do czego służy | Wartość, jeśli brak |
|---|---|---|
| `SMTP_HOST` | adres serwera poczty wychodzącej | `localhost` |
| `SMTP_PORT` | port serwera (zwykle 587 lub 25) | `25` |
| `SMTP_USER` | nazwa użytkownika skrzynki | pusta |
| `SMTP_PASSWORD` | hasło skrzynki | puste |
| `SMTP_AUTH` | `true`, jeśli serwer wymaga nazwy użytkownika i hasła | `false` |
| `SMTP_TLS` | `true`, aby używać szyfrowanego połączenia STARTTLS | `false` |

Bez tych ustawień aplikacja szuka serwera pocztowego na samym komputerze: prawie nigdy go tam nie ma, więc wszystkie wiadomości kończą ze statusem **Niepowodzenie**.
