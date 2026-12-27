# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = Дата вступления: { $month }
scan-this = Отсканируйте код или откройте

## Whom to make them for

lede = Делайте их для участников, на картах или на бумаге. Код на обороте ведёт на их страницу.
whose = Для кого?
look-for = Часть имени
find = Найти людей
wanting = Без бейджа или с устаревшим
found = { $count ->
    [one] Найден { $count } человек
    [few] Найдено { $count } человека
    [many] Найдено { $count } человек
   *[other] Найдено { $count } человека
}
found-so-far = { $count ->
    [one] Пока найден { $count } человек
    [few] Пока найдено { $count } человека
    [many] Пока найдено { $count } человек
   *[other] Пока найдено { $count } человека
}
found-none-yet = Пока никто не найден, но просмотрены ещё не все.
wanting-none = Сейчас новый бейдж никому не нужен.
found-none = Никто с таким именем не найден.
members-unknown = Здесь никого нет, потому что не удалось узнать, кто состоит в организации. Попробуйте позже.
not-here = Кого-то нет? Бейджи делают полноправным участникам, у которых есть имя пользователя.
comma = { ", " }
unnamed = { $count ->
    [one] { $count } человек, чьё имя не показано
    [few] { $count } человека, чьи имена не показаны
    [many] { $count } человек, чьи имена не показаны
   *[other] { $count } человека, чьи имена не показаны
}
name-checked = Имя проверено
name-unchecked = Имя не проверено
name-locked = Заблокировано
tag-made = Бейдж сделан { DATETIME($made, dateStyle: "medium") }
tag-outdated = Бейдж устарел
color-blue = Синий бейдж
color-green = Зелёный бейдж
color-yellow = Жёлтый бейдж
color-orange = Оранжевый бейдж
color-red = Красный бейдж
color-purple = Фиолетовый бейдж
unchecked-note = Бейдж можно сделать и с именем, которое никто не проверял. Убедитесь, что человека знают под этим именем.
show-more = Показать ещё
picked = Выбрано: { $count }
clear-picks = Убрать всех
at-most = За один раз можно сделать бейджи для { $most } человек.
pick-somebody = Сначала выберите кого-нибудь.

## Where there is nothing to show

unknown-title = Сейчас бейджи сделать нельзя.
unknown-note = Не удалось узнать, можете ли вы делать их здесь. Попробуйте позже.
unknown-members = Не удалось узнать, кто состоит в организации. Попробуйте позже.
unknown-color = Не удалось узнать, какого цвета здесь бейджи. Попробуйте позже.
not-yours = Здесь это делает кто-то другой.
unproven = Вы сможете делать здесь бейджи, когда подтвердите собственный адрес электронной почты.
none-such = Таких бейджей нет.

## What they are printed on

cards-or-paper = Карты или бумага
on-what = На чём их печатать?
on-tray = Карты, в лотке принтера
on-tray-note = PDF, где каждая карта на своём месте в лотке.
on-pictures = Карты, другим способом
on-pictures-note = Изображение каждой стороны для шаблона или своей программы.
on-fold = Бумага, чтобы сложить
on-fold-note = Обе стороны рядом, чтобы вырезать.
on-sheets = Бумага, печать с двух сторон
on-sheets-note = Лицевые стороны на одной странице, обратные на следующей.
tray = Лоток
tray-without-m = { $tray }, без «Disc Tray M»
tray-second = { $tray }, вторая раскладка
tray-own = Наш собственный лоток
tray-unmeasured = Сначала измерьте этот лоток.
set-up-tray = Настроить этот лоток
size = Размер
size-card = Карта, 86 × 54 мм
size-neck = Для ношения на шее, 86 × 120 мм
say-since = Указать, с какого времени человек участник
make-tags = Сделать бейджи
making = Делаем…
no-tag-made = Ни один бейдж не сделан.
not-possible = Этим людям сейчас нельзя сделать бейдж:
changed-since = У этих людей теперь другое имя или другое имя пользователя:
leave-out = Убрать их

## Tags that were made

made-before = Сделаны раньше
made-on = Сделаны { DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = Кто сделал: { $name }, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = Рисуем…
not-drawn = Не удалось создать файл.
step-open = Скачайте PDF и откройте его в программе для PDF. Не печатайте его из браузера: он может изменить размер.
setting-paper = Размер бумаги
setting-feed = Источник бумаги
setting-kind = Тип бумаги
setting-under = { $kind }, в меню «{ $menu }»
setting-scale = Масштаб
setting-pages = Страницы
one-by-one = По одной
setting-borderless = Без полей
off = Выключено
canon-hint = Такой бумаги нет в списке? Причиной может быть Wi-Fi принтера. Подключите его кабелем.
step-output-tray = Задвиньте выходной лоток принтера.
step-door-closed = Не открывайте дверцу для лотка.
step-open-slot = Откройте щель для лотка.
step-wait = Подождите, пока печатающая головка остановится.
step-wait-long = Подождите, пока печатающая головка совсем остановится. Это может занять полминуты, а лоток, вставленный во время её движения, может её сломать.
step-insert = Вставьте лоток до упора, не применяя силы.
step-insert-straight = Вставьте лоток ровно, чтобы стрелки с обеих сторон совпали.
step-when-asked = Когда принтер попросит лоток, вставьте его.
step-when-screen-asks = Когда на экране принтера появится просьба вставить лоток, вставьте его до упора, не применяя силы. Затем выберите там «OK».
step-yellow-light = Когда замигает жёлтый огонёк, нажмите большую кнопку под кнопкой питания.

## Printing from a page

open-print-page = Открыть для печати
print-now = Печать
print-by-menu = Чтобы напечатать эту страницу, выберите «Печать» в меню браузера.
print-tray = PDF точнее: браузер может изменить размер или выбрать другую бумагу. Если печатаете эту страницу, выберите 100 %, без полей и бумагу { $width } на { $height }.
print-signed-out = Сначала войдите здесь, затем откройте эту страницу снова.
print-without = Без JavaScript есть страница для печати.
