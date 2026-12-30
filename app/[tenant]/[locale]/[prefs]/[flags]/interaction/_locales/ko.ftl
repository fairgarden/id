continue = 계속
checking = 확인 중…
sign-in-failed = 로그인하지 못했습니다.
status-warning = 주의

## While it loads, and once it is over

signing-in = 로그인 중…
signed-in = 로그인되었습니다
cancelled = 취소되었습니다
returning = { $client } 서비스로 돌아가는 중…
link-failed = 이 링크는 사용할 수 없습니다.
other-browser = 다른 브라우저에서 계속해 주세요
other-browser-lede = 로그인을 다른 브라우저에서 시작하셨습니다. 그 브라우저에서 이메일에 있는 링크를 열거나, 이메일에 있는 인증번호를 입력해 주세요.

## Which language to go on in

prefer-language = 한국어로 소통하고 싶습니다

## Who is signing in

login-title = { $client }에 로그인
login-lede = { $issuer } 계정을 사용하려면 이메일 주소를 입력하세요. 처음이신가요? 계정을 만들어 드리겠습니다.
login-note = { $client }에서는 개인 정보를 보기 전에 항상 먼저 동의를 구합니다.
use-passkey = 패스키로 로그인
email-address = 이메일 주소
    .placeholder = name@example.com
email-missing = 이메일 주소를 입력해 주세요.

## Their account has a passkey, and the browser did not give it

passkey-wanted-title = 패스키를 사용하세요
passkey-wanted-lede = { $email } 계정에는 패스키가 있습니다. 패스키는 이 기기나 휴대전화에 있을 수 있습니다.
email-code = 대신 이메일로 인증번호 받기
sending = 보내는 중…

## The code from the email

code-title = 이메일을 확인해 주세요
code-lede = { $email } 주소로 인증번호를 보냈습니다. 여기에 인증번호를 입력하시거나, 이 브라우저에서 이메일에 있는 링크를 여세요.
code = 인증번호
code-note = 숫자 6자리입니다. 15분 동안 사용할 수 있습니다.
code-malformed = 이메일에 있는 숫자 6자리를 입력해 주세요.
code-resent = 보냈습니다. 이전 인증번호 대신 새 이메일에 있는 인증번호를 사용해 주세요.
send-again = 다시 보내기
send-again-in = { $seconds }초 후 다시 보내기
use-different-email = 다른 이메일 사용
code-missing-note = 받지 못하셨나요? 스팸함을 확인하시거나 다시 보내 보세요.
mock-mailbox-title = 로컬 개발 환경입니다.
mock-mailbox-note = 여기에서는 이메일이 실제로 발송되지 않습니다.
mock-mailbox-link = 테스트용 메일함에서 보기

## Somebody is signed in to it, who may not be who is asking

whose-title = 누가 로그인하시나요?
whose-lede-typed = { $typed } 주소를 입력하셨지만, 이 로그인은 { $email } 계정으로 진행되고 있습니다.
whose-lede = 이 로그인은 { $email } 계정으로 진행되고 있습니다.
whose-note = 본인의 주소가 아니거나 주소에 잘못된 부분이 있으면 다시 시작해 주세요.
go-on-as = { $email } 계정으로 계속
start-again = 다시 시작

## A new account's name and gender

profile-title = 환영합니다
profile-lede = 계정을 설정하려면 몇 가지 정보를 입력해 주세요.
profile-note = 계정에서 언제든지 바꾸실 수 있습니다. 동의하실 때에만 공유됩니다.

## A passkey, offered to a new account, and after signing in by email

passkey-title = 다음에는 더 빠르게 로그인하세요
passkey-lede = 패스키를 추가하시면 이메일을 기다리지 않고 지문, 얼굴 또는 화면 잠금으로 로그인하실 수 있습니다.
not-now = 나중에
passkey-own-device = 본인의 기기에서만 추가해 주세요. 함께 쓰거나 빌린 기기에서는 추가하지 마세요.
passkey-removed-title = 새 패스키를 추가하세요
passkey-removed-lede = 이메일 주소가 인증되어, 이전에 추가된 패스키를 삭제했습니다. 이메일을 기다리지 않고 로그인하시려면 새 패스키를 추가해 주세요.

## What the service may see

