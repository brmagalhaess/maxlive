export type ShipClass = 'base' | 'destroyer' | 'sniper' | 'twin' | 'shotgun' | 'laser';
export type EnemyType = 'deer' | 'wolf' | 'peasant' | 'knight' | 'dragon' | 'titan';
export type BossType = 'kraken' | 'demonKing' | 'frostGiant' | 'shadowReaper' |
  'voidLeviathan' | 'ironColossus' | 'plagueWitch' | 'thunderDrake' | 'bloodMoon' | 'ancientGolem';
export type GameState = 'landing' | 'menu' | 'playing' | 'dead';

// RO-inspired stat names
export type UpgradeStat = 'str' | 'agi' | 'vit' | 'dex' | 'res' | 'luk';

export interface PlayerStats {
  strLvl: number;  // STR: damage, crit
  agiLvl: number;  // AGI: speed, -reload
  vitLvl: number;  // VIT: HP, regen
  dexLvl: number;  // DEX: -reload, +range, +bulletSpeed
  resLvl: number;  // RES: damage reduction, +HP
  lukLvl: number;  // LUK: crit chance, xp bonus
}

export interface RemotePlayerData {
  player_id: string;
  player_name: string;
  x: number;
  y: number;
  angle: number;
  level: number;
  total_xp: number;
  health: number;
  max_health: number;
  ship_class: string;
}

// Attribute info for the P-key info panel
export interface AttributeInfo {
  key: UpgradeStat;
  icon: string;
  name: string;
  shortName: string;
  description: string;
  synergyDesc: string;
  breakpointEvery: number; // breakpoint bonus every N points
  maxLevel: number;
}

export const ATTRIBUTE_INFO: AttributeInfo[] = [
  {
    key: 'str',
    icon: '⚔️',
    name: 'STR — Força',
    shortName: 'STR',
    description: '+8 dano por tiro',
    synergyDesc: 'A cada 5 pts: +8% dano crítico',
    breakpointEvery: 5,
    maxLevel: 15,
  },
  {
    key: 'agi',
    icon: '⚡',
    name: 'AGI — Agilidade',
    shortName: 'AGI',
    description: '+0.35 velocidade de movimento',
    synergyDesc: 'A cada 5 pts: -30ms de recarga',
    breakpointEvery: 5,
    maxLevel: 15,
  },
  {
    key: 'vit',
    icon: '💖',
    name: 'VIT — Vitalidade',
    shortName: 'VIT',
    description: '+50 HP máximo',
    synergyDesc: 'A cada 5 pts: +5% regen fora de combate',
    breakpointEvery: 5,
    maxLevel: 15,
  },
  {
    key: 'dex',
    icon: '🎯',
    name: 'DEX — Destreza',
    shortName: 'DEX',
    description: '-40ms recarga, +10% alcance/vel de bala',
    synergyDesc: 'A cada 5 pts: +3% chance de bala atravessar',
    breakpointEvery: 5,
    maxLevel: 15,
  },
  {
    key: 'res',
    icon: '🛡️',
    name: 'RES — Resistência',
    shortName: 'RES',
    description: '-7% dano recebido (máx 65%)',
    synergyDesc: 'A cada 5 pts: +25 HP máximo extra',
    breakpointEvery: 5,
    maxLevel: 15,
  },
  {
    key: 'luk',
    icon: '🍀',
    name: 'LUK — Sorte',
    shortName: 'LUK',
    description: '+3% chance de crítico (2× dano)',
    synergyDesc: 'A cada 5 pts: +20% XP ganho de kills',
    breakpointEvery: 5,
    maxLevel: 15,
  },
];

// Cost to upgrade a stat at a given current level (RO-inspired scaling)
export function statUpgradeCost(currentLevel: number): number {
  return Math.floor(currentLevel / 5) + 1; // 1,1,1,1,1,2,2,2,2,2,3,3,3,3,3...
}

// Legacy alias
export type PlayerPresence = RemotePlayerData;
