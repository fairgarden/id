# The page of one position. What it is called is never translated: it comes from the organization’s own documents.

## About one position

you = 본인

## The page of one position

trail = 이 페이지의 위치
trail-more = 더 많은 단계
holders = 맡고 있는 사람
elected-elsewhere = 선출직이므로 여기가 아니라 모임에서 바뀝니다.
gone = 단체의 문서에 이 직책이 더 이상 없습니다.
gone-end = 아직 맡고 있는 분이 있으면 여기서 끝낼 수 있습니다.
not-yours = 누가 이 직책을 맡는지는 다른 사람이 기록합니다.
at-meeting = { $meeting }, { DATETIME($on, dateStyle: "long") }.
minutes = 회의록 읽기
decided-since = 이 직책에 선출된 사람도 있습니다. { $meeting }, { DATETIME($on, dateStyle: "long") }.
end = 끝내기…
waits = 이 주소로 가입하면 직책을 맡게 됩니다.
stop-waiting = 취소하기…

## Giving it to somebody

give = 이 직책 맡기기
give-more = 다른 사람에게 맡기기
seats-taken = { $seats ->
   *[other] 정원 { $seats }명이 모두 찼습니다. 직책을 맡기면 지금 맡고 있는 사람 중 한 명을 대신하게 됩니다.
}
member = 회원
member-note = 부르는 이름의 일부 또는 사용자 이름을 입력해 주세요.
find = 회원 찾기
find-again = 다른 사람 찾기
found = { $count ->
   *[other] { $count }명을 찾았습니다
}
found-more = 더 있습니다. 이름을 더 길게 입력하시면 찾을 수 있습니다.
found-none = 그 이름으로 찾은 분이 없습니다. 정상 회원에게만 직책을 맡길 수 있습니다.
choose = 선택
give-to = { $position }: { $person }
place = 지금 맡고 있는 사람
in-place = { $person } 대신(임기가 끝남)
in-place-to-come = { $person } 대신(아직 시작하지 않음)
as-well = { $person }와(과) 함께
as-well-all = 지금 맡고 있는 모든 사람과 함께
first-day = 첫날
first-day-note = 오늘이면 비워 두세요.
first-day-note-place = 누군가를 대신하는 경우, 그 전까지는 그분이 직책을 맡습니다.
term-ends = 임기 마지막 날
term-ends-note = 정해진 날이 없으면 비워 두세요. 그날이 지나도 여기서 끝낼 때까지 계속 맡습니다.
term-said = { $years ->
   *[other] 문서에는 { $years }년으로 나와 있습니다.
}
give-now = 직책 맡기기

## The question before something ends

end-trail = 끝내기
end-title = { $person } 님이 이제 이 직책을 맡지 않나요? { $position }
end-lede = 오늘 끝납니다. 직책을 맡았던 사실과 언제까지였는지는 기록에 남습니다.
end-own = 본인이 맡은 직책입니다. 끝내고 나면 누가 무엇을 맡는지 기록하지 못하실 수 있습니다.
end-how = 어떻게 끝났나요?
end-term-over = 임기가 끝났습니다
end-resigned = 사임했습니다
end-removed = 해임되었습니다
keep = 끝내지 않고 돌아가기
stop-title = { $email }에 맡긴 직책을 취소할까요? { $position }
stop-lede = 이 주소로 가입해도 직책을 맡지 않게 됩니다.
stop-now = 취소하기
stop-keep = 취소하지 않고 돌아가기
withdraw-title = { $person } 님에게 맡긴 직책을 취소할까요? { $position }
withdraw-lede = { DATETIME($from, dateStyle: "long") }부터 맡을 예정이었지만 맡지 않게 됩니다. 직책을 맡겼던 사실은 기록에 남습니다.

## Everybody who ever held it, the newest first. Each is one sentence, and the day is under it.

history = 기록
history-none = 아직 기록이 없습니다.
was-elected = { $person }: 선출됨
was-filled = { $person }: 모임에서 맡음
was-given = { $person }: 맡음
was-founding = { $person }: 이 기록을 시작할 때 맡고 있었음
was-over = { $person }: 임기가 끝남
was-resigned = { $person }: 사임함
was-removed = { $person }: 해임됨
was-never = { $person }: 시작하지 않음
taken-back = 없었던 일입니다. 회의록이 고쳐졌습니다.
on-day = { DATETIME($on, dateStyle: "long") }
since-unknown = 이 기록을 시작하기 전부터
written-by = { $name } 님이 { DATETIME($at, dateStyle: "medium") }에 기록함
written = { DATETIME($at, dateStyle: "medium") }에 기록함

## What became of it

told-given = 직책을 맡겼습니다.
told-given-later = 기록했습니다. 첫날부터 직책을 맡습니다.
told-handed = 직책을 넘겼고, 두 임기가 모두 기록되었습니다.
told-handed-later = 기록했습니다. 그 첫날에 직책이 넘어가고, 그때까지는 바뀌는 것이 없습니다.
told-ended = 직책이 끝났고, 기록되었습니다.
told-withdrawn = 취소했습니다. 이분은 직책을 시작하지 않습니다.
told-stopped = 취소했습니다. 이제 그 주소로 가입해도 아무도 이 직책을 맡지 않습니다.
nothing-changed = 바뀐 것이 없습니다.
why-changed = 이 페이지를 열어 두신 동안 다른 사람이 바꾸었습니다. 지금은 이렇습니다.
why-elected = 선출직이므로 모임에서 바뀝니다.
why-holds = 이미 이 직책을 맡고 있습니다. 새 임기라면 지금 임기를 대신하도록 맡겨 주세요.
why-seats = 그날에는 정원이 모두 찼습니다.
why-not-member = 정상 회원에게만 직책을 맡길 수 있는데, 이분은 지금 정상 회원이 아닙니다.
why-not-themselves = 이 직책은 자신에게 맡길 수 없습니다. 맡은 사람이 그때부터 이 목록을 관리하기 때문입니다. 다른 회원을 골라 주세요.
why-over = 이미 끝난 직책입니다.
why-last = 그러고 나면 누가 어떤 직책을 맡는지 기록할 사람이 없습니다. 먼저 기록할 수 있는 직책을 다른 사람에게 맡겨 주세요.
why-until = 임기 마지막 날이 첫날보다 빠릅니다.
why-before = 첫날이 그 전까지 직책을 맡는 사람의 첫날보다 빠릅니다.
why-too-long = 직책 이름이 너무 깁니다. 최대 { $most }자까지 쓸 수 있습니다.
why-another = 이미 그 이름을 쓰는 다른 직책이 있습니다.
why-several = 그 이름을 쓰는 직책이 둘 이상 있습니다. 직책 목록에서 골라 주세요.
all-positions = 모든 직책
why-missing = 비어 있거나 날짜가 아닌 항목이 있습니다. 다시 시도해 주세요.
why-refused = 이 일은 다른 사람이 기록합니다.
why-documents = 단체의 문서를 보관하는 서비스에서 아직 문서가 오지 않았습니다. 잠시 후 다시 시도해 주세요.
why-signed-out = 로그아웃된 상태였습니다. 로그인한 다음 다시 시도해 주세요.
