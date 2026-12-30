continue = Продолжить
checking = Проверяем…
sign-in-failed = Не удалось войти.
status-warning = Внимание

## While it loads, and once it is over

signing-in = Выполняем вход…
signed-in = Вы вошли
cancelled = Вход отменён
returning = Возвращаем вас в сервис { $client }…
link-failed = Ссылка не сработала.
other-browser = Продолжите в другом браузере
other-browser-lede = Вы начали вход в другом браузере. Откройте ссылку из письма в том браузере или введите в нём код из письма.

## Which language to go on in

prefer-language = Я предпочитаю общаться на русском языке

## Who is signing in

login-title = Войдите в сервис { $client }
login-lede = Введите адрес электронной почты, чтобы войти с аккаунтом { $issuer }. Вы здесь впервые? Мы создадим вам аккаунт.
login-note = Сервис { $client } спросит разрешения, прежде чем увидит какие-либо данные о вас.
use-passkey = Войти с ключом доступа
email-address = Адрес электронной почты
    .placeholder = name@example.com
email-missing = Введите адрес электронной почты.

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = Используйте ключ доступа
passkey-wanted-lede = Для аккаунта { $email } есть ключ доступа. Он может быть на этом устройстве или на вашем телефоне.
email-code = Прислать код на электронную почту
sending = Отправляем…

## The code from the email

code-title = Проверьте электронную почту
code-lede = Мы отправили код на { $email }. Введите его здесь или откройте ссылку из письма в этом браузере.
code = Код
code-note = Шесть цифр. Код действует 15 минут.
code-malformed = Введите шесть цифр из письма.
code-resent = Отправлено. Введите код из нового письма: старый больше не действует.
send-again = Отправить ещё раз
send-again-in = Отправить ещё раз через { $seconds } с
use-different-email = Указать другой адрес
code-missing-note = Письмо не пришло? Проверьте папку «Спам» или отправьте код ещё раз.
mock-mailbox-title = Локальная разработка.
mock-mailbox-note = Письма отсюда не отправляются.
mock-mailbox-link = Прочитать письмо в тестовом ящике

## Somebody is signed in to it, who may not be who is asking

whose-title = Кто входит?
whose-lede-typed = Вы ввели { $typed }, но этот вход — для { $email }.
whose-lede = Этот вход — для { $email }.
whose-note = Если это не ваш адрес или в нём есть ошибка, начните заново.
go-on-as = Продолжить как { $email }
start-again = Начать заново

## A new account's name and gender

profile-title = Добро пожаловать
profile-lede = Добавьте несколько данных, чтобы настроить аккаунт.
profile-note = Эти данные можно изменить в вашем аккаунте. Мы передаём их только с вашего согласия.

## A passkey, offered to a new account, and after signing in by email

passkey-title = В следующий раз входите быстрее
passkey-lede = Добавьте ключ доступа, чтобы входить по отпечатку пальца, по лицу или с помощью блокировки экрана и не ждать письма.
not-now = Не сейчас
passkey-own-device = Добавляйте его только на своём устройстве, а не на общем или чужом.
passkey-removed-title = Добавьте новый ключ доступа
passkey-removed-lede = Теперь ваш адрес электронной почты подтверждён, поэтому мы удалили ключи доступа, добавленные раньше. Добавьте новый, чтобы входить и не ждать письма.

## What the service may see

