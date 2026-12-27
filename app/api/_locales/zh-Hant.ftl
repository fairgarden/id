## A code to sign in with

sign-in-subject = { $code } 是您的 { $name } 登入驗證碼
sign-in-code = 您的 { $name } 登入驗證碼是：
sign-in-link-note = 您也可以用下面的連結登入。請在您開始登入時所用的瀏覽器中開啟：
sign-in-link = 登入 { $name }
sign-in-ignore = 驗證碼和連結都會在 { $minutes } 分鐘後失效。如果您沒有嘗試登入，可以不用理會這封電子郵件。

## Asking a new person to verify their address

verify-subject = { $name }：請驗證您的電子郵件地址
verify-intro = 歡迎使用 { $name }。您的帳戶已經可以使用了。只剩最後一步，您方便的時候再做就好：驗證這是您本人的電子郵件地址。
verify-why = 在您完成驗證之前，您登入的服務不會知道您的電子郵件地址，有些服務可能會要求您先完成驗證。
verify-link = 驗證我的電子郵件地址
verify-ignore = 這個連結在 { $days } 天內有效。如果這個帳戶不是您建立的，可以不用理會這封電子郵件。沒有經過驗證，任何人都不能使用您的電子郵件地址。

## Telling a member of the organization that they can come in

# Variables:
#   $name (String)
invite-subject = { $name } 邀請您
# Variables:
#   $name (String)
invite-intro = 您在 { $name } 的成員名單上。請使用這個電子郵件地址登入，查看您的成員資格並參與其中。
invite-how = 第一次使用嗎？登入時就會建立您的帳戶，不需要記住任何密碼。
invite-link = 接受邀請
invite-ignore = 如果您沒有預期會收到這封電子郵件，可以不用理會。

## Telling somebody what was done to one of their details

# Variables:
#   $name (String)
#   $detail (String) - One of the four above.
detail-subject = 您的 { $name } 帳戶：{ $detail }
# The detail follows, on a line of its own, and what was done to it under that.
# Variables:
#   $name (String)
detail-intro = { $name } 負責核對資料的人處理了您的一項資料：
detail-turned-down = 未驗證。原因請在您的帳戶中查看。
detail-refused = 您申請的變更未獲接受。原因請在您的帳戶中查看。
username-found = 已為您找到一個使用者名稱。請在您的帳戶中查看。
username-turned-down = 暫時還沒有使用者名稱。原因請在您的帳戶中查看。
# A button.
detail-link = 查看處理情形
# Variables:
#   $name (String)
detail-surprised = 如果您對此感到意外，請告訴 { $name } 的人。
