## Their details

shown-preferred = Inne osoby zobaczą „{ $name }”, a nie Twoje imię i nazwisko z dokumentów.
shown-legal = Inne osoby zobaczą Twoje imię i nazwisko z dokumentów.
shown-when = Usługa zobaczy zmianę wkrótce po jej zapisaniu albo przy Twoim następnym logowaniu do niej.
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
standing-tag = Zablokowane. Jest na Twoim identyfikatorze.
standing-legal = Zablokowane. Używasz danych z dokumentów.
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
change-note-tag = Imię na Twoim identyfikatorze jest zablokowane, aby identyfikator był nadal właściwy. Usługi dostają je, dopóki ktoś, kto sprawdza tu dane, nie przyjmie Twojej zmiany. Nadal możesz przestać je udostępniać.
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

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = Usługi mogą jej używać w adresie Twojej strony i na identyfikatorze. Powstaje z imienia, którego używasz, i zmienia się razem z nim.
username-unproven = Możesz mieć nazwę użytkownika, gdy potwierdzisz swój adres e-mail na górze tej strony.
username-legal = To pokazałoby Twoje imię i nazwisko z dokumentów każdemu, kto ma adres Twojej strony lub widzi Twój identyfikator.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = Ktoś już używa takiego imienia, więc wybierz, co wyróżni Twoje.
username-too-many = Masz już za sobą wiele nazw użytkownika. Wróć do jednego z poprzednich imion albo poproś o nazwę osobę, która sprawdza tu dane.
username-not-made = Z tego imienia nie da się utworzyć nazwy użytkownika. Użyj innego imienia albo poproś o nazwę osobę, która sprawdza tu dane.
username-unavailable = Nie udało się ustalić Twojej nazwy użytkownika. Otwórz tę stronę ponownie za jakiś czas.
username-too-many-tries = Wielu z podanych imion ktoś już używa. Możesz spróbować ponownie o { DATETIME($at, timeStyle: "short") }.
username-asked = Osoba, która sprawdza tu dane, znajdzie dla Ciebie nazwę użytkownika.
tag-made = Identyfikator dla Ciebie zrobiono { DATETIME($made, dateStyle: "long") }.
# In place of a username.
username-none = Jeszcze brak
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = Zajęta
username-not-used = Nieużywana
username-once-saved = Po zapisaniu, jeśli jest wolna
username-once-verified = Po potwierdzeniu, jeśli jest wolna
username-waiting = Czeka na odpowiedź
# Buttons.
use-it = Użyj jej
use-another-name = Użyj innego imienia
get-username = Uzyskaj nazwę użytkownika
use-legal-name = Użyj danych z dokumentów
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = Ktoś już używa takiego imienia, więc nie masz jeszcze nazwy użytkownika. Zobacz „Nazwa użytkownika” na tej stronie.
username-legal-now = Z tym imieniem nazwa użytkownika pokazałaby Twoje imię i nazwisko z dokumentów, więc jeszcze jej nie masz. Zobacz „Nazwa użytkownika” na tej stronie.
username-none-now = Z tym imieniem nie masz nazwy użytkownika. Zobacz „Nazwa użytkownika” na tej stronie.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = Twoja nazwa użytkownika to „{ $username }”.
username-changed = To się zmieniło po otwarciu strony.
# In the window that those buttons open.
username-would-be = Twoja nazwa użytkownika to byłoby „{ $username }”.
username-taken-by = Ktoś już używa „{ $username }”, więc wybierz, co wyróżni Twoją nazwę.
shows-legal = To pokazuje Twoje imię i nazwisko z dokumentów.
shows-legal-note = Może je przeczytać każdy, kto ma adres Twojej strony lub widzi Twój identyfikator. Dostają je usługi, którym udostępniasz profil, i nie da się tego cofnąć.
# A question, and the ways there are.
ways = Co wyróżni Twoją nazwę?
way-initial = Pierwsza litera drugiego imienia
way-initial-note = Między imieniem a nazwiskiem.
way-last = Więcej liter nazwiska
way-last-note = Tyle, ile chcesz.
way-other = Inne imię, którym zwracają się do Ciebie ludzie
way-other-note = Może to być przezwisko, jeśli ludzie go używają.
way-ask = Zapytaj osobę, która sprawdza tu dane
way-ask-note = Zobaczy imię, którego używasz, i znajdzie podobną nazwę użytkownika. Dostaniesz e-mail.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = Będziesz znać się z innymi jako „{ $name }”, a Twoja nazwa użytkownika to „{ $username }”.
username-locked = Twoje preferowane imię jest zablokowane, więc zapytaj osobę, która sprawdza tu dane.
middle-initial = Pierwsza litera drugiego imienia
last-name = Nazwisko lub jego część
save-preferred-name = Zapisz imię
changes-preferred = To zmienia Twoje preferowane imię, które widzą inni.
# What is wrong with what they typed there.
initial-missing = Wpisz jedną literę.
last-name-missing = Wpisz część swojego nazwiska.
other-name-missing = Wpisz imię, którym zwracają się do Ciebie ludzie.
username-none-of = Z tego nie da się utworzyć nazwy użytkownika. Napisz każde słowo w jednym alfabecie.
# Variables: as above.
username-same = To nadal daje „{ $username }”. Dodaj jedną lub dwie litery.
username-taken-too = Ktoś używa już także „{ $username }”. Spróbuj czegoś innego.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = Twoje funkcje
positions-note = Usługi, które znają Cię jako członka, znają też funkcje.
position-from = Od { DATETIME($from, dateStyle: "long") }.
position-from-until = Od { DATETIME($from, dateStyle: "long") } do { DATETIME($until, dateStyle: "long") }.
position-until = Do { DATETIME($until, dateStyle: "long") }.
position-begins = Począwszy od { DATETIME($from, dateStyle: "long") }.
position-begins-until = Począwszy od { DATETIME($from, dateStyle: "long") }, do { DATETIME($until, dateStyle: "long") }.
position-meeting = Postanowiono na: { $meeting }, { DATETIME($on, dateStyle: "long") }.
position-minutes = Przeczytaj protokół
position-by-meetings = Zmienia się na zebraniu.
position-by-hand = Zmienia się, gdy zmieni ją osoba, która zapisuje funkcje w Twojej organizacji.

