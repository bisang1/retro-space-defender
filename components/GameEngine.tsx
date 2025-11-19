import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameState, Player, Enemy, Entity, Particle } from '../types';
import { playShootSound, playExplosionSound } from '../utils/audio';
import { generateGameOverMessage } from '../services/geminiService';

interface GameEngineProps {
    gameState: GameState;
    setGameState: (state: GameState) => void;
    score: number;
    setScore: (score: number | ((prev: number) => number)) => void;
    setAiMessage: (msg: string) => void;
}

export const GameEngine: React.FC<GameEngineProps> = ({ 
    gameState, 
    setGameState, 
    setScore, 
    setAiMessage 
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const requestRef = useRef<number>();
    
    // Game State Refs (Mutable to avoid re-renders during loop)
    // We use a ref for score to decouple game logic from React render cycles
    // and ensure the Game Over handler has access to the immediate final score.
    const scoreRef = useRef(0);

    const playerRef = useRef<Player>({
        id: 'player',
        x: 0, y: 0, vx: 0, vy: 0,
        width: 30, height: 30,
        color: '#00ff00',
        type: 'player',
        hp: 3,
        cooldown: 0,
        markedForDeletion: false
    });
    const enemiesRef = useRef<Enemy[]>([]);
    const bulletsRef = useRef<Entity[]>([]);
    const particlesRef = useRef<Particle[]>([]);
    const keysRef = useRef<{ [key: string]: boolean }>({});
    const lastTimeRef = useRef<number>(0);
    const spawnTimerRef = useRef<number>(0);

    // Initialize Game
    const initGame = useCallback(() => {
        if (!canvasRef.current) return;
        const { width, height } = canvasRef.current;
        
        playerRef.current = {
            id: 'player',
            x: width / 2 - 15,
            y: height - 100,
            vx: 0, vy: 0,
            width: 30, height: 30,
            color: '#34d399', // Tailwind emerald-400
            type: 'player',
            hp: 1,
            cooldown: 0,
            markedForDeletion: false
        };
        enemiesRef.current = [];
        bulletsRef.current = [];
        particlesRef.current = [];
        spawnTimerRef.current = 0;
        
        // Reset score
        scoreRef.current = 0;
        setScore(0);
    }, [setScore]);

    // Game Over Handler
    const handleGameOver = useCallback(async () => {
        setGameState(GameState.GAME_OVER);
        playExplosionSound();
        
        // Use ref to get the guaranteed latest score
        const finalScore = scoreRef.current;
        
        setAiMessage("ANALYZING BATTLE DATA...");
        try {
            const message = await generateGameOverMessage(finalScore);
            setAiMessage(message);
        } catch (e) {
            setAiMessage("SYSTEM FAILURE.");
        }
    }, [setGameState, setAiMessage]);

    // Input Listeners
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            keysRef.current[e.code] = true;
            if (gameState === GameState.MENU && e.code === 'Space') {
                setGameState(GameState.PLAYING);
                initGame();
            }
            if (gameState === GameState.GAME_OVER && e.code === 'Space') {
                setGameState(GameState.PLAYING);
                initGame();
            }
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            keysRef.current[e.code] = false;
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [gameState, initGame, setGameState]);

    // Touch Controls for Mobile
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const handleTouchMove = (e: TouchEvent) => {
            e.preventDefault(); // Prevent scrolling
            const touch = e.touches[0];
            const rect = canvas.getBoundingClientRect();
            const touchX = touch.clientX - rect.left;
            
            // Simple follow logic
            playerRef.current.x = touchX - playerRef.current.width / 2;
        };

        const handleTouchStart = (e: TouchEvent) => {
             if (gameState === GameState.MENU || gameState === GameState.GAME_OVER) {
                setGameState(GameState.PLAYING);
                initGame();
            }
            keysRef.current['Space'] = true; // Auto fire on touch
        }

        const handleTouchEnd = () => {
            keysRef.current['Space'] = false;
        }

        canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        canvas.addEventListener('touchstart', handleTouchStart);
        canvas.addEventListener('touchend', handleTouchEnd);

        return () => {
            canvas.removeEventListener('touchmove', handleTouchMove);
            canvas.removeEventListener('touchstart', handleTouchStart);
            canvas.removeEventListener('touchend', handleTouchEnd);
        };
    }, [gameState, initGame, setGameState]);


    // Main Game Loop
    const update = useCallback((deltaTime: number) => {
        if (gameState !== GameState.PLAYING) return;
        
        const canvas = canvasRef.current;
        if (!canvas) return;

        const player = playerRef.current;
        
        // --- Player Movement ---
        const speed = 0.4 * deltaTime;
        if (keysRef.current['ArrowLeft']) player.x -= speed;
        if (keysRef.current['ArrowRight']) player.x += speed;
        
        // Clamp Player
        if (player.x < 0) player.x = 0;
        if (player.x > canvas.width - player.width) player.x = canvas.width - player.width;

        // --- Shooting ---
        if (player.cooldown > 0) player.cooldown -= deltaTime;
        if ((keysRef.current['Space'] || keysRef.current['KeyZ']) && player.cooldown <= 0) {
            bulletsRef.current.push({
                id: Math.random().toString(),
                x: player.x + player.width / 2 - 2,
                y: player.y,
                vx: 0,
                vy: -0.8,
                width: 4,
                height: 12,
                color: '#fbbf24', // Amber
                type: 'bullet',
                markedForDeletion: false
            });
            player.cooldown = 150; // ms
            playShootSound();
        }

        // --- Update Bullets ---
        bulletsRef.current.forEach(b => {
            b.y += b.vy * deltaTime;
            if (b.y < 0) b.markedForDeletion = true;
        });

        // --- Spawn Enemies ---
        spawnTimerRef.current += deltaTime;
        if (spawnTimerRef.current > 1000) { // Every 1s
            spawnTimerRef.current = 0;
            const size = 30;
            enemiesRef.current.push({
                id: Math.random().toString(),
                x: Math.random() * (canvas.width - size),
                y: -size,
                vx: 0,
                vy: 0.15 + (Math.random() * 0.1), // Random speed
                width: size,
                height: size,
                color: '#f87171', // Red
                type: 'enemy',
                hp: 2,
                scoreValue: 100,
                markedForDeletion: false
            });
        }

        // --- Update Enemies ---
        enemiesRef.current.forEach(enemy => {
            enemy.y += enemy.vy * deltaTime;
            
            // Collision with Player
            if (rectIntersect(player, enemy)) {
                handleGameOver();
            }

            // Out of bounds (Avoided successfully)
            if (enemy.y > canvas.height) {
                enemy.markedForDeletion = true;
                
                // Increase score by 1 for avoiding the enemy
                scoreRef.current += 1;
                setScore(scoreRef.current);
            }
        });

        // --- Collision Detection (Bullets vs Enemies) ---
        bulletsRef.current.forEach(bullet => {
            enemiesRef.current.forEach(enemy => {
                if (!bullet.markedForDeletion && !enemy.markedForDeletion && rectIntersect(bullet, enemy)) {
                    bullet.markedForDeletion = true;
                    enemy.hp -= 1;
                    if (enemy.hp <= 0) {
                        enemy.markedForDeletion = true;
                        playExplosionSound();
                        
                        // Update Score for kill (keeping it 100 or maybe just bonus?)
                        // User asked for score +1 on avoid. I'll keep kill score as a bonus 
                        // but the main request was about avoiding.
                        scoreRef.current += enemy.scoreValue;
                        setScore(scoreRef.current);
                        
                        createExplosion(enemy.x + enemy.width/2, enemy.y + enemy.height/2);
                    }
                }
            });
        });

        // --- Update Particles ---
        particlesRef.current.forEach(p => {
            p.x += p.vx * deltaTime;
            p.y += p.vy * deltaTime;
            p.life -= deltaTime;
            if (p.life <= 0) p.markedForDeletion = true;
        });

        // --- Cleanup ---
        bulletsRef.current = bulletsRef.current.filter(e => !e.markedForDeletion);
        enemiesRef.current = enemiesRef.current.filter(e => !e.markedForDeletion);
        particlesRef.current = particlesRef.current.filter(e => !e.markedForDeletion);

    }, [gameState, handleGameOver, setScore]);

    const createExplosion = (x: number, y: number) => {
        for (let i = 0; i < 10; i++) {
            particlesRef.current.push({
                id: Math.random().toString(),
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
                width: 4,
                height: 4,
                color: Math.random() > 0.5 ? '#f87171' : '#fbbf24',
                type: 'particle',
                life: 500,
                maxLife: 500,
                markedForDeletion: false
            });
        }
    };

    const rectIntersect = (r1: Entity, r2: Entity) => {
        return !(r2.x > r1.x + r1.width || 
                 r2.x + r2.width < r1.x || 
                 r2.y > r1.y + r1.height || 
                 r2.y + r2.height < r1.y);
    };

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Starfield (Simulated)
        ctx.fillStyle = '#ffffff';
        for(let i=0; i<20; i++) {
             // Simple random twinkling effect without state
             if(Math.random() > 0.95) {
                 ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
             }
        }

        // Draw Player (Retro Triangle)
        if (gameState !== GameState.GAME_OVER) {
            const p = playerRef.current;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(p.x + p.width/2, p.y);
            ctx.lineTo(p.x + p.width, p.y + p.height);
            ctx.lineTo(p.x, p.y + p.height);
            ctx.fill();
        }

        // Draw Bullets (Rects)
        bulletsRef.current.forEach(b => {
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, b.y, b.width, b.height);
        });

        // Draw Enemies (Invader Shapes)
        enemiesRef.current.forEach(e => {
            ctx.fillStyle = e.color;
            // Simple "Space Invader" blocky shape
            const w = e.width;
            const h = e.height;
            const x = e.x;
            const y = e.y;
            
            ctx.fillRect(x + w*0.2, y, w*0.6, h*0.2); // Top
            ctx.fillRect(x, y + h*0.2, w, h*0.5); // Middle
            ctx.fillRect(x + w*0.1, y + h*0.7, w*0.2, h*0.3); // Legs L
            ctx.fillRect(x + w*0.7, y + h*0.7, w*0.2, h*0.3); // Legs R
            
            // Eyes
            ctx.fillStyle = '#000';
            ctx.fillRect(x + w*0.3, y + h*0.4, w*0.1, h*0.1);
            ctx.fillRect(x + w*0.6, y + h*0.4, w*0.1, h*0.1);
        });

        // Draw Particles
        particlesRef.current.forEach(p => {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.life / p.maxLife;
            ctx.fillRect(p.x, p.y, p.width, p.height);
            ctx.globalAlpha = 1.0;
        });

    }, [gameState]);

    const loop = useCallback((time: number) => {
        if (!lastTimeRef.current) lastTimeRef.current = time;
        const deltaTime = time - lastTimeRef.current;
        lastTimeRef.current = time;

        update(deltaTime);
        draw();

        requestRef.current = requestAnimationFrame(loop);
    }, [update, draw]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // Responsive resize
        const resize = () => {
            canvas.width = window.innerWidth > 600 ? 600 : window.innerWidth;
            canvas.height = window.innerHeight > 800 ? 800 : window.innerHeight;
            if (gameState === GameState.MENU) initGame();
        };
        window.addEventListener('resize', resize);
        resize();

        requestRef.current = requestAnimationFrame(loop);
        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
            window.removeEventListener('resize', resize);
        };
    }, [loop, initGame, gameState]);

    return (
        <canvas 
            ref={canvasRef}
            className="block bg-black mx-auto border-4 border-zinc-800 shadow-2xl cursor-none touch-none"
            style={{ 
                maxWidth: '100%', 
                maxHeight: '100%',
                imageRendering: 'pixelated' 
            }}
        />
    );
};