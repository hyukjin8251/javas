# 튜브 잉글리시

유튜브 주소를 넣으면 영어 자막에서 중요한 문장과 단어를 골라 주는 학습 앱입니다.

- 수준(초급, 중급, 고급)에 맞춘 핵심 문장, 번역, 응용 문형
- 단어와 숙어의 뜻, 발음 기호, 영상 속 예문
- 시각을 누르면 영상의 그 장면부터 재생
- 단어 카드, 빈칸 퀴즈, 한국어 뜻 가리기, 발음 듣기

## 내 컴퓨터에서 실행

Node.js 22 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # ANTHROPIC_API_KEY 입력
npm run dev                  # http://localhost:3000
```

## 버셀 배포

1. Vercel에서 이 저장소를 Import 합니다.
2. 환경변수 `ANTHROPIC_API_KEY`와 `APP_PASSWORD`를 넣고 배포합니다. 비밀번호가 없으면 API 요금 도용을 막기 위해 앱이 동작하지 않습니다.
3. 여러 기기에서 기록을 공유하려면 Supabase SQL Editor에서 `supabase/schema.sql`을 실행하고 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`를 추가합니다. 없으면 기록은 브라우저에만 저장됩니다.

## 자막을 가져오지 못할 때

공식 API가 아닌 방법으로 자막을 읽기 때문에 유튜브가 막을 수 있고, 버셀 같은 클라우드 서버에서는 특히 자주 막힙니다.

- 화면의 "자막 직접 붙여넣기"를 쓰거나,
- 내 컴퓨터에서 실행하거나,
- `YT_PROXY_URL`에 주거용(residential) 프록시 주소를 넣습니다.

## 검사

```bash
npm test
npm run typecheck
```
