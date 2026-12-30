# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = 您

## The page of one position

trail = 此页面的位置
trail-more = 更多层级
holders = 由谁担任
elected-elsewhere = 这是选举产生的职务，因此在会议上变更，而不是在这里。
gone = 您组织的文件中已不再有此职务。
gone-end = 如果仍有人担任，您可以在这里结束。
not-yours = 由谁担任此职务，由其他人登记。
at-meeting = { $meeting }，{ DATETIME($on, dateStyle: "long") }。
minutes = 阅读会议记录
decided-since = 另有人当选此职务：{ $meeting }，{ DATETIME($on, dateStyle: "long") }。
end = 结束…
waits = 用此邮箱地址注册后，对方就会担任此职务。
stop-waiting = 收回…

## Giving it to somebody

give = 指派此职务
give-more = 指派给其他人
seats-taken = { $seats ->
   *[other] 共 { $seats } 个名额，都已有人担任。您指派的人会接替其中一位现任者。
}
member = 会员
member-note = 对方常用名字的一部分，或用户名。
find = 查找会员
find-again = 查找其他人
found = { $count ->
   *[other] 找到 { $count } 人
}
found-more = 还有更多。请输入更完整的名字来查找。
found-none = 没有找到叫这个名字的人。只有资格良好的会员才能担任职务。
choose = 选择
give-to = { $position }：{ $person }
place = 现任者
in-place = 接替 { $person }，其任期已结束
in-place-to-come = 接替 { $person }，其任期尚未开始
as-well = 与 { $person } 一同担任
as-well-all = 与所有现任者一同担任
first-day = 第一天
first-day-note = 如果是今天，请留空。
first-day-note-place = 如果是接替某人，在此之前仍由那个人担任。
term-ends = 任期结束日
term-ends-note = 如果没有确定的日期，请留空。过了这一天仍会继续担任，直到在这里结束。
term-said = { $years ->
   *[other] 您的文件写明为 { $years } 年。
}
give-now = 指派职务

## The question before something ends

end-trail = 结束
end-title = { $person } 不再担任此职务了吗？{ $position }
end-lede = 今天结束。担任过此职务以及到何时为止，都会留在记录中。
end-own = 这是您自己的职务。结束之后，您可能无法再登记由谁担任哪个职务。
end-how = 是怎么结束的？
end-term-over = 任期已满
end-resigned = 本人辞职
end-removed = 被免职
keep = 不结束，返回
stop-title = 要从 { $email } 收回此职务吗？{ $position }
stop-lede = 用此邮箱地址注册的人将不会担任此职务。
stop-now = 收回
stop-keep = 不收回，返回
withdraw-title = 要从 { $person } 收回此职务吗？{ $position }
withdraw-lede = 此人原定从 { DATETIME($from, dateStyle: "long") } 起担任，今后不会担任。曾经指派过此职务，会留在记录中。

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = 历史记录
history-none = 还没有任何记录。
was-elected = { $person } 当选
was-filled = 会议指派 { $person } 担任
was-given = { $person } 获得指派
was-founding = 开始记录时由 { $person } 担任
was-over = { $person } 的任期结束
was-resigned = { $person } 辞职
was-removed = { $person } 被免职
was-never = { $person } 从未开始任职
taken-back = 此事并未发生：会议记录已更正。
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = 在开始记录之前
written-by = 由 { $name } 登记，{ DATETIME($at, dateStyle: "medium") }
written = 登记于 { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = 职务已指派。
told-given-later = 已登记。此人从第一天起担任此职务。
told-handed = 职务已交接，两个任期都已记录。
told-handed-later = 已登记。职务将在那个第一天交接，在此之前没有任何变化。
told-ended = 已结束，并已记录。
told-withdrawn = 已收回。此人不会开始任职。
told-stopped = 已收回。用该邮箱地址注册的人不会再得到此职务。
nothing-changed = 没有任何更改。
why-changed = 您打开此页面期间，其他人做了更改。现在的情况如下。
why-elected = 这是选举产生的职务，因此在会议上变更。
why-holds = 对方已经担任此职务。如果是新的任期，请用它来接替现在的任期。
why-seats = 那一天所有名额都已有人担任。
why-not-member = 只有资格良好的会员才能担任职务，而对方目前不是。
why-not-themselves = 您不能把此职务指派给自己：担任此职务的人从那时起维护这份名单。请选择其他会员。
why-over = 此职务早已结束。
why-last = 这样一来，就没有人能登记由谁担任哪个职务了。请先把有此权限的职务指派给其他人。
why-until = 任期结束日早于第一天。
why-before = 第一天早于在此之前担任者的第一天。
why-too-long = 职务名称太长。最多可有 { $most } 个字。
why-another = 已有另一个职务叫这个名称。
why-several = 有多个职务叫这个名称。请在职务列表中选择。
all-positions = 所有职务
why-missing = 有内容留空，或不是日期。请重试。
why-refused = 此事由其他人登记。
why-documents = 保管您组织文件的服务尚未将文件发送过来。请过一会儿再试。
why-signed-out = 您当时已退出登录。请登录后重试。
