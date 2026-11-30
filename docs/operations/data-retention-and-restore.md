# 데이터 보유·탈퇴·D1 복구 절차

> 운영 절차 v2.0 · 기준일 2026-12-01. 운영주체·운영팀은 사용자가 지정했고, 사용자는 학교 운영 승인을 받았다고 알렸다. 이 지시의 별도 증빙·공식 위임·개인별 Cloudflare 권한은 확인하지 않았다. 위치 분류는 [위치 처리 안내](../policies/location-collection.md)의 제한된 운영 의견이다.

## 실제 구성

- 단일 Worker `campus-ride-staging`을 `ride.jwjoo.com`에서 사용한다. 별도 Worker는 만들지 않았고 `workers.dev`와 Preview URL은 꺼져 있다. Worker의 앱 환경 표시는 `staging`이다.
- 서비스용 D1 `campus-ride-production`과 삭제 표식용 D1 `campus-ride-erasure-ledger`를 사용한다. 두 D1은 Cloudflare production backend, APAC 실행 지역, 읽기 복제 꺼짐, jurisdiction 미설정이다.
- 2026-12-01 D1 API 조회에서 서비스 DB primary 응답은 HKG(홍콩), 삭제 표식 DB primary 응답은 NRT(일본 도쿄)였다. 이 값은 쿼리 시점 관찰이며 위치 보장이나 법적 국내 저장으로 보지 않는다.
- 새 서비스 D1은 migration 0021까지 적용됐고 사용자·세션·승차 데이터가 없는 상태에서 연결했다. 탈퇴 표식 DB도 migration 0001만 적용됐고 표식은 없다.
- 이전 시험용 `campus-ride-staging` D1은 새 서비스 Worker에 연결하지 않는다. 2026-12-01 읽기 전용 집계에는 사용자 2, 세션 0, 학생 확인 4, 동의 4, 승차 지점 4, 노선 2, 운행 1, 탑승 요청 1, 희망 게시 2, 최신 위치 0행이 있었다. 레거시·복구 사본 검토가 끝날 때까지 보존하며 공개 서비스와 분리한다.
- 장기 별도 backup/R2 export는 구성하지 않았다. 현재 Workers Free D1 Time Travel 복구 범위는 7일이며 데이터베이스 전체를 덮어쓴다.

## 온라인 보유기간

| 정보 | 기준 |
| --- | --- |
| 계정·프로필 | 이용 중. 탈퇴 때 직접 식별자를 대체하고 프로필·학생 확인 자료를 정리 |
| 학교 Workspace 확인 이력 | 자격 최대 7일, 만료 후 1년까지 확인 이력 보관 |
| 운행·탑승 요청 | 종료 후 180일, 연관 신고 미종결 시 신고 종결 후 1년까지 연장 가능 |
| 종결 신고·동의 철회·일반 감사 | 종결·철회 후 1년. 유효한 제한 상태를 설명하는 최신 감사 이벤트는 상태 종료 시까지 유지 |
| 세션/OAuth 상태 | 세션 최대 7일, OAuth 상태 최대 10분 |
| 탈퇴·위치 동의 철회 표식 | 별도 D1에 UUID, 이벤트·명령 ID, 종류, 시각만 최대 8일 온라인 보관 |
| D1 Time Travel | 각 D1의 삭제 전 상태가 최대 7일 복구 가능. 표식은 자체 Time Travel 사본에서도 추가로 남을 수 있음 |

5분 Cron은 보유기간이 지난 항목을 한 번에 제한된 수만큼 정리한다. 실패 또는 적체가 생기면 온라인 삭제 시각이 늦어질 수 있다. 정리 이벤트 로그는 request ID와 고정된 단계명만 기록하고 계정 UUID·이메일·좌표는 기록하지 않는다.

## 탈퇴와 위치 동의 철회

1. 사용자는 최근 재인증한 세션, Origin/CSRF 검증으로 설정에서 탈퇴를 요청한다.
2. Worker는 삭제 표식을 `PENDING`으로 별도 D1에 먼저 기록한다. 탈퇴는 같은 이벤트·명령 ID로 서비스 D1 감사 이벤트를 넣고, DB trigger가 식별값 대체, 프로필·학생 확인·세션·차단·legacy 위치 자료 정리, 진행 중 활동 종료를 수행한다.
3. 서비스 D1 반영 후 표식을 `COMMITTED`로 바꾼다. 두 D1은 원자적으로 묶을 수 없으므로 `PENDING`은 복구·대조 때 반드시 조사한다. 응답 실패만으로 탈퇴 성공/실패를 단정하지 않는다.
4. 위치 동의 철회도 `LOCATION_COLLECTION_REVOKED` 또는 `LOCATION_SHARING_REVOKED` 표식을 먼저 기록하고 서비스 D1에서 동의를 철회하며 본인 관련 legacy 위치자료를 삭제한 뒤 표식을 `COMMITTED`로 바꾼다.
5. 탈퇴 후 운행·신고 등 다른 이용자와 연결된 기록은 고지된 기간 동안 남을 수 있다. 삭제 표식 역시 UUID를 포함한 가명 개인정보이며 8일 후 정리 대상으로 둔다.

## 복구 절차

