## Their details

name = Imię
language-note = W tym języku do Ciebie piszemy. Mogą go też używać usługi, którym udostępniasz swój profil.
phone-number = Numer telefonu
phone-number-note = Z numerem kierunkowym kraju, na przykład +1 555 010 0000.
mailing-address = Adres do korespondencji
residential-address = Adres zamieszkania
same-as-mailing = Taki sam jak adres do korespondencji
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
services-note = Chcesz jednak coś udostępnić? Cofnij usłudze dostęp i zaloguj się do niej ponownie albo udostępnij to, gdy usługa znów o to poprosi.

## What policy decided

decisions-none = Żadna usługa o nic jeszcze nie poprosiła.
decisions-none-note = Zasady określają, co każda z nich może dostać.
decisions-note = Każda decyzja jest zapisywana i przechowywana na potrzeby kontroli.
read-the-policy = Przeczytaj zasady
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Zasady, wersja { $revision }
