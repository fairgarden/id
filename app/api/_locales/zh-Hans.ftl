## A code to sign in with

sign-in-subject = { $code } 是您的 { $name } 登录验证码
sign-in-code = 您的 { $name } 登录验证码是：
sign-in-link-note = 您也可以用下面的链接登录。请在您开始登录时所用的浏览器中打开：
sign-in-link = 登录 { $name }
sign-in-ignore = 验证码和链接都会在 { $minutes } 分钟后失效。如果您没有尝试登录，可以不用理会这封邮件。

## Asking a new person to verify their address

verify-subject = { $name }：请验证您的电子邮箱地址
verify-intro = 欢迎使用 { $name }。您的账户已经可以使用了。只剩最后一步，您方便的时候再做就行：验证这是您本人的电子邮箱地址。
verify-why = 在您完成验证之前，您登录的服务不会得知您的电子邮箱地址，有些服务可能会要求您先完成验证。
verify-link = 验证我的电子邮箱地址
verify-ignore = 此链接在 { $days } 天内有效。如果这个账户不是您创建的，可以不用理会这封邮件。没有经过验证，任何人都不能使用您的电子邮箱地址。

## Telling a member of the organization that they can come in

# Variables:
#   $name (String)
invite-subject = { $name } 邀请您
# Variables:
#   $name (String)
invite-intro = 您在 { $name } 的成员名单上。请使用此电子邮箱地址登录，查看您的成员资格并参与其中。
invite-how = 第一次使用？登录时就会创建您的账户，不需要记住任何密码。
invite-link = 接受邀请
invite-ignore = 如果您没有预料到这封邮件，可以不用理会。

## Telling somebody what was done to one of their details

# Variables:
#   $name (String)
#   $detail (String) - One of the four above.
detail-subject = 您的 { $name } 账户：{ $detail }
# The detail follows, on a line of its own, and what was done to it under that.
# Variables:
#   $name (String)
detail-intro = { $name } 负责核对资料的人处理了您的一项资料：
detail-turned-down = 未验证。原因请在您的账户中查看。
detail-refused = 您申请的更改未被接受。原因请在您的账户中查看。
username-found = 已为您找到一个用户名。请在您的账户中查看。
username-turned-down = 暂时还没有用户名。原因请在您的账户中查看。
# A button.
detail-link = 查看处理情况
# Variables:
#   $name (String)
detail-surprised = 如果您对此感到意外，请告诉 { $name } 的人。
