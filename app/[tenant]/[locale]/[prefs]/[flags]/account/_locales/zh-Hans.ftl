## Their details

shown-preferred = 其他人会看到“{ $name }”，而不是您的法定姓名。
shown-legal = 其他人会看到您的法定姓名。
shown-when = 每项服务会在您保存后不久，或在您下次登录该服务时看到更改。
language-note = 我们会用这种语言给您写信。您选择分享个人资料的服务，也可以用这种语言与您沟通。
mailing-address = 邮寄地址
residential-address = 居住地址
same-as-mailing = 与我的邮寄地址相同
save-details = 保存个人信息
check-this = 请检查此项。
saved = 已保存。
locked-meanwhile = 这里负责核对资料的人锁定了您更改的资料，因此没有保存任何内容。请选择旁边的“{ $action }”：您输入的内容就在那里。然后再保存其余内容。
changed-meanwhile = 此页面打开后，您的账户有了变化，因此没有保存任何内容。现在显示的是最新内容和您输入的内容。请看过后重新保存。

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = 还没有可验证的内容
standing-waiting = 等待核对
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = 已锁定。您的更改正在等待。
standing-tag = 已锁定。它在您的名牌上。
standing-legal = 已锁定。您使用的是法定姓名。
standing-unsaved = 保存后将不再是已验证。
# Buttons.
ask-check = 申请验证
ask-change = 申请更改
see-change = 查看您的更改
cancel-request = 取消申请
see-why = 查看原因
send-request = 发送申请
# Before they ask: who will see what.
ask-note = { $which ->
    [none] 这里负责核对资料的人会看到这一项已保存的内容。
    [legal] 这里负责核对资料的人会看到这一项已保存的内容，以及您的法定姓名“{ $name }”，因为您没有首选名字。
   *[preferred] 这里负责核对资料的人会看到这一项已保存的内容，以及您使用的名字“{ $name }”。
}他们看不到您的其他资料。{ $how ->
    [letter] 他们可能会给您寄信。
   *[show] 他们可能会请您出示某样东西。
}
ask-note-preferred = 这里负责核对资料的人会看到这个名字，并说明大家是否用它称呼您。
change-note = 这项资料已锁定，以保持核对时的样子。在这里负责核对资料的人接受您的更改之前，各服务收到的仍是现在的内容。您仍可随时停止分享。
change-note-tag = 您名牌上的名字已锁定，让名牌保持正确。在这里负责核对资料的人接受您的更改之前，各服务收到的仍是这个名字。您仍可随时停止分享。
change-seen = { $which ->
    [none] 这里负责核对资料的人会看到现在的内容和您申请的内容。
    [legal] 这里负责核对资料的人会看到现在的内容、您申请的内容，以及您的法定姓名“{ $name }”，因为您没有首选名字。
   *[preferred] 这里负责核对资料的人会看到现在的内容、您申请的内容，以及您使用的名字“{ $name }”。
}
change-empty = 如需申请移除，请留空。
request-sent = 申请已发送。
request-canceled = 申请已取消。
ask-stale = 页面打开后，这项内容有了变化。现在显示的是最新内容和您输入的内容。请看过后重新发送。
ask-unlocked = 这项资料现已解锁，您可以自行更改。请关闭此窗口：您输入的内容已在页面上，保存即可。

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = 各服务可以把它用在您的页面网址和名牌上。它由您使用的名字生成，并随之改变。
username-unproven = 在本页顶部验证您的电子邮箱地址后，您就可以拥有用户名。
username-legal = 这样一来，任何有您页面网址或看到您名牌的人都会看到您的法定姓名。
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = 已经有人使用这个名字，请选择如何区分您的名字。
username-too-many = 您已经用过很多用户名。请改回以前用过的名字，或向这里负责核对资料的人申请一个。
username-not-made = 无法用这个名字生成用户名。请使用其他名字，或向这里负责核对资料的人申请一个。
username-unavailable = 暂时无法得知您的用户名。请稍后再打开此页面。
username-too-many-tries = 您试了很多已经有人使用的名字。{ DATETIME($at, timeStyle: "short") } 之后可以再试。
username-asked = 这里负责核对资料的人会为您找一个用户名。
tag-made = 您的名牌制作于{ DATETIME($made, dateStyle: "long") }。
# In place of a username.
username-none = 暂时没有
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = 已被使用
username-not-used = 未使用
username-once-saved = 保存后生效，前提是没有人使用
username-once-verified = 验证后生效，前提是没有人使用
username-waiting = 等待答复
# Buttons.
use-it = 使用它
use-another-name = 使用其他名字
get-username = 获取用户名
use-legal-name = 使用我的法定姓名
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = 已经有人使用这个名字，所以您暂时还没有用户名。请查看本页的“用户名”。
username-legal-now = 用这个名字，您的用户名会显示您的法定姓名，所以您暂时还没有用户名。请查看本页的“用户名”。
username-none-now = 用这个名字，您没有用户名。请查看本页的“用户名”。
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = 您的用户名是“{ $username }”。
username-changed = 页面打开后，这项内容有了变化。
# In the window that those buttons open.
username-would-be = 您的用户名将是“{ $username }”。
username-taken-by = 已经有人使用“{ $username }”，请选择如何区分您的名字。
shows-legal = 这会显示您的法定姓名。
shows-legal-note = 任何有您页面网址或看到您名牌的人都能看到它。您与之分享个人资料的服务会收到它，而且无法收回。
# A question, and the ways there are.
ways = 如何区分您的名字？
way-initial = 中间名的首字母
way-initial-note = 放在名字和姓氏之间。
way-last = 姓氏的更多字母
way-last-note = 多少由您决定。
way-other = 大家称呼您的另一个名字
way-other-note = 如果大家都这样叫您，昵称也可以。
way-ask = 请这里负责核对资料的人帮忙
way-ask-note = 他们会看到您使用的名字，并找一个相近的用户名。结果会通过电子邮件告诉您。
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = 大家会看到“{ $name }”，您的用户名是“{ $username }”。
username-locked = 您的首选名字已锁定，请联系这里负责核对资料的人。
middle-initial = 中间名首字母
last-name = 姓氏，或其中一部分
save-preferred-name = 保存名字
changes-preferred = 这会更改其他人看到的首选名字。
# What is wrong with what they typed there.
initial-missing = 请输入一个字母。
last-name-missing = 请输入姓氏的一部分。
other-name-missing = 请输入大家称呼您的名字。
username-none-of = 无法用它生成用户名。每个词请只用一种文字书写。
# Variables: as above.
username-same = 结果仍是“{ $username }”。请再加一两个字母。
username-taken-too = “{ $username }”也已有人使用。请换一个试试。

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = 您的职务
positions-note = 知道您是会员的服务也知道这些职务。
position-from = 自 { DATETIME($from, dateStyle: "long") } 起。
position-from-until = 自 { DATETIME($from, dateStyle: "long") } 至 { DATETIME($until, dateStyle: "long") }。
position-until = 至 { DATETIME($until, dateStyle: "long") }。
position-begins = 将从 { DATETIME($from, dateStyle: "long") } 开始。
position-begins-until = 将从 { DATETIME($from, dateStyle: "long") } 开始，至 { DATETIME($until, dateStyle: "long") }。
position-meeting = 决定于：{ $meeting }，{ DATETIME($on, dateStyle: "long") }。
position-minutes = 阅读会议记录
position-by-meetings = 在会议上变更。
position-by-hand = 由登记您组织职务的人变更。

