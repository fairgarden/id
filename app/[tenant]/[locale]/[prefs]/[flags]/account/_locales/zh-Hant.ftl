## Their details

shown-preferred = 其他人會看到「{ $name }」，而不是您的法定姓名。
shown-legal = 其他人會看到您的法定姓名。
shown-when = 每項服務會在您下次登入該服務時看到變更。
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

## What others did to their details

done-lede = 這裡負責核對資料的人對您的資料做了什麼。只有您能看到這份清單。
done-none = 還沒有人處理過您的資料。
done-none-note = 如需驗證某項資料，請在該項旁邊申請。
done-refused = 您申請的變更未獲接受。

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
