import { Entity } from './Entity';
import { GAME_CONFIG } from './constants';
import { type ShipClass, type UpgradeStat, type PlayerStats } from './types';

const MAX_LEVEL = GAME_CONFIG.MAX_PLAYER_LEVEL;
const SAFE = GAME_CONFIG.SAFE_ZONE;
const MAX_STAT_LVL = 15;

// RO-inspired: cost to upgrade from currentLevel to currentLevel+1
function upgradeCost(lvl: number): number {
  return Math.floor(lvl / 5) + 1;
}

// XP needed to reach next level (exponential curve)
function xpForLevel(lvl: number): number {
  return Math.floor(100 * Math.pow(1.22, lvl - 1));
}

export class Player extends Entity {
  level: number = 1;
  xp: number = 0;
  maxXp: number = 100;
  totalXp: number = 0;
  name: string = '';
  shipClass: ShipClass = 'base';

  // RO-inspired attributes
  stats: PlayerStats = { strLvl: 0, agiLvl: 0, vitLvl: 0, dexLvl: 0, resLvl: 0, lukLvl: 0 };
  attributePoints: number = 0;

  // Derived stats (recalculated on any upgrade)
  bulletDamage: number = 22;
  bulletSpeed: number = 8;
  bulletRange: number = 1.0;   // multiplier on bullet life (distance)
  critChance: number = 0;      // 0-1
  armorReduction: number = 0;  // 0-0.65

  reloadTime: number = 500;    // ms
  xpMultiplier: number = 1.0;

  // State
  isInvulnerable: boolean = false;
  invulnerableUntil: number = 0;
  lastCombatTime: number = 0;
  regenRate: number = 3; // Base regen HP/s (increased by VIT)
  killStreak: number = 0;
  streakMultiplier: number = 1.0;
  lastKillTime: number = 0;

  collisionCooldowns: Map<string, number> = new Map();

  constructor(id: string, x: number, y: number, name: string = '') {
    super(id, x, y, 25);
    this.name = name;
    this.speed = 4;
    this.health = 220;
    this.maxHealth = 220;
    this.maxXp = xpForLevel(1);
    // Spawn invulnerability for 4 seconds
    this.isInvulnerable = true;
    this.invulnerableUntil = Date.now() + 4000;
  }

  takeDamage(amount: number) {
    if (this.isDead) return;
    if (this.isInvulnerable) return;

    // Armor reduction from RES
    const reduced = amount * (1 - this.armorReduction);
    // Cap: max 35% HP per hit (prevents instant kill bugs)
    const capped = Math.min(reduced, this.maxHealth * 0.35);
    this.health = Math.max(0, this.health - capped);
    this.lastCombatTime = Date.now();

    if (this.health <= 0 && !this.isDead) {
      this.isDead = true;
    }
  }

  update(dt: number) {
    if (this.isDead) return;

    // Invulnerability check
    if (this.isInvulnerable && Date.now() > this.invulnerableUntil) {
      this.isInvulnerable = false;
    }

    // Out-of-combat HP regen
    const outOfCombat = Date.now() - this.lastCombatTime > 5000;
    if (outOfCombat && this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + (this.regenRate * dt) / 1000);
    }

    // Kill streak timeout (10s without kill resets streak)
    if (this.killStreak > 0 && Date.now() - this.lastKillTime > 10000) {
      this.killStreak = 0;
      this.streakMultiplier = 1.0;
    }

    // Safe zone: grant invulnerability + fast regen while inside
    const inSafe = this.x >= SAFE.x && this.x <= SAFE.x + SAFE.width
      && this.y >= SAFE.y && this.y <= SAFE.y + SAFE.height;
    if (inSafe) {
      this.isInvulnerable = true;
      this.invulnerableUntil = Date.now() + 500;
      // Always regen in safe zone (3x rate, ignore combat cooldown)
      if (this.health < this.maxHealth) {
        this.health = Math.min(this.maxHealth, this.health + (this.regenRate * 3 * dt) / 1000);
      }
    }
  }

  gainXp(amount: number) {
    if (this.level >= MAX_LEVEL) {
      this.totalXp += amount;
      return;
    }
    const boosted = Math.floor(amount * this.xpMultiplier);
    this.xp += boosted;
    this.totalXp += boosted;

    while (this.xp >= this.maxXp && this.level < MAX_LEVEL) {
      this.xp -= this.maxXp;
      this.levelUp();
    }
    if (this.level >= MAX_LEVEL) this.xp = 0;
  }

  private levelUp() {
    this.level++;
    this.maxXp = xpForLevel(this.level);
    // Base HP boost on level
    const hpGain = 20;
    this.maxHealth += hpGain;
    this.health = Math.min(this.health + hpGain, this.maxHealth);
    this.radius = Math.min(this.radius + 0.4, 40);

    // Attribute point every level + bonus every 5 levels
    this.attributePoints += 1;
    if (this.level % 5 === 0) this.attributePoints += 1; // bonus every 5 levels
  }

  registerKill() {
    this.killStreak++;
    this.lastKillTime = Date.now();
    this.streakMultiplier = Math.min(3.0, 1.0 + this.killStreak * 0.15);
  }

  /** Grant bonus attribute point from enemy drop */
  grantAttributeDrop() {
    this.attributePoints += 1;
  }

  applyUpgrade(stat: UpgradeStat) {
    const current = this.stats[`${stat}Lvl` as keyof PlayerStats];
    if (current >= MAX_STAT_LVL) return;
    const cost = upgradeCost(current);
    if (this.attributePoints < cost) return;

    this.attributePoints -= cost;
    (this.stats as any)[`${stat}Lvl`] = current + 1;
    this.recalcStats();
  }

  private recalcStats() {
    const { strLvl, agiLvl, vitLvl, dexLvl, resLvl, lukLvl } = this.stats;

    // BASE stats (grow with base level too)
    this.bulletDamage = 22 + strLvl * 8 + Math.floor(strLvl / 5) * 5;
    this.speed = 4 + agiLvl * 0.35;
    // VIT: HP
    const vitHp = vitLvl * 50 + Math.floor(vitLvl / 5) * 30;
    const baseHp = 220 + (this.level - 1) * 20;
    const resHp = Math.floor(resLvl / 5) * 25;
    const newMax = baseHp + vitHp + resHp;
    if (newMax > this.maxHealth) {
      this.health += newMax - this.maxHealth;
    }
    this.maxHealth = newMax;
    // DEX: reload, bullet speed/range
    this.reloadTime = Math.max(150, 500 - dexLvl * 40 - Math.floor(agiLvl / 5) * 30);
    this.bulletSpeed = 8 + dexLvl * 0.5;
    this.bulletRange = 1.0 + dexLvl * 0.1;
    // RES: damage reduction
    this.armorReduction = Math.min(0.65, resLvl * 0.07);
    // LUK: crit + xp
    this.critChance = Math.min(0.60, lukLvl * 0.03 + Math.floor(lukLvl / 5) * 0.02);
    this.xpMultiplier = 1.0 + Math.floor(lukLvl / 5) * 0.20;
    // Regen from VIT
    this.regenRate = 2 + Math.floor(vitLvl / 5) * 3;
  }
}
