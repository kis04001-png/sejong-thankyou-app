# 세종대왕님께 감사 편지 웹앱

초등학교 2학년 학생이 손글씨로 쓴 편지를 사진으로 올리면, AI가 내용을 읽고 세종대왕님 말투로 개인별 답장을 생성하는 시작 프로젝트입니다.

## 들어 있는 파일
- `index.html`, `app.js`, `style.css`: 학생용 웹앱
- `teacher.html`, `teacher.js`: 교사용 로그인 및 편지 모아보기
- `supabase/functions/thank-you-letter/index.ts`: 사진 읽기와 답장 생성 Edge Function
- `supabase/setup.sql`: 비공개 저장소, 테이블, 접근 정책
- `supabase/config.toml`: 공개 학생 호출용 함수 설정

## 1. Supabase 준비
기존 프로젝트 `https://rjguwirpyivpoxdnhouy.supabase.co`를 재사용할 수 있습니다. 기존 `worksheets` 버킷과 `submissions` 테이블은 건드리지 않고, 새 버킷 `thank-you-letters`와 새 테이블 `thank_you_letters`를 별도로 만듭니다.

Supabase Dashboard의 SQL Editor에서 `supabase/setup.sql` 내용을 실행하기 전에 두 곳의 `teacher@example.com`을 실제 교사 로그인 이메일로 바꿉니다.

## 2. 웹앱 키 입력
Supabase Dashboard의 Project Settings > API Keys에서 공개용 Publishable key(또는 기존 anon public key)를 확인합니다.
- `app.js`의 `SUPABASE_PUBLISHABLE_KEY`
- `teacher.js`의 `SUPABASE_PUBLISHABLE_KEY`

두 파일에 같은 공개용 키를 입력합니다. `service_role` 또는 `secret` 키, OpenAI API 키는 절대로 브라우저 파일에 넣지 않습니다.

## 3. Edge Function 배포
Supabase Dashboard > Edge Functions에서 `thank-you-letter` 함수를 만들고 `supabase/functions/thank-you-letter/index.ts` 내용을 넣어 배포합니다.
함수 설정에서 **Verify JWT를 끕니다**. 이 함수는 학생이 로그인 없이 호출하는 공개 제출용이므로, 실제 학급 사용 전에는 호출량 제한/남용 방지 설정을 추가하는 것이 좋습니다.

Edge Function Secrets에 다음 값을 설정합니다.
- `OPENAI_API_KEY`: OpenAI API 키
- `SUPABASE_SERVICE_ROLE_KEY`: 해당 Supabase 프로젝트의 service_role/secret 서버 키

이 값들은 채팅, GitHub, `app.js`에 붙여 넣지 않습니다. 결제나 계정 소유자 권한이 필요한 설정은 보호자 또는 책임 있는 성인이 관리해야 합니다.

## 4. GitHub Pages 배포
학생용 파일 `index.html`, `app.js`, `style.css`와 교사용 파일 `teacher.html`, `teacher.js`를 GitHub Pages가 서비스하는 폴더에 올립니다.
- 학생 화면: 사이트 주소 `/`
- 교사 화면: 사이트 주소 `/teacher.html`

## 5. 꼭 확인할 점
- 실제 학생 이름 대신 이름 일부나 번호를 사용하는 것을 권장합니다.
- 학급 외부에 학생 사진이나 답장 링크를 공개하지 마세요.
- 교사용 화면은 이메일 로그인과 RLS 정책으로 보호합니다. `teacher@example.com`을 실제 교사 이메일로 바꾸지 않으면 교사 조회가 되지 않습니다.
- 학생 업로드 정책은 익명 업로드를 허용하므로, 실제 운영 전에 업로드 남용 방지(예: CAPTCHA/요청 제한)와 교사 전용 운영 점검을 추가해야 합니다.
- 이 초안은 학생이 제출 직후 답장을 보는 버전입니다. 학생이 나중에 다시 확인하는 기능은 개인별 안전한 조회 코드/로그인 기능을 추가해야 합니다.
- 실제 사용 전 반드시 가짜 예시 편지로 업로드, 답장 생성, 교사 조회를 테스트하세요.