## What others did to their details

done-lede = 这里负责核对资料的人对您的资料做了什么。只有您能看到这份列表。
done-none = 还没有人处理过您的资料。
done-none-note = 如需验证某项资料，请在该项旁边申请。
done-refused = 您申请的更改未被接受。
# Of a username they asked for and were not given.
done-no-username = 没有给出用户名。

## Passkeys

passkey-name = 通行密钥名称
save-name = 保存名称
rename = 重新命名
remove = 移除
passkey-unused = { DATETIME($added, dateStyle: "medium") }添加，尚未使用
passkey-used = { DATETIME($added, dateStyle: "medium") }添加，上次使用：{ DATETIME($used, dateStyle: "medium") }
passkey-synced = 已同步
passkey-this-device = 仅限此设备
passkeys-none = 您还没有通行密钥。
passkeys-none-note = 没有通行密钥时，您要用发送到电子邮箱的验证码登录。
passkeys-unsupported = 此浏览器不能创建通行密钥。
passkey-already = 此设备已有您账户的通行密钥。
passkeys-preview = 这是网站的预览版。在此添加的通行密钥只能在此使用。
passkeys-elsewhere = 在其他网站添加
passkeys-elsewhere-note = 这些通行密钥只能在添加它们的网站使用，不能在此使用。请移除您不认识的通行密钥。
remove-passkey-title = 要移除“{ $name }”吗？
remove-passkey-note = 移除后，您将无法再用它登录。它可能仍会显示在您的设备上，请在设备上一并删除。
remove-passkey = 移除通行密钥
removing = 正在移除…
keep-passkey = 保留通行密钥

## Signing out everywhere, under the passkeys

sign-out-everywhere = 在所有地方退出登录
sign-out-everywhere-note = 您将在所有设备上退出此账户。系统会通知每项服务让您退出登录。您与各项服务分享的内容保持不变。
sign-out-everywhere-title = 要在所有地方退出登录吗？
sign-out-everywhere-after = 之后，您需要在每台设备和每项服务上重新登录。
sign-out-everywhere-stay = 在此设备上保持登录此账户
signing-out = 正在退出登录…
signed-out-elsewhere = 您已在其他所有地方退出登录。系统会通知每项服务让您退出登录。

## Connected services

services-declined = { $count ->
   *[other] 该服务请求的信息中，有 { $count } 项您拒绝分享。
}
remove-access = 取消授权
remove-access-title = 要取消对{ $client }的授权吗？
remove-access-note = 该服务将不再从您的账户获得任何信息。您下次登录该服务时，它需要重新征得您的同意。
remove-access-note-name = 该服务将不再从您的账户获得任何信息。您下次登录该服务时，它需要重新征得您的同意。您在该服务中所做的事情仍会显示您的姓名。
keep-access = 保留授权
services-note = 如果您想分享之前拒绝分享的信息，请取消对该服务的授权，然后重新登录该服务；也可以等该服务再次询问时分享。服务向其他人显示哪些信息，请在该服务中选择。
written-to = 发送给您的内容
written-note = 服务可以请人向您发送内容。该服务不会得知您的地址，只有负责递送的服务才会得知。
written-email = 通过电子邮件，最近一次：{ DATETIME($at, dateStyle: "long") }
written-mail = 寄到您的邮寄地址，最近一次：{ DATETIME($at, dateStyle: "long") }
written-in-person = 送到您的居住地址，最近一次：{ DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = 还没有服务提出过请求。
decisions-none-note = 每项服务可以获得哪些信息，由政策决定。
decisions-note = 关于是否允许的每项决定都会记录并保存下来，以备审查。
read-the-policy = 查看政策
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = 政策版本 { $revision }
