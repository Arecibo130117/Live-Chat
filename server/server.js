import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync, writeFileSync, existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const PORT = process.env.PORT || 5000;

// 데이터 파일 경로
const USERS_FILE = join(__dirname, 'users.json');
const MESSAGES_FILE = join(__dirname, 'messages.json');

// 사용자 데이터 로드 함수
const loadUsers = () => {
  try {
    if (existsSync(USERS_FILE)) {
      const data = readFileSync(USERS_FILE, 'utf-8');
      const usersArray = JSON.parse(data);
      const usersMap = new Map();
      usersArray.forEach(user => {
        usersMap.set(user.username, user);
      });
      return usersMap;
    }
  } catch (error) {
    console.error('사용자 데이터 로드 오류:', error);
  }
  return new Map();
};

// 사용자 데이터 저장 함수
const saveUsers = (usersMap) => {
  try {
    const usersArray = Array.from(usersMap.values());
    writeFileSync(USERS_FILE, JSON.stringify(usersArray, null, 2), 'utf-8');
  } catch (error) {
    console.error('사용자 데이터 저장 오류:', error);
  }
};

// 메시지 데이터 로드 함수
const loadMessages = () => {
  try {
    if (existsSync(MESSAGES_FILE)) {
      const data = readFileSync(MESSAGES_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('메시지 데이터 로드 오류:', error);
  }
  return [];
};

// 메시지 데이터 저장 함수
const saveMessages = (messages) => {
  try {
    writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2), 'utf-8');
  } catch (error) {
    console.error('메시지 데이터 저장 오류:', error);
  }
};

// 데이터 로드
const users = loadUsers();
const messages = loadMessages();

// 사용자 인증 미들웨어
const authenticateToken = (socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('인증 토큰이 없습니다.'));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.userId = decoded.userId;
    socket.username = decoded.username;
    next();
  } catch (err) {
    next(new Error('인증 실패'));
  }
};

// 회원가입
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: '사용자명과 비밀번호를 입력해주세요.' });
    }

    // 사용자명 정규화 (공백 제거, 소문자 변환)
    const normalizedUsername = username.trim().toLowerCase();

    if (users.has(normalizedUsername)) {
      return res.status(400).json({ error: '이미 존재하는 사용자명입니다.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userData = {
      username: normalizedUsername,
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };
    
    users.set(normalizedUsername, userData);
    saveUsers(users);

    const token = jwt.sign({ userId: normalizedUsername, username: normalizedUsername }, JWT_SECRET, { expiresIn: '7d' });

    res.json({ token, username: normalizedUsername });
  } catch (error) {
    console.error('회원가입 오류:', error);
    res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  }
});

// 로그인
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: '사용자명과 비밀번호를 입력해주세요.' });
    }

    // 사용자명 정규화
    const normalizedUsername = username.trim().toLowerCase();
    const user = users.get(normalizedUsername);
    
    if (!user) {
      return res.status(401).json({ error: '사용자명 또는 비밀번호가 올바르지 않습니다.' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: '사용자명 또는 비밀번호가 올바르지 않습니다.' });
    }

    const token = jwt.sign({ userId: normalizedUsername, username: normalizedUsername }, JWT_SECRET, { expiresIn: '7d' });

    res.json({ token, username: normalizedUsername });
  } catch (error) {
    console.error('로그인 오류:', error);
    res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  }
});

// 기존 메시지 조회
app.get('/api/messages', (req, res) => {
  res.json(messages.slice(-100)); // 최근 100개 메시지만 반환
});

// Socket.IO 연결
io.use(authenticateToken);

io.on('connection', (socket) => {
  console.log(`${socket.username} 사용자가 연결되었습니다.`);

  // 사용자 입장 알림
  socket.broadcast.emit('user-joined', {
    username: socket.username,
    timestamp: new Date()
  });

  // 기존 메시지 전송
  socket.emit('previous-messages', messages.slice(-100));

  // 메시지 수신
  socket.on('message', (data) => {
    const message = {
      id: Date.now().toString(),
      username: socket.username,
      text: data.text,
      mentions: data.mentions || [],
      timestamp: new Date().toISOString(),
      edited: false
    };

    messages.push(message);
    saveMessages(messages);
    
    // 모든 클라이언트에 메시지 전송
    io.emit('message', message);
  });

  // 메시지 수정
  socket.on('edit-message', (data) => {
    const messageIndex = messages.findIndex(msg => msg.id === data.messageId);
    if (messageIndex === -1) {
      socket.emit('error', { message: '메시지를 찾을 수 없습니다.' });
      return;
    }

    const message = messages[messageIndex];
    if (message.username !== socket.username) {
      socket.emit('error', { message: '본인의 메시지만 수정할 수 있습니다.' });
      return;
    }

    // 메시지 업데이트
    messages[messageIndex] = {
      ...message,
      text: data.text,
      mentions: data.mentions || [],
      edited: true,
      updatedAt: new Date().toISOString()
    };
    saveMessages(messages);

    // 모든 클라이언트에 업데이트된 메시지 전송
    io.emit('message-updated', messages[messageIndex]);
  });

  // 메시지 삭제
  socket.on('delete-message', (data) => {
    const messageIndex = messages.findIndex(msg => msg.id === data.messageId);
    if (messageIndex === -1) {
      socket.emit('error', { message: '메시지를 찾을 수 없습니다.' });
      return;
    }

    const message = messages[messageIndex];
    if (message.username !== socket.username) {
      socket.emit('error', { message: '본인의 메시지만 삭제할 수 있습니다.' });
      return;
    }

    // 메시지 삭제
    messages.splice(messageIndex, 1);
    saveMessages(messages);

    // 모든 클라이언트에 삭제 알림 전송
    io.emit('message-deleted', { messageId: data.messageId });
  });

  // 타이핑 표시
  socket.on('typing', (data) => {
    socket.broadcast.emit('user-typing', {
      username: socket.username,
      isTyping: data.isTyping
    });
  });

  // 연결 해제
  socket.on('disconnect', () => {
    console.log(`${socket.username} 사용자가 연결을 해제했습니다.`);
    socket.broadcast.emit('user-left', {
      username: socket.username,
      timestamp: new Date()
    });
  });
});

httpServer.listen(PORT, () => {
  console.log(`서버가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`등록된 사용자 수: ${users.size}`);
});
