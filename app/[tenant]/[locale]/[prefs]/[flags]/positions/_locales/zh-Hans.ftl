# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = 每个职务由谁担任。您组织的其他服务以这份名单为准。
by-hand = 这份名单由您手动维护。
by-hand-until = 在 Meetings 中举行过选举后，选举产生的职务就只在那里变更。
by-meetings = 选举产生的职务在会议上变更。名单的其余部分由您手动维护。
meetings-link = 前往 Meetings
may-until = 在 { DATETIME($on, dateStyle: "long") } { $person } 开始任职之前，您仍可更改职务。
only-give = 您组织的文件现在把这份名单交给其他人维护。仍需有人担任：{ $positions }。这份名单此前由您维护，所以您可以把它指派给其他会员。您在这里只能更改这一项，而且仅限于对方开始担任之前。
usual = 您组织的文件没有说明有哪些职务，所以这里列出的是常见的职务。
officers = 负责人
board = 理事会
executive = 执行委员会
others = 其他职务
row-give = 指派此职务
row-change = 更改
row-see = 查看

## About one position

vacant = 目前无人担任此职务。
held = { $person }
held-from = { $person }，自 { DATETIME($from, dateStyle: "medium") } 起
held-until = { $person }，至 { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }，自 { DATETIME($from, dateStyle: "medium") } 至 { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }，将从 { DATETIME($from, dateStyle: "medium") } 开始
held-begins-until = { $person }，将从 { DATETIME($from, dateStyle: "medium") } 开始，至 { DATETIME($until, dateStyle: "medium") }
from = 自 { DATETIME($from, dateStyle: "long") } 起
from-until = 自 { DATETIME($from, dateStyle: "long") } 至 { DATETIME($until, dateStyle: "long") }
until = 至 { DATETIME($until, dateStyle: "long") }
begins = 将从 { DATETIME($from, dateStyle: "long") } 开始
begins-until = 将从 { DATETIME($from, dateStyle: "long") } 开始，至 { DATETIME($until, dateStyle: "long") }
from-unknown = 不知道从什么时候开始。
somebody = 在这里没有姓名的人
waiting-count = { $count ->
   *[other] { $count } 人尚未注册
}
elected = 由选举产生
gone = 文件中已不再有此职务
term = { $years ->
   *[other] 每届 { $years } 年
}
seats = { $seats ->
   *[other] { $seats } 个名额
}

## One that is not listed

another = 其他职务
another-note = 用于名单中没有的职务。组织可以设立任何职务，例如工具房管理员。
another-name = 职务名称
another-open = 继续

## Nothing to see

not-yours-title = 职务由其他人登记
not-yours-note = 您自己的职务在您的资料中。谁可以登记职务，由您组织的文件决定。
prove-first = 您需要先验证您的电子邮箱地址，才能查看或更改各职务由谁担任。您是否有此权限，要在验证之后才能确定。
none-such = 没有这个职务。
unknown-title = 我们无法得知您可以更改什么
unknown-note = 此操作所需的服务没有回应。请过一会儿再试。
