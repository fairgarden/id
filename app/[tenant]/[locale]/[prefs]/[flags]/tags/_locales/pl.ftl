# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = Członkostwo od: { $month }
scan-this = Zeskanuj kod lub wejdź na

## Whom to make them for

lede = Rób je dla członków, na kartach lub na papierze. Kod na odwrocie prowadzi do ich strony.
whose = Dla kogo?
look-for = Część imienia lub nazwiska
find = Szukaj osób
wanting = Bez identyfikatora albo z nieaktualnym
found = { $count ->
    [one] Znaleziono { $count } osobę
    [few] Znaleziono { $count } osoby
    [many] Znaleziono { $count } osób
   *[other] Znaleziono { $count } osoby
}
found-so-far = { $count ->
    [one] Jak dotąd znaleziono { $count } osobę
    [few] Jak dotąd znaleziono { $count } osoby
    [many] Jak dotąd znaleziono { $count } osób
   *[other] Jak dotąd znaleziono { $count } osoby
}
found-none-yet = Jak dotąd nikogo nie znaleziono, ale nie wszyscy są jeszcze przejrzani.
wanting-none = Teraz nikt nie potrzebuje nowego identyfikatora.
found-none = Nie znaleziono nikogo o tym imieniu.
members-unknown = Nikogo tu nie ma, bo nie udało się ustalić, kto jest członkiem. Spróbuj ponownie za jakiś czas.
not-here = Kogoś brakuje? Identyfikator jest dla członków w dobrej sytuacji, którzy mają nazwę użytkownika.
comma = { ", " }
unnamed = { $count ->
    [one] { $count } osoba, której imię nie jest pokazane
    [few] { $count } osoby, których imiona nie są pokazane
    [many] { $count } osób, których imiona nie są pokazane
   *[other] { $count } osoby, których imiona nie są pokazane
}
name-checked = Imię sprawdzone
name-unchecked = Imię niesprawdzone
name-locked = Zablokowane
tag-made = Identyfikator z { DATETIME($made, dateStyle: "medium") }
tag-outdated = Identyfikator nieaktualny
color-blue = Niebieski identyfikator
color-green = Zielony identyfikator
color-yellow = Żółty identyfikator
color-orange = Pomarańczowy identyfikator
color-red = Czerwony identyfikator
color-purple = Fioletowy identyfikator
unchecked-note = Identyfikator może mieć imię, którego nikt nie sprawdził. Upewnij się, że ludzie znają tę osobę pod tym imieniem.
show-more = Pokaż więcej
picked = Wybrane osoby: { $count }
clear-picks = Usuń wszystkie
at-most = Możesz robić identyfikatory dla { $most } osób naraz.
pick-somebody = Najpierw kogoś wybierz.

## Where there is nothing to show

unknown-title = Nie można teraz robić identyfikatorów.
unknown-note = Nie udało się ustalić, czy możesz je tu robić. Spróbuj ponownie za jakiś czas.
unknown-members = Nie udało się ustalić, kto jest członkiem. Spróbuj ponownie za jakiś czas.
unknown-color = Nie udało się ustalić, jaki kolor mają tu identyfikatory. Spróbuj ponownie za jakiś czas.
not-yours = To robi tutaj ktoś inny.
unproven = Możesz robić tu identyfikatory, gdy Twój własny adres e-mail zostanie potwierdzony.
none-such = Nie ma takich identyfikatorów.

## What they are printed on

cards-or-paper = Karty lub papier
on-what = Na czym mają być wydrukowane?
on-tray = Karty, w tacy drukarki
on-tray-note = PDF z każdą kartą na jej miejscu w tacy.
on-pictures = Karty, w inny sposób
on-pictures-note = Obraz każdej strony, do szablonu lub własnego programu.
on-fold = Papier, do złożenia
on-fold-note = Obie strony obok siebie, do wycięcia.
on-sheets = Papier, zadrukowany z obu stron
on-sheets-note = Przody na jednej stronie, a ich tyły na następnej.
tray = Taca
tray-without-m = { $tray }, bez „Disc Tray M”
tray-second = { $tray }, drugi układ
tray-own = Nasza własna taca
tray-unmeasured = Najpierw zmierz tę tacę.
set-up-tray = Ustaw tę tacę
size = Rozmiar
size-card = Karta, 86 × 54 mm
size-neck = Do noszenia na szyi, 86 × 120 mm
say-since = Podaj, od kiedy ktoś jest członkiem
make-tags = Zrób identyfikatory
making = W toku…
no-tag-made = Nie zrobiono żadnego identyfikatora.
not-possible = Te osoby nie mogą teraz mieć identyfikatora:
changed-since = Te osoby używają teraz innego imienia albo mają inną nazwę użytkownika:
leave-out = Pomiń je

## Tags that were made

made-before = Zrobione wcześniej
made-on = Zrobiono { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = Autor: { $name }, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = Rysowanie…
not-drawn = Nie udało się utworzyć pliku.
step-open = Pobierz PDF i otwórz go w programie do plików PDF. Nie drukuj go z przeglądarki, bo może zmienić rozmiar.
setting-paper = Rozmiar papieru
setting-feed = Źródło papieru
setting-kind = Rodzaj papieru
setting-under = { $kind }, w menu „{ $menu }”
setting-scale = Skala
setting-pages = Strony
one-by-one = Po jednej
setting-borderless = Bez marginesów
off = Wyłączone
canon-hint = Nie ma tych papierów na liście? Powodem może być Wi-Fi drukarki. Podłącz ją kablem.
step-output-tray = Wsuń tacę wyjściową drukarki.
step-door-closed = Zostaw drzwiczki tacy zamknięte.
step-open-slot = Otwórz szczelinę na tacę.
step-wait = Poczekaj, aż głowica drukująca się zatrzyma.
step-wait-long = Poczekaj, aż głowica drukująca zupełnie się zatrzyma. Może to potrwać pół minuty, a taca włożona, gdy głowica się rusza, może ją zepsuć.
step-insert = Wsuń tacę tak daleko, jak wejdzie bez użycia siły.
step-insert-straight = Wsuń tacę prosto, tak aby strzałki po obu stronach były w jednej linii.
step-when-asked = Gdy drukarka poprosi o tacę, wsuń ją.
step-when-screen-asks = Gdy ekran drukarki poprosi o tacę, wsuń ją tak daleko, jak wejdzie bez użycia siły. Potem wybierz na ekranie „OK”.
step-yellow-light = Gdy żółte światło zacznie migać, naciśnij duży przycisk pod przyciskiem zasilania.

## Printing from a page

open-print-page = Otwórz stronę do druku
print-now = Drukuj
print-by-menu = Aby wydrukować tę stronę, wybierz „Drukuj” w menu przeglądarki.
print-tray = PDF jest dokładniejszy: przeglądarka może zmienić rozmiar albo wybrać inny papier. Jeśli drukujesz tę stronę, wybierz 100%, brak marginesów i papier { $width } na { $height }.
print-signed-out = Najpierw zaloguj się tutaj, a potem otwórz tę stronę ponownie.
print-without = Bez JavaScriptu jest strona do druku.
