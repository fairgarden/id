continue = 繼續
checking = 正在檢查……
sign-in-failed = 無法登入。
status-warning = 注意

## While it loads, and once it is over

signing-in = 正在登入……
signed-in = 已登入
cancelled = 已取消
returning = 正在返回 { $client }……
link-failed = 該連結無法使用。
other-browser = 請在另一個瀏覽器中繼續
other-browser-lede = 您是在另一個瀏覽器中開始登入的。請在那個瀏覽器中開啟電子郵件裡的連結，或輸入電子郵件裡的驗證碼。

## Which language to go on in

prefer-language = 我希望使用繁體中文溝通

## Who is signing in

login-title = 登入 { $client }
login-lede = 請輸入電子郵件地址，以使用您的 { $issuer } 帳戶。第一次使用嗎？我們會為您建立帳戶。
login-note = { $client } 在查看您的任何資料之前，都會先徵求您的同意。
use-passkey = 使用通行密鑰登入
email-address = 電子郵件地址
    .placeholder = name@example.com
email-missing = 請輸入您的電子郵件地址。

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = 使用您的通行密鑰
passkey-wanted-lede = { $email } 的帳戶有通行密鑰。它可能在這部裝置上，也可能在您的手機上。
email-code = 改用電子郵件驗證碼
sending = 正在傳送……

## The code from the email

code-title = 請查看您的電子郵件
code-lede = 我們已將驗證碼寄到 { $email }。請在這裡輸入驗證碼，或在這個瀏覽器中開啟電子郵件裡的連結。
code = 驗證碼
code-note = 驗證碼是六位數字，15 分鐘內有效。
code-malformed = 請輸入電子郵件中的六位數字。
code-resent = 已傳送。請使用新電子郵件中的驗證碼，舊的驗證碼已失效。
send-again = 重新傳送
send-again-in = { $seconds } 秒後可重新傳送
use-different-email = 使用其他電子郵件地址
code-missing-note = 沒有收到嗎？請查看垃圾郵件匣，或重新傳送。
mock-mailbox-title = 本機開發環境。
mock-mailbox-note = 這裡不會真的寄出電子郵件。
mock-mailbox-link = 在模擬信箱中查看

## Somebody is signed in to it, who may not be who is asking

whose-title = 是誰在登入？
whose-lede-typed = 您輸入的是 { $typed }，但這次登入使用的是 { $email }。
whose-lede = 這次登入使用的是 { $email }。
whose-note = 如果這不是您的地址，或者地址有誤，請重新開始。
go-on-as = 以 { $email } 繼續
start-again = 重新開始

## A new account's name and gender

profile-title = 歡迎
profile-lede = 請填寫幾項資料，以設定您的帳戶。
profile-note = 您可以在帳戶中變更這些資料。只有您同意時，我們才會分享。

## A passkey, offered to a new account, and after signing in by email

passkey-title = 下次登入更快速
passkey-lede = 新增通行密鑰後，您可以用指紋、臉部辨識或螢幕鎖定登入，不必等待電子郵件。
not-now = 以後再說
passkey-own-device = 請只在您自己的裝置上新增，不要在共用或借來的裝置上新增。
passkey-removed-title = 新增新的通行密鑰
passkey-removed-lede = 您的電子郵件地址已通過驗證，因此我們移除了之前新增的通行密鑰。請再新增一個，以後登入就不必等待電子郵件。

## What the service may see

