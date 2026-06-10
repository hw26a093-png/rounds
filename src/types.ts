export type GameMode = 'local' | 'ai';
export type BulletTrajectory = 'orbital' | 'curving' | 'parabolic';

export interface Player {
  id: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  color: string;
  accentColor: string;
  hp: number;
  maxHp: number;
  isGrounded: boolean;
  canDoubleJump: boolean;
  isSliding: boolean;
  slideWallDir: 'left' | 'right' | null;
  score: number;
  facing: 'left' | 'right';
  aimAngle: number; // in radians
  shootCooldown: number;
  shape: 'circle' | 'square' | 'triangle' | 'slime';
  isDashCooldown: boolean;
  dashTime: number;
  isDashing: boolean;
  dashDir: { x: number; y: number };
}

export interface Bullet {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  ownerId: 1 | 2;
  life: number;
  maxLife: number;
  trail: { x: number; y: number }[];
  // For orbiting / curving physics
  initialVx: number;
  initialVy: number;
  angle?: number;
  curveFactor?: number; // centripetal force direction / size
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  isWall?: boolean; // if true, can be wall-jumped
  label?: string; // visual label optionally
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  alpha: number;
}

export interface GameMap {
  id: string;
  name: string;
  nameJa: string;
  description: string;
  descriptionJa: string;
  platforms: Platform[];
  gravitySource?: { x: number; y: number; strength: number } | null;
  spawnPoints: { player1: { x: number; y: number }; player2: { x: number; y: number } };
}
