## Their details

shown-preferred = Другие люди увидят «{ $name }», а не ваши имя и фамилию по документам.
shown-legal = Другие люди увидят ваши имя и фамилию по документам.
shown-when = Сервис увидит изменение вскоре после сохранения или когда вы в следующий раз в него войдёте.
language-note = На этом языке мы вам пишем. На нём же к вам могут обращаться сервисы, с которыми вы делитесь профилем.
mailing-address = Почтовый адрес
residential-address = Адрес проживания
same-as-mailing = Совпадает с почтовым адресом
save-details = Сохранить данные
check-this = Проверьте это поле.
saved = Сохранено.
locked-meanwhile = Тот, кто проверяет здесь данные, заблокировал то, что вы изменили, поэтому ничего не сохранено. Выберите рядом «{ $action }»: введённое вами уже там. Затем сохраните остальное.
changed-meanwhile = Ваша учётная запись изменилась после открытия этой страницы, поэтому ничего не сохранено. Показано то, что есть сейчас, вместе с тем, что вы ввели. Посмотрите и сохраните ещё раз.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = Пока нечего подтверждать
standing-waiting = Ожидает проверки
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = Заблокировано. Изменение ожидает.
standing-tag = Заблокировано. Это имя на вашем бейдже.
standing-legal = Заблокировано. Используется имя по документам.
standing-unsaved = После сохранения не будет подтверждено.
# Buttons.
ask-check = Попросить проверить
ask-change = Попросить изменить
see-change = Посмотреть изменение
cancel-request = Отменить запрос
see-why = Посмотреть причину
send-request = Отправить запрос
# Before they ask: who will see what.
ask-note = { $which ->
    [none] Тот, кто проверяет здесь данные, увидит только это, в том виде, как сохранено.
    [legal] Тот, кто проверяет здесь данные, увидит только это, в том виде, как сохранено, и ваши имя и фамилию по документам, «{ $name }», так как предпочитаемого имени у вас нет.
   *[preferred] Тот, кто проверяет здесь данные, увидит только это, в том виде, как сохранено, и имя, которым вы пользуетесь, «{ $name }».
} Больше ничего о вас не видно. { $how ->
    [letter] Вам могут прислать письмо.
   *[show] Вас могут попросить что-нибудь показать.
}
ask-note-preferred = Тот, кто проверяет здесь данные, увидит это имя и скажет, знают ли вас под ним.
change-note = Эти данные заблокированы, чтобы они оставались такими, какими их проверили. Сервисы получают то, что указано сейчас, пока тот, кто проверяет здесь данные, не примет ваше изменение. Перестать ими делиться можно в любой момент.
change-note-tag = Имя на вашем бейдже заблокировано, чтобы бейдж оставался верным. Сервисы получают его, пока тот, кто проверяет здесь данные, не примет ваше изменение. Перестать им делиться можно в любой момент.
change-seen = { $which ->
    [none] Тот, кто проверяет здесь данные, увидит, что указано сейчас и о чём вы просите.
    [legal] Тот, кто проверяет здесь данные, увидит, что указано сейчас, о чём вы просите, и ваши имя и фамилию по документам, «{ $name }», так как предпочитаемого имени у вас нет.
   *[preferred] Тот, кто проверяет здесь данные, увидит, что указано сейчас, о чём вы просите, и имя, которым вы пользуетесь, «{ $name }».
}
change-empty = Оставьте поле пустым, чтобы попросить удалить эти данные.
request-sent = Запрос отправлен.
request-canceled = Запрос отменён.
ask-stale = Это изменилось после открытия страницы. Показано то, что есть сейчас, вместе с тем, что вы ввели. Посмотрите и отправьте ещё раз.
ask-unlocked = Теперь это разблокировано, и вы можете изменить всё сами. Закройте это окно: введённое вами есть на странице, осталось сохранить.

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = Сервисы могут использовать его в адресе вашей страницы и на бейдже. Оно складывается из имени, которым вас называют, и меняется вместе с ним.
username-unproven = Вы сможете получить имя пользователя, когда подтвердите адрес электронной почты вверху этой страницы.
username-legal = Так имя и фамилию по документам увидит любой, у кого есть адрес вашей страницы или кто видит ваш бейдж.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = Кто-то уже пользуется таким именем, поэтому выберите, чем будет отличаться ваше.
username-too-many = У вас уже было много имён пользователя. Вернитесь к имени, которым пользовались раньше, или попросите того, кто проверяет здесь данные.
username-not-made = Из этого имени нельзя составить имя пользователя. Укажите другое имя или попросите того, кто проверяет здесь данные.
username-unavailable = Не удалось узнать ваше имя пользователя. Откройте эту страницу ещё раз чуть позже.
username-too-many-tries = Вы попробовали много имён, которыми кто-то уже пользуется. Снова попробовать можно в { DATETIME($at, timeStyle: "short") }.
username-asked = Тот, кто проверяет здесь данные, найдёт для вас имя пользователя.
tag-made = Для вас сделан бейдж: { DATETIME($made, dateStyle: "long") }.
# In place of a username.
username-none = Пока нет
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = Занято
username-not-used = Не используется
username-once-saved = После сохранения, если свободно
username-once-verified = После подтверждения, если свободно
username-waiting = Ждёт ответа
# Buttons.
use-it = Использовать
use-another-name = Указать другое имя
get-username = Получить имя пользователя
use-legal-name = Использовать имя по документам
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = Кто-то уже пользуется таким именем, поэтому имени пользователя у вас пока нет. Посмотрите «Имя пользователя» на этой странице.
username-legal-now = С таким именем имя пользователя показало бы ваши имя и фамилию по документам, поэтому его у вас пока нет. Посмотрите «Имя пользователя» на этой странице.
username-none-now = С таким именем у вас нет имени пользователя. Посмотрите «Имя пользователя» на этой странице.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = Ваше имя пользователя: «{ $username }».
username-changed = Это изменилось после открытия страницы.
# In the window that those buttons open.
username-would-be = Ваше имя пользователя будет таким: «{ $username }».
username-taken-by = Кто-то уже пользуется именем «{ $username }», поэтому выберите, чем будет отличаться ваше.
shows-legal = Здесь видно ваше имя по документам.
shows-legal-note = Его может прочитать любой, у кого есть адрес вашей страницы или кто видит ваш бейдж. Его узнают сервисы, с которыми вы делитесь профилем, и отменить это нельзя.
# A question, and the ways there are.
ways = Чем будет отличаться ваше?
way-initial = Первая буква второго имени или отчества
way-initial-note = Между именем и фамилией.
way-last = Больше букв фамилии
way-last-note = Сколько захотите.
way-other = Другое имя, которым вас называют
way-other-note = Прозвище подойдёт, если вас так зовут.
way-ask = Спросить того, кто проверяет здесь данные
way-ask-note = Этот человек увидит, как вас называют, и подберёт похожее имя пользователя. Вам придёт электронное письмо.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = Вас будут знать как «{ $name }», а имя пользователя будет «{ $username }».
username-locked = Ваше предпочитаемое имя заблокировано, поэтому спросите того, кто проверяет здесь данные.
middle-initial = Первая буква второго имени или отчества
last-name = Фамилия или её часть
save-preferred-name = Сохранить имя
changes-preferred = Это изменит ваше предпочитаемое имя, которое видят другие.
# What is wrong with what they typed there.
initial-missing = Введите одну букву.
last-name-missing = Введите часть своей фамилии.
other-name-missing = Введите имя, которым вас называют.
username-none-of = Из этого нельзя составить имя пользователя. Пишите каждое слово буквами одного алфавита.
# Variables: as above.
username-same = Получается всё то же «{ $username }». Добавьте одну-две буквы.
username-taken-too = Имя «{ $username }» тоже уже занято. Попробуйте что-нибудь другое.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = Ваши должности
positions-note = Сервисы, которые знают вас как участника, знают и о них.
position-from = С { DATETIME($from, dateStyle: "long") }
position-from-until = С { DATETIME($from, dateStyle: "long") } до { DATETIME($until, dateStyle: "long") }
position-until = До { DATETIME($until, dateStyle: "long") }
position-begins = Начиная с { DATETIME($from, dateStyle: "long") }
position-begins-until = Начиная с { DATETIME($from, dateStyle: "long") }, до { DATETIME($until, dateStyle: "long") }
position-meeting = Решено на: { $meeting }, { DATETIME($on, dateStyle: "long") }
position-minutes = Прочитать протокол
position-by-meetings = Она меняется на собрании.
position-by-hand = Она меняется, когда её меняет тот, кто записывает должности в вашей организации.

