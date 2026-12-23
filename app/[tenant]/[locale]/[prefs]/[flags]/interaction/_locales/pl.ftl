continue = Dalej
checking = Sprawdzanie…
sign-in-failed = Nie udało się zalogować.
status-warning = Uwaga

## While it loads, and once it is over

signing-in = Logowanie…
signed-in = Zalogowano
cancelled = Anulowano
returning = Wracamy do usługi { $client }…
link-failed = Ten link nie zadziałał.
other-browser = Dokończ w drugiej przeglądarce
other-browser-lede = To logowanie zaczęło się w innej przeglądarce. Otwórz w niej link z e-maila albo wpisz tam kod z e-maila.
ended = To logowanie nie jest już aktywne
ended-lede = Czas na logowanie minął albo zostało ono już dokończone. Wróć do miejsca, z którego się logujesz, i zacznij od nowa.

## Which language to go on in

prefer-language = Wolę komunikować się po polsku

## Who is signing in

login-title = Zaloguj się do usługi { $client }
login-lede = Podaj adres e-mail, żeby użyć swojego konta { $issuer }. Pierwszy raz tutaj? Założymy Ci konto.
login-note = Usługa { $client } zapyta o zgodę, zanim zobaczy jakiekolwiek informacje o Tobie.
use-passkey = Zaloguj się kluczem dostępu
email-address = Adres e-mail
    .placeholder = name@example.com
email-missing = Podaj swój adres e-mail.

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = Użyj swojego klucza dostępu
passkey-wanted-lede = Konto { $email } ma klucz dostępu. Może on być na tym urządzeniu albo na Twoim telefonie.
email-code = Wyślij mi kod e-mailem
sending = Wysyłanie…

## The code from the email

code-title = Sprawdź swoją pocztę e-mail
code-lede = Wysłaliśmy kod na adres { $email }. Wpisz go tutaj albo otwórz link z e-maila w tej przeglądarce.
code = Kod
code-note = Sześć cyfr. Kod działa przez 15 minut.
code-malformed = Wpisz sześć cyfr z e-maila.
code-resent = Wysłano. Wpisz kod z nowego e-maila, bo poprzedni już nie działa.
send-again = Wyślij ponownie
send-again-in = Wyślij ponownie za { $seconds } s
use-different-email = Użyj innego adresu e-mail
code-missing-note = Kod nie przyszedł? Sprawdź folder ze spamem albo wyślij kod ponownie.
mock-mailbox-title = Środowisko lokalne.
mock-mailbox-note = E-maile nie są stąd wysyłane.
mock-mailbox-link = Przeczytaj wiadomość w testowej skrzynce

## A new account's name and gender

profile-title = Witamy
profile-lede = Jak mamy się do Ciebie zwracać?
your-name = Twoje imię
your-name-note = Zobaczą je usługi, którym zechcesz je udostępnić.
your-name-missing = Podaj imię, którego używasz.
profile-note = Możesz to zmienić na swoim koncie. Udostępniamy te dane tylko za Twoją zgodą.

## A passkey, offered to a new account, and after signing in by email

passkey-title = Następnym razem zaloguj się szybciej
passkey-lede = Dodaj klucz dostępu, żeby logować się odciskiem palca, twarzą lub blokadą ekranu, bez czekania na e-mail.
not-now = Nie teraz
passkey-own-device = Dodaj go tylko na własnym urządzeniu, nie na wspólnym ani pożyczonym.
passkey-removed-title = Dodaj nowy klucz dostępu
passkey-removed-lede = Twój adres e-mail jest już potwierdzony, więc usunęliśmy klucze dostępu dodane wcześniej. Dodaj nowy, żeby logować się bez czekania na e-mail.

## What the service may see

consent-title = Udostępnić dane usłudze { $client }?
consent-lede = Wybierz, co może widzieć usługa { $client }. Możesz to później zmienić na swoim koncie.
consent-failed = Nie udało się zapisać wyboru.
allow = Zezwól
consent-policy = To, co można udostępnić usłudze { $client }, określają zasady.
read-the-policy = Przeczytaj zasady
signed-in-as = Zalogowano jako { $email }.
scope-empty = Nic tu jeszcze nie dodano.
scope-unverified = Nie udostępnimy adresu, dopóki nie otworzysz linku, który wysłaliśmy na { $email }.
scope-required = Zawsze udostępniane
scope-sensitive = Dane wrażliwe
scope-source = Z usługi { $source }
scope-unavailable = Niedostępne dla usługi { $client }
scope-unexplained = Zasady organizacji na to nie pozwalają.

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = Podaj adres e-mail, żeby użyć swojego konta { $issuer }.
setup-key = Klucz konfiguracji
setup-key-note = Nikt nie ma tu jeszcze konta. Osoba, która założy pierwsze, konfiguruje tę stronę za pomocą otrzymanego do tego klucza.
setup-key-again = Tylko dla osoby, która otworzyła tę stronę i nie może wrócić na swoje konto: należy podać klucz i adres, z którego można odczytać pocztę.
setup-key-missing = Podaj klucz konfiguracji.
setup-key-wrong = To nie jest klucz tej strony.
setup-none-title = Ta strona nie jest jeszcze gotowa
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = Nikt nie może mieć tu konta, dopóki osoba, która uruchomiła tę stronę, nie nada jej klucza konfiguracji ({ $variable }).
setup-opening = Ta strona jest jeszcze konfigurowana. Nowe konta będzie można zakładać, gdy zostaną zaproszeni jej członkowie.
setup-refused = Nie ma konta z tym adresem, a nowe będzie można zakładać, gdy ta strona zostanie skonfigurowana.
