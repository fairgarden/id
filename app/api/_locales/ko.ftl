## A code to sign in with

sign-in-subject = { $code }: { $name } 로그인 인증번호입니다
sign-in-code = { $name } 로그인 인증번호:
sign-in-link-note = 또는 로그인을 시작한 브라우저에서 아래 링크를 열어 로그인하세요.
sign-in-link = { $name }에 로그인
sign-in-ignore = 인증번호와 링크는 모두 { $minutes }분 후에 만료됩니다. 로그인을 시도하지 않으셨다면 이 이메일은 무시하셔도 됩니다.

## Asking a new person to verify their address

verify-subject = { $name }: 이메일 주소를 인증해 주세요
verify-intro = { $name }에 오신 것을 환영합니다. 계정은 지금 바로 사용하실 수 있습니다. 한 가지만 남았습니다. 시간이 되실 때 본인의 이메일 주소가 맞는지 인증해 주세요.
verify-why = 인증하시기 전에는 로그인하시는 서비스에 이메일 주소를 알려 주지 않습니다. 일부 서비스는 먼저 인증해 달라고 할 수 있습니다.
verify-link = 내 이메일 주소 인증하기
verify-ignore = 이 링크는 { $days }일 동안 사용할 수 있습니다. 이 계정을 만들지 않으셨다면 이 이메일은 무시하셔도 됩니다. 인증하지 않으면 아무도 이 이메일 주소를 사용할 수 없습니다.

## Telling a member of the organization that they can come in

# Variables:
#   $name (String)
invite-subject = { $name }에서 초대합니다
# Variables:
#   $name (String)
invite-intro = 귀하는 { $name }의 회원 명단에 있습니다. 이 이메일 주소로 로그인하여 회원 정보를 확인하고 참여해 주세요.
invite-how = 처음이신가요? 로그인하면 계정이 만들어지며, 기억해야 할 비밀번호가 없습니다.
invite-link = 초대 수락하기
invite-ignore = 예상하지 못한 이메일이라면 무시하셔도 됩니다.

## Telling somebody what was done to one of their details

# Variables:
#   $name (String)
#   $detail (String) - One of the four above.
detail-subject = { $name } 계정: { $detail }
# The detail follows, on a line of its own, and what was done to it under that.
# Variables:
#   $name (String)
detail-intro = { $name }에서 정보를 확인하는 사람이 회원님의 정보 하나를 처리했습니다.
detail-turned-down = 인증되지 않았습니다. 이유는 계정에서 볼 수 있습니다.
detail-refused = 요청하신 변경이 받아들여지지 않았습니다. 이유는 계정에서 볼 수 있습니다.
username-found = 사용할 수 있는 사용자 이름을 찾았습니다. 계정에서 확인하세요.
username-turned-down = 아직 사용자 이름이 없습니다. 이유는 계정에서 볼 수 있습니다.
# A button.
detail-link = 처리 내용 보기
# Variables:
#   $name (String)
detail-surprised = 예상하지 못한 일이라면 { $name }에 알려 주세요.
