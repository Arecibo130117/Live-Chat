# 💬 Live Chat - 실시간 채팅 애플리케이션

카카오톡 스타일의 현대적인 실시간 채팅 애플리케이션입니다. 글라스모피즘 디자인과 다크/라이트 모드를 지원합니다.

## ✨ 주요 기능

- 🔐 **로그인/회원가입**: 간단한 인증 시스템
- 💬 **실시간 채팅**: Socket.io 기반 실시간 메시지 전송
- 🎨 **다크/라이트 모드**: 테마 전환 기능
- 🔔 **효과음**: 새 메시지 수신 시 알림음
- @ **멘션 기능**: @username으로 특정 사용자 멘션
- 🎭 **글라스모피즘 UI**: 현대적이고 세련된 디자인
- 📱 **반응형 디자인**: 모바일 및 데스크톱 지원

## 🛠 기술 스택

### 프론트엔드
- React 18
- Socket.io-client
- Axios
- CSS3 (글라스모피즘 스타일)

### 백엔드
- Node.js
- Express
- Socket.io
- JWT (인증)
- bcryptjs (비밀번호 암호화)

## 📦 설치 방법

### 1. 저장소 클론
```bash
git clone <repository-url>
cd live-chat
```

### 2. 모든 의존성 설치
```bash
npm run install-all
```

또는 개별적으로 설치:
```bash
# 루트 디렉토리
npm install

# 서버
cd server
npm install

# 클라이언트
cd ../client
npm install
```

## 🚀 실행 방법

### 개발 환경
루트 디렉토리에서 다음 명령어를 실행하면 서버와 클라이언트가 동시에 실행됩니다:

```bash
npm run dev
```

또는 개별적으로 실행:

```bash
# 터미널 1: 서버 실행
cd server
npm run dev

# 터미널 2: 클라이언트 실행
cd client
npm start
```

- 서버: http://localhost:5000
- 클라이언트: http://localhost:3000

## 🌐 배포 방법

### 1. Vercel 배포 (프론트엔드)

1. **Vercel 계정 생성 및 CLI 설치**
```bash
npm install -g vercel
```

2. **클라이언트 빌드**
```bash
cd client
npm run build
```

3. **Vercel 배포**
```bash
cd client
vercel
```

4. **환경 변수 설정** (Vercel 대시보드)
   - `REACT_APP_API_URL`: 백엔드 서버 URL (예: https://your-backend.herokuapp.com)

### 2. Heroku 배포 (백엔드)

1. **Heroku CLI 설치 및 로그인**
```bash
# Heroku CLI 다운로드: https://devcenter.heroku.com/articles/heroku-cli
heroku login
```

2. **Heroku 앱 생성**
```bash
cd server
heroku create your-app-name
```

3. **환경 변수 설정**
```bash
heroku config:set JWT_SECRET=your-secret-key-here
heroku config:set CLIENT_URL=https://your-frontend.vercel.app
```

4. **배포**
```bash
git init  # (아직 없으면)
git add .
git commit -m "Initial commit"
git push heroku main
```

### 3. Railway 배포 (전체 스택)

Railway는 프론트엔드와 백엔드를 모두 배포할 수 있습니다.

1. **Railway 계정 생성**: https://railway.app

2. **프로젝트 연결**
   - GitHub 저장소 연결 또는 직접 업로드

3. **서비스 추가**
   - 서버용 서비스: `server` 디렉토리
   - 클라이언트용 서비스: `client` 디렉토리

4. **환경 변수 설정**
   - 서버:
     - `JWT_SECRET`: 비밀 키
     - `CLIENT_URL`: 클라이언트 URL
     - `PORT`: 자동 설정됨
   - 클라이언트:
     - `REACT_APP_API_URL`: 서버 URL

5. **빌드 명령어 설정**
   - 서버: `npm start`
   - 클라이언트: `npm run build`

### 4. Render 배포

#### 백엔드 (Render)

1. **Render 계정 생성**: https://render.com

2. **새 Web Service 생성**
   - 저장소 연결
   - Root Directory: `server`
   - Build Command: (없음)
   - Start Command: `npm start`

3. **환경 변수 추가**
   - `JWT_SECRET`: 비밀 키
   - `CLIENT_URL`: 클라이언트 URL

#### 프론트엔드 (Render)

1. **새 Static Site 생성**
   - 저장소 연결
   - Root Directory: `client`
   - Build Command: `npm install && npm run build`
   - Publish Directory: `build`

2. **환경 변수 추가**
   - `REACT_APP_API_URL`: 백엔드 URL

### 5. 간단한 배포 스크립트 (서버)

서버 디렉토리에 `Procfile` 생성 (Heroku용):

```
web: node server.js
```

서버 디렉토리에 `server.json` 생성 (Railway용):

```json
{
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "npm start",
    "healthcheckPath": "/",
    "healthcheckTimeout": 100
  }
}
```

## 🔧 환경 변수

### 서버 (.env 파일)
```env
PORT=5000
JWT_SECRET=your-secret-key-change-in-production
CLIENT_URL=http://localhost:3000
```

### 클라이언트 (.env 파일)
```env
REACT_APP_API_URL=http://localhost:5000
```

## 📝 사용 방법

1. **회원가입/로그인**: 사용자명과 비밀번호로 계정 생성 또는 로그인
2. **채팅 시작**: 메시지를 입력하고 전송 버튼 클릭
3. **멘션 기능**: `@username` 형식으로 특정 사용자 멘션
4. **테마 전환**: 우측 상단의 테마 버튼으로 다크/라이트 모드 전환

## 🎨 디자인 특징

- **글라스모피즘**: 반투명 배경과 블러 효과
- **그라데이션**: 부드러운 색상 전환
- **애니메이션**: 부드러운 전환 효과
- **반응형**: 모바일과 데스크톱 모두 지원

## ⚠️ 주의사항

- 현재는 인메모리 데이터베이스를 사용합니다. 프로덕션 환경에서는 MongoDB, PostgreSQL 등을 사용하는 것을 권장합니다.
- JWT_SECRET은 반드시 강력한 비밀 키로 변경해야 합니다.
- CORS 설정은 실제 배포 환경에 맞게 조정해야 합니다.

## 📄 라이선스

MIT License

## 🤝 기여

기여를 환영합니다! 이슈를 열거나 풀 리퀘스트를 보내주세요.
