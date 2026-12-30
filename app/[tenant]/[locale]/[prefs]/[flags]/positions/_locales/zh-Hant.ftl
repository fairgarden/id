# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = 每個職務由誰擔任。您組織的其他服務以這份名單為準。
by-hand = 這份名單由您手動維護。
by-hand-until = 在 Meetings 中舉行過選舉後，選舉產生的職務就只在那裡變更。
by-meetings = 選舉產生的職務在會議上變更。名單的其餘部分由您手動維護。
meetings-link = 前往 Meetings
may-until = 在 { DATETIME($on, dateStyle: "long") } { $person } 開始任職之前，您仍可變更職務。
only-give = 您組織的文件現在把這份名單交給其他人維護。仍需有人擔任：{ $positions }。這份名單此前由您維護，所以您可以把它指派給其他會員。您在這裡只能變更這一項，而且僅限於對方開始擔任之前。
usual = 您組織的文件沒有說明有哪些職務，所以這裡列出的是常見的職務。
officers = 負責人
board = 理事會
executive = 執行委員會
others = 其他職務
row-give = 指派此職務
row-change = 變更
row-see = 檢視

## About one position

vacant = 目前無人擔任此職務。
held = { $person }
held-from = { $person }，自 { DATETIME($from, dateStyle: "medium") } 起
held-until = { $person }，至 { DATETIME($until, dateStyle: "medium") }
held-from-until = { $person }，自 { DATETIME($from, dateStyle: "medium") } 至 { DATETIME($until, dateStyle: "medium") }
held-begins = { $person }，將從 { DATETIME($from, dateStyle: "medium") } 開始
held-begins-until = { $person }，將從 { DATETIME($from, dateStyle: "medium") } 開始，至 { DATETIME($until, dateStyle: "medium") }
from = 自 { DATETIME($from, dateStyle: "long") } 起
from-until = 自 { DATETIME($from, dateStyle: "long") } 至 { DATETIME($until, dateStyle: "long") }
until = 至 { DATETIME($until, dateStyle: "long") }
begins = 將從 { DATETIME($from, dateStyle: "long") } 開始
begins-until = 將從 { DATETIME($from, dateStyle: "long") } 開始，至 { DATETIME($until, dateStyle: "long") }
from-unknown = 不知道從什麼時候開始。
somebody = 在這裡沒有姓名的人
waiting-count = { $count ->
   *[other] { $count } 人尚未註冊
}
elected = 由選舉產生
gone = 文件中已不再有此職務
term = { $years ->
   *[other] 每屆 { $years } 年
}
seats = { $seats ->
   *[other] { $seats } 個名額
}

## One that is not listed

another = 其他職務
another-note = 用於名單中沒有的職務。組織可以設立任何職務，例如工具房管理員。
another-name = 職務名稱
another-open = 繼續

## Nothing to see

not-yours-title = 職務由其他人登記
not-yours-note = 您自己的職務在您的資料中。誰可以登記職務，由您組織的文件決定。
prove-first = 您需要先驗證您的電子郵件地址，才能查看或更改各職務由誰擔任。您是否有此權限，要在驗證之後才能確定。
none-such = 沒有這個職務。
unknown-title = 我們無法得知您可以變更什麼
unknown-note = 此操作所需的服務沒有回應。請過一會兒再試。
