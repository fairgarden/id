site-description = 登录 { $name }，并选择每项服务可以看到哪些信息。

## Said on more than one page

status-error = 错误
status-information = 提示
load-failed = 无法加载。
no-scripts-title = 此页面需要 JavaScript
no-scripts-note = 此浏览器已关闭 JavaScript。请在浏览器设置中将其开启，然后重新加载此页面。
save-failed = 无法保存。
saving = 正在保存……
sending = 正在发送……
loading = 正在加载……
optional = （选填）
cancel = 取消
go-to-account = 前往您的账户
something-went-wrong = 出了点问题
error-unreachable = 无法连接到服务器。请检查您的网络连接，然后重试。
error-unanswered = 没有收到答复，因此不知道是否已送达。请检查您的网络连接，然后重试。
error-unknown = 出了点问题。请重试。
try-again = 重试

## The bar over every page, and the sidebar beside an account's

skip-to-content = 跳转到主要内容
menu = 菜单
close = 关闭
account = 账户
site-home = { $name } 首页

theme = 主题
theme-system = 自动
theme-light = 浅色
theme-dark = 深色

notifications = 通知
status-success = 完成

your-account = 您的账户
home = 首页
your-services = 您的服务
your-details = 您的个人信息
passkeys = 通行密钥
privacy = 隐私
what-you-share = 您分享的信息
decisions = 根据政策作出的决定
policy = 隐私政策

## The first page: the services someone has signed in to

your-services-lede = 您使用此账户登录过的所有服务。
services-none = 您还没有登录过任何服务。
services-none-note = 当某项服务带您来这里登录后，它就会显示在此页面上。

## Until they prove their email address

status-warning = 注意
verify-title = 请验证您的电子邮箱地址。
verify-note = 请打开我们发送到 { $email } 的链接。在您完成验证之前，各项服务不会得知您的电子邮箱地址，有些服务可能会要求您先完成验证。
verify-again = 重新发送链接
verify-sent = 已发送到 { $email }。
verify-failed = 无法发送。
verify-change = 使用其他地址
email-address = 电子邮箱地址
send-link = 给我发送链接

## While they have no passkey

passkey-missing-title = 请添加通行密钥。
passkey-missing-note = 您可以用指纹、面容或屏幕锁登录，不必每次都等待邮件。

## When the API refuses, in a language it does not speak

error-too-many = 尝试次数过多。请稍等一会儿再试。
error-expired = 已过期，或已经使用过。请重新开始。
error-invalid = 填写的内容有误。请检查后重试。
error-refused = 操作没有成功。请重试，或换一种方式。
error-conflict = 此页面打开后，有些内容发生了变化。请刷新页面，然后重试。
error-signed-out = 您已退出登录。请在另一个标签页中重新登录，然后回到这里重试。
sign-in-elsewhere = 打开另一个标签页登录

## Someone’s two names, asked as they set up and kept in their account

legal-name = 法定姓名
legal-name-note = 您在正式证件上的姓名。涉及钱款的服务可能需要它。添加首选名字后，除非您选择分享，否则法定姓名不会公开。
legal-name-missing = 请输入您的法定姓名。
preferred-name = 首选名字
preferred-name-note = 大家平时称呼您的名字，会代替您的法定姓名显示。如果大家都这样叫您，昵称也可以。请至少完整写出一个名字。建议只写名字、不写姓，例如“美玲”；或者用姓加称呼，例如“陈先生”。
name-too-long = 请使用 200 个以内的字符。
preferred-name-initials = 请至少完整写出一个名字，例如“美玲”。
preferred-name-dotted = 大家用这几个字母称呼您吗？如果是，请不要加点，例如“TJ”。如果不是，请至少完整写出一个名字，例如“美玲”。
preferred-name-letters = 请用文字书写名字，不要使用表情符号、特殊符号、@、_ 或 /。
preferred-name-legal = 这是您的法定姓名。请输入其他名字，或留空。
preferred-name-ask = 大家叫您“{ $name }”吗？
preferred-name-ask-note = 如果是，请再次选择“{ $action }”。如果不是，请输入大家使用的名字，并至少完整写出一个名字。

## Their phone number, in their account and where they choose to show it

phone-number = 电话号码
phone-number-note = 请加上国家代码，例如 +1 555 010 0000。

## How to address someone, asked as they set up and kept in their account

language = 语言
gender = 性别
gender-male = 男
gender-female = 女
gender-other = 其他
gender-unshared = 我不想透露
gender-missing = 请选择一项。
gender-why = 为什么要询问您的性别
gender-why-note = 许多语言会根据一个人的性别使用不同的词语。知道您的性别后，我们和您选择分享个人资料的服务，就能在这些语言中正确地称呼您。
pronouns = 您的英文代词
pronouns-note = 用于在英文中提到您，例如“They already did the chores”。请选择一组，或输入您自己的代词。
pronouns-invalid = 请写出四种形式，中间用“ / ”隔开，例如 they / them / their / themself。
pronouns-show = 显示建议
pronouns-clear = 清除
pronouns-none = 我们的列表里没有，您可以使用自己的代词。

