export const GAME_CONFIG = {
  WORLD_WIDTH: 4000,
  WORLD_HEIGHT: 4000,
  GRID_SIZE: 100,
  FPS: 60,
  EVOLUTION_LEVELS: [15, 30],
  MAX_ENTITIES: 200,
  ENEMY_BASE_COUNT: 80,
  MAX_PLAYER_LEVEL: 40,
  // Safe Rest Zone — top-left corner
  SAFE_ZONE: { x: 0, y: 0, width: 650, height: 650 },
  // Boss system
  BOSS_INTERVAL_MS: 30 * 60 * 1000, // 30 min in prod
  BOSS_TOMBSTONE_DURATION_MS: 30 * 60 * 1000, // 30 min until next boss spawns
  // Shared enemy seed: changes every 6 hours
  ENEMY_SEED: Math.floor(Date.now() / (1000 * 60 * 60 * 6)),
};

export const COLORS = {
  BACKGROUND: '#060612',
  GRID: '#0d0d1e',
  PLAYER: '#00f2ff',
  ENEMY_ANIMAL: '#ff3366',
  ENEMY_PERSON: '#ffaa00',
  ENEMY_STRONG: '#ff0000',
  BULLET: '#ffffff',
  XP_BAR: '#00ff88',
  XP_BG: '#1a1a2e',
  SAFE_ZONE: 'rgba(0, 160, 60, 0.18)',
  SAFE_ZONE_BORDER: 'rgba(0, 255, 100, 0.6)',
};

// Enemy type config for easy scaling
// baseXP = base XP; attrDropChance = chance (0-1) to drop bonus attribute point on kill
export const ENEMY_CONFIGS = {
  deer:    { baseRadius: 18, baseHealth: 40,  baseXP: 18,  baseDmg: 6,  minLevel: 1,  maxLevel: 5,  attrDropChance: 0.00 },
  peasant: { baseRadius: 16, baseHealth: 35,  baseXP: 20,  baseDmg: 5,  minLevel: 1,  maxLevel: 8,  attrDropChance: 0.05 },
  wolf:    { baseRadius: 24, baseHealth: 90,  baseXP: 50,  baseDmg: 18, minLevel: 2,  maxLevel: 12, attrDropChance: 0.15 },
  knight:  { baseRadius: 30, baseHealth: 180, baseXP: 110, baseDmg: 28, minLevel: 4,  maxLevel: 22, attrDropChance: 0.30 },
  dragon:  { baseRadius: 38, baseHealth: 400, baseXP: 300, baseDmg: 50, minLevel: 10, maxLevel: 45, attrDropChance: 0.60 },
  titan:   { baseRadius: 50, baseHealth: 900, baseXP: 700, baseDmg: 85, minLevel: 20, maxLevel: 65, attrDropChance: 0.90 },
};

// 10 Boss types with unique identities
export const BOSS_CONFIGS = {
  kraken:        { name: '🐙 Kraken',      color: '#4400aa', glow: '#aa44ff', baseHP: 8000,  baseDmg: 90,  speed: 1.2 },
  demonKing:     { name: '👹 Rei Demônio', color: '#cc0000', glow: '#ff4400', baseHP: 7000,  baseDmg: 110, speed: 1.0 },
  frostGiant:    { name: '🧊 Gigante Gelo',color: '#0044ff', glow: '#00aaff', baseHP: 12000, baseDmg: 70,  speed: 0.8 },
  shadowReaper:  { name: '💀 Ceifador',    color: '#220022', glow: '#cc00ff', baseHP: 5000,  baseDmg: 130, speed: 2.2 },
  voidLeviathan: { name: '🌀 Leviatã',    color: '#000033', glow: '#0055ff', baseHP: 15000, baseDmg: 80,  speed: 0.6 },
  ironColossus:  { name: '⚙️ Colosso',    color: '#444444', glow: '#aaaaaa', baseHP: 18000, baseDmg: 60,  speed: 0.5 },
  plagueWitch:   { name: '🧙 Bruxa Praga', color: '#226600', glow: '#44ff00', baseHP: 6000,  baseDmg: 95,  speed: 1.8 },
  thunderDrake:  { name: '⚡ Dragão Trovão',color: '#443300',glow: '#ffcc00', baseHP: 9000,  baseDmg: 100, speed: 1.5 },
  bloodMoon:     { name: '🐺 Lua de Sangue',color: '#660000',glow: '#ff2200',baseHP: 7500,  baseDmg: 120, speed: 2.0 },
  ancientGolem:  { name: '🗿 Golem Antigo', color: '#554422', glow: '#aa8844',baseHP: 20000, baseDmg: 55,  speed: 0.4 },
};

export type BossType = keyof typeof BOSS_CONFIGS;
export const ALL_BOSS_TYPES = Object.keys(BOSS_CONFIGS) as BossType[];

export interface Vector {
  x: number;
  y: number;
}
