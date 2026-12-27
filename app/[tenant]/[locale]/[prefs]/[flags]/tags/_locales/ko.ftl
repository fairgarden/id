# The pages for whoever makes name tags. Name no office or committee: each organization has its own.
# Write inches with millimeters beside them in English, and millimeters elsewhere.

## On the tag itself

member-since = { $month }부터 회원
scan-this = 코드를 스캔하거나 다음 주소로 가세요

## Whom to make them for

lede = 회원용 이름표를 카드나 종이로 만듭니다. 뒷면의 코드는 회원의 페이지로 연결됩니다.
whose = 누구의 이름표인가요?
look-for = 이름의 일부
find = 사람 찾기
wanting = 이름표가 없거나 예전 이름표를 가진 분
found = { $count ->
   *[other] { $count }명을 찾았습니다
}
found-so-far = { $count ->
   *[other] 지금까지 { $count }명을 찾았습니다
}
found-none-yet = 지금까지 찾은 분이 없지만, 아직 다 살펴보지 않았습니다.
wanting-none = 지금 새 이름표가 필요한 분이 없습니다.
found-none = 그 이름으로 찾은 분이 없습니다.
members-unknown = 누가 회원인지 알아내지 못해 아무도 표시하지 않았습니다. 잠시 후 다시 시도해 주세요.
not-here = 찾는 분이 없나요? 이름표는 사용자 이름이 있는 정상 회원을 위한 것입니다.
comma = { ", " }
unnamed = { $count ->
   *[other] 이름이 표시되지 않은 { $count }명
}
name-checked = 이름 확인됨
name-unchecked = 이름 확인 안 됨
name-locked = 잠김
tag-made = { DATETIME($made, dateStyle: "medium") }에 이름표 만듦
tag-outdated = 이름표가 예전 것임
color-blue = 파란색 이름표
color-green = 초록색 이름표
color-yellow = 노란색 이름표
color-orange = 주황색 이름표
color-red = 빨간색 이름표
color-purple = 보라색 이름표
unchecked-note = 아무도 확인하지 않은 이름으로도 이름표를 만들 수 있습니다. 사람들이 그 이름으로 아는지 확인해 주세요.
show-more = 더 보기
picked = { $count }명 선택
clear-picks = 모두 지우기
at-most = 한 번에 { $most }명의 이름표를 만들 수 있습니다.
pick-somebody = 먼저 사람을 선택해 주세요.

## Where there is nothing to show

unknown-title = 지금은 이름표를 만들 수 없습니다.
unknown-note = 여기서 이름표를 만들 수 있는 분인지 알아내지 못했습니다. 잠시 후 다시 시도해 주세요.
unknown-members = 누가 회원인지 알아내지 못했습니다. 잠시 후 다시 시도해 주세요.
unknown-color = 이곳의 이름표가 무슨 색인지 알아내지 못했습니다. 잠시 후 다시 시도해 주세요.
not-yours = 여기서는 다른 사람이 하는 일입니다.
unproven = 본인의 이메일 주소를 인증하면 여기서 이름표를 만들 수 있습니다.
none-such = 그런 이름표가 없습니다.

## What they are printed on

cards-or-paper = 카드 또는 종이
on-what = 어디에 인쇄하나요?
on-tray = 프린터 트레이에 넣은 카드
on-tray-note = 카드마다 트레이의 자리에 맞춘 PDF입니다.
on-pictures = 다른 방법으로 인쇄하는 카드
on-pictures-note = 서식이나 다른 프로그램에 쓸 앞면과 뒷면 그림입니다.
on-fold = 접는 종이
on-fold-note = 양면을 나란히 인쇄해 오려 냅니다.
on-sheets = 양면 인쇄 종이
on-sheets-note = 한 페이지에 앞면, 다음 페이지에 뒷면입니다.
tray = 트레이
tray-without-m = { $tray }, “Disc Tray M” 없음
tray-second = { $tray }, 두 번째 배치
tray-own = 우리 트레이
tray-unmeasured = 먼저 이 트레이의 치수를 입력해 주세요.
set-up-tray = 이 트레이 설정
size = 크기
size-card = 카드, 86 × 54mm
size-neck = 목에 거는 이름표, 86 × 120mm
say-since = 언제부터 회원인지 표시
make-tags = 이름표 만들기
making = 만드는 중…
no-tag-made = 이름표를 만들지 못했습니다.
not-possible = 지금은 이름표를 만들 수 없는 분:
changed-since = 이제 다른 이름이나 다른 사용자 이름을 쓰는 분:
leave-out = 제외하기

## Tags that were made

made-before = 이전에 만든 이름표
made-on = { DATETIME($made, dateStyle: "medium", timeStyle: "short") }에 만듦
made-by = { $name }, { DATETIME($made, dateStyle: "medium", timeStyle: "short") }에 만듦

## Printing cards in a tray

drawing = 그리는 중…
not-drawn = 파일을 만들지 못했습니다.
step-open = PDF를 다운로드해 PDF 프로그램에서 여세요. 브라우저는 크기를 바꿀 수 있으니 브라우저에서 인쇄하지 마세요.
setting-paper = 용지 크기
setting-feed = 용지 공급
setting-kind = 용지 종류
setting-under = “{ $menu }”의 { $kind }
setting-scale = 배율
setting-pages = 페이지
one-by-one = 한 번에 하나씩
setting-borderless = 테두리 없음
off = 끔
canon-hint = 이 용지가 목록에 없나요? 프린터가 Wi-Fi로 연결된 탓일 수 있습니다. 케이블로 연결하세요.
step-output-tray = 프린터의 출력 트레이를 밀어 넣으세요.
step-door-closed = 트레이용 문은 닫아 두세요.
step-open-slot = 트레이를 넣는 입구를 여세요.
step-wait = 프린트 헤드가 멈출 때까지 기다리세요.
step-wait-long = 프린트 헤드가 완전히 멈출 때까지 기다리세요. 30초쯤 걸릴 수 있습니다. 움직이는 동안 트레이를 넣으면 헤드가 고장 날 수 있습니다.
step-insert = 힘을 주지 않고 들어가는 데까지 트레이를 넣으세요.
step-insert-straight = 양쪽 화살표가 맞도록 트레이를 똑바로 넣으세요.
step-when-asked = 프린터가 트레이를 넣으라고 하면 넣으세요.
step-when-screen-asks = 프린터 화면에서 트레이를 넣으라고 하면 힘을 주지 않고 들어가는 데까지 넣으세요. 그런 다음 화면에서 “OK”를 선택하세요.
step-yellow-light = 노란 불이 깜박이면 전원 버튼 아래의 큰 버튼을 누르세요.

## Printing from a page

open-print-page = 인쇄용 페이지 열기
print-now = 인쇄
print-by-menu = 이 페이지를 인쇄하려면 브라우저 메뉴에서 “인쇄”를 선택하세요.
print-tray = PDF가 더 정확합니다. 브라우저는 크기를 바꾸거나 다른 용지를 고를 수 있습니다. 이 페이지를 인쇄한다면 100%, 여백 없음, { $width } × { $height } 용지를 선택하세요.
print-signed-out = 먼저 여기서 로그인한 뒤 이 페이지를 다시 여세요.
print-without = JavaScript 없이 인쇄할 수 있는 페이지가 있습니다.
