import { GameMap } from './types';

export const MAPS: GameMap[] = [
  {
    id: 'pillar_arena',
    name: 'Gravitational Pillars',
    nameJa: '重力ピラー・アリーナ',
    description: 'Two tall central columns for wall jumping, with a powerful gravity core in the center that bends projectile trajectories into orbits.',
    descriptionJa: '壁ジャンプが可能な2本の巨大な中央柱と、弾の軌道を美しい円軌道にねじ曲げる強力な重力コアが中心に配置されたステージ。',
    spawnPoints: {
      player1: { x: 100, y: 350 },
      player2: { x: 860, y: 350 },
    },
    gravitySource: { x: 480, y: 270, strength: 250 },
    platforms: [
      // Floor
      { id: 'floor', x: 0, y: 500, width: 960, height: 40, color: '#1e293b' },
      // Left side high platform
      { id: 'left_high', x: 50, y: 220, width: 140, height: 20, color: '#334155' },
      // Right side high platform
      { id: 'right_high', x: 770, y: 220, width: 140, height: 20, color: '#334155' },
      // Left side spawn platform
      { id: 'left_spawn', x: 80, y: 380, width: 100, height: 20, color: '#334155' },
      // Right side spawn platform
      { id: 'right_spawn', x: 780, y: 380, width: 100, height: 20, color: '#334155' },
      // Central Column Left
      { id: 'center_col_left', x: 320, y: 120, width: 40, height: 260, color: '#475569', isWall: true },
      // Central Column Right
      { id: 'center_col_right', x: 600, y: 120, width: 40, height: 260, color: '#475569', isWall: true },
      // Top central safety canopy
      { id: 'top_canopy', x: 440, y: 40, width: 80, height: 20, color: '#334155' },
    ],
  },
  {
    id: 'vertical_chasm',
    name: 'The Chasm',
    nameJa: '垂直の深淵（キャズム）',
    description: 'A deep valley requiring continuous wall jumps to scale. Bullet physics are highly curved to loop around corners.',
    descriptionJa: '中央が大きく切れ込んだ谷。下層から復帰するには壁ジャンプの連続が必要。湾曲する弾の軌道で見通せない足場の下を狙えます。',
    spawnPoints: {
      player1: { x: 120, y: 150 },
      player2: { x: 840, y: 150 },
    },
    gravitySource: null,
    platforms: [
      // Left cliff floor
      { id: 'left_cliff', x: 0, y: 200, width: 220, height: 340, color: '#1e293b', isWall: true },
      // Right cliff floor
      { id: 'right_cliff', x: 740, y: 200, width: 220, height: 340, color: '#1e293b', isWall: true },
      // Deep pit bottom spike/hazard zone or floor
      { id: 'pit_floor', x: 280, y: 520, width: 400, height: 20, color: '#0f172a' },
      
      // Floating central block
      { id: 'float_mid', x: 440, y: 340, width: 80, height: 30, color: '#475569', isWall: true },
      // Floating left wall
      { id: 'float_left_wall', x: 330, y: 150, width: 30, height: 160, color: '#334155', isWall: true },
      // Floating right wall
      { id: 'float_right_wall', x: 600, y: 150, width: 30, height: 160, color: '#334155', isWall: true },
      
      // Additional small platforms in the pit
      { id: 'pit_step_left', x: 260, y: 430, width: 60, height: 15, color: '#334155' },
      { id: 'pit_step_right', x: 640, y: 430, width: 60, height: 15, color: '#334155' },
    ],
  },
  {
    id: 'twin_spires',
    name: 'Twin Spires',
    nameJa: '双子の尖塔（ツインスパイア）',
    description: 'High vertical towers on both sides with multiple nested levels. Jump between spires or slide along their walls.',
    descriptionJa: '左右にそびえ立つ高層の塔と、その間を結ぶ空中足場で構成。スパイア間の壁ジャンプや二段ジャンプを駆使して戦います。',
    spawnPoints: {
      player1: { x: 60, y: 450 },
      player2: { x: 900, y: 450 },
    },
    gravitySource: null,
    platforms: [
      // Ground
      { id: 'ground', x: 0, y: 510, width: 960, height: 30, color: '#1e293b' },
      // Left spire background wall (bottom shaved off to prevent players spawning inside)
      { id: 'left_spire', x: 0, y: 100, width: 120, height: 260, color: '#475569', isWall: true },
      // Right spire background wall (bottom shaved off to prevent players spawning inside)
      { id: 'right_spire', x: 840, y: 100, width: 120, height: 260, color: '#475569', isWall: true },
      
      // Middle platforms
      { id: 'mid_high', x: 380, y: 180, width: 200, height: 20, color: '#334155' },
      { id: 'mid_low_left', x: 220, y: 330, width: 160, height: 20, color: '#334155' },
      { id: 'mid_low_right', x: 580, y: 330, width: 160, height: 20, color: '#334155' },
      
      // Secondary ledges on the spires (projecting inwards)
      { id: 'spire_ledge_left_1', x: 120, y: 390, width: 60, height: 15, color: '#334155' },
      { id: 'spire_ledge_right_1', x: 780, y: 390, width: 60, height: 15, color: '#334155' },
      { id: 'spire_ledge_left_2', x: 120, y: 240, width: 60, height: 15, color: '#334155' },
      { id: 'spire_ledge_right_2', x: 780, y: 240, width: 60, height: 15, color: '#334155' },
    ],
  },
];
