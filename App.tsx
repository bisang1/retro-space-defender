import React, { useState, useEffect } from 'react';
import { GameEngine } from './components/GameEngine';
import { GameState } from './types';
import { Play, Skull, Trophy, Gamepad2 } from 'lucide-react';

const App: React.FC = () => {
    const [gameState, setGameState] = useState<GameState>(GameState.MENU);
    const [score, setScore] = useState<number>(0);
    const [aiMessage, setAiMessage] = useState<string>("");
    const [highScore, setHighScore] = useState<number>(0);

    // Load High Score
    useEffect(() => {
        const saved = localStorage.getItem('retro-high-score');
        if (saved) setHighScore(parseInt(saved));
    }, []);

    // Update High Score
    useEffect(() => {
        if (score > highScore) {
            setHighScore(score);
            localStorage.setItem('retro-high-score', score.toString());
        }
    }, [score, highScore]);

    return (
        <div className="relative w-full h-screen bg-zinc-950 overflow-hidden font-mono text-white select-none">
            
            {/* CRT Effect Overlay */}
            <div className="pointer-events-none fixed inset-0 z-50 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,6px_100%] opacity-20" />
            <div className="pointer-events-none fixed inset-0 z-50 bg-gradient-radial from-transparent to-black/60" />
            
            {/* Scanline Animation (Simulated with CSS class in index.html or just static here for perf) */}
            
            {/* Header UI */}
            <div className="absolute top-4 left-0 right-0 z-40 flex justify-between px-4 md:px-8 max-w-3xl mx-auto w-full text-emerald-400 uppercase tracking-widest">
                <div className="flex flex-col">
                    <span className="text-xs text-emerald-700">1UP</span>
                    <span className="text-xl md:text-2xl font-bold animate-pulse" id="score-display">{score.toString().padStart(6, '0')}</span>
                </div>
                <div className="flex flex-col items-end">
                    <span className="text-xs text-red-700">HIGH SCORE</span>
                    <span className="text-xl md:text-2xl font-bold text-red-500">{highScore.toString().padStart(6, '0')}</span>
                </div>
            </div>

            {/* Main Game Area */}
            <div className="flex items-center justify-center h-full w-full">
                <GameEngine 
                    gameState={gameState} 
                    setGameState={setGameState} 
                    score={score} 
                    setScore={setScore}
                    setAiMessage={setAiMessage}
                />
            </div>

            {/* Menu Overlay */}
            {gameState === GameState.MENU && (
                <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="text-center space-y-8 animate-bounce-slight">
                        <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-600 drop-shadow-[4px_4px_0_rgba(0,0,0,1)] transform -rotate-2 border-4 border-white p-4">
                            GALAXY<br/>DEFENDER
                        </h1>
                        <p className="text-emerald-500 text-sm tracking-widest blinking-cursor">INSERT COIN TO START</p>
                        
                        <button 
                            onClick={() => setGameState(GameState.PLAYING)}
                            className="group relative px-8 py-3 bg-transparent border-4 border-emerald-500 text-emerald-500 font-bold text-xl hover:bg-emerald-500 hover:text-black transition-all active:scale-95"
                        >
                            <span className="flex items-center gap-2">
                                <Gamepad2 className="w-6 h-6" />
                                START GAME
                            </span>
                            {/* Button Shadow for retro depth */}
                            <div className="absolute top-2 left-2 w-full h-full bg-emerald-900/50 -z-10 group-hover:top-0 group-hover:left-0 transition-all" />
                        </button>
                        
                        <div className="text-zinc-500 text-xs mt-12">
                            CONTROLS: ARROWS + SPACE <br/>
                            TOUCH & DRAG ON MOBILE
                        </div>
                    </div>
                </div>
            )}

            {/* Game Over Overlay */}
            {gameState === GameState.GAME_OVER && (
                <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-red-900/20 backdrop-blur-md">
                    <div className="max-w-md w-full p-6 bg-black border-4 border-red-600 shadow-[8px_8px_0_rgba(50,0,0,1)] text-center space-y-6">
                        <h2 className="text-5xl font-black text-red-500 tracking-tighter shake-animation">GAME OVER</h2>
                        
                        <div className="border-t-2 border-b-2 border-red-900 py-4">
                            <div className="text-sm text-red-400 mb-1">FINAL SCORE</div>
                            <div className="text-3xl text-white font-bold">{score.toString().padStart(6, '0')}</div>
                        </div>

                        {aiMessage && (
                            <div className="bg-zinc-900 p-4 border border-zinc-700 rounded text-left">
                                <div className="flex items-center gap-2 text-xs text-blue-400 mb-2 uppercase">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping" />
                                    AI Operator Message
                                </div>
                                <p className="text-emerald-300 text-sm font-mono leading-relaxed type-writer">
                                    {aiMessage}
                                </p>
                            </div>
                        )}

                        <button 
                            onClick={() => setGameState(GameState.PLAYING)}
                            className="w-full py-3 bg-red-600 text-black font-bold hover:bg-red-500 transition-colors flex items-center justify-center gap-2"
                        >
                            <Play className="w-5 h-5" />
                            RETRY MISSION
                        </button>
                    </div>
                </div>
            )}
            
            {/* Scanline helper styles */}
            <style>{`
                @keyframes blink { 50% { opacity: 0; } }
                .blinking-cursor { animation: blink 1s step-end infinite; }
                
                @keyframes shake {
                    0% { transform: translate(1px, 1px) rotate(0deg); }
                    10% { transform: translate(-1px, -2px) rotate(-1deg); }
                    20% { transform: translate(-3px, 0px) rotate(1deg); }
                    30% { transform: translate(3px, 2px) rotate(0deg); }
                    40% { transform: translate(1px, -1px) rotate(1deg); }
                    50% { transform: translate(-1px, 2px) rotate(-1deg); }
                    60% { transform: translate(-3px, 1px) rotate(0deg); }
                    70% { transform: translate(3px, 1px) rotate(-1deg); }
                    80% { transform: translate(-1px, -1px) rotate(1deg); }
                    90% { transform: translate(1px, 2px) rotate(0deg); }
                    100% { transform: translate(1px, -2px) rotate(-1deg); }
                }
                .shake-animation { animation: shake 0.5s; }
            `}</style>
        </div>
    );
};

export default App;
