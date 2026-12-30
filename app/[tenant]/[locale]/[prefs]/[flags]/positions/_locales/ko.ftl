# The pages for whoever writes down who holds which position. What a position is called is never translated:
# it comes from the organization’s own documents. “Meetings” is the name of a service.

## All of them

lede = 각 직책을 누가 맡고 있는지 보여 줍니다. 단체의 다른 서비스도 이 목록을 따릅니다.
by-hand = 이 목록은 직접 관리합니다.
by-hand-until = Meetings에서 선거가 열리고 나면 선출직은 그곳에서만 바뀝니다.
by-meetings = 선출직은 모임에서 바뀝니다. 나머지는 직접 관리합니다.
meetings-link = Meetings로 이동
may-until = { DATETIME($on, dateStyle: "long") }에 { $person } 님이 시작하기 전까지는 계속 직책을 바꿀 수 있습니다.
only-give = 이제 단체의 문서는 이 목록을 다른 분에게 맡깁니다. 아직 맡을 분이 필요한 직책: { $positions }. 지금까지 이 목록을 관리하셨으므로 이 직책을 다른 회원에게 맡길 수 있습니다. 여기서 바꿀 수 있는 것은 이것뿐이며, 그분이 시작할 때까지만 가능합니다.
usual = 단체의 문서에 어떤 직책이 있는지 나와 있지 않아, 흔히 있는 직책을 표시합니다.
officers = 임원
board = 이사회
executive = 집행위원회
others = 그 밖의 직책
row-give = 이 직책 맡기기
row-change = 변경
row-see = 보기

## About one position

vacant = 이 직책을 맡은 사람이 없습니다.
held = { $person }
held-from = { $person }, { DATETIME($from, dateStyle: "medium") }부터
held-until = { $person }, { DATETIME($until, dateStyle: "medium") }까지
held-from-until = { $person }, { DATETIME($from, dateStyle: "medium") }부터 { DATETIME($until, dateStyle: "medium") }까지
held-begins = { $person }, { DATETIME($from, dateStyle: "medium") }부터 맡을 예정
held-begins-until = { $person }, { DATETIME($from, dateStyle: "medium") }부터 { DATETIME($until, dateStyle: "medium") }까지 맡을 예정
from = { DATETIME($from, dateStyle: "long") }부터
from-until = { DATETIME($from, dateStyle: "long") }부터 { DATETIME($until, dateStyle: "long") }까지
until = { DATETIME($until, dateStyle: "long") }까지
begins = { DATETIME($from, dateStyle: "long") }부터 맡을 예정
begins-until = { DATETIME($from, dateStyle: "long") }부터 { DATETIME($until, dateStyle: "long") }까지 맡을 예정
from-unknown = 언제부터인지 알 수 없습니다.
somebody = 여기에 이름이 없는 사람
waiting-count = { $count ->
   *[other] 아직 가입하지 않은 사람 { $count }명
}
elected = 선출직
gone = 문서에 더 이상 없음
term = { $years ->
   *[other] 임기 { $years }년
}
seats = { $seats ->
   *[other] 정원 { $seats }명
}

## One that is not listed

another = 다른 직책
another-note = 목록에 없는 직책을 위한 것입니다. 단체는 공구 창고 관리인처럼 원하는 직책을 무엇이든 둘 수 있습니다.
another-name = 직책 이름
another-open = 계속

## Nothing to see

not-yours-title = 직책은 다른 사람이 기록합니다
not-yours-note = 본인의 직책은 내 정보에 있습니다. 누가 직책을 기록할 수 있는지는 단체의 문서에 따라 정해집니다.
prove-first = 누가 어떤 직책을 맡고 있는지 보거나 바꾸려면 먼저 이메일 주소를 인증해야 합니다. 권한이 있는지는 그다음에 확인됩니다.
none-such = 그런 직책이 없습니다.
unknown-title = 무엇을 바꾸실 수 있는지 알아내지 못했습니다
unknown-note = 여기에 필요한 서비스가 응답하지 않았습니다. 잠시 후 다시 시도해 주세요.
