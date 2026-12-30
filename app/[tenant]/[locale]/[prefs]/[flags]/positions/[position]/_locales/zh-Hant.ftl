# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = 您

## The page of one position

trail = 此頁面的位置
trail-more = 更多層級
holders = 由誰擔任
elected-elsewhere = 這是選舉產生的職務，因此在會議上變更，而不是在這裡。
gone = 您組織的文件中已不再有此職務。
gone-end = 如果仍有人擔任，您可以在這裡結束。
not-yours = 由誰擔任此職務，由其他人登記。
at-meeting = { $meeting }，{ DATETIME($on, dateStyle: "long") }。
minutes = 閱讀會議紀錄
decided-since = 另有人當選此職務：{ $meeting }，{ DATETIME($on, dateStyle: "long") }。
end = 結束…
waits = 用此電子郵件地址註冊後，對方就會擔任此職務。
stop-waiting = 收回…

## Giving it to somebody

give = 指派此職務
give-more = 指派給其他人
seats-taken = { $seats ->
   *[other] 共 { $seats } 個名額，都已有人擔任。您指派的人會接替其中一位現任者。
}
member = 會員
member-note = 對方常用名字的一部分，或使用者名稱。
find = 尋找會員
find-again = 尋找其他人
found = { $count ->
   *[other] 找到 { $count } 人
}
found-more = 還有更多。請輸入更完整的名字來尋找。
found-none = 沒有找到叫這個名字的人。只有資格良好的會員才能擔任職務。
choose = 選擇
give-to = { $position }：{ $person }
place = 現任者
in-place = 接替 { $person }，其任期已結束
in-place-to-come = 接替 { $person }，其任期尚未開始
as-well = 與 { $person } 一同擔任
as-well-all = 與所有現任者一同擔任
first-day = 第一天
first-day-note = 如果是今天，請留空。
first-day-note-place = 如果是接替某人，在此之前仍由那個人擔任。
term-ends = 任期結束日
term-ends-note = 如果沒有確定的日期，請留空。過了這一天仍會繼續擔任，直到在這裡結束。
term-said = { $years ->
   *[other] 您的文件寫明為 { $years } 年。
}
give-now = 指派職務

## The question before something ends

end-trail = 結束
end-title = { $person } 不再擔任此職務了嗎？{ $position }
end-lede = 今天結束。擔任過此職務以及到何時為止，都會留在紀錄中。
end-own = 這是您自己的職務。結束之後，您可能無法再登記由誰擔任哪個職務。
end-how = 是怎麼結束的？
end-term-over = 任期已滿
end-resigned = 本人辭職
end-removed = 遭到免職
keep = 不結束，返回
stop-title = 要從 { $email } 收回此職務嗎？{ $position }
stop-lede = 用此電子郵件地址註冊的人將不會擔任此職務。
stop-now = 收回
stop-keep = 不收回，返回
withdraw-title = 要從 { $person } 收回此職務嗎？{ $position }
withdraw-lede = 此人原定從 { DATETIME($from, dateStyle: "long") } 起擔任，今後不會擔任。曾經指派過此職務，會留在紀錄中。

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = 歷史紀錄
history-none = 還沒有任何紀錄。
was-elected = { $person } 當選
was-filled = 會議指派 { $person } 擔任
was-given = { $person } 獲得指派
was-founding = 開始記錄時由 { $person } 擔任
was-over = { $person } 的任期結束
was-resigned = { $person } 辭職
was-removed = { $person } 遭到免職
was-never = { $person } 從未開始任職
taken-back = 此事並未發生：會議紀錄已更正。
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = 在開始記錄之前
written-by = 由 { $name } 登記，{ DATETIME($at, dateStyle: "medium") }
written = 登記於 { DATETIME($at, dateStyle: "medium") }

## What became of it

told-given = 職務已指派。
told-given-later = 已登記。此人從第一天起擔任此職務。
told-handed = 職務已交接，兩個任期都已記錄。
told-handed-later = 已登記。職務將在那個第一天交接，在此之前沒有任何變化。
told-ended = 已結束，並已記錄。
told-withdrawn = 已收回。此人不會開始任職。
told-stopped = 已收回。用該電子郵件地址註冊的人不會再得到此職務。
nothing-changed = 沒有任何變更。
why-changed = 您開啟此頁面期間，其他人做了變更。現在的情況如下。
why-elected = 這是選舉產生的職務，因此在會議上變更。
why-holds = 對方已經擔任此職務。如果是新的任期，請用它來接替現在的任期。
why-seats = 那一天所有名額都已有人擔任。
why-not-member = 只有資格良好的會員才能擔任職務，而對方目前不是。
why-not-themselves = 您不能把此職務指派給自己：擔任此職務的人從那時起維護這份名單。請選擇其他會員。
why-over = 此職務早已結束。
why-last = 這樣一來，就沒有人能登記由誰擔任哪個職務了。請先把有此權限的職務指派給其他人。
why-until = 任期結束日早於第一天。
why-before = 第一天早於在此之前擔任者的第一天。
why-too-long = 職務名稱太長。最多可有 { $most } 個字。
why-another = 已有另一個職務叫這個名稱。
why-several = 有多個職務叫這個名稱。請在職務清單中選擇。
all-positions = 所有職務
why-missing = 有內容留空，或不是日期。請再試一次。
why-refused = 此事由其他人登記。
why-documents = 保管您組織文件的服務尚未將文件傳送過來。請過一會兒再試。
why-signed-out = 您當時已登出。請登入後再試一次。