consent-title = 要與 { $client } 分享資料嗎？
consent-lede = 請選擇 { $client } 可以看到哪些資料。您以後可以在帳戶中變更。
consent-failed = 無法儲存您的選擇。
allow = 允許
consent-policy = 可以向 { $client } 提供哪些資料，由政策決定。
read-the-policy = 查看政策
signed-in-as = 目前登入的帳戶：{ $email }
scope-name-stays = 即使您不再分享此資料，您在該服務中所做的事情仍會顯示您的姓名。
scope-empty = 尚未新增。
member = 會員
member-since = 自{ DATETIME($day, dateStyle: "long") }起為會員
member-advisor = 顧問，非會員
member-advisor-since = 自{ DATETIME($day, dateStyle: "long") }起為顧問，非會員
member-probationary = 見習會員
member-lapsed = 會員身分已過期
member-suspended = 會員身分已暫停
member-organizer = 正在設定該組織
member-joined = 加入日期：{ DATETIME($day, dateStyle: "long") }
member-holds = 職務和委員會：
member-comma = 、
member-holds-none = 沒有職務或委員會
member-as-officer = 設定完成前視為負責人
gender-is = 性別：
language-is = 語言：
pronouns-are = 英文代名詞：
not-shared = 不分享：
not-shared-unsaid = 其中一部分不分享，{ $source } 沒有說明原因。
supplied-none = 無
supplied-more = 還有 { $count } 項
supplied-all = 顯示來自 { $source } 的全部內容
supplied-less = 收起來自 { $source } 的內容
supplied-cut = 還有更多內容，此頁面無法全部顯示。
supplied-unanswered = { $source } 沒有回應，因此此頁面無法顯示它掌握的您的資料。如果您允許，這些資料仍會被分享。
ask-again = 重新向 { $source } 查詢
still-unanswered = { $source } 仍然沒有回應。請過一會兒再試。
scope-unverified = 您開啟我們寄到 { $email } 的連結後，才會分享。
scope-required = 一律分享
scope-verified = 已驗證
scope-sensitive = 敏感資料
scope-source = 來自 { $source }
scope-unavailable = 不能提供給 { $client }
scope-unexplained = 該組織的政策不允許。
legal-name-shown = 這是您的法定姓名。您可以改為分享首選名字。
legal-name-locked = 這是您的法定姓名，已鎖定。如要使用其他名字，請從您的帳戶申請變更。
preferred-name-everywhere = 它會保存在您的帳戶中。您分享個人檔案的每項服務，都會在儲存後不久，或在您下次登入該服務時看到它。
preferred-name-missing = 請輸入您的首選名字。
use-name = 使用這個名字
legal-name-kept = 不會分享您的法定姓名。
legal-name-choice = 只有您選擇了，才會分享您的法定姓名。
legal-name-needed = { $client } 需要您的法定姓名，並且會收到它。如果您有首選名字，其他人看到的是首選名字。
legal-name-allowed = 您已允許 { $client } 取得您的法定姓名。

## Asked by itself: what the service may show the other people who use it

show-title = 其他人在 { $client } 可以看到什麼
show-lede = 使用 { $client } 的其他人會看到您選擇的資料。您以後可以從 { $client } 變更。
save-choices = 儲存選擇
phone-number-kept = 它會保存在您的帳戶中。
add-number = 新增這個號碼
phone-number-wrong = 請輸入含國碼的電話號碼，例如 +1 555 010 0000。

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = 請輸入電子郵件地址，以使用您的 { $issuer } 帳戶。
setup-key = 設定金鑰
setup-key-note = 這裡還沒有人有帳戶。建立第一個帳戶的人負責設定這個網站，需要使用為此收到的金鑰。
setup-key-again = 僅當這個網站由您開通而您無法再進入自己的帳戶時：請輸入網站的金鑰和一個您能收信的地址。
setup-key-missing = 請輸入設定金鑰。
setup-key-wrong = 這不是這個網站的金鑰。
setup-none-title = 這個網站尚未準備好
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = 在架設這個網站的人為它指定設定金鑰（{ $variable }）之前，任何人都不能在這裡擁有帳戶。
setup-opening = 這個網站仍在設定中。開始邀請成員後，就可以建立新帳戶。
setup-refused = 沒有使用該地址的帳戶。這個網站設定完成後，就可以建立新帳戶。
