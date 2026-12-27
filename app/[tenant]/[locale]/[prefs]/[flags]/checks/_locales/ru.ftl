# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = Что просили проверить, начиная с самых старых запросов. Содержание данных видно, когда вы их откроете.
queue-none = Ничего не ожидает.
queue-none-note = Здесь появятся новые запросы.
# Variables:
#   $at (Date) - When they asked.
asked-at = Запрос от { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = изменение заблокированных данных
# In place of the name of somebody who has given none.
nameless = Человек без имени
unknown-title = Сейчас это нельзя проверить.
unknown-note = Не удалось узнать, можете ли вы проверять здесь данные. Попробуйте позже.
not-yours = Здесь это делает кто-то другой.
gone = Здесь нечего проверять. Возможно, запрос отменили.
show-more = Показать ещё (осталось: { $count })

## One detail

request-title = Проверить данные
answer = Что выяснилось?
answer-right = Всё верно
# Of a change that somebody asks for.
answer-accept = Изменение верно
answer-wrong = Неверно, и я знаю, как правильно
answer-none = Проверить не удалось
# Of a preferred name, which only the person themselves chooses.
answer-known = Этого человека знают под этим именем
answer-other = Этому человеку нужно другое имя
how = Как проверили?
how-letter = Дошло письмо, и человек назвал слово из него
how-official-mail = Туда человеку пришло что-то официальное
how-document = Водительские права или другое удостоверение личности
how-document-address = Водительские права или другое удостоверение личности с этим адресом
how-voided-check = Аннулированный чек
how-payment = Имя в платеже, который отправил человек
how-in-use = Здесь так называют этого человека
how-in-person = Человек сказал мне это лично
how-other = Другим способом
how-other-said = Каким способом?
how-other-note = В нескольких словах. Человек прочитает это в своей учётной записи. Без содержания документа и без его номера.
how-other-missing = Напишите, как вы это проверили.
correction-same = Это уже указано. Если всё верно, выберите «{ $answer }».
correction-asked = Об этом и просит человек. Если всё верно, выберите «{ $answer }».
correction-kept = Это уже указано. Чтобы оставить так, выберите «{ $answer }» и напишите причину.
reason = Причина
reason-note = Человек прочитает её в своей учётной записи.
reason-missing = Напишите причину.
lock = Заблокировать
lock-note = Человек больше не сможет изменить это сам. Он просит об изменении, и кто-то его принимает.
save-answer = Сохранить ответ
seen-by = Человек увидит ваше имя, «{ $name }», рядом с тем, что вы сделали.
told = Сохранено. Человеку сообщат об этом по электронной почте.
changed = Это изменилось после того, как вы его открыли, поэтому ничего не сохранено. Показано то, что есть сейчас. Посмотрите и ответьте ещё раз. Введённое вами осталось здесь.
answered-title = На это уже ответили.
answered-note = То, что вы здесь указали, не сохранено.
came-accepted = Изменение принято.
came-refused = Изменение не принято.
came-nothing = Проверить не удалось.
were-told = Человеку сообщили по электронной почте. В своей учётной записи он может прочитать это и узнать, кто это сделал.
# Buttons.
lock-now = Заблокировать
unlock-now = Разблокировать
make-tag = Сделать бейдж
too-many-picked = Уже выбрано: { $count }. Сначала напечатайте эти бейджи, а потом сделайте этот.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = Из этого имени получается «{ $username }», а оно уже занято.
username-none-made = Из этого имени нельзя составить имя пользователя.
answer-username = Есть ли такое, которое этот человек может получить?
answer-given = Можно дать вот это
given-username = Имя пользователя
given-note = Пусть оно будет близким к имени. Только буквы и дефисы, без цифр.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = Получится «{ $username }».
given-missing = Напишите его буквами одного алфавита и дефисами, без цифр.
given-taken = «{ $username }» уже занято. Попробуйте другое.
given-unavailable = Сейчас никому нельзя дать имя пользователя. Попробуйте позже.

## Putting something right with nobody having asked

person-lede = Для тех, кто не пользуется компьютером. Введите полный адрес электронной почты человека.
open-record = Открыть данные
person-none = С этим адресом нет учётной записи, или в ней нет ничего, что вы можете исправить.
put-right = Исправить

locked-lede = Эти данные меняют только по запросу. Разблокируйте их, и человек снова сможет изменить их сам.
locked-none = Ничего не заблокировано.
locked-none-note = Здесь появится то, что вы можете разблокировать, как только это заблокируют.
unlock-title = Разблокировать эти данные?
unlock-note = Человек снова сможет изменить их сам и получит сообщение по электронной почте.
unlocked-already = Это уже разблокировано.
locked-again = Это всё ещё заблокировано: после открытия этой страницы блокировку сняли и поставили снова. Чтобы всё равно её снять, ещё раз выберите «{ $action }».
