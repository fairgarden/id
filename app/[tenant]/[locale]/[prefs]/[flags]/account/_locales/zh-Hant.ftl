## Their details

legal-name-verified = 您的法定姓名已經過驗證。如果變更，需要重新驗證。
shown-preferred = 其他人會看到「{ $name }」，而不是您的法定姓名。
shown-legal = 其他人會看到您的法定姓名。
shown-when = 每項服務會在您下次登入該服務時看到變更。
language-note = 我們會用這種語言寫信給您。您選擇分享個人檔案的服務，也可以用這種語言與您溝通。
mailing-address = 郵寄地址
residential-address = 居住地址
same-as-mailing = 與我的郵寄地址相同
address-verified = 此地址已經過驗證。如果變更，需要重新驗證。
street-address = 街道地址
locality = 城市或鄉鎮
region = 州或省
postal-code = 郵遞區號
country = 國家/地區
save-details = 儲存個人資料
check-this = 請檢查這一項。
saved = 已儲存。

## Passkeys

passkey-name = 通行密鑰名稱
save-name = 儲存名稱
rename = 重新命名
remove = 移除
passkey-unused = { DATETIME($added, dateStyle: "medium") }新增，尚未使用
passkey-used = { DATETIME($added, dateStyle: "medium") }新增，上次使用：{ DATETIME($used, dateStyle: "medium") }
passkey-synced = 已同步
passkey-this-device = 僅限這部裝置
passkeys-none = 您還沒有通行密鑰。
passkeys-none-note = 沒有通行密鑰時，您要用寄到電子郵件信箱的驗證碼登入。
passkeys-unsupported = 這個瀏覽器不能建立通行密鑰。
passkeys-preview = 這是網站的預覽版。在此新增的通行密鑰只能在此使用。
passkeys-elsewhere = 在其他網站新增
passkeys-elsewhere-note = 這些通行密鑰只能在新增它們的網站使用，不能在此使用。請移除您不認得的通行密鑰。
remove-passkey-title = 要移除「{ $name }」嗎？
remove-passkey-note = 移除後，您將無法再用它登入。它可能仍會顯示在您的裝置上，請在裝置上一併刪除。
remove-passkey = 移除通行密鑰
removing = 正在移除…
keep-passkey = 保留通行密鑰

## Connected services

services-declined = { $count ->
   *[other] 該服務要求的資料中，有 { $count } 項您拒絕分享。
}
remove-access = 取消授權
remove-access-title = 要取消對{ $client }的授權嗎？
remove-access-note = 該服務將不再從您的帳戶取得任何資料。您下次登入該服務時，它需要重新徵得您的同意。
keep-access = 保留授權
services-note = 如果您想分享之前拒絕分享的資料，請取消對該服務的授權，然後重新登入該服務；也可以等該服務再次詢問時分享。服務向其他人顯示哪些資料，請在該服務中選擇。

## What policy decided

decisions-none = 還沒有服務提出過要求。
decisions-none-note = 每項服務可以取得哪些資料，由政策決定。
decisions-note = 每項決定都會記錄並保存下來，以供日後審查。
read-the-policy = 查看政策
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = 政策版本 { $revision }
