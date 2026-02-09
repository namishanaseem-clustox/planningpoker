import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8000',
});

export const createGame = (data) => api.post('/games', data);
export const getGame = (id) => api.get(`/games/${id}`);
export const getGameState = (id) => api.get(`/games/${id}/state`);
export const joinGame = (id, data) => api.post(`/games/${id}/join`, data);
export const castVote = (id, data) => api.post(`/games/${id}/vote`, data);
export const revealVotes = (id, adminId) => api.patch(`/games/${id}/reveal`, { admin_id: adminId });
export const resetGame = (id, adminId) => api.post(`/games/${id}/reset`, { admin_id: adminId });

export default api;
