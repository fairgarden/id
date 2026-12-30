## Their details

shown-preferred = 다른 사람에게는 법적 이름 대신 “{ $name }”(으)로 보입니다.
shown-legal = 다른 사람에게 법적 이름이 보입니다.
shown-when = 변경하신 내용은 저장하신 뒤 곧, 또는 다음에 그 서비스에 로그인하실 때 반영됩니다.
language-note = 저희가 연락드릴 때 이 언어를 사용합니다. 프로필을 공유하시는 서비스에서도 이 언어로 안내해 드릴 수 있습니다.
mailing-address = 우편 주소
residential-address = 거주지 주소
same-as-mailing = 우편 주소와 같음
save-details = 내 정보 저장
check-this = 이 항목을 확인해 주세요.
saved = 저장되었습니다.
locked-meanwhile = 여기서 정보를 확인하는 사람이 바꾸신 정보를 잠갔기 때문에 아무것도 저장되지 않았습니다. 그 옆의 “{ $action }”을(를) 선택하면 입력하신 내용이 있습니다. 그런 다음 나머지를 저장해 주세요.
changed-meanwhile = 이 페이지를 연 뒤에 계정이 바뀌어 아무것도 저장되지 않았습니다. 지금 상태와 입력하신 내용을 함께 보여 드립니다. 살펴본 뒤 다시 저장해 주세요.

## How each detail stands, and asking to have it checked

# Of a detail they have not filled in.
standing-none = 아직 인증할 내용이 없습니다
standing-waiting = 확인을 기다리는 중
# After “Verified”, of a detail they cannot change by themselves, and what they asked for instead.
standing-change = 잠김. 변경 요청이 대기 중입니다.
standing-tag = 잠김. 이름표에 적혀 있습니다.
standing-legal = 잠김. 법적 이름을 사용 중입니다.
standing-unsaved = 저장하면 더 이상 인증된 상태가 아닙니다.
# Buttons.
ask-check = 인증 요청
ask-change = 변경 요청
see-change = 변경 내용 보기
cancel-request = 요청 취소
see-why = 이유 보기
send-request = 요청 보내기
# Before they ask: who will see what.
ask-note = { $which ->
    [none] 여기서 정보를 확인하는 사람은 저장된 이 정보만 봅니다.
    [legal] 여기서 정보를 확인하는 사람은 저장된 이 정보와, 선호하는 이름이 없으므로 회원님의 법적 이름 “{ $name }”만 봅니다.
   *[preferred] 여기서 정보를 확인하는 사람은 저장된 이 정보와 회원님이 쓰는 이름 “{ $name }”만 봅니다.
} 다른 정보는 보지 않습니다. { $how ->
    [letter] 편지를 보낼 수 있습니다.
   *[show] 무언가를 보여 달라고 할 수 있습니다.
}
ask-note-preferred = 여기서 정보를 확인하는 사람이 이 이름을 보고, 사람들이 회원님을 이 이름으로 아는지 알려 줍니다.
change-note = 이 정보는 확인된 그대로 유지되도록 잠겨 있습니다. 여기서 정보를 확인하는 사람이 변경을 받아들일 때까지 서비스에는 지금 내용이 전달됩니다. 공유는 언제든지 중단할 수 있습니다.
change-note-tag = 이름표가 맞게 유지되도록 이름표의 이름은 잠겨 있습니다. 여기서 정보를 확인하는 사람이 변경을 받아들일 때까지 서비스에는 이 이름이 전달됩니다. 공유는 언제든지 중단할 수 있습니다.
change-seen = { $which ->
    [none] 여기서 정보를 확인하는 사람은 지금 내용과 요청한 내용을 봅니다.
    [legal] 여기서 정보를 확인하는 사람은 지금 내용과 요청한 내용, 그리고 선호하는 이름이 없으므로 회원님의 법적 이름 “{ $name }”을(를) 봅니다.
   *[preferred] 여기서 정보를 확인하는 사람은 지금 내용과 요청한 내용, 그리고 회원님이 쓰는 이름 “{ $name }”을(를) 봅니다.
}
change-empty = 삭제를 요청하려면 비워 두세요.
request-sent = 요청을 보냈습니다.
request-canceled = 요청을 취소했습니다.
ask-stale = 페이지를 연 뒤에 바뀌었습니다. 지금 상태와 입력하신 내용을 함께 보여 드립니다. 살펴본 뒤 다시 보내 주세요.
ask-unlocked = 이제 잠금이 해제되어 직접 바꿀 수 있습니다. 이 창을 닫으면 입력하신 내용이 페이지에 있으니 저장해 주세요.

