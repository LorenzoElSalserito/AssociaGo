# 6. Zarządzanie zgromadzeniami

Otwórz **Zgromadzenia** z grupy **Zarządzanie** na pasku bocznym. Tutaj rejestrujesz zgromadzenia członków, obecność i uchwały oraz pobierasz protokoły.

## 6.1 Lista zgromadzeń

Dla każdego zgromadzenia tabela pokazuje:
- tytuł i rodzaj;
- datę i godzinę;
- kworum w pierwszym terminie (w procentach);
- status.

**Szukaj zgromadzeń...** filtruje według tytułu. Kliknij wiersz lub **Pokaż szczegóły**, aby otworzyć stronę szczegółów; pozostałe działania to **Edytuj** i **Usuń**.

## 6.2 Tworzenie zgromadzenia

Naciśnij **Nowe zgromadzenie** i wypełnij:
- **Tytuł** (wymagany) i **Opis**.
- **Data** (wymagana, z godziną), **Godzina rozpoczęcia** i **Godzina zakończenia**.
- **Miejsce**.
- **Rodzaj**: Zwyczajne lub Nadzwyczajne.
- **Status**: Wersja robocza, Zwołane, W toku, Zamknięte lub Odwołane. Status zmieniasz ręcznie, edytując zgromadzenie.
- **Prezes** i **Sekretarz**: dowolny tekst, niepowiązany z listą członków.
- **Kworum w pierwszym terminie (%)** i **Kworum w drugim terminie (%)**: wartości domyślne 50 i 33.
- **Uwagi**.

Naciśnij **Utwórz** (albo **Aktualizuj** przy edycji).

## 6.3 Strona szczegółów

U góry znajdziesz przyciski **Protokół** i **Edytuj** oraz cztery wskaźniki:
- **Status**;
- **Obecny**: uczestnicy zarejestrowani jako obecni;
- **Pełnomocnictwo**: uczestnicy zarejestrowani przez pełnomocnika;
- **Kworum**: **Osiągnięte** lub **Nieosiągnięte**.

Kworum oblicza się, dodając obecnych i pełnomocnictwa i porównując sumę z liczbą aktywnych członków. Jest osiągnięte, jeśli odsetek spełnia próg pierwszego albo drugiego terminu: w praktyce wystarczy niższy próg.

Poniżej znajdują się trzy karty.

### Uczestnicy
Naciśnij **Zarejestruj obecność** i podaj:
- **Wybierz członka** (wymagane);
- **Rodzaj uczestnictwa**: Obecny, Pełnomocnictwo lub Nieobecny;
- **Rola**: Członek, Prezes, Sekretarz lub Członek komisji skrutacyjnej;
- **Pełnomocnik**: pojawia się tylko przy rodzaju Pełnomocnictwo; wybierz członka, który otrzymuje pełnomocnictwo;
- **Uwagi**.

Godzina rejestracji zapisuje się automatycznie. Tabela pokazuje imię i nazwisko członka, rodzaj uczestnictwa, rolę i pełnomocnika. Przyciskiem **Edytuj** (ikona ołówka) zmieniasz członka, rodzaj, rolę, pełnomocnika i uwagi; przyciskiem **Usuń** usuwasz rejestrację.

> Obecni i pełnomocnictwa wyznaczają kworum oraz maksymalną liczbę głosów, którą możesz zarejestrować dla każdej uchwały: zaktualizuj obecność, zanim zarejestrujesz głosy.

### Uchwały
Naciśnij **Dodaj uchwałę** i wypełnij:
- **Tytuł** (wymagany) i **Opis**;
- **Rodzaj głosowania**: Zwykła większość, Większość kwalifikowana, Jednomyślność lub Doradcze;
- **Numer porządkowy**;
- **Zaplanowana (w porządku obrad)**;
- **Uwagi**.

Naciśnij **Zapisz uchwałę**. Tabela, posortowana według numeru porządkowego, pokazuje rodzaj głosowania, głosy i **Wynik**. Działania to **Zarejestruj głosowanie**, **Edytuj** (wszystkie pola uchwały) i **Usuń**.

**Zarejestruj głosowanie** otwiera okno z polami **Za**, **Przeciw** i **Wstrzymujący się**. Podczas wpisywania widzisz oddane głosy w stosunku do osób uprawnionych do głosowania (obecni + pełnomocnictwa) oraz obliczony wynik. Liczby muszą być całkowite i nieujemne, a suma nie może przekroczyć liczby obecnych i pełnomocnictw; gdy nikt nie jest obecny i nie ma pełnomocnictw, głosowania nie można zarejestrować. Naciśnij **Zapisz głosowanie**; **Wyczyść głosowanie** przywraca uchwale stan **Do głosowania**.

Program oblicza wynik na podstawie rodzaju głosowania:
- **Zwykła większość**: przyjęta, jeśli głosów za jest więcej niż przeciw (remis oznacza odrzucenie);
- **Większość kwalifikowana**: przyjęta przy co najmniej 2/3 głosów za spośród oddanych głosów, łącznie z wstrzymującymi się;
- **Jednomyślność**: przyjęta, jeśli nie ma głosów przeciw i jest co najmniej jeden za;
- **Doradcze**: brak wiążącego wyniku; uchwała jest oznaczona jako **Przyjęta do wiadomości**.

Jeśli zmienisz rodzaj głosowania uchwały, nad którą już głosowano, wynik zostanie przeliczony na podstawie zarejestrowanych głosów.

### Dokumenty
Naciśnij **Dodaj dokument** i podaj **Nazwa dokumentu** (wymagana), **Rodzaj dokumentu** (Protokół, Zawiadomienie o zwołaniu, Załącznik, Budżet), **Opis** i **Dokument obowiązkowy**.

> Pole **Plik** jest wyłączone: wgrywanie plików nie jest jeszcze dostępne, więc zapisywana jest tylko nazwa dokumentu.

## 6.4 Protokół

**Protokół** pobiera PDF w formacie A4, w języku interfejsu, zawierający:
- tytuł, rodzaj, datę, miejsce, przewodniczącego i protokolanta zgromadzenia;
- kworum w pierwszym i drugim terminie oraz informację, czy zostało osiągnięte;
- nazwiska obecnych i osób uczestniczących przez pełnomocnika, z informacją, kto otrzymał pełnomocnictwo;
- dla każdej uchwały, w kolejności: rodzaj głosowania, głosy za, przeciw i wstrzymujące się, wynik (Przyjęta, Odrzucona, Przyjęta do wiadomości lub Oczekuje na głosowanie) i ewentualne postanowienie;
- podpisy przewodniczącego i protokolanta.

Długie uchwały są kontynuowane na kolejnych stronach. W przypadku podpisów obowiązuje to, co opisuje rozdział 16: obraz z **Ustawienia › Podpisy** pojawia się tylko wtedy, gdy nazwisko wpisane w zgromadzeniu zgadza się z nazwiskiem zapisanego podpisu; w przeciwnym razie pozostaje pusta linia do podpisu odręcznego.
