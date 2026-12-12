your-account = Twoje konto

## Until they prove their email address

status-warning = Uwaga
verify-title = Potwierdź swój adres e-mail.
verify-note = Otwórz link, który wysłaliśmy na { $email }. Do tego czasu usługi nie zobaczą Twojego adresu, a niektóre mogą poprosić, żeby najpierw go potwierdzić.
verify-again = Wyślij link ponownie
verify-sent = Wysłano na { $email }.
verify-failed = Nie udało się wysłać.
verify-change = Użyj innego adresu
email-address = Adres e-mail
send-link = Wyślij mi link

## While they have no passkey

passkey-missing-title = Dodaj klucz dostępu.
passkey-missing-note = Loguj się odciskiem palca, twarzą lub blokadą ekranu, bez czekania za każdym razem na e-mail.

## Their details

your-details = Twoje dane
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

passkeys = Klucze dostępu
passkey-name = Nazwa klucza dostępu
save-name = Zapisz nazwę
rename = Zmień nazwę
remove = Usuń
passkey-unused = Dodany { DATETIME($added, dateStyle: "medium") }, jeszcze nieużywany
passkey-used = Dodany { DATETIME($added, dateStyle: "medium") }, ostatnio użyty { DATETIME($used, dateStyle: "medium") }
passkey-synced = Zsynchronizowany
passkey-this-device = Tylko na tym urządzeniu
passkeys-none = Nie masz jeszcze kluczy dostępu. Bez nich logujesz się kodem wysłanym na Twój adres e-mail.
passkeys-unsupported = W tej przeglądarce nie można tworzyć kluczy dostępu.

## Connected services

connected-services = Połączone usługi
services-none = Na razie nie logujesz się do żadnych usług.
services-declined = { $count ->
    [one] Nie udostępniasz jednej rzeczy, o którą poprosiła usługa.
    [few] Nie udostępniasz { $count } rzeczy, o które poprosiła usługa.
    [many] Nie udostępniasz { $count } rzeczy, o które poprosiła usługa.
   *[other] Nie udostępniasz { $count } rzeczy, o które poprosiła usługa.
}
remove-access = Cofnij dostęp
services-note = Chcesz jednak coś udostępnić? Cofnij usłudze dostęp i zaloguj się do niej ponownie albo udostępnij to, gdy usługa znów o to poprosi.

## What policy decided

decisions = Decyzje na podstawie zasad
decisions-none = Żadna usługa o nic jeszcze nie poprosiła. Zasady określają, co każda z nich może dostać.
decisions-note = Każda decyzja jest zapisywana i przechowywana na potrzeby kontroli.
read-the-policy = Przeczytaj zasady
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Zasady, wersja { $revision }

## Appearance

appearance = Wygląd
theme = Motyw
theme-system = Jak na urządzeniu
theme-light = Jasny
theme-dark = Ciemny
