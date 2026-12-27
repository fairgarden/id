# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = 大家申请核对的资料，最早的在前。打开后即可看到内容。
queue-none = 没有等待处理的申请。
queue-none-note = 新的申请会列在这里。
# Variables:
#   $at (Date) - When they asked.
asked-at = 申请时间：{ DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = 更改已锁定的资料
# In place of the name of somebody who has given none.
nameless = 未填写名字的人
unknown-title = 现在无法确认。
unknown-note = 我们无法得知您是否可以在这里核对资料。请过一会儿再试。
not-yours = 这里由其他人负责此事。
gone = 这里没有要核对的内容。申请可能已被取消。
show-more = 显示更多（还有 { $count } 项）

## One detail

request-title = 核对一项资料
answer = 核对结果如何？
answer-right = 内容正确
# Of a change that somebody asks for.
answer-accept = 更改正确
answer-wrong = 内容有误，我知道正确的内容
answer-none = 我无法核对
# Of a preferred name, which only the person themselves chooses.
answer-known = 大家用这个名字称呼此人
answer-other = 此人需要换一个名字
how = 您是如何核对的？
how-letter = 对方收到了信，并说出了信中的一个词
how-official-mail = 对方在该地址收到了官方邮件
how-document = 驾驶证或其他身份证明
how-document-address = 写有此地址的驾驶证或其他身份证明
how-voided-check = 作废支票
how-payment = 对方付款上的姓名
how-in-use = 这里的人这样称呼对方
how-in-person = 对方当面告诉我的
how-other = 其他方式
how-other-said = 什么方式？
how-other-note = 请简要说明，对方会在自己的账户中看到。不要写出证件的内容或号码。
how-other-missing = 请填写您是如何核对的。
correction-same = 这就是现有的内容。如果正确，请选择“{ $answer }”。
correction-asked = 这就是对方申请的内容。如果正确，请选择“{ $answer }”。
correction-kept = 这就是现有的内容。如果要保持不变，请选择“{ $answer }”并填写原因。
reason = 原因
reason-note = 对方会在自己的账户中看到。
reason-missing = 请填写原因。
lock = 锁定
lock-note = 对方不能再自行更改，需要提出申请，由他人接受。
save-answer = 保存结果
seen-by = 对方会在您处理的内容旁看到您的名字“{ $name }”。
told = 已保存。系统会通过电子邮件告知对方。
changed = 您打开后，这项内容有了变化，因此没有保存任何内容。现在显示的是最新内容。请看过后重新回答。您输入的内容仍在这里。
answered-title = 这项申请已有答复。
answered-note = 您在这里填写的内容没有保存。
came-accepted = 更改已接受。
came-refused = 更改未被接受。
came-nothing = 无法核对。
were-told = 已通过电子邮件告知对方。对方可以在自己的账户中看到这些内容以及由谁处理。
# Buttons.
lock-now = 锁定
unlock-now = 解锁
make-tag = 制作名牌
too-many-picked = 已选 { $count } 人。请先打印那些名牌，再制作这一张。

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = 此人的名字生成“{ $username }”，但已被使用。
username-none-made = 无法用此人的名字生成用户名。
answer-username = 有此人可以使用的用户名吗？
answer-given = 可以使用这个
given-username = 用户名
given-note = 请与此人的名字相近。只能使用文字和连字符，不能有数字。
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = 将会是“{ $username }”。
given-missing = 请用一种文字和连字符书写，不要有数字。
given-taken = “{ $username }”已被使用。请换一个试试。
given-unavailable = 暂时无法给任何人用户名。请过一会儿再试。

## Putting something right with nobody having asked

person-lede = 适用于不使用电脑的人。请输入其完整的电子邮箱地址。
open-record = 打开记录
person-none = 没有使用该地址的账户，或其中没有您可以更正的内容。
put-right = 更正

locked-lede = 这些资料只能通过申请来更改。解锁后，对方就可以再次自行更改。
locked-none = 没有已锁定的资料。
locked-none-note = 您可以解锁的资料锁定后会列在这里。
unlock-title = 要解锁这项资料吗？
unlock-note = 对方可以再次自行更改，并会收到电子邮件通知。
unlocked-already = 这项资料早已解锁。
locked-again = 这项资料仍处于锁定状态：您打开此页面后，它曾被解锁，随后又被锁定。如果仍要解锁，请再次选择“{ $action }”。
