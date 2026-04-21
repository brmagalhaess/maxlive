export const GAME_CONFIG = {
  WORLD_WIDTH: 4000,
  WORLD_HEIGHT: 4000,
  GRID_SIZE: 100,
  FPS: 60,
  EVOLUTION_LEVELS: [15, 30],
  MAX_ENTITIES: 200,
  ENEMY_BASE_COUNT: 80,
  MAX_PLAYER_LEVEL: 40,
  SAFE_ZONE: { x: 0, y: 0, width: 650, height: 650 },
  BOSS_INTERVAL_MS: 30 * 60 * 1000,
  BOSS_TOMBSTONE_DURATION_MS: 30 * 60 * 1000,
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
  SAFE_ZONE: 'rgba(0, 160, 60, 0.14)',
  SAFE_ZONE_BORDER: 'rgba(0, 255, 100, 0.55)',
};

export const ENEMY_CONFIGS = {
  deer:    { baseRadius: 18, baseHealth: 40,  baseXP: 18,  baseDmg: 6,  minLevel: 1,  maxLevel: 5,  attrDropChance: 0.00 },
  peasant: { baseRadius: 16, baseHealth: 35,  baseXP: 20,  baseDmg: 5,  minLevel: 1,  maxLevel: 8,  attrDropChance: 0.05 },
  wolf:    { baseRadius: 24, baseHealth: 90,  baseXP: 50,  baseDmg: 18, minLevel: 2,  maxLevel: 12, attrDropChance: 0.15 },
  knight:  { baseRadius: 30, baseHealth: 180, baseXP: 110, baseDmg: 28, minLevel: 4,  maxLevel: 22, attrDropChance: 0.30 },
  dragon:  { baseRadius: 38, baseHealth: 400, baseXP: 300, baseDmg: 50, minLevel: 10, maxLevel: 45, attrDropChance: 0.60 },
  titan:   { baseRadius: 50, baseHealth: 900, baseXP: 700, baseDmg: 85, minLevel: 20, maxLevel: 65, attrDropChance: 0.90 },
};