consent-title = Поделиться данными с сервисом { $client }?
consent-lede = Выберите, что сможет видеть сервис { $client }. Позже это можно изменить в вашем аккаунте.
consent-failed = Не удалось сохранить ваш выбор.
allow = Разрешить
consent-policy = Чем можно поделиться с сервисом { $client }, определяют правила.
read-the-policy = Прочитать правила
signed-in-as = Вы вошли как { $email }.
scope-name-stays = Даже если вы перестанете этим делиться, ваше имя останется рядом с тем, что вы там сделали.
scope-empty = Пока ничего не добавлено.
member = Членство действует
member-since = Членство с { DATETIME($day, dateStyle: "long") }
member-advisor = Консультант, без членства
member-advisor-since = Консультант с { DATETIME($day, dateStyle: "long") }, без членства
member-probationary = Членство на испытательном сроке
member-lapsed = Членство истекло
member-suspended = Членство приостановлено
member-organizer = Настройка организации
member-joined = Дата вступления: { DATETIME($day, dateStyle: "long") }
member-holds = Должности и комитеты:
member-comma = ,{ " " }
member-holds-none = Нет должностей и комитетов
member-as-officer = До конца настройки — как руководство
gender-is = Пол:
language-is = Язык:
pronouns-are = Местоимения на английском:
not-shared = Не передаётся:
not-shared-unsaid = Часть этих данных не передаётся, и сервис { $source } не указывает причину.
supplied-none = нет
supplied-more = И ещё { $count }
supplied-all = Показать всё из сервиса { $source }
supplied-less = Показать меньше из сервиса { $source }
supplied-cut = Есть и другие данные, но они не помещаются на этой странице.
supplied-unanswered = Сервис { $source } не ответил, поэтому на этой странице нельзя показать, что в нём есть о вас. Если вы разрешите, эти данные всё равно будут переданы.
ask-again = Спросить сервис { $source } ещё раз
still-unanswered = Сервис { $source } всё ещё не отвечает. Попробуйте позже.
scope-unverified = Сервис не увидит адрес, пока вы не откроете ссылку, которую мы отправили на { $email }.
scope-required = Передаётся всегда
scope-verified = Проверено
scope-sensitive = Конфиденциально
scope-source = Из сервиса { $source }
scope-unavailable = Недоступно сервису { $client }
scope-unexplained = Правила организации этого не разрешают.
legal-name-shown = Это ваши имя и фамилия по документам. Вместо них можно указать предпочитаемое имя.
legal-name-locked = Это ваши имя и фамилия по документам, и они заблокированы. Чтобы пользоваться другим именем, запросите изменение в своём аккаунте.
preferred-name-everywhere = Оно сохранится в вашем аккаунте. Каждый сервис, с которым вы делитесь профилем, увидит его вскоре после этого или когда вы в следующий раз туда войдёте.
preferred-name-missing = Напишите имя, которое вы предпочитаете.
use-name = Использовать это имя
legal-name-kept = Ваши имя и фамилия по документам не передаются.
legal-name-choice = Ваши имя и фамилия по документам передаются, только если вы их выберете.
legal-name-needed = Сервису { $client } нужны ваши имя и фамилия по документам, и он их получит. Другие люди видят предпочитаемое имя, когда оно у вас есть.
legal-name-allowed = Вы уже разрешили сервису { $client } получать ваши имя и фамилию по документам.

## Asked by itself: what the service may show the other people who use it

show-title = Что видят другие в сервисе { $client }
show-lede = Другие люди, которые пользуются сервисом { $client }, увидят то, что вы выберете. Позже это можно изменить через сервис { $client }.
save-choices = Сохранить выбор
phone-number-kept = Он сохранится в вашем аккаунте.
add-number = Добавить этот номер
phone-number-wrong = Напишите номер телефона с кодом страны, например +1 555 010 0000.

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = Введите адрес электронной почты, чтобы войти с аккаунтом { $issuer }.
setup-key = Ключ настройки
setup-key-note = Здесь пока ни у кого нет аккаунта. Тот, кто создаст первый, настраивает этот сайт с помощью ключа, который для этого получил.
setup-key-again = Только если этот сайт открыли вы и больше не можете войти в свой аккаунт: введите ключ и адрес, почту с которого можете прочитать.
setup-key-missing = Введите ключ настройки.
setup-key-wrong = Это не ключ этого сайта.
setup-none-title = Этот сайт ещё не готов
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = Никто не может завести здесь аккаунт, пока тот, кто запустил этот сайт, не задаст ему ключ настройки ({ $variable }).
setup-opening = Этот сайт ещё настраивается. Новые аккаунты можно будет создавать, когда будут приглашены его участники.
setup-refused = Аккаунта с таким адресом нет, а новые можно будет создавать, когда этот сайт будет настроен.