복구는 서비스 D1 전체를 지정 시점으로 되돌리는 파괴적 작업이다. 복구 전반에 걸쳐 이용자 요청을 차단하고 복구 뒤 전체 세션을 폐기한다.

1. 장애 책임자는 Worker의 `SCHOOL_CONFIG_READY=false`를 설정하고 같은 Worker를 배포해 인증·일반 API 접근을 닫는다. 현재 서비스 Worker와 두 D1 이름을 재확인하고, 대상·장애 데이터·복구 후보 시각을 사고기록에 남긴다. 사용자 UUID 등 개인 데이터는 일반 티켓·로그에 붙이지 않는다.
2. `campus-ride-erasure-ledger`는 복구하거나 과거 bookmark로 덮어쓰지 않는다. 먼저 현재 표식 목록을 보존해 복구 후보 시각 뒤의 `PENDING`·`COMMITTED` 이벤트를 정확히 대조한다. 상태가 `PENDING`이거나 누락을 설명할 수 없으면 다음 단계로 가지 않는다.
3. `campus-ride-production`의 현재 bookmark와 후보 시각을 확인한다.

```sh
npx wrangler d1 time-travel info campus-ride-production --env staging
npx wrangler d1 time-travel info campus-ride-erasure-ledger --env staging
```

4. 복구 담당자와 검토자가 대상 D1·bookmark·덮어쓰기 영향을 함께 확인한다. 7일 범위를 벗어난 시점은 복구할 수 없다. 작업 승인을 기록한 후 서비스 DB만 복구한다.

```sh
npx wrangler d1 time-travel restore campus-ride-production --env staging --bookmark='<복구 bookmark>'
```

5. 서비스 DB의 migration ledger를 확인하고 최신 migration을 적용한다.

```sh
npx wrangler d1 migrations apply campus-ride-production --remote --env staging
```

6. 복구 시점 뒤의 삭제 표식을 발생 시각순으로 적용한다. `USER_DELETED` 이벤트가 서비스 DB에 없고 대상 사용자가 아직 `ACTIVE`이면 같은 `event_id`, `command_id`, `user_id`, `occurred_at`으로 `USER_DELETED` 감사 이벤트를 넣어 trigger가 실행되게 한다. 이벤트가 이미 존재하면 다시 넣지 않는다. 대상이 이미 탈퇴 상태인데 대응 이벤트가 없거나 actor/resource 관계가 다르면 중단하고 수동 검토한다. 위치 철회 표식은 표식의 종류·시각 그대로 해당 consent를 철회하고 본인 `latest_locations`, `location_notice_presence`, `location_disclosure_records`, `location_access_records`를 삭제한다. 표식의 UUID 외 식별 정보를 추정하거나 만들어 넣지 않는다.
7. 복구 시각과 무관하게 `sessions`, `oauth_states`, `latest_locations`, `location_notice_presence`를 비워 전체 로그아웃과 위치 재동의를 요구한다. 위치 API 경로가 404인지 확인한다.
8. 검토자가 표식마다 서비스 DB의 감사 이벤트·삭제·철회 적용 결과를 대조한다. DB 행 수, migration, Cron 상태, 인증/API 차단, 정책 URL을 확인하고 재개 승인 기록을 남긴다. 하나라도 미해결 표식·재노출·적용 실패가 있으면 서비스를 다시 열지 않는다.

Time Travel 복원은 전체 데이터베이스를 덮어쓰므로 앱 데이터 롤백도 함께 발생합니다. 별도 삭제 표식은 복구된 온라인 DB에서 삭제·철회를 다시 적용하지만 Cloudflare의 Time Travel 사본을 사용자별로 즉시 파기하지 않습니다. 적용 법령상 파기 의무를 백업 사본까지 충족하는지에 대한 별도 법률 검토는 계속 필요합니다.

## Cloudflare 접근권한

운영팀으로 지정된 이름은 고범규·김동규·남성수·주정원·최익준입니다. 운영자 지시는 이 이름만으로 계정 접근권한을 부여하지 않습니다. 실제 권한은 개별 계정, 최소 권한, 만료·정기 검토를 사용하고 운영자가 승인 근거·변경 시각·검토자와 함께 5년 보안대장에 기록해야 합니다. Cloudflare 계정 권한과 외부 대장은 이 작업에서 독립 검증하지 않았다.

## 근거와 한계

- [개인정보 보호법 제21조](https://law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029335625): 파기 후 복구·재생되지 않도록 조치할 의무.
- [Cloudflare D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/): Free 7일, Paid 30일이며 복구는 전체 DB를 덮어씀.
- [Cloudflare D1 데이터 위치](https://developers.cloudflare.com/d1/configuration/data-location/): location hint는 원하는 지역의 실행을 보장하지 않으며 jurisdiction은 EU·FedRAMP·미국만 지원.
- [Cloudflare 하위처리자 목록](https://www.cloudflare.com/gdpr/subprocessors/cloudflare-services/): 플랫폼 전체 목록이며 이 계정의 요청별 경로가 아님.

위치정보법 분류, 국외 처리의 적용 근거, 백업 사본의 파기 적합성, 공식 학교 위임은 이 절차로 법적 승인을 받은 것이 아니다. GPS·실시간 위치 기능은 비활성 상태로 유지한다.