## What others did to their details

done-lede = Что сделали с вашими данными те, кто их здесь проверяет. Этот список видите только вы.
done-none = С вашими данными пока никто ничего не делал.
done-none-note = Чтобы подтвердить данные, попросите об этом рядом с ними.
done-refused = Изменение, о котором вы просили, не принято.
# Of a username they asked for and were not given.
done-no-username = Имя пользователя не дали.

## Passkeys

passkey-name = Название ключа доступа
save-name = Сохранить название
rename = Переименовать
remove = Удалить
passkey-unused = Добавлен { DATETIME($added, dateStyle: "medium") }, ещё не использовался
passkey-used = Добавлен { DATETIME($added, dateStyle: "medium") }, последний раз использован { DATETIME($used, dateStyle: "medium") }
passkey-synced = Синхронизирован
passkey-this-device = Только на этом устройстве
passkeys-none = Ключей доступа пока нет.
passkeys-none-note = Без них вы входите с кодом, который мы присылаем на электронную почту.
passkeys-unsupported = В этом браузере нельзя создать ключ доступа.
passkey-already = На этом устройстве уже есть ключ доступа к вашему аккаунту.
passkeys-preview = Это предварительная версия сайта. Ключ доступа, добавленный здесь, работает только здесь.
passkeys-elsewhere = Добавлены в другом месте
passkeys-elsewhere-note = Эти ключи работают только на том сайте, где их добавили, а не здесь. Удалите те, которые вам незнакомы.
remove-passkey-title = Удалить «{ $name }»?
remove-passkey-note = Войти с ним больше не получится. На устройстве он может остаться, поэтому удалите его и там.
remove-passkey = Удалить ключ
removing = Удаляем…
keep-passkey = Оставить ключ

