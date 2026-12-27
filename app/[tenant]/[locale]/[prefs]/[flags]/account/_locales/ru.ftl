## Their details

legal-name-verified = Ваши имя и фамилия по документам проверены. Если вы их измените, их нужно будет проверить снова.
shown-preferred = Другие люди увидят «{ $name }», а не ваши имя и фамилию по документам.
shown-legal = Другие люди увидят ваши имя и фамилию по документам.
shown-when = Сервис увидит изменение, когда вы в следующий раз в него войдёте.
language-note = На этом языке мы вам пишем. На нём же к вам могут обращаться сервисы, с которыми вы делитесь профилем.
mailing-address = Почтовый адрес
residential-address = Адрес проживания
same-as-mailing = Совпадает с почтовым адресом
address-verified = Этот адрес проверен. Если вы его измените, его нужно будет проверить снова.
street-address = Улица, дом, квартира
locality = Город или посёлок
region = Штат или регион
postal-code = Почтовый индекс
country = Страна
save-details = Сохранить данные
check-this = Проверьте это поле.
saved = Сохранено.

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
passkeys-preview = Это предварительная версия сайта. Ключ доступа, добавленный здесь, работает только здесь.
passkeys-elsewhere = Добавлены в другом месте
passkeys-elsewhere-note = Эти ключи работают только на том сайте, где их добавили, а не здесь. Удалите те, которые вам незнакомы.
remove-passkey-title = Удалить «{ $name }»?
remove-passkey-note = Войти с ним больше не получится. На устройстве он может остаться, поэтому удалите его и там.
remove-passkey = Удалить ключ
removing = Удаляем…
keep-passkey = Оставить ключ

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
keep-access = Оставить доступ
services-note = Хотите поделиться тем, в чём раньше отказали? Закройте сервису доступ и войдите в него снова или поделитесь, когда сервис спросит ещё раз. То, что сервис показывает другим, выбирают в самом сервисе.

## What policy decided

decisions-none = Сервисы пока ничего не запрашивали.
decisions-none-note = Что может получить каждый из них, определяют правила.
decisions-note = Каждое решение записывается и хранится для проверок.
read-the-policy = Прочитать правила
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Редакция правил { $revision }