## Their username

# A username is what services have for somebody in the address of their page, such as “maya-o”, and what is
# on their name tag. It is made of the name they go by: nobody types one. Under its heading, “Username”:
username-note = 서비스는 이것을 내 페이지 주소와 이름표에 쓸 수 있습니다. 사용하시는 이름으로 만들어지며, 이름이 바뀌면 함께 바뀝니다.
username-unproven = 이 페이지 위쪽에서 이메일 주소를 인증하시면 사용자 이름을 가질 수 있습니다.
username-legal = 이렇게 하면 내 페이지 주소를 아는 사람이나 이름표를 보는 사람에게 법적 이름이 보입니다.
# Of one that is somebody else’s. Say no more about whose, and nothing that sounds like their fault.
username-taken = 이미 이 이름을 쓰는 사람이 있으니, 구별할 방법을 선택해 주세요.
username-too-many = 지금까지 사용자 이름을 여러 번 바꾸셨습니다. 전에 쓰던 이름으로 돌아가거나, 여기서 정보를 확인하는 사람에게 요청해 주세요.
username-not-made = 이 이름으로는 사용자 이름을 만들 수 없습니다. 다른 이름을 쓰거나, 여기서 정보를 확인하는 사람에게 요청해 주세요.
username-unavailable = 사용자 이름을 알아내지 못했습니다. 잠시 후 이 페이지를 다시 열어 주세요.
username-too-many-tries = 이미 쓰는 사람이 있는 이름을 여러 번 시도하셨습니다. { DATETIME($at, timeStyle: "short") }부터 다시 시도하실 수 있습니다.
username-asked = 여기서 정보를 확인하는 사람이 사용자 이름을 찾아 드립니다.
tag-made = { DATETIME($made, dateStyle: "long") }에 이름표를 만들었습니다.
# In place of a username.
username-none = 아직 없음
# After a username, in small letters. Keep each short: there is room for one line on a phone.
username-is-taken = 이미 사용 중
username-not-used = 쓰지 않음
username-once-saved = 저장 후, 쓰는 사람이 없으면
username-once-verified = 인증 후, 쓰는 사람이 없으면
username-waiting = 답변 대기 중
# Buttons.
use-it = 이 이름 쓰기
use-another-name = 다른 이름 쓰기
get-username = 사용자 이름 받기
use-legal-name = 내 법적 이름 쓰기
# After “Saved.”, when the name they saved makes one that is somebody else’s.
username-taken-now = 이미 그 이름을 쓰는 사람이 있어서 아직 사용자 이름이 없습니다. 이 페이지의 “사용자 이름”을 확인해 주세요.
username-legal-now = 그 이름을 쓰면 사용자 이름에 법적 이름이 보이게 되어 아직 사용자 이름이 없습니다. 이 페이지의 “사용자 이름”을 확인해 주세요.
username-none-now = 그 이름으로는 사용자 이름이 없습니다. 이 페이지의 “사용자 이름”을 확인해 주세요.
# After “Saved.”
# Variables:
#   $username (String) - Such as “maya-o”.
username-now = 사용자 이름: “{ $username }”
username-changed = 페이지를 연 뒤에 바뀌었습니다.
# In the window that those buttons open.
username-would-be = 사용자 이름은 다음과 같습니다: “{ $username }”
username-taken-by = 이미 “{ $username }” 이름을 쓰는 사람이 있으니, 구별할 방법을 선택해 주세요.
shows-legal = 법적 이름이 보입니다.
shows-legal-note = 내 페이지 주소를 아는 사람이나 이름표를 보는 사람은 누구나 읽을 수 있습니다. 프로필을 공유하는 서비스에도 전달되며, 이는 되돌릴 수 없습니다.
# A question, and the ways there are.
ways = 어떻게 구별할까요?
way-initial = 중간 이름의 첫 글자
way-initial-note = 이름과 성 사이에 넣습니다.
way-last = 성을 더 많이 넣기
way-last-note = 원하는 만큼 넣을 수 있습니다.
way-other = 사람들이 부르는 다른 이름
way-other-note = 사람들이 실제로 쓰는 별명도 괜찮습니다.
way-ask = 여기서 정보를 확인하는 사람에게 요청하기
way-ask-note = 사용하시는 이름을 보고 비슷한 사용자 이름을 찾아 줍니다. 결과는 이메일로 알려 드립니다.
# Under a way, what it comes to: the name they would go by, and their username then.
# Variables:
#   $name (String) - Such as “Maya J. O.”
#   $username (String) - Such as “maya-j-o”.
way-comes-to = 사람들에게는 “{ $name }”(으)로 보이고, 사용자 이름은 “{ $username }”입니다.
username-locked = 선호하는 이름이 잠겨 있으니, 여기서 정보를 확인하는 사람에게 요청해 주세요.
middle-initial = 중간 이름의 첫 글자
last-name = 성 또는 그 일부
save-preferred-name = 이름 저장
changes-preferred = 다른 사람에게 보이는 선호하는 이름이 바뀝니다.
# What is wrong with what they typed there.
initial-missing = 글자를 하나 입력해 주세요.
last-name-missing = 성의 일부를 입력해 주세요.
other-name-missing = 사람들이 부르는 이름을 입력해 주세요.
username-none-of = 이것으로는 사용자 이름을 만들 수 없습니다. 각 단어를 한 가지 문자로만 적어 주세요.
# Variables: as above.
username-same = 아직도 “{ $username }”이(가) 됩니다. 한두 글자를 더해 주세요.
username-taken-too = “{ $username }”도 이미 쓰는 사람이 있습니다. 다른 것을 시도해 주세요.

