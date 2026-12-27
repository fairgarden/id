## Their details

legal-name-verified = 您的法定姓名已经过验证。如果更改，需要重新验证。
shown-preferred = 其他人会看到“{ $name }”，而不是您的法定姓名。
shown-legal = 其他人会看到您的法定姓名。
shown-when = 每项服务会在您下次登录该服务时看到更改。
language-note = 我们会用这种语言给您写信。您选择分享个人资料的服务，也可以用这种语言与您沟通。
mailing-address = 邮寄地址
residential-address = 居住地址
same-as-mailing = 与我的邮寄地址相同
address-verified = 此地址已经过验证。如果更改，需要重新验证。
street-address = 街道地址
locality = 城市或城镇
region = 州或省
postal-code = 邮政编码
country = 国家/地区
save-details = 保存个人信息
check-this = 请检查此项。
saved = 已保存。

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
passkeys-preview = 这是网站的预览版。在此添加的通行密钥只能在此使用。
passkeys-elsewhere = 在其他网站添加
passkeys-elsewhere-note = 这些通行密钥只能在添加它们的网站使用，不能在此使用。请移除您不认识的通行密钥。
remove-passkey-title = 要移除“{ $name }”吗？
remove-passkey-note = 移除后，您将无法再用它登录。它可能仍会显示在您的设备上，请在设备上一并删除。
remove-passkey = 移除通行密钥
removing = 正在移除…
keep-passkey = 保留通行密钥

## Connected services

services-declined = { $count ->
   *[other] 该服务请求的信息中，有 { $count } 项您拒绝分享。
}
remove-access = 取消授权
remove-access-title = 要取消对{ $client }的授权吗？
remove-access-note = 该服务将不再从您的账户获得任何信息。您下次登录该服务时，它需要重新征得您的同意。
keep-access = 保留授权
services-note = 如果您想分享之前拒绝分享的信息，请取消对该服务的授权，然后重新登录该服务；也可以等该服务再次询问时分享。服务向其他人显示哪些信息，请在该服务中选择。

## What policy decided

decisions-none = 还没有服务提出过请求。
decisions-none-note = 每项服务可以获得哪些信息，由政策决定。
decisions-note = 每项决定都会记录并保存下来，以备审查。
read-the-policy = 查看政策
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = 政策版本 { $revision }
