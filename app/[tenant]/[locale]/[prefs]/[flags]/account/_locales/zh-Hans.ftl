your-account = 您的账户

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

## Their details

your-details = 您的个人信息
name = 姓名
language-note = 我们会用这种语言给您写信。您选择分享个人资料的服务，也可以用这种语言与您沟通。
phone-number = 电话号码
phone-number-note = 请加上国家代码，例如 +1 555 010 0000。
mailing-address = 邮寄地址
residential-address = 居住地址
same-as-mailing = 与我的邮寄地址相同
street-address = 街道地址
locality = 城市或城镇
region = 州或省
postal-code = 邮政编码
country = 国家/地区
save-details = 保存个人信息
check-this = 请检查此项。
saved = 已保存。

## Passkeys

passkeys = 通行密钥
passkey-name = 通行密钥名称
save-name = 保存名称
rename = 重新命名
remove = 移除
passkey-unused = { DATETIME($added, dateStyle: "medium") }添加，尚未使用
passkey-used = { DATETIME($added, dateStyle: "medium") }添加，上次使用：{ DATETIME($used, dateStyle: "medium") }
passkey-synced = 已同步
passkey-this-device = 仅限此设备
passkeys-none = 您还没有通行密钥。没有通行密钥时，您要用发送到电子邮箱的验证码登录。
passkeys-unsupported = 此浏览器不能创建通行密钥。

## Connected services

connected-services = 已连接的服务
services-none = 您还没有登录过任何服务。
services-declined = { $count ->
   *[other] 该服务请求的信息中，有 { $count } 项您拒绝分享。
}
remove-access = 取消授权
services-note = 如果您想分享之前拒绝分享的信息，请取消对该服务的授权，然后重新登录该服务；也可以等该服务再次询问时分享。

## What policy decided

decisions = 根据政策作出的决定
decisions-none = 还没有服务提出过请求。每项服务可以获得哪些信息，由政策决定。
decisions-note = 每项决定都会记录并保存下来，以备审查。
read-the-policy = 查看政策
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = 政策版本 { $revision }

## Appearance

appearance = 显示设置
theme = 主题
theme-system = 与此设备一致
theme-light = 浅色
theme-dark = 深色
