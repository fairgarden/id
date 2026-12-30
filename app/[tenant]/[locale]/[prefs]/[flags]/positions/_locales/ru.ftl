# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = Кто какую должность занимает. По этому списку сверяются остальные сервисы вашей организации.
by-hand = Вы ведёте этот список вручную.
by-hand-until = Когда в Meetings пройдут выборы, выборные должности будут меняться только там.
by-meetings = Выборные должности меняются на собрании. Остальной список вы ведёте вручную.
meetings-link = Перейти в Meetings
may-until = Вы можете менять должности до { DATETIME($on, dateStyle: "long") }. С этого дня начинает: { $person }.
only-give = Документы вашей организации теперь оставляют этот список кому-то другому. Всё ещё нужен человек: { $positions }. До сих пор список вели вы, поэтому можете назначить на это другого участника. Больше вы здесь ничего изменить не можете, и это только до тех пор, пока этот человек не начнёт.
usual = В документах вашей организации не сказано, какие есть должности, поэтому здесь самые обычные.
officers = Руководство
board = Правление
executive = Исполнительный комитет
others = Другие должности
row-give = Назначить на эту должность
row-change = Изменить
row-see = Посмотреть

## About one position

vacant = Эту должность никто не занимает.
held = { $person }
held-from = { $person }, с { DATETIME($from, dateStyle: "medium") }
held-until = { $person }, до { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }, с { DATETIME($from, dateStyle: "medium") } до { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }, начиная с { DATETIME($from, dateStyle: "medium") }
held-begins-until = { $person }, начиная с { DATETIME($from, dateStyle: "medium") }, до { DATETIME($until, dateStyle: "medium") }
from = С { DATETIME($from, dateStyle: "long") }
from-until = С { DATETIME($from, dateStyle: "long") } до { DATETIME($until, dateStyle: "long") }
until = До { DATETIME($until, dateStyle: "long") }
begins = Начиная с { DATETIME($from, dateStyle: "long") }
begins-until = Начиная с { DATETIME($from, dateStyle: "long") }, до { DATETIME($until, dateStyle: "long") }
from-unknown = Неизвестно, с какого времени.
somebody = Человек, чьё имя здесь неизвестно
waiting-count = { $count ->
    [one] { $count } человек ещё не зарегистрировался
    [few] { $count } человека ещё не зарегистрировались
    [many] { $count } человек ещё не зарегистрировались
   *[other] { $count } человека ещё не зарегистрировались
}
elected = Выборная
gone = Больше нет в ваших документах
term = { $years ->
    [one] На { $years } год
    [few] На { $years } года
    [many] На { $years } лет
   *[other] На { $years } года
}
seats = { $seats ->
    [one] { $seats } место
    [few] { $seats } места
    [many] { $seats } мест
   *[other] { $seats } места
}

## One that is not listed

another = Другая должность
another-note = Для той, которой нет в списке. У организации могут быть любые должности, например хранитель сарая с инструментами.
another-name = Как она называется
another-open = Продолжить

## Nothing to see

not-yours-title = Должности записывает другой человек
not-yours-note = Ваши собственные должности указаны в ваших данных. Кто может записывать должности, решают документы вашей организации.
prove-first = Чтобы увидеть или изменить, кто какую должность занимает, сначала подтвердите адрес электронной почты. Есть ли у вас такое право, станет известно только после этого.
none-such = Такой должности нет.
unknown-title = Не удалось узнать, что вы можете менять
unknown-note = Сервис, который для этого нужен, не ответил. Попробуйте позже.
