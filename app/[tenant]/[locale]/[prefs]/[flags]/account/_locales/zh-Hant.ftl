your-account = 您的帳戶

## Until they prove their email address

status-warning = 注意
verify-title = 請驗證您的電子郵件地址。
verify-note = 請開啟我們寄到 { $email } 的連結。在您完成驗證之前，各項服務不會知道您的電子郵件地址，有些服務可能會要求您先完成驗證。
verify-again = 重新傳送連結
verify-sent = 已寄到 { $email }。
verify-failed = 無法傳送。
verify-change = 使用其他地址
email-address = 電子郵件地址
send-link = 傳送連結給我

## While they have no passkey

passkey-missing-title = 請新增通行密鑰。
passkey-missing-note = 您可以用指紋、臉部辨識或螢幕鎖定登入，不必每次都等待電子郵件。

## Their details

your-details = 您的個人資料
name = 姓名
language-note = 我們會用這種語言寫信給您。您選擇分享個人檔案的服務，也可以用這種語言與您溝通。
phone-number = 電話號碼
phone-number-note = 請加上國碼，例如 +1 555 010 0000。
mailing-address = 郵寄地址
residential-address = 居住地址
same-as-mailing = 與我的郵寄地址相同
street-address = 街道地址
locality = 城市或鄉鎮
region = 州或省
postal-code = 郵遞區號
country = 國家/地區
save-details = 儲存個人資料
check-this = 請檢查這一項。
saved = 已儲存。

## Passkeys

passkeys = 通行密鑰
passkey-name = 通行密鑰名稱
save-name = 儲存名稱
rename = 重新命名
remove = 移除
passkey-unused = { DATETIME($added, dateStyle: "medium") }新增，尚未使用
passkey-used = { DATETIME($added, dateStyle: "medium") }新增，上次使用：{ DATETIME($used, dateStyle: "medium") }
passkey-synced = 已同步
passkey-this-device = 僅限這部裝置
passkeys-none = 您還沒有通行密鑰。沒有通行密鑰時，您要用寄到電子郵件信箱的驗證碼登入。
passkeys-unsupported = 這個瀏覽器不能建立通行密鑰。

## Connected services

connected-services = 已連接的服務
services-none = 您還沒有登入過任何服務。
services-declined = { $count ->
   *[other] 該服務要求的資料中，有 { $count } 項您拒絕分享。
}
remove-access = 取消授權
services-note = 如果您想分享之前拒絕分享的資料，請取消對該服務的授權，然後重新登入該服務；也可以等該服務再次詢問時分享。

## What policy decided

decisions = 依照政策作出的決定
decisions-none = 還沒有服務提出過要求。每項服務可以取得哪些資料，由政策決定。
decisions-note = 每項決定都會記錄並保存下來，以供日後審查。
read-the-policy = 查看政策
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = 政策版本 { $revision }

## Appearance

appearance = 顯示設定
theme = 主題
theme-system = 與這部裝置相同
theme-light = 淺色
theme-dark = 深色
