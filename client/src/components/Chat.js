import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import './Chat.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const INITIAL_MESSAGE_COUNT = 50;
const LOAD_MORE_COUNT = 30;
const MAX_MESSAGE_PREVIEW_LENGTH = 200;

function Chat({ user, onLogout, wavePulseRef }) {
  const [messages, setMessages] = useState([]);
  const [displayedMessages, setDisplayedMessages] = useState([]);
  const [displayStartIndex, setDisplayStartIndex] = useState(0);
  const [message, setMessage] = useState('');
  const [socket, setSocket] = useState(null);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [newMessageIds, setNewMessageIds] = useState(new Set());
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editMessageText, setEditMessageText] = useState('');
  const [deletingMessageId, setDeletingMessageId] = useState(null);
  const [placeholderText, setPlaceholderText] = useState('@멘션을 사용하세요 (예: @username)');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [expandedMessages, setExpandedMessages] = useState(new Set());
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const audioRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const prevMessagesLengthRef = useRef(0);
  const isScrollingUpRef = useRef(false);
  const scrollPositionRef = useRef(0);
  const messagesRef = useRef([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    const placeholders = ['@멘션을 사용하세요 (예: @username)', '내용을 입력하세요'];
    let currentIndex = 0;
    
    const interval = setInterval(() => {
      currentIndex = (currentIndex + 1) % placeholders.length;
      setPlaceholderText(placeholders[currentIndex]);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Socket 연결
    const newSocket = io(API_URL, {
      auth: {
        token: user.token
      }
    });

    newSocket.on('connect', () => {
      console.log('서버에 연결되었습니다.');
    });

    newSocket.on('previous-messages', (prevMessages) => {
      setMessages(prevMessages);
      messagesRef.current = prevMessages;
      prevMessagesLengthRef.current = prevMessages.length;
      
      // 초기 표시할 메시지 수 설정
      const initialCount = Math.min(INITIAL_MESSAGE_COUNT, prevMessages.length);
      const startIndex = Math.max(0, prevMessages.length - initialCount);
      setDisplayStartIndex(startIndex);
      setDisplayedMessages(prevMessages.slice(startIndex));
      
      // 스크롤을 맨 아래로
      setTimeout(() => {
        scrollToBottom();
      }, 100);
    });

    newSocket.on('message', (newMessage) => {
      setMessages((prevMessages) => {
        const updatedMessages = [...prevMessages, newMessage];
        messagesRef.current = updatedMessages;
        
        // 현재 마지막 메시지까지 보여주고 있는 경우에만 새 메시지 추가
        setDisplayStartIndex((startIndex) => {
          setDisplayedMessages((displayed) => {
            if (startIndex + displayed.length === prevMessages.length) {
              return [...displayed, newMessage];
            }
            return displayed;
          });
          return startIndex;
        });
        
        return updatedMessages;
      });
      
      // 파동 펄스 효과 트리거
      if (wavePulseRef && wavePulseRef.current) {
        wavePulseRef.current();
      }
      
      // 본인이 보낸 메시지가 아닐 때 효과음 재생
      if (newMessage.username !== user.username) {
        playNotificationSound();
      }
      
      // 새 메시지 하이라이트 표시
      setNewMessageIds((prev) => new Set(prev).add(newMessage.id));
      setTimeout(() => {
        setNewMessageIds((prev) => {
          const newSet = new Set(prev);
          newSet.delete(newMessage.id);
          return newSet;
        });
      }, 1000);
      
      // 새 메시지가 추가되면 맨 아래로 스크롤
      if (!isScrollingUpRef.current) {
        scrollToBottom();
      }
    });

    newSocket.on('user-typing', (data) => {
      setTypingUsers((prev) => {
        const newSet = new Set(prev);
        if (data.isTyping) {
          newSet.add(data.username);
        } else {
          newSet.delete(data.username);
        }
        return newSet;
      });
    });

    newSocket.on('user-joined', (data) => {
      setOnlineUsers((prev) => new Set(prev).add(data.username));
    });

    newSocket.on('user-left', (data) => {
      setOnlineUsers((prev) => {
        const newSet = new Set(prev);
        newSet.delete(data.username);
        return newSet;
      });
    });

    newSocket.on('message-updated', (updatedMessage) => {
      setMessages((prevMessages) => {
        const updated = prevMessages.map(msg => 
          msg.id === updatedMessage.id ? updatedMessage : msg
        );
        messagesRef.current = updated;
        
        // displayedMessages도 업데이트
        setDisplayedMessages((displayed) => 
          displayed.map(msg => 
            msg.id === updatedMessage.id ? updatedMessage : msg
          )
        );
        
        return updated;
      });
    });

    newSocket.on('message-deleted', (data) => {
      setMessages((prevMessages) => {
        const updated = prevMessages.filter(msg => msg.id !== data.messageId);
        messagesRef.current = updated;
        
        // displayedMessages에서도 제거
        setDisplayedMessages((displayed) => 
          displayed.filter(msg => msg.id !== data.messageId)
        );
        
        return updated;
      });
    });

    newSocket.on('error', (data) => {
      console.error('소켓 오류:', data.message);
      alert(data.message);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [user]);

  useEffect(() => {
    if (!isScrollingUpRef.current) {
      scrollToBottom();
    }
  }, [displayedMessages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const { scrollTop, scrollHeight, clientHeight } = container;
    const isNearTop = scrollTop < 100;
    
    // 위로 스크롤 중인지 체크
    if (scrollTop < scrollPositionRef.current) {
      isScrollingUpRef.current = true;
    } else if (scrollTop + clientHeight >= scrollHeight - 100) {
      isScrollingUpRef.current = false;
    }
    
    scrollPositionRef.current = scrollTop;

    // 위쪽 근처에서 더 많은 메시지 로드
    if (isNearTop) {
      setDisplayStartIndex((currentStartIndex) => {
        if (currentStartIndex <= 0) return currentStartIndex;
        
        const loadCount = Math.min(LOAD_MORE_COUNT, currentStartIndex);
        const newStartIndex = currentStartIndex - loadCount;
        
        // 스크롤 위치 유지를 위한 계산
        const previousScrollHeight = container.scrollHeight;
        
        setDisplayedMessages((prev) => {
          const allMessages = messagesRef.current;
          const newMessages = allMessages.slice(newStartIndex, newStartIndex + loadCount);
          
          // 스크롤 위치 유지
          setTimeout(() => {
            const newScrollHeight = container.scrollHeight;
            const scrollDifference = newScrollHeight - previousScrollHeight;
            container.scrollTop = scrollTop + scrollDifference;
          }, 0);
          
          return [...newMessages, ...prev];
        });
        
        return newStartIndex;
      });
    }
  };

  const playNotificationSound = () => {
    // Web Audio API를 사용한 간단한 효과음 생성
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  };

  const extractMentions = (text) => {
    const mentionRegex = /@(\w+)/g;
    const mentions = [];
    let match;
    while ((match = mentionRegex.exec(text)) !== null) {
      mentions.push(match[1]);
    }
    return mentions;
  };

  const formatMessage = (text) => {
    const parts = [];
    const mentionRegex = /@(\w+)/g;
    let lastIndex = 0;
    let match;

    while ((match = mentionRegex.exec(text)) !== null) {
      // 이전 텍스트 추가
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: text.substring(lastIndex, match.index)
        });
      }
      // 멘션 추가
      parts.push({
        type: 'mention',
        content: match[0],
        username: match[1]
      });
      lastIndex = match.index + match[0].length;
    }

    // 남은 텍스트 추가
    if (lastIndex < text.length) {
      parts.push({
        type: 'text',
        content: text.substring(lastIndex)
      });
    }

    return parts.length > 0 ? parts : [{ type: 'text', content: text }];
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const shouldShowTime = (currentMsg, nextMsg) => {
    // 다음 메시지가 없으면 표시 (마지막 메시지)
    if (!nextMsg) return true;
    
    // 다른 사용자의 메시지면 표시
    if (currentMsg.username !== nextMsg.username) return true;
    
    // 같은 사용자면 시간 비교
    const currentTime = new Date(currentMsg.timestamp).getTime();
    const nextTime = new Date(nextMsg.timestamp).getTime();
    
    // 시간을 분 단위로 비교 (같은 분이면 같은 시각으로 간주)
    const currentMinutes = Math.floor(currentTime / 60000);
    const nextMinutes = Math.floor(nextTime / 60000);
    
    // 다른 분이면 표시 (같은 분이면 표시하지 않음 - 다음 메시지에 표시됨)
    return currentMinutes !== nextMinutes;
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!message.trim() || !socket) return;

    const mentions = extractMentions(message);
    socket.emit('message', {
      text: message,
      mentions
    });

    setMessage('');
    
    // 타이핑 중지 알림
    socket.emit('typing', { isTyping: false });
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleTyping = (e) => {
    setMessage(e.target.value);

    if (!socket) return;

    // 타이핑 시작
    socket.emit('typing', { isTyping: true });

    // 타이핑 중지 타이머 초기화
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // 1초 후 타이핑 중지
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', { isTyping: false });
    }, 1000);
  };

  const handleEditMessage = (msg) => {
    setEditingMessageId(msg.id);
    setEditMessageText(msg.text);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditMessageText('');
  };

  const handleSaveEdit = () => {
    if (!editMessageText.trim() || !socket || !editingMessageId) return;

    const mentions = extractMentions(editMessageText);
    socket.emit('edit-message', {
      messageId: editingMessageId,
      text: editMessageText,
      mentions
    });

    setEditingMessageId(null);
    setEditMessageText('');
  };

  const handleDeleteMessage = (messageId) => {
    setDeletingMessageId(messageId);
  };

  const confirmDeleteMessage = () => {
    if (!socket || !deletingMessageId) return;

    socket.emit('delete-message', { messageId: deletingMessageId });
    setDeletingMessageId(null);
  };

  const cancelDeleteMessage = () => {
    setDeletingMessageId(null);
  };

  const toggleMessageExpand = (messageId) => {
    setExpandedMessages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(messageId)) {
        newSet.delete(messageId);
      } else {
        newSet.add(messageId);
      }
      return newSet;
    });
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="header-left">
          <h2>💬 Live Chat</h2>
          <span className="online-count">온라인: {onlineUsers.size + 1}</span>
        </div>
        <div className="header-right">
          <button className="logout-btn" onClick={onLogout}>
            로그아웃
          </button>
        </div>
      </div>

      <div 
        className="chat-messages" 
        ref={messagesContainerRef}
        onScroll={handleScroll}
      >
        {displayedMessages.map((msg, index) => {
          const isOwn = msg.username === user.username;
          const isExpanded = expandedMessages.has(msg.id);
          const isLongMessage = msg.text.length > MAX_MESSAGE_PREVIEW_LENGTH;
          const displayText = isExpanded || !isLongMessage 
            ? msg.text 
            : msg.text.substring(0, MAX_MESSAGE_PREVIEW_LENGTH);
          const messageParts = formatMessage(displayText);
          const isMentioned = msg.mentions?.some(mention => 
            mention.toLowerCase() === user.username.toLowerCase()
          );
          const isNew = newMessageIds.has(msg.id);
          const nextMsg = displayedMessages[index + 1];
          const showTime = shouldShowTime(msg, nextMsg);

          const isEditing = editingMessageId === msg.id;

          return (
            <div key={msg.id} className={`message-wrapper ${isOwn ? 'own-message' : ''}`}>
              <div
                className={`message ${isOwn ? 'own-message' : ''} ${isMentioned ? 'mentioned' : ''} ${isNew ? 'new-message' : ''}`}
              >
                {isEditing ? (
                  <div className="message-edit-container">
                    <input
                      type="text"
                      className="message-edit-input"
                      value={editMessageText}
                      onChange={(e) => setEditMessageText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleSaveEdit();
                        } else if (e.key === 'Escape') {
                          handleCancelEdit();
                        }
                      }}
                      autoFocus
                    />
                    <div className="message-edit-buttons">
                      <button className="message-edit-save" onClick={handleSaveEdit}>
                        저장
                      </button>
                      <button className="message-edit-cancel" onClick={handleCancelEdit}>
                        취소
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="message-content">
                      {messageParts.map((part, partIndex) => {
                        if (part.type === 'mention') {
                          return (
                            <span key={partIndex} className="mention-tag">
                              {part.content}
                            </span>
                          );
                        }
                        return <span key={partIndex}>{part.content}</span>;
                      })}
                      {!isExpanded && isLongMessage && '...'}
                    </div>
                    {isLongMessage && (
                      <button 
                        className="message-expand-btn"
                        onClick={() => toggleMessageExpand(msg.id)}
                      >
                        {isExpanded ? '접기' : '더보기'}
                      </button>
                    )}
                    {isOwn && (
                      <div className="message-actions">
                        <button 
                          className="message-action-btn edit-btn"
                          onClick={() => handleEditMessage(msg)}
                          title="수정"
                        >
                          ✏️
                        </button>
                        <button 
                          className="message-action-btn delete-btn"
                          onClick={() => handleDeleteMessage(msg.id)}
                          title="삭제"
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
              {showTime && (
                <div className={`message-footer ${isOwn ? 'own-message' : ''}`}>
                  {!isOwn && (
                    <div className="message-username">{msg.username}</div>
                  )}
                  <div className="message-time">
                    {formatTime(msg.timestamp)}
                    {msg.edited && <span className="edited-badge"> (수정됨)</span>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {typingUsers.size > 0 && (
          <div className="typing-indicator">
            {Array.from(typingUsers).join(', ')} {(typingUsers.size === 1 ? '이' : '이')} 입력 중...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-form" onSubmit={handleSendMessage}>
        <div className="chat-input-wrapper">
          <input
            type="text"
            className="chat-input"
            placeholder=" "
            value={message}
            onChange={handleTyping}
            onFocus={() => setIsInputFocused(true)}
            onBlur={() => setIsInputFocused(false)}
          />
          {!message && !isInputFocused && (
            <div key={placeholderText} className="chat-input-placeholder">
              {placeholderText}
            </div>
          )}
        </div>
        <button type="submit" className="send-button">
          전송
        </button>
      </form>

      {deletingMessageId && (
        <div className="delete-confirm-overlay" onClick={cancelDeleteMessage}>
          <div className="delete-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="delete-confirm-title">메시지를 삭제하시겠습니까?</div>
            <div className="delete-confirm-buttons">
              <button className="delete-confirm-cancel" onClick={cancelDeleteMessage}>
                취소
              </button>
              <button className="delete-confirm-delete" onClick={confirmDeleteMessage}>
                삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Chat;
