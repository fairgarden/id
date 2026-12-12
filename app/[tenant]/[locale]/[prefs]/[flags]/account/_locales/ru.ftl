your-account = Ваш аккаунт

## Until they prove their email address

status-warning = Внимание
verify-title = Подтвердите адрес электронной почты.
verify-note = Откройте ссылку, которую мы отправили на { $email }. До этого сервисы не увидят ваш адрес, а некоторые могут попросить сначала подтвердить его.
verify-again = Отправить ссылку ещё раз
verify-sent = Отправлено на { $email }.
verify-failed = Не удалось отправить.
verify-change = Указать другой адрес
email-address = Адрес электронной почты
send-link = Прислать мне ссылку

## While they have no passkey

passkey-missing-title = Добавьте ключ доступа.
passkey-missing-note = Входите по отпечатку пальца, по лицу или с помощью блокировки экрана и не ждите письма каждый раз.

## Their details

your-details = Ваши данные
name = Имя
language-note = На этом языке мы вам пишем. На нём же к вам могут обращаться сервисы, с которыми вы делитесь профилем.
phone-number = Номер телефона
phone-number-note = С кодом страны, например +1 555 010 0000.
mailing-address = Почтовый адрес
residential-address = Адрес проживания
same-as-mailing = Совпадает с почтовым адресом
street-address = Улица, дом, квартира
locality = Город или посёлок
region = Штат или регион
postal-code = Почтовый индекс
country = Страна
save-details = Сохранить данные
check-this = Проверьте это поле.
saved = Сохранено.

## Passkeys

passkeys = Ключи доступа
passkey-name = Название ключа доступа
save-name = Сохранить название
rename = Переименовать
remove = Удалить
passkey-unused = Добавлен { DATETIME($added, dateStyle: "medium") }, ещё не использовался
passkey-used = Добавлен { DATETIME($added, dateStyle: "medium") }, последний раз использован { DATETIME($used, dateStyle: "medium") }
passkey-synced = Синхронизирован
passkey-this-device = Только на этом устройстве
passkeys-none = Ключей доступа пока нет. Без них вы входите с кодом, который мы присылаем на электронную почту.
passkeys-unsupported = В этом браузере нельзя создать ключ доступа.

## Connected services

connected-services = Подключённые сервисы
services-none = Вы пока не входили ни в один сервис.
services-declined = { $count ->
    [one] Вы не поделились частью того, что запросил сервис: { $count } пункт.
    [few] Вы не поделились частью того, что запросил сервис: { $count } пункта.
    [many] Вы не поделились частью того, что запросил сервис: { $count } пунктов.
   *[other] Вы не поделились частью того, что запросил сервис: { $count } пункта.
}
remove-access = Закрыть доступ
services-note = Хотите поделиться тем, в чём раньше отказали? Закройте сервису доступ и войдите в него снова или поделитесь, когда сервис спросит ещё раз.

## What policy decided

decisions = Решения по правилам
decisions-none = Сервисы пока ничего не запрашивали. Что может получить каждый из них, определяют правила.
decisions-note = Каждое решение записывается и хранится для проверок.
read-the-policy = Прочитать правила
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = Редакция правил { $revision }

## Appearance

appearance = Внешний вид
theme = Тема
theme-system = Как на устройстве
theme-light = Светлая
theme-dark = Тёмная