consent-title = { $client }에 정보를 공유하시겠습니까?
consent-lede = { $client }에서 볼 수 있는 정보를 선택하세요. 나중에 계정에서 바꾸실 수 있습니다.
consent-failed = 선택하신 내용을 저장하지 못했습니다.
allow = 허용
consent-policy = { $client }에 제공할 수 있는 정보는 정책에 따라 정해집니다.
read-the-policy = 정책 보기
signed-in-as = 로그인한 계정: { $email }
scope-name-stays = 공유를 중단하셔도 서비스에서 하신 일에는 이름이 그대로 남습니다.
scope-empty = 아직 추가된 정보가 없습니다.
member = 회원
member-since = { DATETIME($day, dateStyle: "long") }부터 회원
member-advisor = 자문 담당, 회원 아님
member-advisor-since = { DATETIME($day, dateStyle: "long") }부터 자문 담당, 회원 아님
member-probationary = 수습 회원
member-lapsed = 회원 자격 만료됨
member-suspended = 회원 자격 정지됨
member-organizer = 단체 설정 중
member-joined = 가입일: { DATETIME($day, dateStyle: "long") }
member-holds = 직책과 위원회:
member-comma = ,{ " " }
member-holds-none = 직책이나 위원회 없음
member-as-officer = 설정이 끝날 때까지 임원으로 간주됨
gender-is = 성별:
language-is = 언어:
pronouns-are = 영어 대명사:
not-shared = 공유하지 않음:
not-shared-unsaid = 일부 정보는 공유되지 않으며, { $source }에서 이유를 알려 주지 않았습니다.
supplied-none = 없음
supplied-more = 그 외 { $count }개
supplied-all = { $source }에서 제공하는 정보 모두 보기
supplied-less = { $source }에서 제공하는 정보 간단히 보기
supplied-cut = 정보가 더 있지만 이 페이지에 다 표시할 수 없습니다.
supplied-unanswered = { $source }에서 응답이 없어, 그곳에 있는 본인 정보를 이 페이지에 표시할 수 없습니다. 그래도 허용하시면 그 정보는 공유됩니다.
ask-again = { $source }에 다시 요청
still-unanswered = { $source }에서 아직 응답이 없습니다. 잠시 후 다시 시도해 주세요.
scope-unverified = { $email } 주소로 보내 드린 링크를 여셔야 공유됩니다.
scope-required = 항상 공유
scope-verified = 확인됨
scope-sensitive = 민감한 정보
scope-source = { $source }에서 제공
scope-unavailable = { $client }에 제공할 수 없음
scope-unexplained = 단체의 정책에서 허용하지 않습니다.
legal-name-shown = 이 이름은 법적 이름입니다. 대신 선호하는 이름을 공유하실 수 있습니다.
legal-name-locked = 이 이름은 법적 이름이며 잠겨 있습니다. 다른 이름을 쓰시려면 계정에서 변경을 요청해 주세요.
preferred-name-everywhere = 계정에 저장됩니다. 프로필을 공유하시는 모든 서비스에서는 저장하신 뒤 곧, 또는 다음에 로그인하실 때부터 이 이름이 보입니다.
preferred-name-missing = 선호하는 이름을 입력해 주세요.
use-name = 이 이름 사용
legal-name-kept = 법적 이름은 공유되지 않습니다.
legal-name-choice = 법적 이름은 선택하실 때에만 공유됩니다.
legal-name-needed = { $client }에는 법적 이름이 필요하며, 이 이름이 전달됩니다. 선호하는 이름이 있으면 다른 사람에게는 그 이름이 보입니다.
legal-name-allowed = { $client }에서 법적 이름을 받을 수 있도록 이미 허용하셨습니다.

## Asked by itself: what the service may show the other people who use it

show-title = { $client }에서 다른 사람에게 보이는 정보
show-lede = { $client }의 다른 이용자들이 선택하신 정보를 볼 수 있습니다. 나중에 { $client }에서 바꾸실 수 있습니다.
save-choices = 선택 저장
phone-number-kept = 계정에 저장됩니다.
add-number = 이 번호 추가
phone-number-wrong = +1 555 010 0000처럼 국가 번호를 포함한 전화번호를 입력해 주세요.

## A site nobody has set up yet

# Variables:
#   $issuer (String)
login-lede-accounts = { $issuer } 계정을 사용하려면 이메일 주소를 입력하세요.
setup-key = 설정 키
setup-key-note = 아직 아무도 계정이 없습니다. 첫 계정을 만드는 분이 전달받은 키로 이 사이트를 설정합니다.
setup-key-again = 이 사이트를 처음 여신 분이 계정에 다시 들어갈 수 없는 경우에만 사용하세요. 사이트의 키와 메일을 읽을 수 있는 주소를 입력해 주세요.
setup-key-missing = 설정 키를 입력해 주세요.
setup-key-wrong = 이 사이트의 키가 아닙니다.
setup-none-title = 이 사이트는 아직 준비되지 않았습니다
# Variables:
#   $variable (String) - FG_SETUP_KEY, the name of a setting.
setup-none = 이 사이트를 개설한 분이 설정 키({ $variable })를 지정하기 전에는 아무도 계정을 만들 수 없습니다.
setup-opening = 이 사이트는 아직 설정 중입니다. 회원 초대가 시작되면 새 계정을 만들 수 있습니다.
setup-refused = 이 주소로 된 계정이 없습니다. 새 계정은 이 사이트의 설정이 끝나면 만들 수 있습니다.
