## Their details

shown-preferred = 其他人會看到「{ $name }」，而不是您的法定姓名。
shown-legal = 其他人會看到您的法定姓名。
shown-when = 每項服務會在您儲存後不久，或在您下次登入該服務時看到變更。
language-note = 我們會用這種語言寫信給您。您選擇分享個人檔案的服務，也可以用這種語言與您溝通。
mailing-address = 郵寄地址
residential-address = 居住地址
same-as-mailing = 與我的郵寄地址相同
save-details = 儲存個人資料
check-this = 請檢查這一項。
saved = 已儲存。
locked-meanwhile = 這裡負責核對資料的人鎖定了您變更的資料，因此沒有儲存任何內容。請選擇旁邊的「{ $action }」：您輸入的內容就在那裡。然後再儲存其餘內容。
changed-meanwhile = 此頁面開啟後，您的帳戶有了變化，因此沒有儲存任何內容。現在顯示的是最新內容和您輸入的內容。請看過後重新儲存。

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = 還沒有可驗證的內容
standing-waiting = 等待核對
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = 已鎖定。您的變更正在等待。
standing-tag = 已鎖定。它在您的名牌上。
standing-legal = 已鎖定。您使用的是法定姓名。
standing-unsaved = 儲存後將不再是已驗證。
# Buttons.
ask-check = 申請驗證
ask-change = 申請變更
see-change = 查看您的變更
cancel-request = 取消申請
see-why = 查看原因
send-request = 送出申請
# Before they ask: who will see what.
ask-note = { $which ->
    [none] 這裡負責核對資料的人會看到這一項已儲存的內容。
    [legal] 這裡負責核對資料的人會看到這一項已儲存的內容，以及您的法定姓名「{ $name }」，因為您沒有首選名字。
   *[preferred] 這裡負責核對資料的人會看到這一項已儲存的內容，以及您使用的名字「{ $name }」。
}他們看不到您的其他資料。{ $how ->
    [letter] 他們可能會寄信給您。
   *[show] 他們可能會請您出示某樣東西。
}
ask-note-preferred = 這裡負責核對資料的人會看到這個名字，並說明大家是否用它稱呼您。
change-note = 這項資料已鎖定，以保持核對時的樣子。在這裡負責核對資料的人接受您的變更之前，各服務收到的仍是現在的內容。您仍可隨時停止分享。
change-note-tag = 您名牌上的名字已鎖定，讓名牌保持正確。在這裡負責核對資料的人接受您的變更之前，各服務收到的仍是這個名字。您仍可隨時停止分享。
change-seen = { $which ->
    [none] 這裡負責核對資料的人會看到現在的內容和您申請的內容。
    [legal] 這裡負責核對資料的人會看到現在的內容、您申請的內容，以及您的法定姓名「{ $name }」，因為您沒有首選名字。
   *[preferred] 這裡負責核對資料的人會看到現在的內容、您申請的內容，以及您使用的名字「{ $name }」。
}
change-empty = 如需申請移除，請留空。
request-sent = 申請已送出。
request-canceled = 申請已取消。
ask-stale = 頁面開啟後，這項內容有了變化。現在顯示的是最新內容和您輸入的內容。請看過後重新送出。
ask-unlocked = 這項資料現已解鎖，您可以自行變更。請關閉此視窗：您輸入的內容已在頁面上，儲存即可。

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = 各服務可以把它用在您的頁面網址和名牌上。它由您使用的名字產生，並隨之改變。
username-unproven = 在本頁頂端驗證您的電子郵件地址後，您就可以擁有使用者名稱。
username-legal = 這樣一來，任何有您頁面網址或看到您名牌的人都會看到您的法定姓名。
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = 已經有人使用這個名字，請選擇如何區分您的名字。
username-too-many = 您已經用過很多使用者名稱。請改回以前用過的名字，或向這裡負責核對資料的人申請一個。
username-not-made = 無法用這個名字產生使用者名稱。請使用其他名字，或向這裡負責核對資料的人申請一個。
username-unavailable = 暫時無法得知您的使用者名稱。請稍後再開啟此頁面。
username-too-many-tries = 您試了很多已經有人使用的名字。{ DATETIME($at, timeStyle: "short") } 之後可以再試。
username-asked = 這裡負責核對資料的人會為您找一個使用者名稱。
tag-made = 您的名牌製作於{ DATETIME($made, dateStyle: "long") }。
# In place of a username.
username-none = 暫時沒有
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = 已被使用
username-not-used = 未使用
username-once-saved = 儲存後生效，前提是沒有人使用
username-once-verified = 驗證後生效，前提是沒有人使用
username-waiting = 等待答覆
# Buttons.
use-it = 使用它
use-another-name = 使用其他名字
get-username = 取得使用者名稱
use-legal-name = 使用我的法定姓名
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = 已經有人使用這個名字，所以您暫時還沒有使用者名稱。請查看本頁的「使用者名稱」。
username-legal-now = 用這個名字，您的使用者名稱會顯示您的法定姓名，所以您暫時還沒有使用者名稱。請查看本頁的「使用者名稱」。
username-none-now = 用這個名字，您沒有使用者名稱。請查看本頁的「使用者名稱」。
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = 您的使用者名稱是「{ $username }」。
username-changed = 頁面開啟後，這項內容有了變化。
# In the window that those buttons open.
username-would-be = 您的使用者名稱將是「{ $username }」。
username-taken-by = 已經有人使用「{ $username }」，請選擇如何區分您的名字。
shows-legal = 這會顯示您的法定姓名。
shows-legal-note = 任何有您頁面網址或看到您名牌的人都能看到它。您與之分享個人檔案的服務會收到它，而且無法收回。
# A question, and the ways there are.
ways = 如何區分您的名字？
way-initial = 中間名的首字母
way-initial-note = 放在名字和姓氏之間。
way-last = 姓氏的更多字母
way-last-note = 多少由您決定。
way-other = 大家稱呼您的另一個名字
way-other-note = 如果大家都這樣叫您，暱稱也可以。
way-ask = 請這裡負責核對資料的人幫忙
way-ask-note = 他們會看到您使用的名字，並找一個相近的使用者名稱。結果會以電子郵件通知您。
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = 大家會看到「{ $name }」，您的使用者名稱是「{ $username }」。
username-locked = 您的首選名字已鎖定，請聯絡這裡負責核對資料的人。
middle-initial = 中間名首字母
last-name = 姓氏，或其中一部分
save-preferred-name = 儲存名字
changes-preferred = 這會變更其他人看到的首選名字。
# What is wrong with what they typed there.
initial-missing = 請輸入一個字母。
last-name-missing = 請輸入姓氏的一部分。
other-name-missing = 請輸入大家稱呼您的名字。
username-none-of = 無法用它產生使用者名稱。每個詞請只用一種文字書寫。
# Variables: as above.
username-same = 結果仍是「{ $username }」。請再加一兩個字母。
username-taken-too = 「{ $username }」也已有人使用。請換一個試試。

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = 您的職務
positions-note = 知道您是會員的服務也知道這些職務。
position-from = 自 { DATETIME($from, dateStyle: "long") } 起。
position-from-until = 自 { DATETIME($from, dateStyle: "long") } 至 { DATETIME($until, dateStyle: "long") }。
position-until = 至 { DATETIME($until, dateStyle: "long") }。
position-begins = 將從 { DATETIME($from, dateStyle: "long") } 開始。
position-begins-until = 將從 { DATETIME($from, dateStyle: "long") } 開始，至 { DATETIME($until, dateStyle: "long") }。
position-meeting = 決定於：{ $meeting }，{ DATETIME($on, dateStyle: "long") }。
position-minutes = 閱讀會議紀錄
position-by-meetings = 在會議上變更。
position-by-hand = 由登記您組織職務的人變更。

