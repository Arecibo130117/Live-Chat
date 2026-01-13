import React, { useState, useEffect, useRef } from 'react';
import Login from './components/Login';
import Chat from './components/Chat';
import WaveBackground3D from './components/WaveBackground3D';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const wavePulseRef = useRef(null);

  useEffect(() => {
    // 저장된 토큰 확인
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    
    if (token && username) {
      setUser({ token, username });
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('token', userData.token);
    localStorage.setItem('username', userData.username);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('username');
  };

  return (
    <div className="app">
      <WaveBackground3D onPulse={wavePulseRef} />
      {!user ? (
        <Login onLogin={handleLogin} />
      ) : (
        <Chat user={user} onLogout={handleLogout} wavePulseRef={wavePulseRef} />
      )}
    </div>
  );
}

export default App;
