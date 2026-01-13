# 🚀 배포 가이드

이 문서는 Live Chat 애플리케이션을 다양한 플랫폼에 배포하는 방법을 설명합니다.

## 📋 배포 전 체크리스트

1. ✅ 코드 테스트 완료
2. ✅ 환경 변수 설정 파일 준비
3. ✅ 빌드 테스트 완료
4. ✅ 데이터베이스 설정 (프로덕션 환경에서는 MongoDB 등 사용 권장)

## 🌐 배포 플랫폼별 가이드

### 1. Vercel (프론트엔드) + Railway (백엔드)

#### 프론트엔드 (Vercel)

1. **Vercel 계정 생성**
   - https://vercel.com 접속
   - GitHub 계정으로 로그인

2. **프로젝트 배포**
   - "New Project" 클릭
   - GitHub 저장소 선택
   - Root Directory: `client`로 설정
   - Framework Preset: Create React App
   - Build Command: `npm run build`
   - Output Directory: `build`

3. **환경 변수 설정**
   - Settings → Environment Variables
   - `REACT_APP_API_URL`: 백엔드 서버 URL (예: `https://your-backend.railway.app`)

4. **배포 완료**
   - 자동으로 배포가 시작됩니다
   - 배포 완료 후 제공되는 URL 확인

#### 백엔드 (Railway)

1. **Railway 계정 생성**
   - https://railway.app 접속
   - GitHub 계정으로 로그인

2. **프로젝트 생성**
   - "New Project" 클릭
   - "Deploy from GitHub repo" 선택
   - 저장소 선택

3. **서비스 설정**
   - Root Directory: `server`
   - Start Command: `npm start`
   - Build Command: (비워둠)

4. **환경 변수 설정**
   - Variables 탭에서 추가:
     - `JWT_SECRET`: 강력한 비밀 키 (랜덤 문자열)
     - `CLIENT_URL`: Vercel에 배포한 프론트엔드 URL
     - `PORT`: Railway가 자동 설정 (선택 사항)

5. **배포 완료**
   - 자동으로 배포가 시작됩니다
   - 제공되는 URL을 프론트엔드 환경 변수에 추가

### 2. Netlify (프론트엔드) + Render (백엔드)

#### 프론트엔드 (Netlify)

1. **Netlify 계정 생성**
   - https://netlify.com 접속
   - GitHub 계정으로 로그인

2. **프로젝트 배포**
   - "Add new site" → "Import an existing project"
   - GitHub 저장소 선택
   - Build settings:
     - Base directory: `client`
     - Build command: `npm run build`
     - Publish directory: `client/build`

3. **환경 변수 설정**
   - Site settings → Environment variables
   - `REACT_APP_API_URL`: 백엔드 서버 URL

#### 백엔드 (Render)

1. **Render 계정 생성**
   - https://render.com 접속
   - GitHub 계정으로 로그인

2. **Web Service 생성**
   - "New +" → "Web Service"
   - GitHub 저장소 연결
   - 설정:
     - Name: 원하는 서비스 이름
     - Root Directory: `server`
     - Environment: Node
     - Build Command: `npm install`
     - Start Command: `npm start`

3. **환경 변수 설정**
   - Environment 탭:
     - `JWT_SECRET`: 강력한 비밀 키
     - `CLIENT_URL`: Netlify 프론트엔드 URL
     - `NODE_ENV`: `production`

4. **배포**
   - "Create Web Service" 클릭
   - 자동 배포 시작

### 3. Railway (전체 스택)

1. **Railway 계정 생성**
   - https://railway.app 접속

2. **프로젝트 생성**
   - "New Project" → "Deploy from GitHub repo"

3. **백엔드 서비스 추가**
   - "New" → "Service" → "GitHub Repo"
   - Root Directory: `server`
   - Start Command: `npm start`

4. **프론트엔드 서비스 추가**
   - "New" → "Service" → "GitHub Repo"
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Start Command: `npx serve -s build -l 3000`

5. **환경 변수 설정**
   - 백엔드:
     - `JWT_SECRET`: 비밀 키
     - `CLIENT_URL`: 프론트엔드 서비스 URL
   - 프론트엔드:
     - `REACT_APP_API_URL`: 백엔드 서비스 URL

### 4. Heroku (전체 스택)

#### 백엔드

1. **Heroku CLI 설치 및 로그인**
```bash
heroku login
```

2. **프로젝트 초기화**
```bash
cd server
heroku create your-app-name-backend
```

3. **환경 변수 설정**
```bash
heroku config:set JWT_SECRET=your-secret-key
heroku config:set CLIENT_URL=https://your-frontend.herokuapp.com
```

4. **배포**
```bash
git init
git add .
git commit -m "Initial commit"
git push heroku main
```

#### 프론트엔드

1. **Heroku 앱 생성**
```bash
cd client
heroku create your-app-name-frontend
```

2. **빌드팩 설정**
```bash
heroku buildpacks:set heroku/nodejs
heroku buildpacks:add https://github.com/mars/create-react-app-buildpack.git
```

3. **환경 변수 설정**
```bash
heroku config:set REACT_APP_API_URL=https://your-backend.herokuapp.com
```

4. **배포**
```bash
git init
git add .
git commit -m "Initial commit"
git push heroku main
```

### 5. Docker 배포

#### Dockerfile 생성

**server/Dockerfile:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

**client/Dockerfile:**
```dockerfile
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### docker-compose.yml
```yaml
version: '3.8'
services:
  server:
    build: ./server
    ports:
      - "5000:5000"
    environment:
      - JWT_SECRET=your-secret-key
      - CLIENT_URL=http://localhost:80
      - PORT=5000
  
  client:
    build: ./client
    ports:
      - "80:80"
    depends_on:
      - server
    environment:
      - REACT_APP_API_URL=http://localhost:5000
```

#### 실행
```bash
docker-compose up --build
```

## 🔐 보안 체크리스트

- [ ] JWT_SECRET을 강력한 랜덤 문자열로 변경
- [ ] HTTPS 사용 (프로덕션 환경)
- [ ] CORS 설정을 실제 도메인으로 제한
- [ ] 환경 변수에 민감한 정보 저장 (코드에 하드코딩 금지)
- [ ] 데이터베이스 연결 보안 설정 (프로덕션 환경)

## 🐛 문제 해결

### CORS 오류
- 백엔드의 `CLIENT_URL` 환경 변수가 프론트엔드 URL과 일치하는지 확인

### 소켓 연결 실패
- 방화벽 설정 확인
- WebSocket 지원 여부 확인 (일부 호스팅 서비스는 추가 설정 필요)

### 빌드 실패
- Node.js 버전 확인 (18 이상 권장)
- 의존성 설치 확인
- 환경 변수 누락 확인

## 📞 지원

문제가 발생하면 GitHub Issues에 문의해주세요.
