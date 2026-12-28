policy-none = 沒有這項政策。
privacy-lede = 您的帳戶保存了哪些關於您的資訊、誰會取得這些資訊、保存多久，以及您可以怎麼做。
kept = 保存了哪些關於您的資訊
kept-email = 用於讓您登入，以及就您的帳戶與您聯絡。
kept-profile = 您的法定姓名、首選名字（如果您提供了）、語言以及對您的稱呼方式。性別和人稱代名詞可以不填。
# Of what services have for them in the address of their page, such as “maya-o”.
kept-username = 您的使用者名稱，以及您以前用過的使用者名稱，使它們永遠不會指向其他人。您申請加入時會獲得使用者名稱，因此這一點也會保存。您的帳戶不存在後，只留下一個無人能讀出的標記，僅表示這些使用者名稱已被使用。
kept-if-given = 僅在您提供時保存。
checked = 已驗證的資料
kept-checks = 您申請核對的資料，這裡負責核對的人每次只看到一項；以及處理情形：方式、處理人和時間。絕不保存證件號碼或副本。
kept-name-tags = 您的每張名牌上寫了什麼、由誰製作以及製作時間。如果名牌的顏色代表您的職務或委員會，上面也會寫明。這裡負責製作名牌的人可以看到這些。
kept-passkeys = 用於驗證的資訊、每個通行密鑰的名稱以及上次使用的時間。您的指紋或臉部資料絕不會離開您的裝置。
sign-ins = 您在哪裡登入
kept-sign-ins = 您已登入的每個瀏覽器，以及您從那裡進入的服務。
written-to = 寄送給您的內容
kept-written-to = 哪些服務向您寄送過內容、寄到您的哪個地址，以及最近一次的時間。不保存內容本身。
kept-decisions = 每次規則允許或拒絕與您帳戶有關的操作，以及原因。
cookies = Cookie
kept-cookies = 您的瀏覽器中會保存少量 Cookie：用於保持登入狀態，並記住您的語言和頁面外觀。它們都不會追蹤您到其他網站。
shared = 誰會取得這些資訊
shared-note = 服務只能取得您在登入時同意提供的資訊。其中任何資訊有變更，或您登出時，該服務都會收到通知。我們會告訴您它要求什麼、缺少什麼就無法使用，以及規則不允許它取得什麼。
services-here = 此帳戶可登入的服務
service-keeps = { $service } 也保存關於您的資訊。其他服務只有在您同意後才能取得。
service-delivers = 其他服務要給您的內容由 { $service } 遞送。因此在需要時，它會得知您的電子郵件地址或郵寄地址，而不會事先徵求您的同意。其他服務不會得知。
shared-hosts = 代管本網站和寄送其電子郵件的公司也會處理這些資訊。
how-long = 保存多久
how-long-account = 只要您擁有帳戶
how-long-shared = { $time }，或直到您停止分享
choices = 您可以怎麼做
choice-details = 查看並更正您的資訊
choice-sharing = 查看每項服務取得什麼，並停止分享
choice-decisions = 查看與您有關的決定及其原因
choice-remove = 如需刪除您的帳戶，請聯絡 { $keeper }。與其有關的決定記錄會依上述期限保留。
about = 我們如何對待所了解的個人資訊
cited-bylaws = 章程第 { $number } 節（供會員查閱）
cited-procedures = 政策與程序：{ $place }（供會員查閱）
rules = 背後的規則
rules-note = 政策決定誰可以在這裡查看和變更哪些內容，以及每項服務可以要求您提供什麼。
policy-builtin-note = 還沒有機構在這裡訂立政策，因此由服務本身的規則決定。
policy-recorded = 關於是否允許的每項決定都會記錄下來。您可以在帳戶中查看與您有關的決定和結果。

## When the rules are not the ones in force

refused = 這項政策目前沒有生效。
refused-detail = 在機構簽署這項政策之前，凡是需要作出決定的操作都無法進行。
unavailable = 無法讀取政策。
unavailable-detail = 在能夠讀取之前，凡是需要作出決定的操作都無法進行。請稍後再試。
undisclosed = 規則保存在其他地方。
undisclosed-detail = 這些決定由一部政策伺服器作出，它不會說明具體規則。
past-revision = 版本 { $revision }
past-revision-since = 這項服務從{ DATETIME($since, dateStyle: "long") }開始使用這個版本。
read-current = 查看目前生效的政策

## Where the rules came from

revision = 版本
built-from = 產生來源
built-from-commit = 提交 { $commit }
signed = 簽章
signed-with = 使用金鑰 { $id }
kept-at = 保存位置
download-policy = 下載（供 Open Policy Agent 使用）
withheld = 本機構有一部分政策不對外公開，例如與其他機構的協議。這部分未在此處顯示。

## The rules themselves

read-source = 查看 { $path }
hide-source = 隱藏 { $path }
read-rego = 查看 Rego
hide-rego = 隱藏 Rego
layer-organization = 機構訂立
layer-from = 來自 { $name }
settings = 設定
read-settings = 查看規則使用的設定
hide-settings = 隱藏設定
