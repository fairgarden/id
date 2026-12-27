## Their details

shown-preferred = 其他人会看到“{ $name }”，而不是您的法定姓名。
shown-legal = 其他人会看到您的法定姓名。
shown-when = 每项服务会在您下次登录该服务时看到更改。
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

## What others did to their details

done-lede = 这里负责核对资料的人对您的资料做了什么。只有您能看到这份列表。
done-none = 还没有人处理过您的资料。
done-none-note = 如需验证某项资料，请在该项旁边申请。
done-refused = 您申请的更改未被接受。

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
