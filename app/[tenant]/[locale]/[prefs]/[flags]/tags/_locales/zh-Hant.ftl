# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = { $month }起為會員
scan-this = 掃描 QR Code，或打開

## Whom to make them for

lede = 為會員製作，用卡片或紙張。背面的 QR Code 通往會員的頁面。
whose = 為誰製作？
look-for = 名字的一部分
find = 尋找
wanting = 沒有名牌，或名牌已過時
found = { $count ->
   *[other] 找到 { $count } 人
}
found-so-far = { $count ->
   *[other] 目前找到 { $count } 人
}
found-none-yet = 目前沒有找到，但還沒有全部查完。
wanting-none = 現在沒有人需要新的名牌。
found-none = 沒有找到叫這個名字的人。
members-unknown = 我們無法得知誰是會員，因此沒有列出任何人。請過一會兒再試。
not-here = 找不到要找的人？名牌是給資格良好並有使用者名稱的會員的。
comma = { "，" }
unnamed = { $count ->
   *[other] { $count } 人的名字沒有顯示
}
name-checked = 名字已核對
name-unchecked = 名字未核對
name-locked = 已鎖定
tag-made = 名牌製作於{ DATETIME($made, dateStyle: "medium") }
tag-outdated = 名牌已過時
color-blue = 藍色名牌
color-green = 綠色名牌
color-yellow = 黃色名牌
color-orange = 橙色名牌
color-red = 紅色名牌
color-purple = 紫色名牌
unchecked-note = 沒有人核對過的名字也可以做名牌。請確定大家確實這樣稱呼此人。
show-more = 顯示更多
picked = 已選 { $count } 人
clear-picks = 全部清除
at-most = 一次最多可以為 { $most } 人製作名牌。
pick-somebody = 請先選擇一個人。

## Where there is nothing to show

unknown-title = 現在無法製作名牌。
unknown-note = 我們無法得知您是否可以在這裡製作名牌。請過一會兒再試。
unknown-members = 我們無法得知誰是會員。請過一會兒再試。
unknown-color = 我們無法得知這裡的名牌是什麼顏色。請過一會兒再試。
not-yours = 這裡由其他人負責此事。
unproven = 驗證您自己的電子郵件地址後，您就可以在這裡製作名牌。
none-such = 沒有這些名牌。

## What they are printed on

cards-or-paper = 卡片或紙張
on-what = 印在什麼上面？
on-tray = 卡片，放在印表機的托盤裡
on-tray-note = 一份 PDF，每張卡片都在托盤中的位置上。
on-pictures = 卡片，用其他方式列印
on-pictures-note = 每一面一張圖片，供範本或您自己的軟體使用。
on-fold = 紙張，對折
on-fold-note = 兩面並排，剪下來即可。
on-sheets = 紙張，雙面列印
on-sheets-note = 正面在一頁，背面在下一頁。
tray = 托盤
tray-without-m = { $tray }，沒有「Disc Tray M」
tray-second = { $tray }，第二種配置
tray-own = 我們自己的托盤
tray-unmeasured = 請先測量這個托盤。
set-up-tray = 設定此托盤
size = 尺寸
size-card = 卡片，86 × 54 公釐
size-neck = 掛在頸上，86 × 120 公釐
say-since = 註明何時成為會員
make-tags = 製作名牌
making = 正在製作…
no-tag-made = 沒有製作任何名牌。
not-possible = 這些人現在不能有名牌：
changed-since = 這些人現在用別的名字，或有別的使用者名稱：
leave-out = 不包括這些人

## Tags that were made

made-before = 以前製作的
made-on = 製作於{ DATETIME($made, dateStyle: "medium", timeStyle: "short") }
made-by = 由 { $name } 製作，{ DATETIME($made, dateStyle: "medium", timeStyle: "short") }

## Printing cards in a tray

drawing = 正在繪製…
not-drawn = 無法產生檔案。
step-open = 下載 PDF，用 PDF 軟體開啟。不要從瀏覽器列印，瀏覽器可能會改變尺寸。
setting-paper = 紙張尺寸
setting-feed = 紙張來源
setting-kind = 紙張類型
setting-under = { $kind }，在「{ $menu }」中
setting-scale = 縮放
setting-pages = 頁面
one-by-one = 一次一張
setting-borderless = 無邊界
off = 關閉
canon-hint = 沒有這些紙張可選？可能是因為印表機使用 Wi-Fi。請用傳輸線連接。
step-output-tray = 把印表機的出紙托盤推進去。
step-door-closed = 讓托盤的小門保持關閉。
step-open-slot = 打開放托盤的插口。
step-wait = 等到列印頭停下來。
step-wait-long = 等到列印頭完全停下來，可能要半分鐘。列印頭移動時放入托盤，可能會把它弄壞。
step-insert = 把托盤推到底，不要用力。
step-insert-straight = 把托盤放正推入，讓兩側的箭頭對齊。
step-when-asked = 印表機要求放入托盤時，再放進去。
step-when-screen-asks = 印表機螢幕要求放入托盤時，把托盤推到底，不要用力。然後在螢幕上選擇「OK」。
step-yellow-light = 黃燈閃爍時，按電源鍵下面的大按鈕。

## Printing from a page

open-print-page = 開啟列印頁面
print-now = 列印
print-by-menu = 要列印此頁，請在瀏覽器選單中選擇「列印」。
print-tray = PDF 更精確：瀏覽器可能會改變尺寸，或選用別的紙張。如果列印此頁，請選擇 100%、無邊界，以及 { $width } × { $height } 的紙張。
print-signed-out = 請先在這裡登入，再重新開啟此頁。
print-without = 沒有 JavaScript 時，有一個頁面可供列印。
