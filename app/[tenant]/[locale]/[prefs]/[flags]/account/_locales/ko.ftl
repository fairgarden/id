## Their details

legal-name-verified = 법적 이름이 확인되었습니다. 이름을 바꾸시면 다시 확인을 받으셔야 합니다.
shown-preferred = 다른 사람에게는 법적 이름 대신 “{ $name }”(으)로 보입니다.
shown-legal = 다른 사람에게 법적 이름이 보입니다.
shown-when = 변경하신 내용은 다음에 그 서비스에 로그인하실 때 반영됩니다.
language-note = 저희가 연락드릴 때 이 언어를 사용합니다. 프로필을 공유하시는 서비스에서도 이 언어로 안내해 드릴 수 있습니다.
mailing-address = 우편 주소
residential-address = 거주지 주소
same-as-mailing = 우편 주소와 같음
address-verified = 이 주소는 확인되었습니다. 주소를 바꾸시면 다시 확인을 받으셔야 합니다.
street-address = 도로명 주소
locality = 시 또는 타운
region = 주 또는 지역
postal-code = 우편번호
country = 국가
save-details = 내 정보 저장
check-this = 이 항목을 확인해 주세요.
saved = 저장되었습니다.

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
