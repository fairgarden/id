policy-none = 沒有這項政策。
policy-builtin-lede = 政策決定誰可以在這裡查看和變更哪些內容，以及每項服務可以要求您提供什麼。
policy-lede = { $organization } 為其服務訂立的規則：誰可以查看和變更哪些內容，以及每項服務可以要求您提供什麼。
policy-unnamed-lede = 本機構為其服務訂立的規則：誰可以查看和變更哪些內容，以及每項服務可以要求您提供什麼。
policy-builtin-note = 還沒有機構在這裡訂立政策，因此由服務本身的規則決定。
policy-recorded = 每項決定都會記錄下來。您可以在帳戶中查看與您有關的決定和結果。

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
layer-organization = 機構訂立
layer-from = 來自 { $name }
settings = 設定
read-settings = 查看規則使用的設定
hide-settings = 隱藏設定
