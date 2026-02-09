import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import CreateLobby from './components/CreateLobby';
import GameRoom from './components/GameRoom';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
        <Routes>
          <Route path="/" element={<CreateLobby />} />
          <Route path="/game/:id" element={<GameRoom />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