## What others did to their details

done-lede = 這裡負責核對資料的人對您的資料做了什麼。只有您能看到這份清單。
done-none = 還沒有人處理過您的資料。
done-none-note = 如需驗證某項資料，請在該項旁邊申請。
done-refused = 您申請的變更未獲接受。
# Of a username they asked for and were not given.
done-no-username = 沒有給出使用者名稱。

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
passkey-already = 此裝置已有您帳戶的通行密鑰。
passkeys-preview = 這是網站的預覽版。在此新增的通行密鑰只能在此使用。
passkeys-elsewhere = 在其他網站新增
passkeys-elsewhere-note = 這些通行密鑰只能在新增它們的網站使用，不能在此使用。請移除您不認得的通行密鑰。
remove-passkey-title = 要移除「{ $name }」嗎？
remove-passkey-note = 移除後，您將無法再用它登入。它可能仍會顯示在您的裝置上，請在裝置上一併刪除。
remove-passkey = 移除通行密鑰
removing = 正在移除…
keep-passkey = 保留通行密鑰

## Signing out everywhere, under the passkeys

sign-out-everywhere = 在所有地方登出
sign-out-everywhere-note = 您將在所有裝置上登出這個帳戶。系統會通知每項服務將您登出。您與各項服務分享的內容維持不變。
sign-out-everywhere-title = 要在所有地方登出嗎？
sign-out-everywhere-after = 之後，您需要在每部裝置和每項服務上重新登入。
sign-out-everywhere-stay = 在這部裝置上保持登入這個帳戶
signing-out = 正在登出…
signed-out-elsewhere = 您已在其他所有地方登出。系統會通知每項服務將您登出。

## Connected services

services-declined = { $count ->
   *[other] 該服務要求的資料中，有 { $count } 項您拒絕分享。
}
remove-access = 取消授權
remove-access-title = 要取消對{ $client }的授權嗎？
remove-access-note = 該服務將不再從您的帳戶取得任何資料。您下次登入該服務時，它需要重新徵得您的同意。
remove-access-note-name = 該服務將不再從您的帳戶取得任何資料。您下次登入該服務時，它需要重新徵得您的同意。您在該服務中所做的事情仍會顯示您的姓名。
keep-access = 保留授權
services-note = 如果您想分享之前拒絕分享的資料，請取消對該服務的授權，然後重新登入該服務；也可以等該服務再次詢問時分享。服務向其他人顯示哪些資料，請在該服務中選擇。
written-to = 寄送給您的內容
written-note = 服務可以請人向您寄送內容。該服務不會得知您的地址，只有負責遞送的服務才會得知。
written-email = 透過電子郵件，最近一次：{ DATETIME($at, dateStyle: "long") }
written-mail = 寄到您的郵寄地址，最近一次：{ DATETIME($at, dateStyle: "long") }
written-in-person = 送到您的居住地址，最近一次：{ DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = 還沒有服務提出過要求。
decisions-none-note = 每項服務可以取得哪些資料，由政策決定。
decisions-note = 關於是否允許的每項決定都會記錄並保存下來，以供日後審查。
read-the-policy = 查看政策
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = 政策版本 { $revision }
