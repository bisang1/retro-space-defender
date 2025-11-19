export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export interface Position {
  x: number;
  y: number;
}

export interface Velocity {
  vx: number;
  vy: number;
}

export interface Entity extends Position, Velocity {
  id: string;
  width: number;
  height: number;
  color: string;
  type: 'player' | 'enemy' | 'bullet' | 'particle';
  markedForDeletion: boolean;
}

export interface Player extends Entity {
  hp: number;
  cooldown: number;
}

export interface Enemy extends Entity {
  hp: number;
  scoreValue: number;
}

export interface Particle extends Entity {
  life: number;
  maxLife: number;
}