## The positions they hold: Secretary, Tool Shed Keeper. What each is called comes from the organization’s own documents. Say “position”, and not “role” or “office”

positions = 맡은 직책
positions-note = 회원임을 아는 서비스는 직책도 압니다.
position-from = { DATETIME($from, dateStyle: "long") }부터.
position-from-until = { DATETIME($from, dateStyle: "long") }부터 { DATETIME($until, dateStyle: "long") }까지.
position-until = { DATETIME($until, dateStyle: "long") }까지.
position-begins = { DATETIME($from, dateStyle: "long") }부터 맡을 예정.
position-begins-until = { DATETIME($from, dateStyle: "long") }부터 { DATETIME($until, dateStyle: "long") }까지 맡을 예정.
position-meeting = 결정한 모임: { $meeting }, { DATETIME($on, dateStyle: "long") }.
position-minutes = 회의록 읽기
position-by-meetings = 모임에서 바뀝니다.
position-by-hand = 단체의 직책을 기록하는 사람이 바꾸면 바뀝니다.

## What others did to their details

done-lede = 여기서 정보를 확인하는 사람들이 회원님의 정보에 한 일입니다. 이 목록은 회원님만 볼 수 있습니다.
done-none = 아직 아무도 회원님의 정보를 처리하지 않았습니다.
done-none-note = 인증을 받으려면 해당 정보 옆에서 요청해 주세요.
done-refused = 요청하신 변경이 받아들여지지 않았습니다.
# Of a username they asked for and were not given.
done-no-username = 사용자 이름을 받지 못했습니다.

## Passkeys

