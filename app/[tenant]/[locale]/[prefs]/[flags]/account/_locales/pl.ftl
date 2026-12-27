## Their details

shown-preferred = Inne osoby zobaczą „{ $name }”, a nie Twoje imię i nazwisko z dokumentów.
shown-legal = Inne osoby zobaczą Twoje imię i nazwisko z dokumentów.
shown-when = Usługa zobaczy zmianę przy Twoim następnym logowaniu do niej.
language-note = W tym języku do Ciebie piszemy. Mogą go też używać usługi, którym udostępniasz swój profil.
mailing-address = Adres do korespondencji
residential-address = Adres zamieszkania
same-as-mailing = Taki sam jak adres do korespondencji
save-details = Zapisz dane
check-this = Sprawdź to pole.
saved = Zapisano.
locked-meanwhile = Ktoś, kto sprawdza tu dane, zablokował to, co zmieniasz, więc nic nie zapisano. Wybierz obok „{ $action }”: jest tam wpisana treść. Potem zapisz resztę.
changed-meanwhile = Twoje konto zmieniło się po otwarciu tej strony, więc nic nie zapisano. Widzisz to, co jest teraz, razem z tym, co wpisano. Obejrzyj to i zapisz ponownie.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = Nie ma jeszcze czego potwierdzać
standing-waiting = Czeka na sprawdzenie
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = Zablokowane. Twoja zmiana czeka.
standing-unsaved = Po zapisaniu nie będzie już potwierdzone.
# Buttons.
ask-check = Poproś o sprawdzenie
ask-change = Poproś o zmianę
see-change = Zobacz swoją zmianę
cancel-request = Anuluj prośbę
see-why = Zobacz powód
send-request = Wyślij prośbę
# Before they ask: who will see what.
ask-note = { $which ->
    [none] Osoba, która sprawdza tu dane, zobaczy tylko to, w zapisanej postaci.
    [legal] Osoba, która sprawdza tu dane, zobaczy tylko to, w zapisanej postaci, oraz Twoje imię i nazwisko z dokumentów, „{ $name }”, bo nie masz preferowanego imienia.
   *[preferred] Osoba, która sprawdza tu dane, zobaczy tylko to, w zapisanej postaci, oraz imię, którego używasz, „{ $name }”.
} Nic więcej o Tobie nie widzi. { $how ->
    [letter] Może wysłać Ci list.
   *[show] Może poprosić o pokazanie czegoś.
}
ask-note-preferred = Osoba, która sprawdza tu dane, zobaczy to imię i powie, czy ludzie tak Cię znają.
change-note = Te dane są zablokowane, aby pozostały takie, jak je sprawdzono. Usługi dostają to, co jest teraz, dopóki ktoś, kto sprawdza tu dane, nie przyjmie Twojej zmiany. Nadal możesz przestać je udostępniać.
change-seen = { $which ->
    [none] Osoba, która sprawdza tu dane, zobaczy to, co jest teraz, i to, o co prosisz.
    [legal] Osoba, która sprawdza tu dane, zobaczy to, co jest teraz, to, o co prosisz, oraz Twoje imię i nazwisko z dokumentów, „{ $name }”, bo nie masz preferowanego imienia.
   *[preferred] Osoba, która sprawdza tu dane, zobaczy to, co jest teraz, to, o co prosisz, oraz imię, którego używasz, „{ $name }”.
}
change-empty = Zostaw puste, aby poprosić o usunięcie.
request-sent = Prośba wysłana.
request-canceled = Prośba anulowana.
ask-stale = To się zmieniło po otwarciu strony. Widzisz to, co jest teraz, razem z tym, co wpisano. Obejrzyj to i wyślij ponownie.
ask-unlocked = To jest teraz odblokowane, więc możesz zmienić to samodzielnie. Zamknij to okno: wpisana treść jest na stronie, gotowa do zapisania.

## What others did to their details

done-lede = Co osoby sprawdzające tu dane zrobiły z Twoimi. Tylko Ty widzisz tę listę.
done-none = Nikt jeszcze nic nie zrobił z Twoimi danymi.
done-none-note = Aby coś potwierdzić, poproś o to obok tych danych.
done-refused = Zmiana, o którą prosisz, nie została przyjęta.

## Passkeys

passkey-name = Nazwa klucza dostępu
save-name = Zapisz nazwę
rename = Zmień nazwę
remove = Usuń
passkey-unused = Dodany { DATETIME($added, dateStyle: "medium") }, jeszcze nieużywany
passkey-used = Dodany { DATETIME($added, dateStyle: "medium") }, ostatnio użyty { DATETIME($used, dateStyle: "medium") }
passkey-synced = Zsynchronizowany
passkey-this-device = Tylko na tym urządzeniu
passkeys-none = Nie masz jeszcze kluczy dostępu.
passkeys-none-note = Bez nich logujesz się kodem wysłanym na Twój adres e-mail.
passkeys-unsupported = W tej przeglądarce nie można tworzyć kluczy dostępu.
passkeys-preview = To jest podgląd witryny. Klucz dostępu dodany tutaj działa tylko tutaj.
passkeys-elsewhere = Dodane gdzie indziej
passkeys-elsewhere-note = Te klucze działają tylko w witrynie, w której je dodano, a nie tutaj. Usuń te, których nie rozpoznajesz.
remove-passkey-title = Usunąć „{ $name }”?
remove-passkey-note = Nie da się już nim zalogować. Może być nadal widoczny na Twoim urządzeniu, więc usuń go także tam.
remove-passkey = Usuń klucz
removing = Usuwanie…
keep-passkey = Zachowaj klucz

## Connected services

services-declined = { $count ->
    [one] Nie udostępniasz jednej rzeczy, o którą poprosiła usługa.
    [few] Nie udostępniasz { $count } rzeczy, o które poprosiła usługa.
    [many] Nie udostępniasz { $count } rzeczy, o które poprosiła usługa.
   *[other] Nie udostępniasz { $count } rzeczy, o które poprosiła usługa.
}
remove-access = Cofnij dostęp
remove-access-title = Cofnąć dostęp usłudze { $client }?
remove-access-note = Usługa nie dostanie już nic z Twojego konta. Przy następnym logowaniu będzie musiała zapytać ponownie.
keep-access = Zachowaj dostęp
services-note = Chcesz jednak coś udostępnić? Cofnij usłudze dostęp i zaloguj się do niej ponownie albo udostępnij to, gdy usługa znów o to poprosi. To, co usługa pokazuje innym, wybiera się w tej usłudze.

## What policy decided

decisions-none = Żadna usługa o nic jeszcze nie poprosiła.
decisions-none-note = Zasady określają, co każda z nich może dostać.
decisions-note = Każda decyzja jest zapisywana i przechowywana na potrzeby kontroli.
read-the-policy = Przeczytaj zasady
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Zasady, wersja { $revision }
