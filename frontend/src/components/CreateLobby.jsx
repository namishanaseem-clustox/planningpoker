import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createGame } from '../api';
import { Play } from 'lucide-react';

const CreateLobby = () => {
  const [lobbyName, setLobbyName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!lobbyName || !adminName) return;
    setLoading(true);
    try {
      const { data } = await createGame({ lobby_name: lobbyName, admin_name: adminName });
      localStorage.setItem('voter_id', data.admin_id);
      localStorage.setItem('player_name', adminName);
      navigate(`/game/${data.id}`);
    } catch (error) {
      console.error("Failed to create game", error);
      alert("Failed to create game");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-indigo-500 to-purple-600 px-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md transform transition-all hover:scale-[1.01]">
        <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Planning Poker</h1>
            <p className="text-gray-500">Create a session to start estimating</p>
        </div>
        
        <form onSubmit={handleCreate} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Lobby Name</label>
            <input
              type="text"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="e.g. Sprint 42 Planning"
              value={lobbyName}
              onChange={(e) => setLobbyName(e.target.value)}
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Your Name</label>
            <input
              type="text"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="e.g. Alice"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
            ) : (
                <Play className="w-5 h-5 mr-2" />
            )}
            Start Session
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateLobby;