passkey-name = 패스키 이름
save-name = 이름 저장
rename = 이름 바꾸기
remove = 삭제
passkey-unused = 추가: { DATETIME($added, dateStyle: "medium") }, 아직 사용하지 않음
passkey-used = 추가: { DATETIME($added, dateStyle: "medium") }, 마지막 사용: { DATETIME($used, dateStyle: "medium") }
passkey-synced = 동기화됨
passkey-this-device = 이 기기에서만 사용
passkeys-none = 아직 패스키가 없습니다.
passkeys-none-note = 패스키가 없으면 이메일로 받은 인증번호로 로그인합니다.
passkeys-unsupported = 이 브라우저에서는 패스키를 만들 수 없습니다.
passkey-already = 이 기기에는 이미 이 계정의 패스키가 있습니다.
passkeys-preview = 이 사이트는 미리보기입니다. 여기에서 추가한 패스키는 여기에서만 사용할 수 있습니다.
passkeys-elsewhere = 다른 곳에서 추가됨
passkeys-elsewhere-note = 이 패스키는 추가한 사이트에서만 사용할 수 있고 여기에서는 사용할 수 없습니다. 모르는 패스키가 있으면 삭제하세요.
remove-passkey-title = “{ $name }” 패스키를 삭제할까요?
remove-passkey-note = 더 이상 이 패스키로 로그인하실 수 없습니다. 기기에는 계속 표시될 수 있으니 기기에서도 삭제해 주세요.
remove-passkey = 패스키 삭제
removing = 삭제 중…
keep-passkey = 패스키 유지

## Signing out everywhere, under the passkeys

sign-out-everywhere = 모든 곳에서 로그아웃
sign-out-everywhere-note = 모든 기기에서 이 계정이 로그아웃됩니다. 각 서비스에도 로그아웃하도록 요청합니다. 각 서비스와 공유하시는 내용은 그대로입니다.
sign-out-everywhere-title = 모든 곳에서 로그아웃하시겠습니까?
sign-out-everywhere-after = 이후에는 각 기기와 각 서비스에서 다시 로그인하셔야 합니다.
sign-out-everywhere-stay = 이 기기에서는 이 계정에 로그인 유지
signing-out = 로그아웃 중…
signed-out-elsewhere = 이 기기를 제외한 모든 곳에서 로그아웃되었습니다. 각 서비스에도 로그아웃하도록 요청합니다.

## Connected services

services-declined = { $count ->
   *[other] 이 서비스에서 요청한 정보 중 { $count }개를 공유하지 않기로 하셨습니다.
}
remove-access = 연결 끊기
remove-access-title = { $client } 연결을 끊을까요?
remove-access-note = 이 서비스는 더 이상 계정에서 정보를 받지 못합니다. 다음에 로그인하실 때 다시 동의를 받아야 합니다.
remove-access-note-name = 이 서비스는 더 이상 계정에서 정보를 받지 못합니다. 다음에 로그인하실 때 다시 동의를 받아야 합니다. 서비스에서 하신 일에는 이름이 그대로 남습니다.
keep-access = 연결 유지
services-note = 공유하지 않기로 하신 정보를 공유하시려면 서비스의 연결을 끊고 다시 로그인하시거나, 서비스에서 다시 요청할 때 공유하시면 됩니다. 서비스에서 다른 사람에게 보이는 정보는 해당 서비스에서 선택하실 수 있습니다.
written-to = 회원님께 보낸 것
written-note = 서비스에서 회원님께 무언가를 보낼 수 있습니다. 그 서비스에는 주소를 알리지 않으며, 전달을 맡은 서비스에만 알립니다.
written-email = 이메일로 보냄, 마지막: { DATETIME($at, dateStyle: "long") }
written-mail = 우편 주소로 보냄, 마지막: { DATETIME($at, dateStyle: "long") }
written-in-person = 거주지 주소로 보냄, 마지막: { DATETIME($at, dateStyle: "long") }

## What policy decided

decisions-none = 아직 정보를 요청한 서비스가 없습니다.
decisions-none-note = 각 서비스가 받을 수 있는 정보는 정책에 따라 정해집니다.
decisions-note = 허용 여부에 관한 모든 결정은 기록되며, 나중에 검토할 수 있도록 보관됩니다.
read-the-policy = 정책 보기
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = 정책 버전 { $revision }
