# 9. Kody rabatowe i zniżki

Kody rabatowe to kody zniżkowe na zajęcia i wydarzenia. Zarządzasz nimi z pozycji **Kody rabatowe** w grupie **Administracja** na pasku bocznym.

Na stronie zajęć lub wydarzenia przycisk **Dostępne kody rabatowe** otwiera listę kodów rabatowych obowiązujących dla tych zajęć lub tego wydarzenia (aktywnych lub nie: zob. kolumnę **Status**); **Pokaż wszystkie kody rabatowe** wraca do pełnej listy.

## 9.1 Lista kodów rabatowych

Dla każdego kodu rabatowego tabela pokazuje:
- **Kod**;
- **Rabat**: procent lub kwota w euro, z kwotą minimalną, jeśli ją ustawiono;
- **Ważność**: datę rozpoczęcia i zakończenia (∞, jeśli kod nie wygasa);
- **Użycia**: zgłoszenia zapisane z kodem rabatowym w stosunku do dozwolonego maksimum (∞, jeśli bez limitu);
- **Status**: **Aktywny** lub **Nieaktywny**.

Działania w każdym wierszu to **Edytuj** i **Usuń**.

## 9.2 Tworzenie kodu rabatowego

Naciśnij **Dodaj kod rabatowy** i wypełnij:
- **Kod rabatowy** (wymagany), np. LATO2026.
- **Opis**.
- **Rodzaj rabatu**: Procent lub Stała kwota.
- **Wartość rabatu** (wymagana).
- **Data rozpoczęcia** (domyślnie dzisiejsza) i **Data zakończenia**.
- **Maks. liczba użyć (0 = bez limitu)**.
- **Kwota minimalna**.
- **Obowiązuje dla zajęć** i **Obowiązuje dla wydarzeń**: wybór wielokrotny. Jeśli wybierzesz co najmniej jedne zajęcia lub jedno wydarzenie, kod rabatowy obowiązuje tylko dla wybranych; zostaw obie listy puste, aby obowiązywał wszędzie.
- **Aktywny**.

Naciśnij **Zapisz kod rabatowy**.

## 9.3 Użycie

Kod wpisujesz w polu **Kod rabatowy** formularza **Dodaj uczestnika**, zarówno w zajęciach, jak i w wydarzeniach (członkowie i goście). Wielkość liter nie ma znaczenia. Naciśnij **Zastosuj**, aby przed zapisaniem zobaczyć cenę, rabat i **kwotę do zapłaty**.

Cena wyjściowa to:
- w przypadku zajęć: koszt zajęć;
- w przypadku wydarzeń: cena dla członków w przypadku członków i cena dla osób spoza stowarzyszenia w przypadku gości.

Rabat procentowy jest zaokrąglany do grosza (centa); rabat kwotowy nigdy nie przekracza ceny, więc kwota do zapłaty nigdy nie spada poniżej zera.

Kod rabatowy zostaje odrzucony, z komunikatem, jeśli:
- kod nie istnieje w stowarzyszeniu;
- nie jest **Aktywny**;
- dzisiejsza data jest wcześniejsza niż **Data rozpoczęcia** lub późniejsza niż **Data zakończenia** (data zakończenia się wlicza);
- osiągnął **Maks. liczba użyć** (0 = bez limitu);
- cena jest niższa niż **Kwota minimalna**;
- nie obowiązuje dla wybranych zajęć lub wydarzenia (zob. 9.2).

Przy zapisie program ponownie sprawdza kod rabatowy: jeśli w międzyczasie przestał być ważny, zgłoszenie nie zostaje zapisane. Jeśli jest ważny, uczestnik zachowuje kod rabatowy, rabat i kwotę do zapłaty, a **Użycia** zwiększają się o 1. Kod rabatowy pojawia się jako etykieta w tabeli uczestników, a **Przychód** uwzględnia kwotę po rabacie.

> Usunięcie uczestnika **nie** zwraca użycia: licznik liczy wykorzystane kody rabatowe, również dla zgłoszeń później usuniętych. W razie potrzeby zwiększ **Maks. liczba użyć** w formularzu edycji.
