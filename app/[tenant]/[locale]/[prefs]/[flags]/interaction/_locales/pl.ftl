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

## Somebody is signed in to it, who may not be who is asking

whose-title = Kto się loguje?
whose-lede-typed = Wpisany adres to { $typed }, ale to logowanie jest dla { $email }.
whose-lede = To logowanie jest dla { $email }.
whose-note = Jeśli to nie Twój adres albo jest w nim błąd, zacznij od nowa.
go-on-as = Dalej jako { $email }
start-again = Zacznij od nowa

## A new account's name and gender

profile-title = Witamy
profile-lede = Podaj kilka informacji, aby skonfigurować swoje konto.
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
scope-name-stays = Nawet jeśli przestaniesz to udostępniać, przy Twoich działaniach w usłudze pozostanie Twoje imię i nazwisko.
scope-empty = Nic tu jeszcze nie dodano.
member = Członkostwo aktywne
member-since = Członkostwo od { DATETIME($day, dateStyle: "long") }
member-advisor = Doradztwo, bez członkostwa
member-advisor-since = Doradztwo od { DATETIME($day, dateStyle: "long") }, bez członkostwa
member-probationary = Członkostwo w okresie próbnym
member-lapsed = Członkostwo wygasło
member-suspended = Członkostwo zawieszone
member-organizer = Konfigurowanie organizacji
member-joined = Data przystąpienia: { DATETIME($day, dateStyle: "long") }
member-holds = Funkcje i komitety:
member-comma = ,{ " " }
member-holds-none = Brak funkcji i komitetów
member-as-officer = Do końca konfiguracji jak osoba z władz
gender-is = Płeć:
language-is = Język:
pronouns-are = Zaimki po angielsku:
not-shared = Nie zostanie udostępnione:
not-shared-unsaid = Część tych danych nie zostanie udostępniona, a usługa { $source } nie podaje powodu.
supplied-none = brak
supplied-more = I jeszcze { $count }
supplied-all = Pokaż wszystko z usługi { $source }
supplied-less = Pokaż mniej z usługi { $source }
supplied-cut = Jest tego więcej, ale nie mieści się na tej stronie.
supplied-unanswered = Usługa { $source } nie odpowiedziała, więc ta strona nie może pokazać, co ma na Twój temat. Jeśli na to zezwolisz, te dane i tak zostaną udostępnione.
ask-again = Zapytaj ponownie usługę { $source }
still-unanswered = Usługa { $source } nadal nie odpowiada. Spróbuj ponownie za jakiś czas.
scope-unverified = Nie udostępnimy adresu, dopóki nie otworzysz linku, który wysłaliśmy na { $email }.
scope-required = Zawsze udostępniane
scope-verified = Zweryfikowane
scope-sensitive = Dane wrażliwe
scope-source = Z usługi { $source }
scope-unavailable = Niedostępne dla usługi { $client }
scope-unexplained = Zasady organizacji na to nie pozwalają.
legal-name-shown = To Twoje imię i nazwisko z dokumentów. Zamiast nich możesz udostępnić preferowane imię.
legal-name-locked = To Twoje imię i nazwisko z dokumentów, i są zablokowane. Aby używać innego imienia, poproś o zmianę na swoim koncie.
preferred-name-everywhere = Zapiszemy je na Twoim koncie. Każda usługa, której udostępniasz swój profil, zobaczy je wkrótce potem albo przy Twoim następnym logowaniu do niej.
preferred-name-missing = Podaj imię, które wolisz.
use-name = Użyj tego imienia
legal-name-kept = Twoje imię i nazwisko z dokumentów nie są udostępniane.
legal-name-choice = Twoje imię i nazwisko z dokumentów udostępnimy tylko wtedy, gdy je zaznaczysz.
legal-name-needed = Usługa { $client } potrzebuje Twojego imienia i nazwiska z dokumentów i je otrzyma. Inni widzą preferowane imię, gdy je podasz.
legal-name-allowed = Usługa { $client } ma już Twoją zgodę na otrzymanie imienia i nazwiska z dokumentów.

## Asked by itself: what the service may show the other people who use it

show-title = Co inni mogą zobaczyć w usłudze { $client }
show-lede = Inne osoby, które korzystają z usługi { $client }, zobaczą to, co zaznaczysz. Możesz to później zmienić w usłudze { $client }.
save-choices = Zapisz wybór
phone-number-kept = Zapiszemy go na Twoim koncie.
add-number = Dodaj ten numer
phone-number-wrong = Podaj numer telefonu z numerem kierunkowym kraju, na przykład +1 555 010 0000.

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
