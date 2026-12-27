## Their details

legal-name-verified = Twoje imię i nazwisko z dokumentów są zweryfikowane. Jeśli je zmienisz, trzeba będzie zweryfikować je ponownie.
shown-preferred = Inne osoby zobaczą „{ $name }”, a nie Twoje imię i nazwisko z dokumentów.
shown-legal = Inne osoby zobaczą Twoje imię i nazwisko z dokumentów.
shown-when = Usługa zobaczy zmianę przy Twoim następnym logowaniu do niej.
language-note = W tym języku do Ciebie piszemy. Mogą go też używać usługi, którym udostępniasz swój profil.
mailing-address = Adres do korespondencji
residential-address = Adres zamieszkania
same-as-mailing = Taki sam jak adres do korespondencji
address-verified = Ten adres jest zweryfikowany. Jeśli go zmienisz, trzeba będzie zweryfikować go ponownie.
street-address = Ulica, numer domu i mieszkania
locality = Miejscowość
region = Stan lub region
postal-code = Kod pocztowy
country = Kraj
save-details = Zapisz dane
check-this = Sprawdź to pole.
saved = Zapisano.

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
