# The pages for people who check other people's details: names, and addresses.
# Name no office or committee: each organization has its own.

queue-lede = 사람들이 확인을 요청한 정보이며, 오래된 것부터 나옵니다. 열면 내용을 볼 수 있습니다.
queue-none = 대기 중인 요청이 없습니다.
queue-none-note = 새 요청이 여기에 표시됩니다.
# Variables:
#   $at (Date) - When they asked.
asked-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") } 요청
# After the detail's name, of one that somebody can only change by asking.
asks-change = 잠긴 정보의 변경
# In place of the name of somebody who has given none.
nameless = 이름이 없는 사람
unknown-title = 지금은 확인할 수 없습니다.
unknown-note = 여기서 정보를 확인할 수 있는 분인지 알아내지 못했습니다. 잠시 후 다시 시도해 주세요.
not-yours = 여기서는 다른 사람이 하는 일입니다.
gone = 확인할 내용이 없습니다. 요청이 취소되었을 수 있습니다.
show-more = 더 보기({ $count }개 남음)

## One detail

request-title = 정보 확인하기
answer = 확인 결과가 어떤가요?
answer-right = 맞습니다
# Of a change that somebody asks for.
answer-accept = 변경 내용이 맞습니다
answer-wrong = 틀리며, 올바른 내용을 압니다
answer-none = 확인하지 못했습니다
# Of a preferred name, which only the person themselves chooses.
answer-known = 사람들이 이 이름으로 압니다
answer-other = 다른 이름이 필요합니다
how = 어떻게 확인했나요?
how-letter = 편지가 도착했고, 편지에 적힌 단어를 말해 주었습니다
how-official-mail = 그 주소로 공식 우편물이 도착했습니다
how-document = 운전면허증 또는 다른 신분증
how-document-address = 이 주소가 적힌 운전면허증 또는 다른 신분증
how-voided-check = 무효 처리된 수표
how-payment = 본인이 보낸 결제에 적힌 이름
how-in-use = 여기 사람들이 이 이름으로 부릅니다
how-in-person = 본인이 직접 말해 주었습니다
how-other = 다른 방법
how-other-said = 어떤 방법인가요?
how-other-note = 몇 마디로 적어 주세요. 본인이 자신의 계정에서 읽게 됩니다. 서류의 내용이나 번호는 적지 마세요.
how-other-missing = 어떻게 확인했는지 적어 주세요.
correction-same = 이미 저장되어 있는 내용입니다. 맞다면 다음을 선택해 주세요: “{ $answer }”
correction-asked = 본인이 요청한 내용입니다. 맞다면 다음을 선택해 주세요: “{ $answer }”
correction-kept = 이미 저장되어 있는 내용입니다. 그대로 두려면 다음을 선택하고 이유를 적어 주세요: “{ $answer }”
reason = 이유
reason-note = 본인이 자신의 계정에서 읽게 됩니다.
reason-missing = 이유를 적어 주세요.
lock = 잠그기
lock-note = 본인이 직접 바꿀 수 없게 됩니다. 변경을 요청하면 다른 사람이 받아들입니다.
save-answer = 답변 저장
seen-by = 본인에게 처리한 내용과 함께 회원님의 이름 “{ $name }”이(가) 보입니다.
told = 저장되었습니다. 처리되었다는 이메일이 본인에게 전송됩니다.
changed = 연 뒤에 바뀌어 아무것도 저장되지 않았습니다. 지금 상태를 보여 드립니다. 살펴본 뒤 다시 답해 주세요. 입력하신 내용은 그대로 있습니다.
answered-title = 이미 답변이 끝났습니다.
answered-note = 여기에 입력하신 내용은 저장되지 않았습니다.
came-accepted = 변경이 받아들여졌습니다.
came-refused = 변경이 받아들여지지 않았습니다.
came-nothing = 확인하지 못했습니다.
were-told = 본인에게 이메일로 알렸습니다. 본인은 자신의 계정에서 이 내용과 누가 처리했는지 읽을 수 있습니다.
# Buttons.
lock-now = 잠그기
unlock-now = 잠금 해제
make-tag = 이름표 만들기
too-many-picked = 이미 { $count }명을 선택했습니다. 그 이름표를 먼저 인쇄한 뒤 이 이름표를 만드세요.

## Giving somebody a username

# A username is what services have for somebody in the address of their page, such as “maya-o”. It is made of
# the name they go by, and they ask here where that one is somebody else’s.
# Variables:
#   $username (String) - The one that their name makes.
username-theirs = 이 이름으로 만든 “{ $username }”은(는) 이미 사용 중입니다.
username-none-made = 이 이름으로는 사용자 이름을 만들 수 없습니다.
answer-username = 이 사람이 쓸 수 있는 이름이 있나요?
answer-given = 이것을 쓸 수 있습니다
given-username = 사용자 이름
given-note = 이름과 비슷하게 지어 주세요. 글자와 하이픈만 쓰고 숫자는 넣지 마세요.
# Variables:
#   $username (String) - As it will be, of what was typed.
given-becomes = 결과: “{ $username }”
given-missing = 한 가지 문자와 하이픈으로, 숫자 없이 적어 주세요.
given-taken = “{ $username }”은(는) 이미 사용 중입니다. 다른 것을 시도해 주세요.
given-unavailable = 지금은 누구에게도 사용자 이름을 줄 수 없습니다. 잠시 후 다시 시도해 주세요.

## Putting something right with nobody having asked

person-lede = 컴퓨터를 쓰지 않는 분을 위한 페이지입니다. 이메일 주소 전체를 입력해 주세요.
open-record = 기록 열기
person-none = 그 주소로 된 계정이 없거나, 바로잡을 수 있는 내용이 없습니다.
put-right = 바로잡기

locked-lede = 요청해야만 바꿀 수 있는 정보입니다. 잠금을 해제하면 본인이 다시 직접 바꿀 수 있습니다.
locked-none = 잠긴 정보가 없습니다.
locked-none-note = 해제할 수 있는 정보가 잠기면 여기에 표시됩니다.
unlock-title = 이 정보의 잠금을 해제할까요?
unlock-note = 본인이 다시 직접 바꿀 수 있게 되며, 이메일로 안내됩니다.
unlocked-already = 이미 잠금이 해제되어 있었습니다.
locked-again = 아직 잠겨 있습니다. 이 페이지를 연 뒤에 잠금이 해제되었다가 다시 잠겼습니다. 그래도 해제하려면 다시 선택해 주세요: “{ $action }”
