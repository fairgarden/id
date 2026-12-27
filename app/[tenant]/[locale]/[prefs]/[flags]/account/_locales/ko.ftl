## Their details

shown-preferred = 다른 사람에게는 법적 이름 대신 “{ $name }”(으)로 보입니다.
shown-legal = 다른 사람에게 법적 이름이 보입니다.
shown-when = 변경하신 내용은 다음에 그 서비스에 로그인하실 때 반영됩니다.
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

## What others did to their details

done-lede = 여기서 정보를 확인하는 사람들이 회원님의 정보에 한 일입니다. 이 목록은 회원님만 볼 수 있습니다.
done-none = 아직 아무도 회원님의 정보를 처리하지 않았습니다.
done-none-note = 인증을 받으려면 해당 정보 옆에서 요청해 주세요.
done-refused = 요청하신 변경이 받아들여지지 않았습니다.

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
passkeys-preview = 이 사이트는 미리보기입니다. 여기에서 추가한 패스키는 여기에서만 사용할 수 있습니다.
passkeys-elsewhere = 다른 곳에서 추가됨
passkeys-elsewhere-note = 이 패스키는 추가한 사이트에서만 사용할 수 있고 여기에서는 사용할 수 없습니다. 모르는 패스키가 있으면 삭제하세요.
remove-passkey-title = “{ $name }” 패스키를 삭제할까요?
remove-passkey-note = 더 이상 이 패스키로 로그인하실 수 없습니다. 기기에는 계속 표시될 수 있으니 기기에서도 삭제해 주세요.
remove-passkey = 패스키 삭제
removing = 삭제 중…
keep-passkey = 패스키 유지

## Connected services

services-declined = { $count ->
   *[other] 이 서비스에서 요청한 정보 중 { $count }개를 공유하지 않기로 하셨습니다.
}
remove-access = 연결 끊기
remove-access-title = { $client } 연결을 끊을까요?
remove-access-note = 이 서비스는 더 이상 계정에서 정보를 받지 못합니다. 다음에 로그인하실 때 다시 동의를 받아야 합니다.
keep-access = 연결 유지
services-note = 공유하지 않기로 하신 정보를 공유하시려면 서비스의 연결을 끊고 다시 로그인하시거나, 서비스에서 다시 요청할 때 공유하시면 됩니다. 서비스에서 다른 사람에게 보이는 정보는 해당 서비스에서 선택하실 수 있습니다.

## What policy decided

decisions-none = 아직 정보를 요청한 서비스가 없습니다.
decisions-none-note = 각 서비스가 받을 수 있는 정보는 정책에 따라 정해집니다.
decisions-note = 모든 결정은 기록되며, 나중에 검토할 수 있도록 보관됩니다.
read-the-policy = 정책 보기
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = 정책 버전 { $revision }