## Signing out everywhere, under the passkeys

sign-out-everywhere = Выйти везде
sign-out-everywhere-note = Вы выйдете из этого аккаунта на всех устройствах. Каждый сервис получает указание завершить ваш сеанс. То, чем вы делитесь с каждым сервисом, не изменится.
sign-out-everywhere-title = Выйти везде?
sign-out-everywhere-after = После этого нужно будет снова войти на каждом устройстве и в каждом сервисе.
sign-out-everywhere-stay = Не выходить из этого аккаунта на этом устройстве
signing-out = Выходим…
signed-out-elsewhere = Вы вышли везде, кроме этого устройства. Каждый сервис получает указание завершить ваш сеанс.

## Connected services

services-declined = { $count ->
    [one] Вы не поделились частью того, что запросил сервис: { $count } пункт.
    [few] Вы не поделились частью того, что запросил сервис: { $count } пункта.
    [many] Вы не поделились частью того, что запросил сервис: { $count } пунктов.
   *[other] Вы не поделились частью того, что запросил сервис: { $count } пункта.
}
remove-access = Закрыть доступ
remove-access-title = Закрыть доступ сервису { $client }?
remove-access-note = Сервис больше ничего не получит из вашего аккаунта. Когда вы войдёте в него снова, ему придётся спросить ещё раз.
remove-access-note-name = Сервис больше ничего не получит из вашего аккаунта. Когда вы войдёте в него снова, ему придётся спросить ещё раз. Ваше имя останется рядом с тем, что вы там сделали.
keep-access = Оставить доступ
services-note = Хотите поделиться тем, в чём раньше отказали? Закройте сервису доступ и войдите в него снова или поделитесь, когда сервис спросит ещё раз. То, что сервис показывает другим, выбирают в самом сервисе.
written-to = Что вам отправляли
written-note = Сервис может поручить отправить вам что-нибудь. Сам он не узнаёт ваш адрес: его узнаёт только тот сервис, который это доставляет.
written-email = По электронной почте, последний раз { DATETIME($at, dateStyle: "long") }
written-mail = На ваш почтовый адрес, последний раз { DATETIME($at, dateStyle: "long") }
written-in-person = На адрес проживания, последний раз { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = Сервисы пока ничего не запрашивали.
decisions-none-note = Что может получить каждый из них, определяют правила.
decisions-note = Каждое решение о том, что разрешено, записывается и хранится для проверок.
read-the-policy = Прочитать правила
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Редакция правил { $revision }
