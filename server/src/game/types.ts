export type ShipClass = 'base' | 'destroyer' | 'sniper' | 'twin' | 'shotgun' | 'laser';
export type EnemyType = 'deer' | 'wolf' | 'peasant' | 'knight' | 'dragon' | 'titan';
export type BossType = 'kraken' | 'demonKing' | 'frostGiant' | 'shadowReaper' |
  'voidLeviathan' | 'ironColossus' | 'plagueWitch' | 'thunderDrake' | 'bloodMoon' | 'ancientGolem';
export type UpgradeStat = 'str' | 'agi' | 'vit' | 'dex' | 'res' | 'luk';

export interface PlayerStats {
  strLvl: number;
  agiLvl: number;
  vitLvl: number;
  dexLvl: number;
  resLvl: number;
  lukLvl: number;
}
