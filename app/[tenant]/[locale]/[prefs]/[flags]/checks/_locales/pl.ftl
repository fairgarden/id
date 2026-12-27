# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = O sprawdzenie czego poproszono, od najstarszych. Treść danych zobaczysz po ich otwarciu.
queue-none = Nic nie czeka.
queue-none-note = Nowe prośby pojawią się tutaj.
# Variables:
#   $at (Date) - When they asked.
asked-at = Poproszono { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = zmiana zablokowanych danych
# In place of the name of somebody who has given none.
nameless = Ktoś bez imienia
unknown-title = W tej chwili nie da się tego sprawdzić.
unknown-note = Nie udało się ustalić, czy możesz tu sprawdzać dane. Spróbuj ponownie za jakiś czas.
not-yours = To robi tutaj ktoś inny.
gone = Nie ma tu nic do sprawdzenia. Być może prośbę anulowano.
show-more = Pokaż więcej (zostało: { $count })

## One detail

request-title = Sprawdź dane
answer = Co się okazało?
answer-right = Zgadza się
# Of a change that somebody asks for.
answer-accept = Zmiana jest poprawna
answer-wrong = Nie zgadza się i wiem, jak powinno być
answer-none = Nie udało się tego sprawdzić
# Of a preferred name, which only the person themselves chooses.
answer-known = Ludzie znają tę osobę pod tym imieniem
answer-other = Ta osoba potrzebuje innego imienia
how = Jak to sprawdzono?
how-letter = Dotarł list, a ta osoba podała słowo, które w nim było
how-official-mail = Dotarło tam do tej osoby coś urzędowego
how-document = Prawo jazdy lub inny dokument tożsamości
how-document-address = Prawo jazdy lub inny dokument tożsamości z tym adresem
how-voided-check = Unieważniony czek
how-payment = Imię i nazwisko na płatności od tej osoby
how-in-use = Ludzie tak się tu do tej osoby zwracają
how-in-person = Ta osoba powiedziała mi to osobiście
how-other = W inny sposób
how-other-said = W jaki sposób?
how-other-note = W kilku słowach. Ta osoba przeczyta to na swoim koncie. Bez treści dokumentu i bez jego numeru.
how-other-missing = Napisz, jak to sprawdzono.
correction-same = To już tu jest. Jeśli się zgadza, wybierz „{ $answer }”.
correction-asked = O to prosi ta osoba. Jeśli się zgadza, wybierz „{ $answer }”.
correction-kept = To już tu jest. Aby tak zostało, wybierz „{ $answer }” i napisz powód.
reason = Powód
reason-note = Ta osoba przeczyta go na swoim koncie.
reason-missing = Napisz powód.
lock = Zablokuj te dane
lock-note = Ta osoba nie może ich już sama zmienić. Prosi o zmianę, a ktoś ją przyjmuje.
save-answer = Zapisz odpowiedź
seen-by = Ta osoba zobaczy Twoje imię, „{ $name }”, przy tym, co zrobisz.
told = Zapisano. Ta osoba dostanie e-mail, że to zrobiono.
changed = To się zmieniło po otwarciu, więc nic nie zapisano. Widzisz to, co jest teraz. Obejrzyj to i odpowiedz ponownie. Wpisana treść nadal tu jest.
answered-title = Na to już odpowiedziano.
answered-note = Tego, co tu wpisano, nie zapisano.
came-accepted = Zmianę przyjęto.
came-refused = Zmiany nie przyjęto.
came-nothing = Nie udało się tego sprawdzić.
were-told = Ta osoba dostała e-mail. Na swoim koncie może przeczytać to oraz kto to zrobił.
# Buttons.
lock-now = Zablokuj
unlock-now = Odblokuj
make-tag = Zrób identyfikator
too-many-picked = Liczba osób już wybranych: { $count }. Najpierw wydrukuj ich identyfikatory, a potem zrób ten.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = Z tego imienia powstaje „{ $username }”, a to jest już zajęte.
username-none-made = Z tego imienia nie da się utworzyć nazwy użytkownika.
answer-username = Czy jest taka, którą ta osoba może mieć?
answer-given = Może mieć tę
given-username = Nazwa użytkownika
given-note = Niech będzie bliska imieniu. Tylko litery i łączniki, bez cyfr.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = Będzie to „{ $username }”.
given-missing = Napisz ją literami i łącznikami, w jednym alfabecie i bez cyfr.
given-taken = „{ $username }” jest już zajęta. Spróbuj innej.
given-unavailable = Teraz nie można nikomu nadać nazwy użytkownika. Spróbuj ponownie za jakiś czas.

## Putting something right with nobody having asked

person-lede = Dla osób, które nie używają komputera. Wpisz ich pełny adres e-mail.
open-record = Otwórz dane
person-none = Nie ma konta z tym adresem albo nie ma na nim nic, co możesz poprawić.
put-right = Popraw

locked-lede = Te dane można zmienić tylko na prośbę. Odblokuj je, a ta osoba znów zmieni je samodzielnie.
locked-none = Nic nie jest zablokowane.
locked-none-note = To, co możesz odblokować, pojawi się tutaj po zablokowaniu.
unlock-title = Odblokować te dane?
unlock-note = Ta osoba znów będzie mogła zmienić je samodzielnie i dostanie e-mail.
unlocked-already = To było już odblokowane.
locked-again = To nadal jest zablokowane: po otwarciu tej strony zostało odblokowane i zablokowane ponownie. Aby mimo to odblokować, wybierz ponownie „{ $action }”.
