policy-none = 해당 정책이 없습니다.
policy-builtin-lede = 여기에서 누가 무엇을 보고 바꿀 수 있는지, 그리고 각 서비스가 무엇을 요청할 수 있는지를 정합니다.
policy-lede = { $organization }에서 서비스에 적용하는 규칙입니다. 누가 무엇을 보고 바꿀 수 있는지, 그리고 각 서비스가 무엇을 요청할 수 있는지를 정합니다.
policy-unnamed-lede = 단체에서 서비스에 적용하는 규칙입니다. 누가 무엇을 보고 바꿀 수 있는지, 그리고 각 서비스가 무엇을 요청할 수 있는지를 정합니다.
policy-builtin-note = 여기에는 단체가 정한 정책이 없으므로 서비스의 기본 규칙에 따라 결정됩니다.
policy-recorded = 모든 결정은 기록됩니다. 본인에 대한 결정과 그 결과는 계정에서 확인하실 수 있습니다.

## When the rules are not the ones in force

refused = 이 정책은 현재 시행되고 있지 않습니다.
refused-detail = 단체가 서명하기 전에는 결정이 필요한 작업을 할 수 없습니다.
unavailable = 정책을 불러오지 못했습니다.
unavailable-detail = 정책을 불러올 수 있을 때까지 결정이 필요한 작업을 할 수 없습니다. 잠시 후 다시 시도해 주세요.
undisclosed = 규칙은 다른 곳에 보관되어 있습니다.
undisclosed-detail = 정책 서버에서 결정을 내리며, 이 서버는 어떤 규칙을 쓰는지 공개하지 않습니다.
past-revision = 버전 { $revision }
past-revision-since = 이 서비스는 { DATETIME($since, dateStyle: "long") }에 이 버전을 처음 적용했습니다.
read-current = 현재 시행 중인 정책 보기

## Where the rules came from

revision = 버전
built-from = 빌드 출처
built-from-commit = 커밋 { $commit }
signed = 서명
signed-with = 키 { $id } 사용
kept-at = 보관 위치
download-policy = Open Policy Agent용으로 다운로드
withheld = 단체는 다른 단체와 맺은 협약처럼 일부 내용을 공개하지 않습니다. 그 부분은 여기에 나와 있지 않습니다.

## The rules themselves

read-source = { $path } 보기
hide-source = { $path } 숨기기
layer-organization = 단체가 정한 규칙
layer-from = { $name }에서 가져옴
settings = 설정
read-settings = 규칙에 쓰이는 설정 보기
hide-settings = 설정 숨기기
