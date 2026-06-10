import React, { useEffect, useRef, useState } from 'react';
import { Player, Bullet, Platform, Particle, GameMap } from '../types';
import { MAPS } from '../maps';
import { playSound } from '../utils/audio';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Bot, 
  User, 
  HelpCircle, 
  Volume2, 
  VolumeX,
  Settings2,
  Sparkles,
  Zap,
  Target,
  ChevronRight,
  Maximize,
  Minimize
} from 'lucide-react';

interface GameCanvasProps {
  initialGameMode: 'local' | 'ai';
  initialTrajectory: 'curving' | 'orbital' | 'parabolic';
  initialMapId: string;
}

export default function GameCanvas({
  initialGameMode,
  initialTrajectory,
  initialMapId,
}: GameCanvasProps) {
  // Game Setup States
  const [gameState, setGameState] = useState<'menu' | 'playing'>('menu');
  const [gameMode, setGameMode] = useState<'local' | 'ai'>(initialGameMode);
  const [trajectoryType, setTrajectoryType] = useState<'curving' | 'orbital' | 'parabolic'>('parabolic');
  const [currentMapId, setCurrentMapId] = useState<string>(initialMapId);
  const [aiDifficulty, setAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  
  // Custom Settings
  const [bulletSpeed, setBulletSpeed] = useState<number>(9);
  const [gravityValue, setGravityValue] = useState<number>(0.24);
  const [curveStrength, setCurveStrength] = useState<number>(0.38); // Bending circle speed
  const [maxHp, setMaxHp] = useState<number>(100);
  const [muteSound, setMuteSound] = useState<boolean>(false);
  const [showingHelp, setShowingHelp] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [hasWinner, setHasWinner] = useState<number | null>(null);

  // Round system & countdowns
  const [isCountdownActive, setIsCountdownActive] = useState<boolean>(false);
  const isCountdownActiveRef = useRef<boolean>(false);
  const setIsCountdownActiveVal = (val: boolean) => {
    setIsCountdownActive(val);
    isCountdownActiveRef.current = val;
  };

  const [countdownNum, setCountdownNum] = useState<string | number>('');
  const [roundWinnerId, setRoundWinnerId] = useState<number | null>(null);

  const [showRoundWinnerBanner, setShowRoundWinnerBanner] = useState<boolean>(false);
  const showRoundWinnerBannerRef = useRef<boolean>(false);
  const setShowRoundWinnerBannerVal = (val: boolean) => {
    setShowRoundWinnerBanner(val);
    showRoundWinnerBannerRef.current = val;
  };

  const countdownTimeoutsRef = useRef<any[]>([]);

  // States mirroring for visual React interfaces
  const [p1Hp, setP1Hp] = useState<number>(100);
  const [p2Hp, setP2Hp] = useState<number>(100);
  const [p1Score, setP1Score] = useState<number>(0);
  const [p2Score, setP2Score] = useState<number>(0);

  const [p1Shape, setP1Shape] = useState<'slime' | 'circle' | 'square'>('slime');
  const [p2Shape, setP2Shape] = useState<'slime' | 'circle' | 'square'>('circle');

  // React Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameContainerRef = useRef<HTMLDivElement | null>(null);
  const requestRef = useRef<number | null>(null);
  const gameMapRef = useRef<GameMap>(MAPS.find(m => m.id === initialMapId) || MAPS[0]);

  // Fullscreen & PointerLock states
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isPointerLocked, setIsPointerLocked] = useState<boolean>(false);

  // Player configurations
  const player1Ref = useRef<Player>({
    id: 1,
    x: 100,
    y: 350,
    vx: 0,
    vy: 0,
    width: 28,
    height: 28,
    color: '#06b6d4', // Cyan
    accentColor: '#22d3ee',
    hp: 100,
    maxHp: 100,
    isGrounded: false,
    canDoubleJump: true,
    isSliding: false,
    slideWallDir: null,
    score: 0,
    facing: 'right',
    aimAngle: 0,
    shootCooldown: 0,
    shape: 'slime',
    isDashCooldown: false,
    dashTime: 0,
    isDashing: false,
    dashDir: { x: 0, y: 0 }
  });

  const player2Ref = useRef<Player>({
    id: 2,
    x: 860,
    y: 350,
    vx: 0,
    vy: 0,
    width: 28,
    height: 28,
    color: '#f43f5e', // Rose
    accentColor: '#fb7185',
    hp: 100,
    maxHp: 100,
    isGrounded: false,
    canDoubleJump: true,
    isSliding: false,
    slideWallDir: null,
    score: 0,
    facing: 'left',
    aimAngle: Math.PI,
    shootCooldown: 0,
    shape: 'circle',
    isDashCooldown: false,
    dashTime: 0,
    isDashing: false,
    dashDir: { x: 0, y: 0 }
  });

  const bulletsRef = useRef<Bullet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const keysPressedRef = useRef<Record<string, boolean>>({});
  const lastKeysPressedRef = useRef<Record<string, boolean>>({});
  const floatingTextsRef = useRef<{ x: number; y: number; text: string; color: string; life: number; maxLife: number }[]>([]);

  // Mouse absolute reference state
  const mouseCoordsRef = useRef<{ x: number; y: number }>({ x: 480, y: 270 });

  // Handle stage Map adjustments
  useEffect(() => {
    const map = MAPS.find(m => m.id === currentMapId) || MAPS[0];
    gameMapRef.current = map;
    resetRound();
  }, [currentMapId]);

  useEffect(() => {
    player1Ref.current.shape = p1Shape;
  }, [p1Shape]);

  useEffect(() => {
    player2Ref.current.shape = p2Shape;
  }, [p2Shape]);

  // Adjust HP values dynamically
  useEffect(() => {
    player1Ref.current.hp = maxHp;
    player1Ref.current.maxHp = maxHp;
    player2Ref.current.hp = maxHp;
    player2Ref.current.maxHp = maxHp;
    setP1Hp(maxHp);
    setP2Hp(maxHp);
  }, [maxHp]);

  // Audio utility with mute trigger
  const playSoundEffect = (type: 'jump' | 'shoot' | 'hit' | 'explosion' | 'double_jump' | 'wall_slide' | 'wall_jump') => {
    if (!muteSound) {
      playSound(type);
    }
  };

  const addFloatingText = (x: number, y: number, text: string, color: string = '#ffffff') => {
    floatingTextsRef.current.push({
      x,
      y,
      text,
      color,
      life: 40,
      maxLife: 40,
    });
  };

  const triggerExplosion = (x: number, y: number, color: string, count: number = 10) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 4.5;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.5 + Math.random() * 3.5,
        color,
        life: 25 + Math.random() * 15,
        maxLife: 40,
        alpha: 1,
      });
    }
  };

  const triggerJumpDust = (x: number, y: number, color: string = '#94a3b8') => {
    for (let i = 0; i < 4; i++) {
      particlesRef.current.push({
        x,
        y: y + 2,
        vx: (Math.random() - 0.5) * 2.5,
        vy: -0.3 - Math.random() * 1.2,
        radius: 1.2 + Math.random() * 2,
        color,
        life: 12 + Math.random() * 8,
        maxLife: 20,
        alpha: 0.5,
      });
    }
  };

  const triggerWallSparks = (x: number, y: number, direction: 'left' | 'right', color: string) => {
    const dirFactor = direction === 'left' ? 1 : -1;
    particlesRef.current.push({
      x,
      y,
      vx: dirFactor * (0.4 + Math.random() * 1.8),
      vy: -0.4 + Math.random() * 0.8,
      radius: 1 + Math.random() * 1.5,
      color,
      life: 8 + Math.random() * 8,
      maxLife: 16,
      alpha: 0.75,
    });
  };

  const resetRound = () => {
    const map = gameMapRef.current;
    
    player1Ref.current.x = map.spawnPoints.player1.x;
    player1Ref.current.y = map.spawnPoints.player1.y;
    player1Ref.current.vx = 0;
    player1Ref.current.vy = 0;
    player1Ref.current.hp = player1Ref.current.maxHp;
    player1Ref.current.isGrounded = false;
    player1Ref.current.canDoubleJump = true;
    player1Ref.current.isSliding = false;
    player1Ref.current.facing = 'right';

    player2Ref.current.x = map.spawnPoints.player2.x;
    player2Ref.current.y = map.spawnPoints.player2.y;
    player2Ref.current.vx = 0;
    player2Ref.current.vy = 0;
    player2Ref.current.hp = player2Ref.current.maxHp;
    player2Ref.current.isGrounded = false;
    player2Ref.current.canDoubleJump = true;
    player2Ref.current.isSliding = false;
    player2Ref.current.facing = 'left';

    bulletsRef.current = [];
    particlesRef.current = [];
    floatingTextsRef.current = [];

    setP1Hp(player1Ref.current.maxHp);
    setP2Hp(player2Ref.current.maxHp);
    setHasWinner(null);
  };

  const clearCountdownTimeouts = () => {
    countdownTimeoutsRef.current.forEach((t) => clearTimeout(t));
    countdownTimeoutsRef.current = [];
  };

  const startRoundCountdown = () => {
    clearCountdownTimeouts();
    setIsCountdownActiveVal(true);
    setCountdownNum('3');
    playSoundEffect('jump');

    const t1 = setTimeout(() => {
      setCountdownNum('2');
      playSoundEffect('jump');
    }, 700);

    const t2 = setTimeout(() => {
      setCountdownNum('1');
      playSoundEffect('jump');
    }, 1400);

    const t3 = setTimeout(() => {
      setCountdownNum('GO!');
      playSoundEffect('double_jump');
      setIsCountdownActiveVal(false);
    }, 2100);

    const t4 = setTimeout(() => {
      setCountdownNum('');
    }, 2700);

    countdownTimeoutsRef.current = [t1, t2, t3, t4];
  };

  const resetRoundWithCountdown = () => {
    clearCountdownTimeouts();
    setRoundWinnerId(null);
    setShowRoundWinnerBannerVal(false);
    resetRound();
    startRoundCountdown();
  };

  const fullReset = () => {
    clearCountdownTimeouts();
    player1Ref.current.score = 0;
    player2Ref.current.score = 0;
    setP1Score(0);
    setP2Score(0);
    setHasWinner(null);
    setRoundWinnerId(null);
    setShowRoundWinnerBannerVal(false);
    resetRound();
    startRoundCountdown();
  };

  useEffect(() => {
    return () => {
      clearCountdownTimeouts();
    };
  }, []);

  // Listen for Fullscreen and Pointer Lock changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = !!document.fullscreenElement && document.fullscreenElement === gameContainerRef.current;
      setIsFullscreen(active);
    };

    const handlePointerLockChange = () => {
      const active = document.pointerLockElement === canvasRef.current;
      setIsPointerLocked(active);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('pointerlockchange', handlePointerLockChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
    };
  }, []);

  // Synchronize Pointer Lock dynamically based on game combat conditions
  useEffect(() => {
    const isPlaying = gameState === 'playing' && !isPaused && !hasWinner;
    if (document.fullscreenElement) {
      if (isPlaying) {
        if (document.pointerLockElement !== canvasRef.current) {
          const timer = setTimeout(() => {
            canvasRef.current?.requestPointerLock();
          }, 200);
          return () => clearTimeout(timer);
        }
      } else {
        if (document.pointerLockElement === canvasRef.current) {
          document.exitPointerLock();
        }
      }
    }
  }, [gameState, isPaused, hasWinner, isFullscreen]);

  const toggleFullscreen = async () => {
    const container = gameContainerRef.current;
    if (!container) return;

    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
        // Only request pointer lock on enter if the match is active
        const isPlaying = gameState === 'playing' && !isPaused && !hasWinner;
        if (isPlaying) {
          setTimeout(() => {
            canvasRef.current?.requestPointerLock();
          }, 250);
        }
      } else {
        document.exitFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen / Pointer Lock error:', err);
    }
  };

  // Keyboard registers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Spacebar'];
      if (activeKeys.includes(e.key) || e.code === 'Space') {
        e.preventDefault();
      }
      keysPressedRef.current[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Shoot trigger function for P1 (mousetrap & fallback)
  const shootP1 = () => {
    const p1 = player1Ref.current;
    if (p1.shootCooldown <= 0 && p1.hp > 0 && !isPaused && !hasWinner && !isCountdownActiveRef.current && !showRoundWinnerBannerRef.current) {
      p1.shootCooldown = 24; // slightly reduced cooldown for click actions to feel punchy

      const bulletX = p1.x + p1.width / 2 + Math.cos(p1.aimAngle) * 20;
      const bulletY = p1.y + p1.height / 2 + Math.sin(p1.aimAngle) * 10;
      
      bulletsRef.current.push({
        id: `bullet_1_${Date.now()}`,
        x: bulletX,
        y: bulletY,
        vx: Math.cos(p1.aimAngle) * bulletSpeed,
        vy: Math.sin(p1.aimAngle) * bulletSpeed,
        radius: 6.2,
        color: p1.accentColor,
        ownerId: 1,
        life: 0,
        maxLife: 600,
        trail: [],
        initialVx: Math.cos(p1.aimAngle) * bulletSpeed,
        initialVy: Math.sin(p1.aimAngle) * bulletSpeed,
        curveFactor: p1.facing === 'left' ? -1 : 1
      });
      
      playSoundEffect('shoot');
      
      // Knockback/recoil momentum
      p1.vx -= Math.cos(p1.aimAngle) * 1.4;
      p1.vy -= Math.sin(p1.aimAngle) * 0.9;
    }
  };

  // Canvas-wide mouse trackers
  const onCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    
    // Scale matching because canvas coordinates are 960x540 but visual CSS scales to container
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let mouseX = mouseCoordsRef.current.x;
    let mouseY = mouseCoordsRef.current.y;
    
    if (document.pointerLockElement === canvas) {
      // ポインターロック時は相対移動
      mouseX = Math.max(0, Math.min(canvas.width, mouseX + e.movementX * scaleX));
      mouseY = Math.max(0, Math.min(canvas.height, mouseY + e.movementY * scaleY));
    } else {
      mouseX = (e.clientX - rect.left) * scaleX;
      mouseY = (e.clientY - rect.top) * scaleY;
    }
    
    mouseCoordsRef.current = { x: mouseX, y: mouseY };

    // Update Player 1 aim line automatically
    const p1 = player1Ref.current;
    if (p1.hp > 0) {
      const p1CenterX = p1.x + p1.width / 2;
      const p1CenterY = p1.y + p1.height / 2;
      const dx = mouseX - p1CenterX;
      const dy = mouseY - p1CenterY;
      p1.aimAngle = Math.atan2(dy, dx);
      p1.facing = dx >= 0 ? 'right' : 'left';
    }
  };

  const onCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // フルスクリーン中でゲームプレイがアクティブかつポインターロックが解除されていれば再要求する
    const isPlaying = gameState === 'playing' && !isPaused && !hasWinner;
    if (document.fullscreenElement && isPlaying && document.pointerLockElement !== canvasRef.current) {
      canvasRef.current?.requestPointerLock();
    }
    
    if (e.button === 0) { // Left click
      shootP1();
    }
  };

  // Main Physics Engine Game Loop
  useEffect(() => {
    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = Math.min((time - lastTime) / 16.666, 3);
      lastTime = time;

      if (!isPaused && !hasWinner && gameState === 'playing') {
        updatePhysics(dt);
      }
      
      drawScene();
      
      requestRef.current = requestAnimationFrame(loop);
    };

    requestRef.current = requestAnimationFrame(loop);

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPaused, hasWinner, currentMapId, trajectoryType, aiDifficulty, curveStrength, gravityValue, bulletSpeed, p1Shape, p2Shape, muteSound, gameState]);

  const checkCollision = (rect1: { x: number; y: number; width: number; height: number }, rect2: Platform) => {
    return (
      rect1.x < rect2.x + rect2.width &&
      rect1.x + rect1.width > rect2.x &&
      rect1.y < rect2.y + rect2.height &&
      rect1.y + rect1.height > rect2.y
    );
  };

  const checkLineIntersection = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number) => {
    const det = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
    if (det === 0) return false;
    const lambda = ((y4 - y3) * (x4 - x1) + (x3 - x4) * (y4 - y1)) / det;
    const gamma = ((y1 - y2) * (x4 - x1) + (x1 - x2) * (y4 - y1)) / det;
    return (0 < lambda && lambda < 1) && (0 < gamma && gamma < 1);
  };

  const checkLineRectIntersection = (x1: number, y1: number, x2: number, y2: number, rect: Platform) => {
    // Check if either endpoint lies inside the rect
    if (
      (x1 >= rect.x && x1 <= rect.x + rect.width && y1 >= rect.y && y1 <= rect.y + rect.height) ||
      (x2 >= rect.x && x2 <= rect.x + rect.width && y2 >= rect.y && y2 <= rect.y + rect.height)
    ) {
      return true;
    }
    // Check intersection with all 4 bounding segments of the platform
    const top = checkLineIntersection(x1, y1, x2, y2, rect.x, rect.y, rect.x + rect.width, rect.y);
    const bottom = checkLineIntersection(x1, y1, x2, y2, rect.x, rect.y + rect.height, rect.x + rect.width, rect.y + rect.height);
    const left = checkLineIntersection(x1, y1, x2, y2, rect.x, rect.y, rect.x, rect.y + rect.height);
    const right = checkLineIntersection(x1, y1, x2, y2, rect.x + rect.width, rect.y, rect.x + rect.width, rect.y + rect.height);
    return top || bottom || left || right;
  };

  // Predicative orbital gravity or curving step points
  const computeTrajectoryPoints = (player: Player) => {
    const points: { x: number; y: number }[] = [];
    const map = gameMapRef.current;
    
    let testX = player.x + player.width / 2 + Math.cos(player.aimAngle) * 20;
    let testY = player.y + player.height / 2 + Math.sin(player.aimAngle) * 10;
    
    let testVx = Math.cos(player.aimAngle) * bulletSpeed;
    let testVy = Math.sin(player.aimAngle) * bulletSpeed;
    
    const steps = 150;
    const interval = 2;

    for (let i = 0; i < steps; i++) {
      for (let s = 0; s < interval; s++) {
        if (trajectoryType === 'orbital' && map.gravitySource) {
          const dx = map.gravitySource.x - testX;
          const dy = map.gravitySource.y - testY;
          const distSq = dx * dx + dy * dy;
          const dist = Math.sqrt(distSq);
          if (dist > 15) {
            const force = (map.gravitySource.strength * 4) / distSq;
            testVx += (dx / dist) * force;
            testVy += (dy / dist) * force;
          }
        } else if (trajectoryType === 'curving') {
          const currentSpeed = Math.sqrt(testVx * testVx + testVy * testVy);
          if (currentSpeed > 0) {
            const orientation = player.facing === 'left' ? -1 : 1; 
            const perpX = -testVy / currentSpeed;
            const perpY = testVx / currentSpeed;
            
            testVx += perpX * curveStrength * orientation;
            testVy += perpY * curveStrength * orientation;
          }
        }
        
        testVy += gravityValue;
        testX += testVx;
        testY += testVy;
      }
      
      points.push({ x: testX, y: testY });

      if (testX < -400 || testX > 1360 || testY < -400 || testY > 940) {
        break;
      }
    }
    
    return points;
  };

  const updatePhysics = (dt: number) => {
    const p1 = player1Ref.current;
    const p2 = player2Ref.current;
    const map = gameMapRef.current;

    // Tick Cooldowns
    if (p1.shootCooldown > 0) p1.shootCooldown -= dt;
    if (p2.shootCooldown > 0) p2.shootCooldown -= dt;

    const isKeyPressed = (code: string) => !!keysPressedRef.current[code];
    const isKeyTapped = (code: string) => !!keysPressedRef.current[code] && !lastKeysPressedRef.current[code];

    if (isCountdownActiveRef.current || showRoundWinnerBannerRef.current) {
      p1.vx = 0;
      p1.vy = 0;
      p2.vx = 0;
      p2.vy = 0;
      if (map && map.spawnPoints) {
        p1.x = map.spawnPoints.player1.x;
        p1.y = map.spawnPoints.player1.y;
        p2.x = map.spawnPoints.player2.x;
        p2.y = map.spawnPoints.player2.y;
      }
      p1.isGrounded = true;
      p2.isGrounded = true;
      p1.hp = p1.maxHp;
      p2.hp = p2.maxHp;
      setP1Hp(p1.maxHp);
      setP2Hp(p2.maxHp);
    } else {
      // ==========================================
      // PLAYER 1 PHYSICS (HINTS: WASD + SPACE)
      // ==========================================
    const acceleration = 0.52 * dt;
    const frictionFactor = Math.pow(0.81, dt);
    const gravityForce = gravityValue * dt;
    const capHorizontalSpeed = 5.3;

    let p1Moved = false;
    // Walk left - ArrowLeft / KeyA
    if (isKeyPressed('KeyA') || isKeyPressed('ArrowLeft')) {
      p1.vx -= acceleration;
      p1Moved = true;
    }
    // Walk right - ArrowRight / KeyD
    if (isKeyPressed('KeyD') || isKeyPressed('ArrowRight')) {
      p1.vx += acceleration;
      p1Moved = true;
    }

    if (!p1Moved) {
      p1.vx *= frictionFactor;
    } else {
      p1.vx = Math.max(-capHorizontalSpeed, Math.min(capHorizontalSpeed, p1.vx));
    }

    // Gravity
    p1.vy += gravityForce;

    // Movement collision paths
    let nextP1X = p1.x + p1.vx * dt;
    let nextP1Y = p1.y + p1.vy * dt;

    p1.isGrounded = false;
    let p1WallLeft = false;
    let p1WallRight = false;

    // Axis AABB collision checks
    const p1XTestBox = { x: nextP1X, y: p1.y, width: p1.width, height: p1.height };
    for (const plat of map.platforms) {
      if (checkCollision(p1XTestBox, plat)) {
        if (p1.vx > 0) {
          nextP1X = plat.x - p1.width;
          if (plat.isWall) p1WallRight = true;
        } else if (p1.vx < 0) {
          nextP1X = plat.x + plat.width;
          if (plat.isWall) p1WallLeft = true;
        }
        p1.vx = 0;
      }
    }

    const p1YTestBox = { x: nextP1X, y: nextP1Y, width: p1.width, height: p1.height };
    for (const plat of map.platforms) {
      if (checkCollision(p1YTestBox, plat)) {
        if (p1.vy > 0) {
          nextP1Y = plat.y - p1.height;
          p1.vy = 0;
          p1.isGrounded = true;
          p1.canDoubleJump = true;
        } else if (p1.vy < 0) {
          nextP1Y = plat.y + plat.height;
          p1.vy = 0;
        }
      }
    }

    p1.x = Math.max(0, Math.min(960 - p1.width, nextP1X));
    p1.y = Math.max(0, Math.min(540 - p1.height, nextP1Y));

    // Spike / pit bottom check
    if (p1.y >= 540 - p1.height - 2) {
      p1.hp = 0;
      playSoundEffect('explosion');
      triggerExplosion(p1.x + p1.width/2, p1.y + p1.height/2, p1.color, 16);
      handleDefeat(1);
    }

    // Wall Sliding trigger (automatically slides if close to a wall, no directional key required)
    p1.isSliding = false;
    p1.slideWallDir = null;
    if (!p1.isGrounded && (p1WallLeft || p1WallRight) && p1.vy > 0) {
      p1.isSliding = true;
      p1.slideWallDir = p1WallLeft ? 'left' : 'right';
      p1.vy = Math.min(2.1, p1.vy);

      if (Math.random() < 0.32) {
        const edgeX = p1WallLeft ? p1.x : p1.x + p1.width;
        const sparkY = p1.y + p1.height / 2 + (Math.random() - 0.5) * p1.height;
        triggerWallSparks(edgeX, sparkY, p1WallLeft ? 'left' : 'right', p1.accentColor);
        playSoundEffect('wall_slide');
      }
    }

    // JUMPS (Ground, double, wall kick trigger bound to SPACE)
    if (isKeyTapped('Space')) {
      if (p1.isGrounded) {
        p1.vy = -8.5;
        p1.isGrounded = false;
        playSoundEffect('jump');
        triggerJumpDust(p1.x + p1.width / 2, p1.y + p1.height, '#cbd5e1');
      } else if (p1WallLeft || p1WallRight) {
        // ユーザー要望：キー入力無状態でも、壁密着時であればジャンプキーで壁キックが可能
        const wallDir = p1WallLeft ? 'left' : 'right';
        p1.vy = -8.1;
        p1.vx = wallDir === 'left' ? 6.5 : -6.5;
        p1.facing = wallDir === 'left' ? 'right' : 'left';
        p1.canDoubleJump = true; // resets air double jump!
        playSoundEffect('wall_jump');
        
        const edgeX = wallDir === 'left' ? p1.x : p1.x + p1.width;
        triggerExplosion(edgeX, p1.y + p1.height/2, '#cbd5e1', 5);
        addFloatingText(p1.x, p1.y - 12, 'WALL KICK!', '#22d3ee');
      } else if (p1.canDoubleJump) {
        p1.vy = -7.6;
        p1.canDoubleJump = false;
        playSoundEffect('double_jump');
        triggerJumpDust(p1.x + p1.width / 2, p1.y + p1.height, p1.accentColor);
        addFloatingText(p1.x, p1.y - 12, 'DOUBLE JUMP!', p1.accentColor);
      }
    }

    // ==========================================
    // PLAYER 2 (OPPONENT / AI) MOVEMENT
    // ==========================================
    if (gameMode === 'local') {
      // 2-Player Local Keyboard mode
      let p2Moved = false;
      // Walk keys: Left/Right can still be controlled optionally by key mappings
      if (isKeyPressed('KeyJ')) {
        p2.vx -= acceleration;
        p2Moved = true;
      }
      if (isKeyPressed('KeyL')) {
        p2.vx += acceleration;
        p2Moved = true;
      }

      if (!p2Moved) {
        p2.vx *= frictionFactor;
      } else {
        p2.vx = Math.max(-capHorizontalSpeed, Math.min(capHorizontalSpeed, p2.vx));
      }

      p2.vy += gravityForce;

      let nextP2X = p2.x + p2.vx * dt;
      let nextP2Y = p2.y + p2.vy * dt;

      p2.isGrounded = false;
      let p2WallLeft = false;
      let p2WallRight = false;

      // Collisions
      const p2XTestBox = { x: nextP2X, y: p2.y, width: p2.width, height: p2.height };
      for (const plat of map.platforms) {
        if (checkCollision(p2XTestBox, plat)) {
          if (p2.vx > 0) {
            nextP2X = plat.x - p2.width;
            if (plat.isWall) p2WallRight = true;
          } else if (p2.vx < 0) {
            nextP2X = plat.x + plat.width;
            if (plat.isWall) p2WallLeft = true;
          }
          p2.vx = 0;
        }
      }

      const p2YTestBox = { x: nextP2X, y: nextP2Y, width: p2.width, height: p2.height };
      for (const plat of map.platforms) {
        if (checkCollision(p2YTestBox, plat)) {
          if (p2.vy > 0) {
            nextP2Y = plat.y - p2.height;
            p2.vy = 0;
            p2.isGrounded = true;
            p2.canDoubleJump = true;
          } else if (p2.vy < 0) {
            nextP2Y = plat.y + plat.height;
            p2.vy = 0;
          }
        }
      }

      p2.x = Math.max(0, Math.min(960 - p2.width, nextP2X));
      p2.y = Math.max(0, Math.min(540 - p2.height, nextP2Y));

      if (p2.y >= 540 - p2.height - 2) {
        p2.hp = 0;
        playSoundEffect('explosion');
        triggerExplosion(p2.x + p2.width/2, p2.y + p2.height/2, p2.color, 16);
        handleDefeat(2);
      }

      // Slide wall (automatically slides if close to a wall, no directional key required)
      p2.isSliding = false;
      p2.slideWallDir = null;
      if (!p2.isGrounded && (p2WallLeft || p2WallRight) && p2.vy > 0) {
        p2.isSliding = true;
        p2.slideWallDir = p2WallLeft ? 'left' : 'right';
        p2.vy = Math.min(2.1, p2.vy);
        if (Math.random() < 0.25) {
          const edgeX = p2WallLeft ? p2.x : p2.x + p2.width;
          triggerWallSparks(edgeX, p2.y + p2.height/2, p2WallLeft ? 'left' : 'right', p2.accentColor);
        }
      }

      // Jump input ArrowUp or KeyI
      if (isKeyTapped('ArrowUp') || isKeyTapped('KeyI')) {
        if (p2.isGrounded) {
          p2.vy = -8.5;
          p2.isGrounded = false;
          playSoundEffect('jump');
        } else if (p2WallLeft || p2WallRight) {
          const wallDir = p2WallLeft ? 'left' : 'right';
          p2.vy = -8.1;
          p2.vx = wallDir === 'left' ? 6.5 : -6.5;
          p2.facing = wallDir === 'left' ? 'right' : 'left';
          p2.canDoubleJump = true;
          playSoundEffect('wall_jump');
          addFloatingText(p2.x, p2.y - 12, 'WALL KICK!', p2.accentColor);
        } else if (p2.canDoubleJump) {
          p2.vy = -7.6;
          p2.canDoubleJump = false;
          playSoundEffect('double_jump');
        }
      }

      // Rotate aims for local P2: O and P keys
      if (isKeyPressed('KeyO')) {
        p2.aimAngle -= 0.05 * dt;
      }
      if (isKeyPressed('KeyP')) {
        p2.aimAngle += 0.05 * dt;
      }

      // Auto fire when space/K pressed for P2 local
      if (isKeyTapped('Period') || isKeyTapped('KeyK')) {
        if (p2.shootCooldown <= 0 && p2.hp > 0) {
          p2.shootCooldown = 28;
          const bulletX = p2.x + p2.width / 2 + Math.cos(p2.aimAngle) * 20;
          const bulletY = p2.y + p2.height / 2 + Math.sin(p2.aimAngle) * 10;
          bulletsRef.current.push({
            id: `b_2_${Date.now()}`,
            x: bulletX,
            y: bulletY,
            vx: Math.cos(p2.aimAngle) * bulletSpeed,
            vy: Math.sin(p2.aimAngle) * bulletSpeed,
            radius: 6.2,
            color: p2.accentColor,
            ownerId: 2,
            life: 0,
            maxLife: 600,
            trail: [],
            initialVx: Math.cos(p2.aimAngle) * bulletSpeed,
            initialVy: Math.sin(p2.aimAngle) * bulletSpeed,
            curveFactor: p2.facing === 'left' ? -1 : 1
          });
          playSoundEffect('shoot');
          p2.vx -= Math.cos(p2.aimAngle) * 1.4;
          p2.vy -= Math.sin(p2.aimAngle) * 0.9;
        }
      }

    } else {
      // AI DECISION TREE & INTELLIGENCE
      p2.vy += gravityForce;

      const aiTargetX = p1.x + p1.width / 2;
      const aiTargetY = p1.y + p1.height / 2;
      const aiSelfX = p2.x + p2.width / 2;
      const aiSelfY = p2.y + p2.height / 2;

      const dx = aiTargetX - aiSelfX;
      const dy = aiTargetY - aiSelfY;
      const dist = Math.hypot(dx, dy);

      p2.facing = dx > 0 ? 'right' : 'left';

      // 1. Precise check: Is 1P significantly above us?
      const isTargetAbove = p1.y < p2.y - 45;

      // 1b. Wall-climbing intelligence: Is target so high that double jump is insufficient to reach them?
      const needsWallToClimb = p1.y < p2.y - 120;
      let nearestWall: Platform | null = null;
      let minDistToWall = Infinity;
      let wallDirection: 'left' | 'right' | null = null;

      for (const plat of map.platforms) {
        if (plat.isWall) {
          const distToLeftWall = p2.x - (plat.x + plat.width);
          const distToRightWall = plat.x - (p2.x + p2.width);
          
          if (distToLeftWall >= -5 && distToLeftWall < minDistToWall) {
            minDistToWall = Math.max(0, distToLeftWall);
            nearestWall = plat;
            wallDirection = 'left';
          }
          if (distToRightWall >= -5 && distToRightWall < minDistToWall) {
            minDistToWall = Math.max(0, distToRightWall);
            nearestWall = plat;
            wallDirection = 'right';
          }
        }
      }
      const shouldSeekWall = needsWallToClimb && nearestWall !== null && minDistToWall < 320;

      // 2. Line of sight obstruction check
      let isLineBlocked = false;
      for (const plat of map.platforms) {
        if (plat.id === 'ground') continue;
        // Skip platform that P1 is directly standing on to prevent false blocking status
        const isPlatUnderP1 = p1.y + p1.height >= plat.y - 2 && p1.y + p1.height <= plat.y + 10 && p1.x + p1.width > plat.x && p1.x < plat.x + plat.width;
        if (isPlatUnderP1) continue;

        if (checkLineRectIntersection(aiSelfX, aiSelfY, aiTargetX, aiTargetY, plat)) {
          isLineBlocked = true;
          break;
        }
      }

      // 3. Overhead obstacle detection (Is there a ceiling directly above us?)
      let isPlatformAbove = false;
      let blockingPlatXStart = 0;
      let blockingPlatXEnd = 960;
      for (const plat of map.platforms) {
        if (plat.id !== 'ground' && plat.y < p2.y && p2.x + p2.width > plat.x && p2.x < plat.x + plat.width) {
          isPlatformAbove = true;
          blockingPlatXStart = plat.x;
          blockingPlatXEnd = plat.x + plat.width;
          break;
        }
      }

      // 4. Underfoot platform detection (Is CPU standing on a platform that is above the player?)
      let isPlatformUnderfoot = false;
      let underfootPlatXStart = 0;
      let underfootPlatXEnd = 960;
      const isTargetBelow = p1.y > p2.y + 45;

      if (p2.isGrounded && isTargetBelow) {
        for (const plat of map.platforms) {
          if (plat.id !== 'ground' && plat.id !== 'floor' && plat.id !== 'pit_floor') {
            const isStanding = Math.abs((p2.y + p2.height) - plat.y) < 6;
            const isWithinX = p2.x + p2.width > plat.x && p2.x < plat.x + plat.width;
            if (isStanding && isWithinX) {
              isPlatformUnderfoot = true;
              underfootPlatXStart = plat.x;
              underfootPlatXEnd = plat.x + plat.width;
              break;
            }
          }
        }
      }

      // Horizontal pace speed & traversal route selection
      let diffModifier = aiDifficulty === 'hard' ? 1.1 : aiDifficulty === 'medium' ? 0.8 : 0.45;
      if (shouldSeekWall && wallDirection) {
        // Move towards the wall in order to grab onto it and start sliding/climbing
        if (wallDirection === 'left') {
          p2.vx -= acceleration * 1.8;
        } else {
          p2.vx += acceleration * 1.8;
        }
      } else if (isPlatformAbove && (isTargetAbove || isLineBlocked)) {
        // Run outwards to escape from under the blocking ceiling
        const distToLeft = Math.abs(p2.x - blockingPlatXStart);
        const distToRight = Math.abs((p2.x + p2.width) - blockingPlatXEnd);
        if (distToLeft < distToRight) {
          p2.vx -= acceleration * 1.6;
        } else {
          p2.vx += acceleration * 1.6;
        }
      } else if (isPlatformUnderfoot) {
        // CPU stands on a platform and P1 is below! Run to one of the edges to fall off.
        const distToLeftEdge = p2.x - underfootPlatXStart;
        const distToRightEdge = underfootPlatXEnd - (p2.x + p2.width);

        let goLeft = false;
        if (p1.x < underfootPlatXStart) {
          goLeft = true;
        } else if (p1.x > underfootPlatXEnd) {
          goLeft = false;
        } else {
          // Target is directly below the platform. Move to closer edge!
          goLeft = distToLeftEdge < distToRightEdge;
        }

        // Avoid running into solid spire side walls if matched
        if (underfootPlatXStart <= 125 && map.id === 'twin_spires') {
          goLeft = false;
        } else if (underfootPlatXEnd >= 835 && map.id === 'twin_spires') {
          goLeft = true;
        }

        if (goLeft) {
          p2.vx -= acceleration * 1.8;
        } else {
          p2.vx += acceleration * 1.8;
        }
      } else {
        // Normal horizontal chase/avoid status
        if (Math.abs(dx) > (isTargetAbove ? 40 : 130)) {
          if (dx > 0) p2.vx += acceleration * diffModifier;
          else p2.vx -= acceleration * diffModifier;
        } else {
          p2.vx *= frictionFactor;
        }
      }
      p2.vx = Math.max(-capHorizontalSpeed * 0.9, Math.min(capHorizontalSpeed * 0.9, p2.vx));

      let nextP2X = p2.x + p2.vx * dt;
      let nextP2Y = p2.y + p2.vy * dt;

      p2.isGrounded = false;
      let p2WallLeft = false;
      let p2WallRight = false;

      // Platform check
      const p2XTest = { x: nextP2X, y: p2.y, width: p2.width, height: p2.height };
      for (const plat of map.platforms) {
        if (checkCollision(p2XTest, plat)) {
          if (p2.vx > 0) {
            nextP2X = plat.x - p2.width;
            if (plat.isWall) p2WallRight = true;
          } else if (p2.vx < 0) {
            nextP2X = plat.x + plat.width;
            if (plat.isWall) p2WallLeft = true;
          }
          p2.vx = 0;
        }
      }

      const p2YTest = { x: nextP2X, y: nextP2Y, width: p2.width, height: p2.height };
      for (const plat of map.platforms) {
        if (checkCollision(p2YTest, plat)) {
          if (p2.vy > 0) {
            nextP2Y = plat.y - p2.height;
            p2.vy = 0;
            p2.isGrounded = true;
            p2.canDoubleJump = true;
          } else if (p2.vy < 0) {
            nextP2Y = plat.y + plat.height;
            p2.vy = 0;
          }
        }
      }

      p2.x = Math.max(0, Math.min(960 - p2.width, nextP2X));
      p2.y = Math.max(0, Math.min(540 - p2.height, nextP2Y));

      if (p2.y >= 540 - p2.height - 2) {
        p2.hp = 0;
        playSoundEffect('explosion');
        triggerExplosion(p2.x + p2.width/2, p2.y + p2.height/2, p2.color, 16);
        handleDefeat(2);
      }

      // Wall slide
      p2.isSliding = false;
      p2.slideWallDir = null;
      if (!p2.isGrounded && (p2WallLeft || p2WallRight) && p2.vy > 0) {
        p2.isSliding = true;
        p2.slideWallDir = p2WallLeft ? 'left' : 'right';
        p2.vy = Math.min(2.1, p2.vy);
      }

      // Active AI jumping actions
      const frameRandom = Math.random();
      
      let jumpChance = 0.015;
      let doubleJumpChance = 0.02;
      let wallJumpChance = 0.08;
      
      if (isTargetAbove || isLineBlocked) {
        jumpChance = 0.12;          // Aggressively jump when trying to scale
        doubleJumpChance = 0.15;    // Double jump to reach platforms
        wallJumpChance = 0.45;      // Instantly wall kick when possible
      }

      const isWallScalingActive = shouldSeekWall && wallDirection;

      if (p2.isSliding && p2.slideWallDir) {
        const actualWallJumpChance = isWallScalingActive ? 0.95 : wallJumpChance;
        if (frameRandom < actualWallJumpChance) {
          p2.vy = -8.1;
          p2.vx = p2.slideWallDir === 'left' ? 6.5 : -6.5;
          p2.facing = p2.slideWallDir === 'left' ? 'right' : 'left';
          p2.canDoubleJump = true;
          playSoundEffect('wall_jump');
          addFloatingText(p2.x, p2.y - 12, 'AI WALL KICK!', p2.accentColor);
        }
      } else if (!p2.isGrounded && p2.canDoubleJump && isWallScalingActive && p2.vy > -3.5) {
        // SMART SCALING: Double-jump back towards the wall we are scaling to climb up!
        p2.vy = -7.6;
        p2.vx = wallDirection === 'left' ? -5.2 : 5.2;
        p2.facing = wallDirection === 'left' ? 'left' : 'right';
        p2.canDoubleJump = false;
        playSoundEffect('double_jump');
        addFloatingText(p2.x, p2.y - 12, 'AIR SCALE ALIGN!', p2.accentColor);
      } else if (!p2.isGrounded && p2.canDoubleJump && frameRandom < doubleJumpChance && p2.vy > -1.5) {
        p2.vy = -7.6;
        p2.canDoubleJump = false;
        playSoundEffect('double_jump');
      } else if (p2.isGrounded) {
        const actualJumpChance = isWallScalingActive ? 0.85 : jumpChance;
        if ((p2WallLeft || p2WallRight || Math.abs(dx) > 80 || isTargetAbove || isLineBlocked || isWallScalingActive) && frameRandom < actualJumpChance) {
          p2.vy = -8.5;
          p2.isGrounded = false;
          playSoundEffect('jump');
        }
      }

      // Predictive aiming & curved trajectory adjustment
      let targetAngle = Math.atan2(dy, dx);
      if (trajectoryType === 'curving') {
        const offset = p2.facing === 'left' ? 0.32 : -0.32;
        targetAngle += offset * curveStrength;
      } else if (trajectoryType === 'orbital' && map.gravitySource) {
        targetAngle -= 0.18;
      } else {
        const distRatio = Math.min(300, dist) / 300;
        targetAngle -= 0.12 * distRatio;
      }

      // Smooth aim angle transition
      const rotationResponsiveness = aiDifficulty === 'hard' ? 0.16 : aiDifficulty === 'medium' ? 0.09 : 0.045;
      let angleGap = targetAngle - p2.aimAngle;
      angleGap = Math.atan2(Math.sin(angleGap), Math.cos(angleGap));
      p2.aimAngle += angleGap * rotationResponsiveness * dt;

      // Bullet firing (Only shoot if the direct path to target is not blocked by platforms)
      const thresholdCooldown = aiDifficulty === 'hard' ? 36 : aiDifficulty === 'medium' ? 58 : 88;
      const canShoot = !isLineBlocked;

      if (p2.shootCooldown <= 0 && dist < 580 && canShoot) {
        const shootAccuracyScope = aiDifficulty === 'hard' ? 0.15 : aiDifficulty === 'medium' ? 0.32 : 0.6;
        if (Math.abs(angleGap) < shootAccuracyScope) {
          p2.shootCooldown = thresholdCooldown;
          const bulletX = p2.x + p2.width / 2 + Math.cos(p2.aimAngle) * 20;
          const bulletY = p2.y + p2.height / 2 + Math.sin(p2.aimAngle) * 10;

          bulletsRef.current.push({
            id: `bullet_2_${Date.now()}`,
            x: bulletX,
            y: bulletY,
            vx: Math.cos(p2.aimAngle) * bulletSpeed,
            vy: Math.sin(p2.aimAngle) * bulletSpeed,
            radius: 6.2,
            color: p2.accentColor,
            ownerId: 2,
            life: 0,
            maxLife: 600,
            trail: [],
            initialVx: Math.cos(p2.aimAngle) * bulletSpeed,
            initialVy: Math.sin(p2.aimAngle) * bulletSpeed,
            curveFactor: p2.facing === 'left' ? -1 : 1
          });

          playSoundEffect('shoot');
          p2.vx -= Math.cos(p2.aimAngle) * 1.3;
          p2.vy -= Math.sin(p2.aimAngle) * 0.8;
        }
      }
    }
    }

    // ==========================================
    // TRAJECTORY BULLETS ITERATION
    // ==========================================
    const bullets = bulletsRef.current;
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.life += dt;

      // Trail recording points
      if (Math.round(b.life) % 2 === 0) {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 9) b.trail.shift();
      }

      // 1. Orbital Physics Core
      if (trajectoryType === 'orbital' && map.gravitySource) {
        const dx = map.gravitySource.x - b.x;
        const dy = map.gravitySource.y - b.y;
        const distanceSq = dx * dx + dy * dy;
        const distance = Math.sqrt(distanceSq);

        if (distance > 16) {
          // Bending force G pulling the gravity point
          const force = (map.gravitySource.strength * 4) / distanceSq;
          b.vx += (dx / distance) * force * dt;
          b.vy += (dy / distance) * force * dt;
        } else {
          bullets.splice(i, 1);
          triggerExplosion(map.gravitySource.x, map.gravitySource.y, b.color, 6);
          playSoundEffect('hit');
          continue;
        }
      }
      // 2. Curving Bending Physics
      else if (trajectoryType === 'curving') {
        const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (speed > 0) {
          const factorDir = b.curveFactor || 1;
          const normalX = -b.vy / speed;
          const normalY = b.vx / speed;

          b.vx += normalX * curveStrength * factorDir * dt;
          b.vy += normalY * curveStrength * factorDir * dt;
        }
      }

      // Standard background micro-gravity arc applied to keep all paths rounded nicely
      b.vy += gravityValue * dt;

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Bounds removal check (extended boundary check for 2.5x range loop paths)
      if (b.x < -400 || b.x > 1360 || b.y < -400 || b.y > 940 || b.life > b.maxLife) {
        bullets.splice(i, 1);
        continue;
      }

      // Check bullet intersection with platforms
      let collidedPlatform = false;
      const bulletBox = { x: b.x - b.radius, y: b.y - b.radius, width: b.radius * 2, height: b.radius * 2 };
      
      for (const plat of map.platforms) {
        if (
          bulletBox.x < plat.x + plat.width &&
          bulletBox.x + bulletBox.width > plat.x &&
          bulletBox.y < plat.y + plat.height &&
          bulletBox.y + bulletBox.height > plat.y
        ) {
          collidedPlatform = true;
          bullets.splice(i, 1);
          triggerExplosion(b.x, b.y, b.color, 5);
          playSoundEffect('hit');
          break;
        }
      }

      if (collidedPlatform) continue;

      // Strike checking with player target hit boxes
      const targetOpponent = b.ownerId === 1 ? p2 : p1;
      const strikeDist = Math.hypot(
        b.x - (targetOpponent.x + targetOpponent.width / 2),
        b.y - (targetOpponent.y + targetOpponent.height / 2)
      );

      if (strikeDist < b.radius + targetOpponent.width / 2 - 1) {
        const damage = Math.round(14 + Math.random() * 8);
        targetOpponent.hp = Math.max(0, targetOpponent.hp - damage);
        
        // Push opponent backwards on hit impact
        targetOpponent.vx += b.vx * 0.35;
        targetOpponent.vy += b.vy * 0.3 - 1.5;

        addFloatingText(targetOpponent.x, targetOpponent.y - 15, `-${damage} HP`, '#fb7185');
        
        triggerExplosion(b.x, b.y, targetOpponent.color, 10);
        playSoundEffect('hit');

        if (targetOpponent.hp <= 0) {
          handleDefeat(targetOpponent.id);
        }

        bullets.splice(i, 1);
      }
    }

    // ==========================================
    // PARTICLES & POPUP LABELS LOOP
    // ==========================================
    const particles = particlesRef.current;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      
      if (p.life <= 0) {
        particles.splice(i, 1);
      }
    }

    const floatingTexts = floatingTextsRef.current;
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const f = floatingTexts[i];
      f.life -= dt;
      f.y -= 0.65 * dt;
      
      if (f.life <= 0) {
        floatingTexts.splice(i, 1);
      }
    }

    setP1Hp(p1.hp);
    setP2Hp(p2.hp);

    lastKeysPressedRef.current = { ...keysPressedRef.current };
  };

  const handleDefeat = (defeatedId: 1 | 2) => {
    const winnerId = defeatedId === 1 ? 2 : 1;
    const winnerPlayer = winnerId === 1 ? player1Ref.current : player2Ref.current;
    
    addFloatingText(winnerPlayer.x, winnerPlayer.y - 32, 'ROUND K.O.!', '#10b981');
    playSoundEffect('explosion');

    winnerPlayer.score += 1;
    if (winnerId === 1) {
      setP1Score(winnerPlayer.score);
    } else {
      setP2Score(winnerPlayer.score);
    }

    if (winnerPlayer.score >= 2) {
      setHasWinner(winnerId);
    } else {
      setRoundWinnerId(winnerId);
      setShowRoundWinnerBannerVal(true);
      
      clearCountdownTimeouts();
      const holdTimeout = setTimeout(() => {
        setShowRoundWinnerBannerVal(false);
        resetRoundWithCountdown();
      }, 1800);
      countdownTimeoutsRef.current.push(holdTimeout);
    }
  };

  const drawScene = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const map = gameMapRef.current;
    const p1 = player1Ref.current;
    const p2 = player2Ref.current;

    // Dark clean grid sandbox space
    ctx.fillStyle = '#060913';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(30, 41, 59, 0.28)';
    ctx.lineWidth = 1;
    const step = 40;
    
    for (let x = 0; x < canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Gravity center black hole swirling neon
    if (trajectoryType === 'orbital' && map.gravitySource) {
      const gs = map.gravitySource;
      const wave = 14 + Math.sin(performance.now() / 150) * 5;

      const radial = ctx.createRadialGradient(gs.x, gs.y, 2, gs.x, gs.y, wave * 2.5);
      radial.addColorStop(0, '#ec4899'); // dark pink core
      radial.addColorStop(0.3, 'rgba(139, 92, 246, 0.45)');
      radial.addColorStop(0.7, 'rgba(6, 182, 212, 0.12)');
      radial.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = radial;
      ctx.beginPath();
      ctx.arc(gs.x, gs.y, wave * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#020617';
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gs.x, gs.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Platforms
    for (const plat of map.platforms) {
      ctx.fillStyle = plat.color;
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      
      ctx.strokeStyle = plat.isWall ? '#475569' : '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(plat.x, plat.y, plat.width, plat.height);

      if (plat.isWall) {
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let j = plat.y + 8; j < plat.y + plat.height; j += 14) {
          ctx.moveTo(plat.x + 3, j);
          ctx.lineTo(plat.x + plat.width - 3, j);
        }
        ctx.stroke();
      }
    }

    // Predictive guidelines are completely removed to prevent confusion about exact landing points
    // as requested by the user. Bullets are shot in the direction of the aim and fall naturally.

    // Bullets with trails
    for (const b of bulletsRef.current) {
      b.trail.forEach((pt, ti) => {
        const ratio = (ti + 1) / b.trail.length;
        ctx.fillStyle = b.color;
        ctx.globalAlpha = ratio * 0.35;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, b.radius * ratio, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1.0;

      const glow = ctx.createRadialGradient(b.x, b.y, b.radius * 0.2, b.x, b.y, b.radius * 1.8);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.3, b.color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    for (const p of particlesRef.current) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // Render characters
    const drawCharObj = (p: Player) => {
      if (p.hp <= 0) return;

      let stretchX = 1.0;
      let stretchY = 1.0;

      if (!p.isGrounded) {
        if (p.vy < 0) {
          stretchY = 1.15;
          stretchX = 0.88;
        } else if (p.vy > 0.8) {
          stretchY = 0.92;
          stretchX = 1.08;
        }
      } else if (Math.abs(p.vx) > 1.2) {
        stretchX = 1.12;
        stretchY = 0.92;
      }

      ctx.save();
      const cx = p.x + p.width / 2;
      const cy = p.y + p.height / 2;
      ctx.translate(cx, cy);
      ctx.scale(stretchX, stretchY);

      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.accentColor;
      ctx.lineWidth = 2.4;

      const hw = p.width / 2;
      const hh = p.height / 2;

      // Draw Shape
      if (p.shape === 'slime') {
        ctx.beginPath();
        ctx.moveTo(-hw, hh);
        ctx.bezierCurveTo(-hw, -hh * 1.5, hw, -hh * 1.5, hw, hh);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, hw, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.shape === 'square') {
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, p.width, p.height, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Eye looking inside aim direction
      const eyeOffset = hw * 0.42;
      const eyeX = Math.cos(p.aimAngle) * eyeOffset;
      const eyeY = Math.sin(p.aimAngle) * (hh * 0.45);

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eyeX, eyeY - 2, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0b0f19';
      ctx.beginPath();
      const pupilX = eyeX + Math.cos(p.aimAngle) * 1.8;
      const pupilY = eyeY - 2 + Math.sin(p.aimAngle) * 1.5;
      ctx.arc(pupilX, pupilY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Gun turret pointing to aimAngle
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.aimAngle);
      ctx.fillStyle = p.accentColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(14, -3.5, 14, 7, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Straight laser lines are hidden as requested. Aiming coordinates are strictly dynamic now.

      // Display HP Bar underneath characters
      const barWidth = p.width * 1.25;
      const barHeight = 4.5;
      const barX = cx - barWidth / 2;
      const barY = p.y + p.height + 7;

      // Draw background bar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(barX, barY, barWidth, barHeight, 2);
      ctx.fill();
      ctx.stroke();

      // Draw active health content
      const hpPercent = Math.max(0, Math.min(1, p.hp / p.maxHp));
      if (hpPercent > 0) {
        let hpColor = p.accentColor;
        if (hpPercent < 0.25) {
          hpColor = '#ef4444'; // Red alarm
        } else if (hpPercent < 0.5) {
          hpColor = '#f59e0b'; // Yellow warning
        }

        ctx.fillStyle = hpColor;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barWidth * hpPercent, barHeight, 2);
        ctx.fill();
      }
    };

    drawCharObj(p1);
    drawCharObj(p2);

    // Floating messages
    for (const f of floatingTextsRef.current) {
      ctx.fillStyle = f.color;
      ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillText(f.text, f.x, f.y);
    }
    // Render real-time high-fidelity crosshair reticle cursor over the sandbox coordinates
    if (!hasWinner && !isPaused && gameState === 'playing' && p1.hp > 0) {
      const mx = mouseCoordsRef.current.x;
      const my = mouseCoordsRef.current.y;
      
      ctx.save();
      ctx.strokeStyle = p1.accentColor || '#06b6d4';
      ctx.lineWidth = 1.8;
      
      // Center inner core dot
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.stroke();
      
      // Outer peripheral stabilization circle
      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.stroke();
      
      // 4-Quadrant guiding reticl lines
      ctx.beginPath();
      // Top
      ctx.moveTo(mx, my - 18);
      ctx.lineTo(mx, my - 8);
      // Bottom
      ctx.moveTo(mx, my + 8);
      ctx.lineTo(mx, my + 18);
      // Left
      ctx.moveTo(mx - 18, my);
      ctx.lineTo(mx - 8, my);
      // Right
      ctx.moveTo(mx + 8, my);
      ctx.lineTo(mx + 18, my);
      ctx.stroke();
      
      ctx.restore();
    }

    ctx.globalAlpha = 1.0;
    ctx.textAlign = 'left';
  };

  return (
    <div className="w-full flex flex-col xl:flex-row gap-6 p-4 max-w-[1440px] mx-auto items-stretch" id="game_container_arena">
      {/* LEFT AREA: Canvas, controls, status scoreboard */}
      <div className="flex-1 flex flex-col bg-slate-950 border border-slate-800/80 rounded-2xl overflow-hidden shadow-2xl relative">
        
        {/* SCOREBOARD */}
        <div className="bg-slate-900/40 px-6 py-4 flex items-center justify-between border-b border-slate-800/60">
          {/* P1 Cyan Player */}
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-cyan-400 ring-4 ring-cyan-400/20"></div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-cyan-400 bg-cyan-400/10 px-1 py-0.5 rounded uppercase tracking-wider">P1</span>
                <span className="text-xs font-mono font-bold text-slate-200">YOU</span>
              </div>
              {/* HP indicator */}
              <div className="w-24 md:w-36 bg-slate-900 h-2 rounded-full mt-1.5 overflow-hidden border border-slate-800">
                <div 
                  className="bg-gradient-to-r from-cyan-500 to-teal-400 h-full transition-all duration-100"
                  style={{ width: `${(p1Hp / maxHp) * 100}%` }}
                />
              </div>
              <span className="text-[9px] font-mono text-slate-400 mt-1 block px-0.5">{p1Hp}/{maxHp} HP</span>
            </div>
            {/* SCORE */}
            <div className="ml-2 px-3 py-1 bg-cyan-950/40 border border-cyan-800/40 rounded text-lg font-mono font-bold text-cyan-400">
              {p1Score}
            </div>
          </div>

          <div className="hidden md:flex flex-col items-center select-none text-center">
            <div className="flex items-center gap-1.5 justify-center">
              <span className="text-[9px] font-black tracking-widest text-slate-500 uppercase">1v1 SHOOTER</span>
              <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[8px] font-bold px-1 py-0.5 rounded uppercase">
                射程 2.5X
              </span>
            </div>
            <span className="px-2 py-0.5 bg-slate-900 text-[10px] font-mono text-slate-300 rounded border border-slate-800 mt-1">
              軌道: 標準放物線落下
            </span>
          </div>

          {/* P2 Red Opponent */}
          <div className="flex items-center gap-3 text-right flex-row-reverse">
            <div className="w-3 h-3 rounded-full bg-rose-500 ring-4 ring-rose-500/20 animate-pulse"></div>
            <div>
              <div className="flex items-center gap-2 justify-end">
                <span className="text-[10px] font-bold text-rose-500 bg-rose-500/10 px-1 py-0.5 rounded uppercase tracking-wider">P2</span>
                <span className="text-xs font-mono font-bold text-slate-200">{gameMode === 'ai' ? 'CPU BOT' : 'PLAYER 2'}</span>
              </div>
              {/* HP indicator */}
              <div className="w-24 md:w-36 bg-slate-900 h-2 rounded-full mt-1.5 overflow-hidden border border-slate-800">
                <div 
                  className="bg-gradient-to-r from-rose-600 to-pink-400 h-full transition-all duration-100"
                  style={{ width: `${(p2Hp / maxHp) * 100}%` }}
                />
              </div>
              <span className="text-[9px] font-mono text-slate-400 mt-1 block px-0.5">{p2Hp}/{maxHp} HP</span>
            </div>
            {/* SCORE */}
            <div className="mr-2 px-3 py-1 bg-rose-950/40 border border-rose-800/40 rounded text-lg font-mono font-bold text-rose-400">
              {p2Score}
            </div>
          </div>
        </div>

        {/* GAME SCREEN */}
        <div ref={gameContainerRef} className={`flex-1 relative bg-slate-950 flex items-center justify-center border-b border-slate-800/40 select-none ${
          gameState === 'playing' && !isPaused && isPointerLocked ? 'cursor-none' : 'cursor-default'
        }`}>
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            onMouseMove={onCanvasMouseMove}
            onMouseDown={onCanvasMouseDown}
            className={`w-full h-auto aspect-[16/9] object-contain bg-slate-950 max-h-[640px] ${
              gameState === 'playing' && !isPaused && isPointerLocked ? 'cursor-none' : 'cursor-default'
            }`}
          />

          {/* FULLSCREEN POINTER LOCK PROMPT OVERLAY */}
          {isFullscreen && !isPointerLocked && gameState === 'playing' && (
            <div 
              onClick={() => canvasRef.current?.requestPointerLock()}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] flex flex-col items-center justify-center z-10 cursor-pointer select-none"
            >
              <div className="bg-slate-900/95 border border-slate-800 px-6 py-4 rounded-xl shadow-2xl flex flex-col items-center gap-1.5 max-w-xs text-center border-cyan-500/20">
                <Target className="text-cyan-400 animate-pulse" size={18} />
                <span className="text-xs font-bold text-slate-100">画面をクリックして操作を再開</span>
                <span className="text-[10px] text-slate-400">マウスポインターを画面内にロックします</span>
              </div>
            </div>
          )}

          {/* ROUND WINNER BANNER OVERLAY */}
          {showRoundWinnerBanner && (
            <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center z-10 select-none animate-fade-in">
              <div className="bg-slate-900/90 border border-slate-800 px-8 py-5 rounded-2xl shadow-2xl flex flex-col items-center gap-1 max-w-sm text-center">
                <span className="text-[10px] uppercase tracking-widest font-black text-rose-400 font-mono">ROUND CLEARED</span>
                <span className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-rose-400 text-transparent bg-clip-text">
                  {roundWinnerId === 1 
                    ? 'プレイヤー1 がラウンド獲得！' 
                    : (gameMode === 'ai' ? 'CPU BOT がラウンド獲得！' : 'プレイヤー2 がラウンド獲得！')}
                </span>
                <span className="text-[10px] text-slate-400 mt-2">
                  現在の獲得本数: {p1Score} - {p2Score}
                </span>
                <div className="w-full bg-slate-950 h-1 rounded-full overflow-hidden mt-3">
                  <div className="bg-rose-500 h-[3px] animate-pulse w-full" />
                </div>
              </div>
            </div>
          )}

          {/* COUNTDOWN OVERLAY */}
          {isCountdownActive && countdownNum && (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-10 select-none pointer-events-none">
              <div className="text-center">
                <span className="text-xs tracking-[0.25em] font-extrabold text-cyan-400 uppercase font-mono block animate-pulse">
                  NEXT ROUND IN
                </span>
                <h1 className={`text-7xl font-sans font-black tracking-tight mt-2 text-transparent bg-clip-text bg-gradient-to-b ${
                  countdownNum === 'GO!' 
                    ? 'from-emerald-400 to-teal-500 duration-150 scale-110' 
                    : 'from-cyan-400 via-teal-100 to-indigo-400 scale-100'
                } filter drop-shadow-[0_0_15px_rgba(34,211,238,0.4)] animate-bounce`}>
                  {countdownNum}
                </h1>
              </div>
            </div>
          )}

          {/* MENU SCREEN OVERLAY */}
          {gameState === 'menu' && (
            <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md flex flex-col justify-center items-center p-6 z-30 select-none overflow-y-auto">
              <div className="w-full max-w-2xl bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden flex flex-col gap-6">
                
                {/* Decorative neon stars background */}
                <div className="absolute -left-20 -top-20 w-44 h-44 bg-cyan-500/10 rounded-full filter blur-3xl animate-pulse" />
                <div className="absolute -right-20 -bottom-20 w-44 h-44 bg-rose-500/10 rounded-full filter blur-3xl animate-pulse" />

                {/* Headers */}
                <div className="text-center relative">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-950/40 border border-cyan-800/40 rounded-full text-[10px] font-mono text-cyan-400 font-bold tracking-wider uppercase mb-2">
                    <Sparkles size={11} className="animate-spin" />
                    <span>🌌 1V1 PARABOLIC DUEL ARENA 🌌</span>
                  </div>
                  <h1 className="text-3xl md:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-slate-100 to-rose-400 tracking-tight leading-none font-sans">
                    放物線決闘アリーナ
                  </h1>
                  <p className="text-xs text-slate-400 mt-2 max-w-md mx-auto">
                    重力法則に従い、美しい放物線の超射程弾道を操る物理アクションシューター。
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-left">
                  {/* LEFT: Game Mode & Map Configuration */}
                  <div className="space-y-4">
                    {/* Game Mode */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">1. 対戦モード選択</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setGameMode('ai')}
                          className={`py-2.5 px-3 rounded-xl border font-bold text-xs flex flex-col items-center gap-1 transition-all ${
                            gameMode === 'ai'
                              ? 'bg-cyan-950/40 border-cyan-500/50 text-cyan-400'
                              : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-300'
                          }`}
                        >
                          <Bot size={16} />
                          <span>VS CPU（AI対戦）</span>
                        </button>
                        <button
                          onClick={() => setGameMode('local')}
                          className={`py-2.5 px-3 rounded-xl border font-bold text-xs flex flex-col items-center gap-1 transition-all ${
                            gameMode === 'local'
                              ? 'bg-rose-950/40 border-rose-500/50 text-rose-400'
                              : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-300'
                          }`}
                        >
                          <User size={16} />
                          <span>ローカル2P対戦</span>
                        </button>
                      </div>
                    </div>

                    {/* AI Difficulty (only visible when in AI mode) */}
                    {gameMode === 'ai' && (
                      <div className="space-y-2 animate-fade-in">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">CPU レベル</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['easy', 'medium', 'hard'] as const).map((level) => (
                            <button
                              key={level}
                              onClick={() => setAiDifficulty(level)}
                              className={`py-1.5 rounded-lg border font-mono text-[10px] font-bold uppercase transition-all ${
                                aiDifficulty === level
                                  ? 'bg-slate-800 border-slate-600 text-cyan-400'
                                  : 'bg-slate-950/30 border-slate-850 text-slate-500 hover:text-slate-400'
                              }`}
                            >
                              {level === 'easy' && 'EASY'}
                              {level === 'medium' && 'NORMAL'}
                              {level === 'hard' && 'HARD'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Map Selection */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">2. 戦闘ステージ選択</label>
                      <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                        {MAPS.map((map) => (
                          <button
                            key={map.id}
                            onClick={() => setCurrentMapId(map.id)}
                            className={`w-full text-left p-2 border rounded-xl transition-all flex items-center justify-between ${
                              currentMapId === map.id
                                ? 'bg-indigo-950/35 border-indigo-500/50 text-indigo-400'
                                : 'bg-slate-950/30 border-slate-850 hover:bg-slate-900/40 text-slate-400'
                            }`}
                          >
                            <div>
                              <span className="text-xs font-bold block">{map.nameJa}</span>
                              <span className="text-[9px] text-slate-500 font-mono block mt-0.5">{map.name}</span>
                            </div>
                            <ChevronRight size={13} className={currentMapId === map.id ? 'text-indigo-400' : 'text-slate-600'} />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* RIGHT: Character Customize Shapes */}
                  <div className="space-y-4">
                    {/* Character Shapes Setup */}
                    <div className="space-y-4 bg-slate-950/40 border border-slate-800/50 p-4 rounded-2xl">
                      <span className="text-[10.5px] font-bold text-slate-300 uppercase tracking-wider block">3. キャラクター設定</span>
                      
                      {/* Player 1 Shape (YOU) */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-cyan-400 font-bold">P1 (あなた) の形状</span>
                          <span className="text-slate-500 font-mono">Cyan</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(['slime', 'circle', 'square'] as const).map((shape) => (
                            <button
                              key={shape}
                              onClick={() => setP1Shape(shape)}
                              className={`py-1 rounded-lg border font-mono text-[9px] font-bold uppercase transition-all ${
                                p1Shape === shape
                                  ? 'bg-cyan-500/20 border-cyan-500/70 text-cyan-300'
                                  : 'bg-slate-905 border-slate-800 text-slate-500 hover:text-slate-400'
                              }`}
                            >
                              {shape === 'slime' && 'スライム'}
                              {shape === 'circle' && '真円'}
                              {shape === 'square' && '正方形'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Player 2 Shape (Opponent) */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-rose-400 font-bold">{gameMode === 'ai' ? 'CPU' : 'P2'} の形状</span>
                          <span className="text-slate-500 font-mono">Rose</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(['slime', 'circle', 'square'] as const).map((shape) => (
                            <button
                              key={shape}
                              onClick={() => setP2Shape(shape)}
                              className={`py-1 rounded-lg border font-mono text-[9px] font-bold uppercase transition-all ${
                                p2Shape === shape
                                  ? 'bg-rose-500/20 border-rose-500/70 text-rose-300'
                                  : 'bg-slate-905 border-slate-800 text-slate-500 hover:text-slate-400'
                              }`}
                            >
                              {shape === 'slime' && 'スライム'}
                              {shape === 'circle' && '真円'}
                              {shape === 'square' && '正方形'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Simple Instructions summary */}
                    <div className="bg-slate-950/20 p-3 rounded-xl border border-slate-850/60 text-[10.5px] text-slate-400 space-y-1">
                      <div className="font-bold text-emerald-400 flex items-center gap-1">
                        <Zap size={11} /> <span>ルール ＆ 基本操作:</span>
                      </div>
                      <p className="leading-relaxed">
                        スペースキーでジャンプ、A/D/方向キーで移動。弾はあなたのマウスカーソルの位置を自動エイム！
                        先に2ラウンド先取するとアリーナを支配します！
                      </p>
                    </div>
                  </div>
                </div>

                {/* Big Match Start Button */}
                <button
                  onClick={() => {
                    fullReset();
                    setGameState('playing');
                    setIsPaused(false);
                  }}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black tracking-widest text-sm uppercase shadow-lg shadow-cyan-500/10 cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2"
                >
                  <Play size={16} fill="currentColor" />
                  <span>戦場へ出撃 (BATTLE START)</span>
                </button>
              </div>
            </div>
          )}

          {/* GAME WON / END WRAPPER */}
          {hasWinner && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl max-w-md w-full shadow-2xl relative overflow-hidden">
                <div className="absolute -right-12 -top-12 w-28 h-28 bg-emerald-500/10 rounded-full filter blur-xl" />
                
                <h3 className="text-sm font-mono tracking-wider font-extrabold text-emerald-400 uppercase">🏆 MATCH CLEARED</h3>
                <h2 className="text-3xl font-black text-slate-100 mt-3 tracking-tight">
                  {hasWinner === 1 
                    ? 'プレイヤー1 の完全勝利！' 
                    : (gameMode === 'ai' ? 'CPU BOT の勝利！' : 'プレイヤー2 の勝利！')}
                </h2>
                <p className="text-slate-400 text-xs mt-2 font-mono">
                  対戦結果: {p1Score} - {p2Score}
                </p>
                <p className="text-slate-500 text-[10px] mt-1 font-sans">
                  先に2本先取したため、マッチ勝利が決まりました！
                </p>
 
                <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
                  <button
                    onClick={fullReset}
                    className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 px-5 py-3 rounded-xl font-bold text-xs text-white shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                  >
                    <RotateCcw size={15} /> リスタート (再戦)
                  </button>
                  <button
                    onClick={() => {
                      clearCountdownTimeouts();
                      setGameState('menu');
                    }}
                    className="flex-1 flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-705 px-5 py-3 rounded-xl font-bold text-xs text-slate-300 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                  >
                    <Settings2 size={15} /> メインメニューに戻る
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PAUSED WRAPPER */}
          {isPaused && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10">
              <div className="bg-slate-900/90 border border-slate-800 p-6 rounded-2xl max-w-sm w-full shadow-2xl space-y-2">
                <h3 className="text-sm font-mono text-cyan-400 font-bold uppercase tracking-widest">II PAUSED</h3>
                <p className="text-xs text-slate-400 mt-1">ゲームを一時停止しています</p>
                
                <button
                  onClick={() => setIsPaused(false)}
                  className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-100 font-mono font-bold text-xs py-2 rounded-lg border border-slate-700"
                >
                  <Play size={14} /> ゲームに戻る
                </button>

                <button
                  onClick={() => {
                    setGameState('menu');
                    setIsPaused(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-slate-200 font-mono font-bold text-[11px] py-1.5 rounded-lg border border-slate-850"
                >
                  <Settings2 size={13} className="text-cyan-400" /> タイトルメニューに戻る
                </button>
              </div>
            </div>
          )}
        </div>

        {/* QUICK BOTTOM ACTIONS PANEL */}
        <div className="bg-slate-900/60 py-3.5 px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsPaused(!isPaused)}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded font-mono text-xs flex items-center gap-2 border border-slate-700/80"
              title="Pause Game [P]"
            >
              {isPaused ? <Play size={13} className="text-emerald-400" /> : <Pause size={13} />}
              <span>{isPaused ? '再開' : '一時停止'}</span>
            </button>

            <button
              onClick={resetRoundWithCountdown}
              className="px-3 py-1.5 bg-slate-850 hover:bg-slate-700 text-slate-300 rounded font-mono text-xs flex items-center gap-1.5 border border-slate-700/50"
            >
              <RotateCcw size={13} />
              <span>ラウンド再起動</span>
            </button>

            <button
              onClick={() => {
                setGameState('menu');
                setIsPaused(false);
              }}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-cyan-400 rounded font-mono text-xs flex items-center gap-1.5 border border-slate-800 cursor-pointer"
              title="Return to Menu Config"
            >
              <Settings2 size={13} />
              <span>メニューに戻る</span>
            </button>

            <button
              onClick={toggleFullscreen}
              className="px-3 py-1.5 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 rounded font-mono text-xs flex items-center gap-1.5 border border-indigo-900/60 transition-all cursor-pointer"
              title="全画面表示（マウスポインターを画面内にロックします）"
            >
              {isFullscreen ? <Minimize size={13} className="text-rose-400 animate-pulse" /> : <Maximize size={13} className="text-cyan-400" />}
              <span>{isFullscreen ? '全画面解除' : '全画面表示'}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs text-slate-400">
            <Settings2 size={14} className="text-slate-500" />
            <span>P1操作： </span>
            <span className="bg-slate-800/80 border border-slate-700 text-cyan-400 font-bold px-1.5 py-0.5 rounded text-[10px]">A / D / →← で移動</span>
            <span className="bg-slate-800/80 border border-slate-700 text-cyan-400 font-bold px-1.5 py-0.5 rounded text-[10px]">Space でジャンプ</span>
            <span className="bg-slate-800/80 border border-slate-700 text-cyan-400 font-bold px-1.5 py-0.5 rounded text-[10px]">マウスで照準 ＆ クリックで射撃</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setMuteSound(!muteSound)}
              className="p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 rounded transition border border-transparent hover:border-slate-800"
            >
              {muteSound ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <button
              onClick={() => setShowingHelp(!showingHelp)}
              className="p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 rounded transition border border-transparent hover:border-slate-800"
              title="Show Controls Help"
            >
              <HelpCircle size={15} />
            </button>
          </div>
        </div>

      </div>

      {/* RIGHT AREA: CONFIGURATION PANEL & LEVEL SELECTIONS */}
      <div className="w-full xl:w-80 flex flex-col gap-5 select-none" id="right_config_sidebar">
        {/* MAP SELECTION CARD */}
        <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-3">
            <div className="px-1.5 py-0.5 bg-indigo-500/15 border border-indigo-500/25 text-indigo-400 text-[10px] rounded uppercase font-bold tracking-wider">
              1. STAGES
            </div>
            <h4 className="text-xs font-black tracking-wide text-slate-300 uppercase">対応マップの選択</h4>
          </div>
          
          <div className="flex flex-col gap-2.5">
            {MAPS.map((m) => {
              const active = currentMapId === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setCurrentMapId(m.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex flex-col relative overflow-hidden ${
                    active 
                      ? 'bg-indigo-950/50 border-indigo-500/60 text-slate-100 shadow-md shadow-indigo-500/5' 
                      : 'bg-slate-950/40 border-slate-850 hover:bg-slate-900/60 text-slate-400'
                  }`}
                >
                  <span className={`text-[10px] font-bold uppercase ${active ? 'text-indigo-400' : 'text-slate-500'}`}>
                    {m.name}
                  </span>
                  <span className="text-xs font-bold text-slate-200 mt-0.5">{m.nameJa}</span>
                  <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed">{m.descriptionJa}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* CHARACTERS AVATAR SELECTION */}
        <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-3">
            <div className="px-1.5 py-0.5 bg-rose-500/15 border border-rose-500/25 text-rose-400 text-[10px] rounded uppercase font-bold tracking-wider">
              2. AVATARS
            </div>
            <h4 className="text-xs font-black tracking-wide text-slate-300 uppercase">アバター形状</h4>
          </div>

          <div className="space-y-3.5">
            <div>
              <span className="text-[10px] font-mono text-slate-400 block mb-1.5">P1 あなたの形:</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['slime', 'circle', 'square'] as const).map((shape) => (
                  <button
                    key={shape}
                    onClick={() => setP1Shape(shape)}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border capitalize transition ${
                      p1Shape === shape 
                        ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400' 
                        : 'bg-slate-950 border-slate-800 hover:bg-slate-900 text-slate-400'
                    }`}
                  >
                    {shape === 'slime' ? 'スライム' : shape === 'circle' ? 'サークル' : 'スクエア'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[10px] font-mono text-slate-400 block mb-1.5">対戦相手 (Game Mode):</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setGameMode('ai');
                    resetRound();
                  }}
                  className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl font-bold text-xs justify-center transition ${
                    gameMode === 'ai' 
                      ? 'bg-rose-500/10 border-rose-500 text-rose-300' 
                      : 'bg-slate-950 border-slate-850 text-slate-400 hover:bg-slate-900/60'
                  }`}
                >
                  <Bot size={13} />
                  <span>CPU Bot</span>
                </button>
                <button
                  onClick={() => {
                    setGameMode('local');
                    resetRound();
                  }}
                  className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl font-bold text-xs justify-center transition ${
                    gameMode === 'local' 
                      ? 'bg-rose-500/10 border-rose-500 text-rose-300' 
                      : 'bg-slate-950 border-slate-850 text-slate-400 hover:bg-slate-900/60'
                  }`}
                >
                  <User size={13} />
                  <span>2人対戦 (ローカル)</span>
                </button>
              </div>
            </div>

            {gameMode === 'ai' && (
              <div>
                <span className="text-[10px] font-mono text-slate-400 block mb-1.5">AI難易度:</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['easy', 'medium', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setAiDifficulty(diff)}
                      className={`px-1 py-1 rounded-lg text-[9px] font-bold border uppercase transition ${
                        aiDifficulty === diff 
                          ? 'bg-rose-500/15 border-rose-500/40 text-rose-400' 
                          : 'bg-slate-950 border-slate-800 hover:bg-slate-900 text-slate-400'
                      }`}
                    >
                      {diff === 'easy' ? 'かんたん' : diff === 'medium' ? 'ふつう' : 'つよい'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CUSTOM PHYSICS RANGE ADJUSTMENTS */}
        <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-2">
            <div className="px-1.5 py-0.5 bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 text-[10px] rounded uppercase font-bold tracking-wider">
              3. CUSTOMIZER
            </div>
            <h4 className="text-xs font-black tracking-wide text-slate-300 uppercase">自由なカスタム調整</h4>
          </div>

          {/* Bullet Speed */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-slate-400">弾の初速:</span>
              <span className="text-slate-300 font-bold">{bulletSpeed}</span>
            </div>
            <input 
              type="range" min="5" max="15" step="1" 
              value={bulletSpeed} 
              onChange={(e) => setBulletSpeed(Number(e.target.value))}
              className="w-full accent-emerald-400 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Stage Gravity */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-slate-400">背景重力(落下速度):</span>
              <span className="text-slate-300 font-bold">g={gravityValue.toFixed(2)}</span>
            </div>
            <input 
              type="range" min="0.05" max="0.5" step="0.02" 
              value={gravityValue} 
              onChange={(e) => setGravityValue(Number(e.target.value))}
              className="w-full accent-emerald-400 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* DETAILED HELP MODAL OVERLAY */}
      {showingHelp && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6 z-50 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-bold text-slate-100 flex items-center gap-2 text-md">
                <Target className="text-cyan-400 animate-spin" size={20} />
                <span>ゲームの遊び方と操作ガイド</span>
              </h3>
              <button 
                onClick={() => setShowingHelp(false)}
                className="text-slate-400 hover:text-slate-200 font-bold text-sm bg-slate-850 px-2.5 py-1 rounded"
              >
                ✕ 閉じる
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/60 font-mono text-xs text-slate-300 space-y-2">
                <h4 className="font-bold text-cyan-400 flex items-center gap-1">
                  <ChevronRight size={14} /> プレイヤー1（あなた）の操作：
                </h4>
                <ul className="list-disc list-inside pl-2 space-y-1 text-slate-400">
                  <li><strong>移動:</strong> <span className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded text-[10px]">A / D</span> キータップ ＆ 方向キー</li>
                  <li><strong>ジャンプ:</strong> <span className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded text-[10px]">Space</span> （空中２段、壁張り付き時で追加ジャンプ！）</li>
                  <li><strong>壁ジャンプ:</strong> 壁に滑り降り（スライド）中に、壁と反対方向に動きながらジャンプで壁キック！</li>
                  <li><strong>照準:</strong> 画枠内で<strong>マウスポインター（マウスカーソル）</strong>を動かすだけで、自由角度調整！</li>
                  <li><strong>射撃:</strong> 任意の場所で<strong>マウスクリック（左クリック）</strong></li>
                </ul>
              </div>

              {gameMode === 'local' && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/60 font-mono text-xs text-slate-300 space-y-2">
                  <h4 className="font-bold text-rose-400 flex items-center gap-1">
                    <ChevronRight size={14} /> プレイヤー2（ローカル対戦相手）の操作：
                  </h4>
                  <ul className="list-disc list-inside pl-2 space-y-1 text-slate-400">
                    <li><strong>移動:</strong> <span className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded text-[10px]">J / L</span></li>
                    <li><strong>ジャンプ:</strong> <span className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded text-[10px]">I</span> または <span className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded text-[10px]">ArrowUp</span></li>
                    <li><strong>自転エイム:</strong> <span className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded text-[10px]">O鍵</span>（反時計回り） / <span className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded text-[10px]">P鍵</span>（時計回り）</li>
                    <li><strong>射撃:</strong> <span className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded text-[10px]">K</span> または <span className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded text-[10px]">ピリオド [.]</span></li>
                  </ul>
                </div>
              )}

              <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-850/40 text-xs text-slate-300 space-y-2">
                <h4 className="font-bold text-emerald-400 flex items-center gap-1">
                  <Zap size={14} /> シューティング勝利条件と秘訣:
                </h4>
                <p className="text-slate-400 pl-2 leading-relaxed">
                  各マッチで相手を先に撃破（5ポイント獲得）すれば勝利！
                  標準的な重力法則に従う美しい放物線の弾道をミリ単位でコントロール・予測し、ピラーの裏や高台の敵の頭上を撃ち抜く完璧なロブショットを編み出してみましょう。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
