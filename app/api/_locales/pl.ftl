## A code to sign in with

sign-in-subject = { $code } to Twój kod logowania do { $name }
sign-in-code = Twój kod logowania do { $name }:
sign-in-link-note = Możesz też zalogować się tym linkiem w przeglądarce, w której zaczęło się logowanie:
sign-in-link = Zaloguj się do { $name }
sign-in-ignore = { $minutes ->
    [one] Kod i link działają przez { $minutes } minutę. Jeśli to nie Ty próbujesz się zalogować, zignoruj tę wiadomość.
    [few] Kod i link działają przez { $minutes } minuty. Jeśli to nie Ty próbujesz się zalogować, zignoruj tę wiadomość.
    [many] Kod i link działają przez { $minutes } minut. Jeśli to nie Ty próbujesz się zalogować, zignoruj tę wiadomość.
   *[other] Kod i link działają przez { $minutes } minuty. Jeśli to nie Ty próbujesz się zalogować, zignoruj tę wiadomość.
}

## Asking a new person to verify their address

verify-subject = { $name }: potwierdź swój adres e-mail
verify-intro = Witamy w { $name }. Twoje konto jest już gotowe. Została jeszcze jedna rzecz, do zrobienia w wolnej chwili: potwierdź, że to Twój adres e-mail.
verify-why = Dopóki tego nie zrobisz, usługi, do których się logujesz, nie zobaczą Twojego adresu. Niektóre mogą poprosić, żeby najpierw go potwierdzić.
verify-link = Potwierdź mój adres e-mail
verify-ignore = { $days ->
    [one] Link działa przez { $days } dzień. Jeśli to nie Twoje konto, zignoruj tę wiadomość: bez potwierdzenia nikt nie może używać Twojego adresu.
    [few] Link działa przez { $days } dni. Jeśli to nie Twoje konto, zignoruj tę wiadomość: bez potwierdzenia nikt nie może używać Twojego adresu.
    [many] Link działa przez { $days } dni. Jeśli to nie Twoje konto, zignoruj tę wiadomość: bez potwierdzenia nikt nie może używać Twojego adresu.
   *[other] Link działa przez { $days } dnia. Jeśli to nie Twoje konto, zignoruj tę wiadomość: bez potwierdzenia nikt nie może używać Twojego adresu.
}

## Telling a member of the organization that they can come in

# Variables:
#   $name (String)
invite-subject = Zaproszenie od { $name }
# Variables:
#   $name (String)
invite-intro = Jesteś na liście członków { $name }. Zaloguj się tym adresem e-mail, żeby zobaczyć swoje członkostwo i wziąć udział.
invite-how = Pierwszy raz tutaj? Konto powstaje przy logowaniu i nie trzeba pamiętać żadnego hasła.
invite-link = Przyjmij zaproszenie
invite-ignore = Jeśli nie spodziewasz się tej wiadomości, możesz ją zignorować.

## Telling somebody what was done to one of their details

# Variables:
#   $name (String)
#   $detail (String) - One of the four above.
detail-subject = Twoje konto w { $name }: { $detail }
# The detail follows, on a line of its own, and what was done to it under that.
# Variables:
#   $name (String)
detail-intro = Ktoś, kto sprawdza dane w { $name }, zrobił coś z jedną z Twoich danych:
detail-turned-down = Nie potwierdzono. Powód znajdziesz na swoim koncie.
detail-refused = Zmiana, o którą prosisz, nie została przyjęta. Powód znajdziesz na swoim koncie.
username-found = Znaleziono dla Ciebie nazwę użytkownika. Zobaczysz ją na swoim koncie.
username-turned-down = Nie masz jeszcze nazwy użytkownika. Powód znajdziesz na swoim koncie.
# A button.
detail-link = Zobacz, co zrobiono
# Variables:
#   $name (String)
detail-surprised = Jeśli to dla Ciebie niespodzianka, powiedz o tym komuś w { $name }.