## What a service may ask for

scope-openid = 您的账户编号
    .description = 让该服务在您再次使用时认出您。
scope-email = 电子邮箱地址
    .description = 您的电子邮箱地址，验证后才会分享。
scope-email-shown = 其他人可以看到的电子邮箱地址
    .description = 使用 { $client } 的其他人会看到。
scope-profile = 个人资料
    .description = 您的姓名，以及如何称呼您：您的语言、性别和代词。
    .with-username = 您的姓名、用户名，以及如何称呼您：您的语言、性别和代词。
scope-legal-name = 法定姓名
    .description = 您正式证件上的姓名。
scope-phone = 电话号码
    .description = 您的电话号码。
scope-phone-shown = 其他人可以看到的电话号码
    .description = 使用 { $client } 的其他人会看到。
scope-address = 邮寄地址
    .description = 您接收信件和包裹的地址。
scope-residential-address = 居住地址
    .description = 您居住的地方。
scope-membership = 会员身份和职务
    .description = 由 { $source } 保管的会员身份，以及您担任的职务。
scope-supplied = { $source } 保管的有关您的信息。
scope-offline-access = 保持连接
    .description = 您没有使用该服务时，它仍然可以查看您的信息，直到您取消授权。

## Details that somebody checked, and the pages for checking them

verified = 已验证
not-verified = 未验证
# Of a username that somebody asked for, as somebody else has the one of their name.
username-given = 已给出用户名。
# A button beside their email address, which opens what is left to do.
verify-address = 验证地址
# What a detail reads, beside what it would: “Now”, “Change to”.
reads-now = 现在
reads-then = 改为
reads-nothing = 暂无
# In place of what a detail would read, where they ask for it to be gone.
taken-away = 无：将被移除。
# A group in the sidebar, for people who check other people's details, and its
# two pages: what waits for them, and putting something right with nobody
# having asked. Name no office or committee: an organization has its own.
checking-details = 核对资料
checks = 待核对的资料
checks-person = 更正他人的资料
checks-locked = 已锁定的资料
name-tags = 名牌
organization = 组织
positions = 职务
checks-waiting = { $count ->
   *[other] { $count } 项等待中
}
# A page of somebody's own account: what those people did to their details.
checks-done = 对您资料的核对
checks-unproven = 验证您自己的电子邮箱地址后，您就可以在这里核对他人的资料。

# Variables:
#   $since (Date) - When it was locked.
locked-since = 自 { DATETIME($since, dateStyle: "medium") } 起锁定
done-by = { $name }，{ DATETIME($at, dateStyle: "medium", timeStyle: "short") }
done-by-gone = 已不在这里拥有账户的人，{ DATETIME($at, dateStyle: "medium", timeStyle: "short") }

## The parts of an address

street-address = 街道地址
locality = 城市或城镇
region = 州或省
postal-code = 邮政编码
country = 国家/地区

## Passkeys, from the account page and from signing in

add-passkey = 添加通行密钥
adding = 正在添加……
add-failed = 无法添加。

## Signing in to the account itself

sign-in = 登录
not-signed-in = 您尚未登录
not-signed-in-cancelled = 您取消了登录。
not-signed-in-expired = 登录花的时间太长。
not-signed-in-not-kept = 您的浏览器没有保留登录状态。请允许此网站使用 Cookie，或用其他浏览器打开。
not-signed-in-failed = 登录没有成功。
not-signed-in-since = 打开此页面之后，您已退出登录。

## A sign-in that is over: on its own page, and on the one that a tab left open is sent to

sign-in-ended = 本次登录已结束
sign-in-ended-lede = 本次登录已过期，或已经完成。请回到您要登录的地方，重新开始。

## An error the provider could not hand back to the service

error-lede = 带您来到这里的服务提出了一项我们无法完成的请求。
error-no-detail = 没有更多详细信息。

## Signing out

sign-out = 退出登录
sign-out-title = 要退出登录吗？
sign-out-lede = 您将在此设备上退出登录。
sign-out-asked-lede = { $client } 请求让您退出登录。您将在此设备上退出登录。
stay-signed-in = 保持登录
signed-out-title = 您已退出登录
signed-out-lede = 您已在此设备上退出登录。
signed-out-everywhere-lede = 您已在所有设备上退出登录。系统会通知每项服务让您退出登录。
signed-out-of-lede = 您已在此设备上退出 { $client } 和此账户。
sign-in-again = 重新登录
sign-out-everywhere = 在所有地方退出登录
lost-device = 如果设备丢失或被盗，请在这里一并移除它的通行密钥。它仍可用于登录。
