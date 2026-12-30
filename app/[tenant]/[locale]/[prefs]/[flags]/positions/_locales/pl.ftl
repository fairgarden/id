# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = Kto pełni którą funkcję. Inne usługi Twojej organizacji kierują się tą listą.
by-hand = Tę listę prowadzisz ręcznie.
by-hand-until = Gdy w Meetings odbędą się wybory, funkcje z wyboru będą się zmieniać tylko tam.
by-meetings = Funkcje z wyboru zmieniają się na zebraniu. Resztę tej listy prowadzisz ręcznie.
meetings-link = Przejdź do Meetings
may-until = Możesz jeszcze zmieniać funkcje do { DATETIME($on, dateStyle: "long") }, kiedy zaczyna { $person }.
only-give = Dokumenty Twojej organizacji powierzają teraz tę listę komuś innemu. Wciąż potrzeba kogoś na: { $positions }. Lista była dotąd u Ciebie, więc możesz powierzyć to innemu członkowi. Nic innego nie możesz tu zmienić, i to tylko do chwili, gdy ta osoba zacznie.
usual = Dokumenty Twojej organizacji nie mówią, jakie są funkcje, więc oto te najczęstsze.
officers = Władze
board = Zarząd
executive = Komitet wykonawczy
others = Inne funkcje
row-give = Powierz tę funkcję
row-change = Zmień
row-see = Zobacz

## About one position

vacant = Nikt nie pełni tej funkcji.
held = { $person }
held-from = { $person }, od { DATETIME($from, dateStyle: "medium") }
held-until = { $person }, do { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }, od { DATETIME($from, dateStyle: "medium") } do { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }, począwszy od { DATETIME($from, dateStyle: "medium") }
held-begins-until = { $person }, począwszy od { DATETIME($from, dateStyle: "medium") }, do { DATETIME($until, dateStyle: "medium") }
from = Od { DATETIME($from, dateStyle: "long") }
from-until = Od { DATETIME($from, dateStyle: "long") } do { DATETIME($until, dateStyle: "long") }
until = Do { DATETIME($until, dateStyle: "long") }
begins = Począwszy od { DATETIME($from, dateStyle: "long") }
begins-until = Począwszy od { DATETIME($from, dateStyle: "long") }, do { DATETIME($until, dateStyle: "long") }
from-unknown = Nie wiadomo, od kiedy.
somebody = Ktoś, czyjego imienia tu nie znamy
waiting-count = { $count ->
    [one] { $count } osoba musi jeszcze założyć konto
    [few] { $count } osoby muszą jeszcze założyć konto
    [many] { $count } osób musi jeszcze założyć konto
   *[other] { $count } osoby musi jeszcze założyć konto
}
elected = Z wyboru
gone = Nie ma jej już w Twoich dokumentach
term = { $years ->
    [one] Na { $years } rok
    [few] Na { $years } lata
    [many] Na { $years } lat
   *[other] Na { $years } roku
}
seats = { $seats ->
    [one] { $seats } miejsce
    [few] { $seats } miejsca
    [many] { $seats } miejsc
   *[other] { $seats } miejsca
}

## One that is not listed

another = Inna funkcja
another-note = Dla takiej, której nie ma na liście. Organizacja może mieć dowolne funkcje, na przykład opiekę nad szopą z narzędziami.
another-name = Jak się nazywa
another-open = Dalej

## Nothing to see

not-yours-title = Funkcje zapisuje ktoś inny
not-yours-note = Twoje własne funkcje są przy Twoich danych. O tym, kto może zapisywać funkcje, decydują dokumenty Twojej organizacji.
prove-first = Zanim zobaczysz lub zmienisz, kto pełni którą funkcję, potwierdź swój adres e-mail. Dopiero potem okaże się, czy możesz to robić.
none-such = Nie ma takiej funkcji.
unknown-title = Nie udało się ustalić, co możesz zmieniać
unknown-note = Usługa, która jest do tego potrzebna, nie odpowiedziała. Spróbuj ponownie za jakiś czas.
