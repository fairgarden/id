continue = 继续
checking = 正在检查……
sign-in-failed = 无法登录。
status-warning = 注意

## While it loads, and once it is over

signing-in = 正在登录……
signed-in = 已登录
cancelled = 已取消
returning = 正在返回 { $client }……
link-failed = 该链接无法使用。
other-browser = 请在另一个浏览器中继续
other-browser-lede = 您是在另一个浏览器中开始登录的。请在那个浏览器中打开邮件里的链接，或输入邮件里的验证码。

## Which language to go on in

prefer-language = 我希望使用简体中文沟通

## Who is signing in

login-title = 登录 { $client }
login-lede = 请输入电子邮箱地址，以使用您的 { $issuer } 账户。第一次使用？我们会为您创建账户。
login-note = { $client } 在查看您的任何信息之前，都会先征得您的同意。
use-passkey = 使用通行密钥登录
email-address = 电子邮箱地址
    .placeholder = name@example.com
email-missing = 请输入您的电子邮箱地址。

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = 使用您的通行密钥
passkey-wanted-lede = { $email } 的账户有通行密钥。它可能在此设备上，也可能在您的手机上。
email-code = 改用邮件验证码
sending = 正在发送……

## The code from the email

code-title = 请查看您的电子邮箱
code-lede = 我们已将验证码发送到 { $email }。请在这里输入验证码，或在此浏览器中打开邮件里的链接。
code = 验证码
code-note = 验证码是六位数字，15 分钟内有效。
code-malformed = 请输入邮件中的六位数字。
code-resent = 已发送。请使用新邮件中的验证码，旧的验证码已失效。
send-again = 重新发送
send-again-in = { $seconds } 秒后可重新发送
use-different-email = 使用其他电子邮箱地址
code-missing-note = 没有收到？请查看垃圾邮件文件夹，或重新发送。
mock-mailbox-title = 本地开发环境。
mock-mailbox-note = 这里不会真的发送邮件。
mock-mailbox-link = 在模拟邮箱中查看

## Somebody is signed in to it, who may not be who is asking

whose-title = 是谁在登录？
whose-lede-typed = 您输入的是 { $typed }，但本次登录使用的是 { $email }。
whose-lede = 本次登录使用的是 { $email }。
whose-note = 如果这不是您的地址，或者地址有误，请重新开始。
go-on-as = 以 { $email } 继续
start-again = 重新开始

## A new account's name and gender

profile-title = 欢迎
profile-lede = 请填写几项信息，以设置您的账户。
profile-note = 您可以在账户中更改这些信息。只有您同意时，我们才会分享。

## A passkey, offered to a new account, and after signing in by email

passkey-title = 下次登录更快捷
passkey-lede = 添加通行密钥后，您可以用指纹、面容或屏幕锁登录，不必等待邮件。
not-now = 以后再说
passkey-own-device = 请只在您自己的设备上添加，不要在共用或借用的设备上添加。
passkey-removed-title = 添加新的通行密钥
passkey-removed-lede = 您的电子邮箱地址已通过验证，因此我们移除了之前添加的通行密钥。请添加新的通行密钥，以后登录就不必等待邮件。

## What the service may see

consent-title = 要与 { $client } 分享信息吗？
consent-lede = 请选择 { $client } 可以看到哪些信息。您以后可以在账户中更改。
consent-failed = 无法保存您的选择。
allow = 允许
consent-policy = 可以向 { $client } 提供哪些信息，由政策决定。
read-the-policy = 查看政策
signed-in-as = 当前登录的账户：{ $email }
scope-name-stays = 即使您不再分享此信息，您在该服务中所做的事情仍会显示您的姓名。
scope-empty = 尚未添加。
member = 会员
member-since = 自{ DATETIME($day, dateStyle: "long") }起为会员
member-advisor = 顾问，非会员
member-advisor-since = 自{ DATETIME($day, dateStyle: "long") }起为顾问，非会员
member-probationary = 见习会员
member-lapsed = 会员身份已过期
member-suspended = 会员身份已暂停
member-organizer = 正在设置该组织
member-joined = 加入日期：{ DATETIME($day, dateStyle: "long") }
member-holds = 职务和委员会：
member-comma = 、
member-holds-none = 没有职务或委员会
member-as-officer = 设置完成前视为负责人
gender-is = 性别：
language-is = 语言：
pronouns-are = 英文代词：
not-shared = 不分享：
not-shared-unsaid = 其中一部分不分享，{ $source } 没有说明原因。
supplied-none = 无
supplied-more = 还有 { $count } 项
supplied-all = 显示来自 { $source } 的全部内容
supplied-less = 收起来自 { $source } 的内容
supplied-cut = 还有更多内容，此页面无法全部显示。
supplied-unanswered = { $source } 没有回应，因此此页面无法显示它掌握的您的信息。如果您允许，这些信息仍会被分享。
ask-again = 重新向 { $source } 查询
still-unanswered = { $source } 仍然没有回应。请过一会儿再试。
scope-unverified = 您打开我们发送到 { $email } 的链接后，才会分享。
scope-required = 始终分享
scope-verified = 已验证
scope-sensitive = 敏感信息
scope-source = 来自 { $source }
scope-unavailable = 不能提供给 { $client }
scope-unexplained = 该组织的政策不允许。
legal-name-shown = 这是您的法定姓名。您可以改为分享首选名字。
legal-name-locked = 这是您的法定姓名，已锁定。如要使用其他名字，请从您的账户申请更改。
preferred-name-everywhere = 它会保存在您的账户中。您分享个人资料的每项服务，都会在保存后不久，或在您下次登录该服务时看到它。
preferred-name-missing = 请输入您的首选名字。
use-name = 使用这个名字
legal-name-kept = 不会分享您的法定姓名。
legal-name-choice = 只有您选择了，才会分享您的法定姓名。
legal-name-needed = { $client } 需要您的法定姓名，并且会收到它。如果您有首选名字，其他人看到的是首选名字。
legal-name-allowed = 您已允许 { $client } 获取您的法定姓名。

## Asked by itself: what the service may show the other people who use it

show-title = 其他人在 { $client } 可以看到什么
show-lede = 使用 { $client } 的其他人会看到您选择的信息。您以后可以从 { $client } 更改。
save-choices = 保存选择
phone-number-kept = 它会保存在您的账户中。
add-number = 添加这个号码
phone-number-wrong = 请输入带国家代码的电话号码，例如 +1 555 010 0000。

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = 请输入电子邮箱地址，以使用您的 { $issuer } 账户。
setup-key = 设置密钥
setup-key-note = 这里还没有人有账户。创建第一个账户的人负责设置此网站，需要使用为此收到的密钥。
setup-key-again = 仅当此网站由您开通而您无法再进入自己的账户时：请输入网站的密钥和一个您能收信的地址。
setup-key-missing = 请输入设置密钥。
setup-key-wrong = 这不是此网站的密钥。
setup-none-title = 此网站尚未准备好
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = 在部署此网站的人为其指定设置密钥（{ $variable }）之前，任何人都不能在这里拥有账户。
setup-opening = 此网站仍在设置中。开始邀请成员后，就可以创建新账户。
setup-refused = 没有使用该地址的账户。此网站设置完成后，就可以创建新账户。
