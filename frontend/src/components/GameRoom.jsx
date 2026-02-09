import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getGameState, joinGame, castVote, revealVotes, resetGame } from '../api';
import VotingGrid from './VotingGrid';
import { Copy, Users, Eye, RotateCcw, Check } from 'lucide-react';
import clsx from 'clsx';
import logo from '../assets/clustox_logo.png';

const POLLING_INTERVAL = 3000;

const GameRoom = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [game, setGame] = useState(null);
    const [error, setError] = useState(null);
    const [playerName, setPlayerName] = useState(localStorage.getItem('player_name') || '');
    const [voterId] = useState(() => {
        let vid = localStorage.getItem('voter_id');
        if (!vid) {
            vid = crypto.randomUUID();
            localStorage.setItem('voter_id', vid);
        }
        return vid;
    });
    const [joined, setJoined] = useState(false);
    const [selectedVote, setSelectedVote] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [loadingAction, setLoadingAction] = useState(false);
    const [showCopy, setShowCopy] = useState(false);

    // Initial fetch and join check
    useEffect(() => {
        if (playerName && voterId) {
            // Optimistic join check? 
            // We'll rely on polling to see if we exist in game.votes, or just try to join on mount if we have a name.
            // Actually best UX: If no name, prompt. If name, join.
        }
    }, [playerName, voterId]);

    // Polling
    useEffect(() => {
        const fetchGame = async () => {
            try {
                const { data } = await getGameState(id);
                setGame(data);
                const adminCheck = data.admin_id === voterId;
                setIsAdmin(adminCheck);

                // Check if we are in the votes list
                const me = data.votes.find(v => v.voter_id === voterId);
                if (me) {
                    setJoined(true);
                    setPlayerName(me.player_name); // Sync name
                    // Restore local selection if we have voted and state is hidden
                    // Or if we haven't voted, clear selection
                    // If data says we voted 'hidden', we keep our local selection if it matches?
                    // Actually, if backend says "hidden", we don't know the value. 
                    // We rely on local state 'selectedVote' until reset.
                    if (!data.is_revealed) {
                        // If backend says we voted, but we don't have local state, we might show "???"
                        // Ideally we persist selectedVote in localStorage too or just trust user memory?
                        // Let's rely on component state. 
                    } else {
                        // Game revealed, we can see everyone's vote, updating selectedVote not strictly necessary for display as we show the board.
                    }
                } else {
                    setJoined(false);
                }

                // Handle Reset State
                if (!data.is_revealed && data.votes.length === 0) {
                    // Game was conceivably reset if we were previously joined and now list is empty.
                    // OR it's a new game.
                    // If we were joined, and now we are not, it's a kick or reset.
                    // User requested: "Return to the 'Voting' view where only the backs of cards are visible (if players have joined)."
                    // And "Persistence: Ensure that player_name and voter_id remain in localStorage so users don't have to re-enter their names after a reset."
                    // So if we detect we are NOT joined, but we HAVE a name/id, we should auto-rejoin?
                    // Reset Logic in backend DELETED votes. So we are kicked.
                    // Let's Auto-Join if we have credentials.
                    if (playerName && !joined) {
                        handleJoin(playerName);
                    }
                    setSelectedVote(null); // Clear local selection
                } else if (!data.is_revealed) {
                    // Just not revealed.
                    // If we voted, we keep showing selected.
                }

            } catch (err) {
                console.error(err);
                setError("Game not found");
            }
        };

        fetchGame();
        const interval = setInterval(fetchGame, POLLING_INTERVAL);
        return () => clearInterval(interval);
    }, [id, voterId, playerName, joined]); // Added dependencies to be safe, though interval captures closure

    const handleJoin = async (name) => {
        if (!name) return;
        try {
            await joinGame(id, { player_name: name, voter_id: voterId });
            localStorage.setItem('player_name', name);
            setPlayerName(name);
            setJoined(true);
        } catch (err) {
            console.error("Join failed", err);
        }
    };

    const handleVote = async (val) => {
        if (!joined) return;
        setSelectedVote(val); // Optimistic UI
        try {
            await castVote(id, { voter_id: voterId, vote_value: val });
        } catch (err) {
            console.error("Vote failed", err);
            // Revert?
        }
    };

    const handleReveal = async () => {
        setLoadingAction(true);
        try {
            await revealVotes(id, voterId);
        } catch (err) {
            console.error("Reveal failed", err);
        } finally {
            setLoadingAction(false);
        }
    };

    const handleReset = async () => {
        setLoadingAction(true);
        try {
            await resetGame(id, voterId);
            setSelectedVote(null);
        } catch (err) {
            console.error("Reset failed", err);
        } finally {
            setLoadingAction(false);
        }
    };

    const copyLink = () => {
        navigator.clipboard.writeText(window.location.href);
        setShowCopy(true);
        setTimeout(() => setShowCopy(false), 2000);
    };

    if (error) return <div className="text-center mt-20 text-red-500 font-bold">{error}</div>;
    if (!game) return <div className="text-center mt-20 text-indigo-500">Loading Game...</div>;

    if (!joined) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm text-center">
                    <h2 className="text-2xl font-bold mb-4">Join {game.lobby_name}</h2>
                    <input
                        className="w-full border p-3 rounded mb-4"
                        placeholder="Enter your name"
                        value={playerName}
                        onChange={e => setPlayerName(e.target.value)}
                    />
                    <button
                        onClick={() => handleJoin(playerName)}
                        className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700"
                    >
                        Join Game
                    </button>
                </div>
            </div>
        );
    }

    // Calculate stats
    const numericVotes = game.votes
        .map(v => v.vote_value)
        .filter(v => v !== null && v !== 'hidden' && v !== '?')
        .map(Number)
        .filter(n => !isNaN(n));

    const minVal = numericVotes.length ? Math.min(...numericVotes) : '-';
    const maxVal = numericVotes.length ? Math.max(...numericVotes) : '-';
    const avgVal = numericVotes.length ? (numericVotes.reduce((a, b) => a + b, 0) / numericVotes.length).toFixed(1) : '-';

    return (
        <div className="min-h-screen bg-gray-50 p-6 flex flex-col items-center">
            {/* Header */}
            <div className="w-full max-w-7xl flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                    <img src={logo} alt="Clustox Logo" className="h-12 w-auto object-contain" />
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">{game.lobby_name}</h1>
                        <p className="text-gray-500 flex items-center gap-2 mt-1">
                            <Users className="w-4 h-4" /> {game.votes.length} Participants
                        </p>
                    </div>
                </div>

                <div className="flex bg-white rounded-lg shadow-sm p-2 gap-2">
                    {isAdmin && (
                        <button
                            onClick={game.is_revealed ? handleReset : handleReveal}
                            disabled={loadingAction || (!game.is_revealed && game.votes.filter(v => v.vote_value).length === 0)}
                            className={clsx(
                                "flex items-center gap-2 px-4 py-2 rounded-md font-bold text-white transition-colors",
                                game.is_revealed ? "bg-indigo-500 hover:bg-indigo-600" : "bg-emerald-500 hover:bg-emerald-600",
                                "disabled:bg-gray-300 disabled:cursor-not-allowed"
                            )}
                        >
                            {game.is_revealed ? <RotateCcw className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            {game.is_revealed ? "Reset Game" : "Reveal Votes"}
                        </button>
                    )}
                    <button onClick={copyLink} className="p-2 text-gray-600 hover:bg-gray-100 rounded-md relative group">
                        <Copy className="w-5 h-5" />
                        {showCopy && (
                            <span className="absolute top-10 right-0 bg-black text-white text-xs px-2 py-1 rounded">Copied!</span>
                        )}
                    </button>
                </div>
            </div>

            {/* Main Board */}
            <div className="w-full max-w-7xl grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
                {/* Participants List */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-bold text-gray-700 mb-4 border-b pb-2">Participants</h3>
                    <div className="space-y-3">
                        {game.votes.map((v) => (
                            <div key={v.voter_id} className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-700 font-bold">
                                        {v.player_name.charAt(0).toUpperCase()}
                                    </div>
                                    <span className={clsx("font-medium", v.voter_id === voterId && "text-indigo-600")}>
                                        {v.player_name} {v.voter_id === voterId && "(You)"}
                                    </span>
                                </div>
                                <div className={clsx(
                                    "w-12 h-16 rounded-lg flex items-center justify-center text-lg font-bold shadow-sm transition-all relative perspective-500",
                                    game.is_revealed
                                        ? "bg-white border-2 border-indigo-100 text-indigo-800"
                                        : (v.vote_value ? "bg-indigo-600 border-2 border-indigo-600" : "bg-gray-100 border-2 border-dashed border-gray-300")
                                )}>
                                    {game.is_revealed ? v.vote_value : (v.vote_value && <div className="w-full h-full bg-pattern opacity-20"></div>)}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Stats & Info */}
                <div className="flex flex-col gap-6">
                    {game.is_revealed && (
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-in fade-in zoom-in duration-300">
                            <h3 className="text-lg font-bold text-gray-700 mb-4">Results</h3>
                            <div className="grid grid-cols-3 gap-4 text-center">
                                <div className="bg-blue-50 p-4 rounded-xl">
                                    <div className="text-xs text-blue-500 font-bold uppercase tracking-wider mb-1">Average</div>
                                    <div className="text-3xl font-black text-blue-700">{avgVal}</div>
                                </div>
                                <div className="bg-purple-50 p-4 rounded-xl">
                                    <div className="text-xs text-purple-500 font-bold uppercase tracking-wider mb-1">Highest</div>
                                    <div className="text-3xl font-black text-purple-700">{maxVal}</div>
                                </div>
                                <div className="bg-green-50 p-4 rounded-xl">
                                    <div className="text-xs text-green-500 font-bold uppercase tracking-wider mb-1">Lowest</div>
                                    <div className="text-3xl font-black text-green-700">{minVal}</div>
                                </div>
                            </div>
                        </div>
                    )}

                    {!game.is_revealed && (
                        <div className="bg-indigo-50 p-6 rounded-2xl border border-indigo-100 flex items-center justify-center text-center h-full">
                            <div>
                                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-md text-3xl">🗳️</div>
                                <h3 className="text-xl font-bold text-indigo-900">Voting in progress...</h3>
                                <p className="text-indigo-600 mt-2">Pick a card below to cast your vote.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Voting Grid (Fixed at bottom or inline? Inline is better for larger screens, but sticky for mobile) */}
            <div className="w-full max-w-2xl pb-10">
                <VotingGrid
                    selectedVote={selectedVote}
                    onVote={handleVote}
                    disabled={game.is_revealed}
                />
            </div>

        </div>
    );
};

export default GameRoom;
