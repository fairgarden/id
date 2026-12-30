# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = Ty

## The page of one position

trail = Gdzie jest ta strona
trail-more = Więcej poziomów
holders = Kto ją pełni
elected-elsewhere = To funkcja z wyboru, więc zmienia się na zebraniu, a nie tutaj.
gone = W dokumentach Twojej organizacji nie ma już tej funkcji.
gone-end = Jeśli ktoś ją jeszcze pełni, możesz to tu zakończyć.
not-yours = To, kto pełni tę funkcję, zapisuje ktoś inny.
at-meeting = { $meeting }, { DATETIME($on, dateStyle: "long") }.
minutes = Przeczytaj protokół
decided-since = Na tę funkcję kogoś też wybrano: { $meeting }, { DATETIME($on, dateStyle: "long") }.
end = Zakończ…
waits = Ta osoba otrzyma funkcję, gdy założy konto z tym adresem.
stop-waiting = Cofnij…

## Giving it to somebody

give = Powierz tę funkcję
give-more = Powierz ją komuś innemu
seats-taken = { $seats ->
    [one] Jest jedno miejsce, więc wybrana osoba zastąpi tę, która pełni funkcję teraz.
    [few] Wszystkie { $seats } miejsca są zajęte, więc wybrana osoba zastąpi kogoś, kto pełni funkcję teraz.
    [many] Wszystkie { $seats } miejsc jest zajętych, więc wybrana osoba zastąpi kogoś, kto pełni funkcję teraz.
   *[other] Wszystkie { $seats } miejsca są zajęte, więc wybrana osoba zastąpi kogoś, kto pełni funkcję teraz.
}
member = Członek
member-note = Część imienia lub nazwiska, pod którym znamy tę osobę, albo jej nazwa użytkownika.
find = Szukaj członków
find-again = Szukaj kogoś innego
found = { $count ->
    [one] Znaleziono { $count } osobę
    [few] Znaleziono { $count } osoby
    [many] Znaleziono { $count } osób
   *[other] Znaleziono { $count } osoby
}
found-more = Jest ich więcej. Wpisz dłuższą część imienia lub nazwiska, aby je znaleźć.
found-none = Nie znaleziono nikogo o tym imieniu. Funkcję można powierzyć tylko członkowi w dobrej sytuacji.
choose = Wybierz
give-to = { $position }: { $person }
place = Kto pełni ją teraz
in-place = Zamiast: { $person } (kadencja minęła)
in-place-to-come = Zamiast: { $person } (kadencja jeszcze się nie zaczęła)
as-well = Dodatkowo, obok: { $person }
as-well-all = Dodatkowo, obok wszystkich, którzy pełnią ją teraz
first-day = Pierwszy dzień
first-day-note = Zostaw puste, jeśli to dzisiaj.
first-day-note-place = Jeśli ktoś jest zastępowany, pełni funkcję do tego dnia.
term-ends = Koniec kadencji
term-ends-note = Zostaw puste, jeśli nie ma ustalonego dnia. Funkcja trwa także po tym dniu, dopóki nie zostanie tu zakończona.
term-said = { $years ->
    [one] Dokumenty mówią o jednym roku.
    [few] Dokumenty mówią o okresie: { $years } lata.
    [many] Dokumenty mówią o okresie: { $years } lat.
   *[other] Dokumenty mówią o okresie: { $years } roku.
}
give-now = Powierz funkcję

## The question before something ends

end-trail = Koniec
end-title = { $person } nie pełni już tej funkcji: { $position }?
end-lede = Kończy się dzisiaj. Zostaje zapisane, że ta osoba ją pełniła i do kiedy.
end-own = To Twoja własna funkcja. Potem możesz już nie móc zapisywać, kto pełni którą funkcję.
end-how = Jak się skończyła?
end-term-over = Kadencja minęła
end-resigned = Przez rezygnację
end-removed = Przez odwołanie
keep = Wróć bez kończenia
stop-title = { $position }: cofnąć funkcję dla { $email }?
stop-lede = Kto założy konto z tym adresem, nie otrzyma tej funkcji.
stop-now = Cofnij
stop-keep = Wróć bez cofania
withdraw-title = { $position }: cofnąć funkcję? Osoba: { $person }
withdraw-lede = Ta osoba miała ją pełnić począwszy od { DATETIME($from, dateStyle: "long") } i nie będzie jej pełnić. Zostaje zapisane, że funkcja była powierzona.

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = Historia
history-none = Nic jeszcze nie zapisano.
was-elected = Wybór na funkcję: { $person }
was-filled = Powierzenie funkcji przez zebranie: { $person }
was-given = Powierzenie funkcji: { $person }
was-founding = Na funkcji, gdy zaczęto ten zapis: { $person }
was-over = Koniec kadencji: { $person }
was-resigned = Rezygnacja: { $person }
was-removed = Odwołanie: { $person }
was-never = Kadencja, która się nie zaczęła: { $person }
taken-back = Tego nigdy nie było: protokół został poprawiony.
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = Jeszcze zanim zaczęto ten zapis
written-by = Zapis: { $name }, { DATETIME($at, dateStyle: "medium") }
written = Zapisano: { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = Funkcja jest powierzona.
told-given-later = Zapisano. Ta osoba pełni funkcję od swojego pierwszego dnia.
told-handed = Funkcja jest przekazana, a obie kadencje są zapisane.
told-handed-later = Zapisano. Funkcja zostanie przekazana tego pierwszego dnia, a do tego czasu nic się nie zmienia.
told-ended = Funkcja jest zakończona i zostało to zapisane.
told-withdrawn = Funkcja jest cofnięta. Ta osoba nie zacznie jej pełnić.
told-stopped = Funkcja jest cofnięta. Założenie konta z tym adresem nikomu już jej nie daje.
nothing-changed = Nic się nie zmieniło.
why-changed = Ktoś inny zmienił to, gdy ta strona była otwarta. Teraz jest tak.
why-elected = To funkcja z wyboru, więc zmienia się na zebraniu.
why-holds = Ta osoba już pełni tę funkcję. Na nową kadencję powierz ją zamiast obecnej.
why-seats = Tego dnia wszystkie miejsca są zajęte.
why-not-member = Funkcję można powierzyć tylko członkowi w dobrej sytuacji, a ta osoba teraz nim nie jest.
why-not-themselves = Nie możesz powierzyć tej funkcji sobie: kto ją pełni, prowadzi odtąd tę listę. Wybierz innego członka.
why-over = Ta funkcja była już zakończona.
why-last = Potem nikt nie mógłby zapisywać, kto pełni którą funkcję. Najpierw powierz komuś innemu funkcję, która na to pozwala.
why-until = Koniec kadencji jest przed pierwszym dniem.
why-before = Pierwszy dzień jest wcześniejszy niż u osoby, która pełni funkcję do tego czasu.
why-too-long = Nazwa funkcji jest za długa. Największa liczba liter: { $most }.
why-another = Inna funkcja już się tak nazywa.
why-several = Więcej niż jedna funkcja tak się nazywa. Wybierz ją z listy funkcji.
all-positions = Wszystkie funkcje
why-missing = Coś zostało puste albo nie jest datą. Spróbuj ponownie.
why-refused = To zapisuje ktoś inny.
why-documents = Dokumenty Twojej organizacji jeszcze nie dotarły z usługi, która je przechowuje. Spróbuj ponownie za jakiś czas.
why-signed-out = Sesja była zakończona. Zaloguj się i spróbuj ponownie.
