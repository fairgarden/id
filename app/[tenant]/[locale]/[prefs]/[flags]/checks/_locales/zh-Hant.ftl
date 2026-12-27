# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = 大家申請核對的資料，最早的在前。開啟後即可看到內容。
queue-none = 沒有等待處理的申請。
queue-none-note = 新的申請會列在這裡。
# Variables:
#   $at (Date) - When they asked.
asked-at = 申請時間：{ DATETIME($at, dateStyle: "medium", timeStyle: "short") }
# After the detail's name, of one that somebody can only change by asking.
asks-change = 變更已鎖定的資料
# In place of the name of somebody who has given none.
nameless = 未填寫名字的人
unknown-title = 現在無法確認。
unknown-note = 我們無法得知您是否可以在這裡核對資料。請過一會兒再試。
not-yours = 這裡由其他人負責此事。
gone = 這裡沒有要核對的內容。申請可能已被取消。
show-more = 顯示更多（還有 { $count } 項）

## One detail

request-title = 核對一項資料
answer = 核對結果如何？
answer-right = 內容正確
# Of a change that somebody asks for.
answer-accept = 變更正確
answer-wrong = 內容有誤，我知道正確的內容
answer-none = 我無法核對
# Of a preferred name, which only the person themselves chooses.
answer-known = 大家用這個名字稱呼此人
answer-other = 此人需要換一個名字
how = 您是如何核對的？
how-letter = 對方收到了信，並說出了信中的一個詞
how-official-mail = 對方在該地址收到了官方郵件
how-document = 駕駛執照或其他身分證明
how-document-address = 寫有此地址的駕駛執照或其他身分證明
how-voided-check = 作廢支票
how-payment = 對方付款上的姓名
how-in-use = 這裡的人這樣稱呼對方
how-in-person = 對方當面告訴我的
how-other = 其他方式
how-other-said = 什麼方式？
how-other-note = 請簡要說明，對方會在自己的帳戶中看到。不要寫出證件的內容或號碼。
how-other-missing = 請填寫您是如何核對的。
correction-same = 這就是現有的內容。如果正確，請選擇「{ $answer }」。
correction-asked = 這就是對方申請的內容。如果正確，請選擇「{ $answer }」。
correction-kept = 這就是現有的內容。如果要保持不變，請選擇「{ $answer }」並填寫原因。
reason = 原因
reason-note = 對方會在自己的帳戶中看到。
reason-missing = 請填寫原因。
lock = 鎖定
lock-note = 對方不能再自行變更，需要提出申請，由他人接受。
save-answer = 儲存結果
seen-by = 對方會在您處理的內容旁看到您的名字「{ $name }」。
told = 已儲存。系統會透過電子郵件告知對方。
changed = 您開啟後，這項內容有了變化，因此沒有儲存任何內容。現在顯示的是最新內容。請看過後重新回答。您輸入的內容仍在這裡。
answered-title = 這項申請已有答覆。
answered-note = 您在這裡填寫的內容沒有儲存。
came-accepted = 變更已接受。
came-refused = 變更未被接受。
came-nothing = 無法核對。
were-told = 已透過電子郵件告知對方。對方可以在自己的帳戶中看到這些內容以及由誰處理。
# Buttons.
lock-now = 鎖定
unlock-now = 解鎖
make-tag = 製作名牌
too-many-picked = 已選 { $count } 人。請先列印那些名牌，再製作這一張。

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = 此人的名字產生「{ $username }」，但已被使用。
username-none-made = 無法用此人的名字產生使用者名稱。
answer-username = 有此人可以使用的使用者名稱嗎？
answer-given = 可以使用這個
given-username = 使用者名稱
given-note = 請與此人的名字相近。只能使用文字和連字號，不能有數字。
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = 將會是「{ $username }」。
given-missing = 請用一種文字和連字號書寫，不要有數字。
given-taken = 「{ $username }」已被使用。請換一個試試。
given-unavailable = 暫時無法給任何人使用者名稱。請過一會兒再試。

## Putting something right with nobody having asked

person-lede = 適用於不使用電腦的人。請輸入其完整的電子郵件地址。
open-record = 開啟紀錄
person-none = 沒有使用該地址的帳戶，或其中沒有您可以更正的內容。
put-right = 更正

locked-lede = 這些資料只能透過申請來變更。解鎖後，對方就可以再次自行變更。
locked-none = 沒有已鎖定的資料。
locked-none-note = 您可以解鎖的資料鎖定後會列在這裡。
unlock-title = 要解鎖這項資料嗎？
unlock-note = 對方可以再次自行變更，並會收到電子郵件通知。
unlocked-already = 這項資料早已解鎖。
locked-again = 這項資料仍處於鎖定狀態：您開啟此頁面後，它曾被解鎖，隨後又被鎖定。如果仍要解鎖，請再次選擇「{ $action }」。
