your-account = 내 계정

## Until they prove their email address

status-warning = 주의
verify-title = 이메일 주소를 인증해 주세요.
verify-note = { $email } 주소로 보내 드린 링크를 열어 주세요. 인증하시기 전에는 서비스에 이메일 주소를 알려 주지 않습니다. 일부 서비스는 먼저 인증해 달라고 할 수 있습니다.
verify-again = 링크 다시 보내기
verify-sent = { $email } 주소로 보냈습니다.
verify-failed = 보내지 못했습니다.
verify-change = 다른 주소 사용
email-address = 이메일 주소
send-link = 링크 받기

## While they have no passkey

passkey-missing-title = 패스키를 추가해 주세요.
passkey-missing-note = 매번 이메일을 기다리지 않고 지문, 얼굴 또는 화면 잠금으로 로그인하실 수 있습니다.

## Their details

your-details = 내 정보
name = 이름
language-note = 저희가 연락드릴 때 이 언어를 사용합니다. 프로필을 공유하시는 서비스에서도 이 언어로 안내해 드릴 수 있습니다.
phone-number = 전화번호
phone-number-note = +1 555 010 0000처럼 국가 번호를 함께 입력해 주세요.
mailing-address = 우편 주소
residential-address = 거주지 주소
same-as-mailing = 우편 주소와 같음
street-address = 도로명 주소
locality = 시 또는 타운
region = 주 또는 지역
postal-code = 우편번호
country = 국가
save-details = 내 정보 저장
check-this = 이 항목을 확인해 주세요.
saved = 저장되었습니다.

## Passkeys

passkeys = 패스키
passkey-name = 패스키 이름
save-name = 이름 저장
rename = 이름 바꾸기
remove = 삭제
passkey-unused = 추가: { DATETIME($added, dateStyle: "medium") }, 아직 사용하지 않음
passkey-used = 추가: { DATETIME($added, dateStyle: "medium") }, 마지막 사용: { DATETIME($used, dateStyle: "medium") }
passkey-synced = 동기화됨
passkey-this-device = 이 기기에서만 사용
passkeys-none = 아직 패스키가 없습니다. 패스키가 없으면 이메일로 받은 인증번호로 로그인합니다.
passkeys-unsupported = 이 브라우저에서는 패스키를 만들 수 없습니다.

## Connected services

connected-services = 연결된 서비스
services-none = 아직 로그인하신 서비스가 없습니다.
services-declined = { $count ->
   *[other] 이 서비스에서 요청한 정보 중 { $count }개를 공유하지 않기로 하셨습니다.
}
remove-access = 연결 끊기
services-note = 공유하지 않기로 하신 정보를 공유하시려면 서비스의 연결을 끊고 다시 로그인하시거나, 서비스에서 다시 요청할 때 공유하시면 됩니다.

## What policy decided

decisions = 정책에 따른 결정
decisions-none = 아직 정보를 요청한 서비스가 없습니다. 각 서비스가 받을 수 있는 정보는 정책에 따라 정해집니다.
decisions-note = 모든 결정은 기록되며, 나중에 검토할 수 있도록 보관됩니다.
read-the-policy = 정책 보기
decided-at = { DATETIME($at, dateStyle: "medium", timeStyle: "short") }
policy-revision = 정책 버전 { $revision }

## Appearance

appearance = 화면 설정
theme = 테마
theme-system = 이 기기 설정에 맞춤
theme-light = 밝게
theme-dark = 어둡게