## What others did to their details

done-lede = Co osoby sprawdzające tu dane zrobiły z Twoimi. Tylko Ty widzisz tę listę.
done-none = Nikt jeszcze nic nie zrobił z Twoimi danymi.
done-none-note = Aby coś potwierdzić, poproś o to obok tych danych.
done-refused = Zmiana, o którą prosisz, nie została przyjęta.
# Of a username they asked for and were not given.
done-no-username = Nie nadano nazwy użytkownika.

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
passkey-already = To urządzenie ma już klucz dostępu do Twojego konta.
passkeys-preview = To jest podgląd witryny. Klucz dostępu dodany tutaj działa tylko tutaj.
passkeys-elsewhere = Dodane gdzie indziej
passkeys-elsewhere-note = Te klucze działają tylko w witrynie, w której je dodano, a nie tutaj. Usuń te, których nie rozpoznajesz.
remove-passkey-title = Usunąć „{ $name }”?
remove-passkey-note = Nie da się już nim zalogować. Może być nadal widoczny na Twoim urządzeniu, więc usuń go także tam.
remove-passkey = Usuń klucz
removing = Usuwanie…
keep-passkey = Zachowaj klucz

## Signing out everywhere, under the passkeys

sign-out-everywhere = Wyloguj się wszędzie
sign-out-everywhere-note = Wylogujesz się z tego konta na wszystkich urządzeniach. Każda usługa dostaje polecenie, aby Cię wylogować. To, co udostępniasz poszczególnym usługom, się nie zmieni.
sign-out-everywhere-title = Wylogować się wszędzie?
sign-out-everywhere-after = Potem trzeba będzie zalogować się ponownie na każdym urządzeniu i w każdej usłudze.
sign-out-everywhere-stay = Nie wylogowuj z tego konta na tym urządzeniu
signing-out = Wylogowywanie…
signed-out-elsewhere = Wylogowano Cię wszędzie indziej. Każda usługa dostaje polecenie, aby Cię wylogować.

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
remove-access-note-name = Usługa nie dostanie już nic z Twojego konta. Przy następnym logowaniu będzie musiała zapytać ponownie. Przy Twoich działaniach w usłudze pozostanie Twoje imię i nazwisko.
keep-access = Zachowaj dostęp
services-note = Chcesz jednak coś udostępnić? Cofnij usłudze dostęp i zaloguj się do niej ponownie albo udostępnij to, gdy usługa znów o to poprosi. To, co usługa pokazuje innym, wybiera się w tej usłudze.
written-to = Wysłane do Ciebie
written-note = Usługa może zlecić wysłanie Ci czegoś. Sama nie poznaje Twojego adresu, poznaje go tylko usługa, która to dostarcza.
written-email = E-mailem, ostatnio { DATETIME($at, dateStyle: "long") }
written-mail = Na adres do korespondencji, ostatnio { DATETIME($at, dateStyle: "long") }
written-in-person = Na adres zamieszkania, ostatnio { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = Żadna usługa o nic jeszcze nie poprosiła.
decisions-none-note = Zasady określają, co każda z nich może dostać.
decisions-note = Każda decyzja o tym, co jest dozwolone, jest zapisywana i przechowywana na potrzeby kontroli.
read-the-policy = Przeczytaj zasady
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Zasady, wersja { $revision }
