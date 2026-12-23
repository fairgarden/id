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
ended = Этот вход больше не действует
ended-lede = Время на вход истекло, или им уже воспользовались. Вернитесь на страницу, с которой вы входили, и начните заново.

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

## A new account's name and gender

profile-title = Добро пожаловать
profile-lede = Как нам к вам обращаться?
your-name = Ваше имя
your-name-note = Его увидят сервисы, с которыми вы решите им поделиться.
your-name-missing = Напишите, как вас зовут.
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
scope-empty = Пока ничего не добавлено.
scope-unverified = Сервис не увидит адрес, пока вы не откроете ссылку, которую мы отправили на { $email }.
scope-required = Передаётся всегда
scope-sensitive = Конфиденциально
scope-source = Из сервиса { $source }
scope-unavailable = Недоступно сервису { $client }
scope-unexplained = Правила организации этого не разрешают.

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
