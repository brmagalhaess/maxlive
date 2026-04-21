import { Entity } from './Entity';
import { ENEMY_CONFIGS, GAME_CONFIG } from './constants';
import { MathUtils } from './utils';
import type { EnemyType, BossType } from './types';

const SAFE = GAME_CONFIG.SAFE_ZONE;

function isInSafeZone(x: number, y: number): boolean {
  return x >= SAFE.x && x <= SAFE.x + SAFE.width && y >= SAFE.y && y <= SAFE.y + SAFE.height;
}

export class Enemy extends Entity {
  type: EnemyType;
  level: number;
  xpValue: number;
  collisionDamage: number;
  attrDropChance: number;
  velocity: { x: number; y: number } = { x: 0, y: 0 };
  wanderAngle: number = 0;

  // Proportional XP tracking
  damageContributors: Map<string, number> = new Map();
  totalDamageDealt: number = 0;

  // AI state
  aiState: 'wander' | 'chase' | 'flee' | 'charge' | 'ranged' = 'wander';
  aiTarget: { x: number; y: number } | null = null;
  lastAbilityTime: number = 0;
  chargeCooldown: number = 3000;
  isCharging: boolean = false;

  constructor(id: string, x: number, y: number, type: EnemyType, level: number = 1) {
    const cfg = ENEMY_CONFIGS[type];
    // Scale stats with level, but CAP the radius growth to avoid invisible collision areas
    const statScale = 1 + (level - 1) * 0.15;
    const radiusScale = 1 + (level - 1) * 0.02; // Much slower radius growth
    const maxRadius = cfg.baseRadius * 1.8; // Never more than 1.8x base radius
    const actualRadius = Math.min(cfg.baseRadius * radiusScale, maxRadius);
    super(id, x, y, actualRadius);

    this.type = type;
    this.level = level;
    this.health = cfg.baseHealth * statScale;
    this.maxHealth = this.health;
    this.xpValue = Math.floor(cfg.baseXP * statScale);
    this.collisionDamage = cfg.baseDmg * statScale;
    this.attrDropChance = cfg.attrDropChance;
    this.speed = MathUtils.randomRange(0.5, 1.8);
    this.wanderAngle = Math.random() * Math.PI * 2;
  }

  takeDamage(amount: number, ownerId?: string) {
    this.health -= amount;
    if (ownerId) {
      const prev = this.damageContributors.get(ownerId) ?? 0;
      this.damageContributors.set(ownerId, prev + amount);
      this.totalDamageDealt += amount;
    }
    if (this.health <= 0 && !this.isDead) {
      this.isDead = true;
    }
  }

  update(dt: number, playerPositions?: Array<{ x: number; y: number; id: string }>) {
    if (this.isDead) return;

    // Don't enter safe zone
    const nearSafe = isInSafeZone(this.x + this.velocity.x * 3, this.y + this.velocity.y * 3);
    if (nearSafe) {
      this.wanderAngle += Math.PI * 0.3;
    }

    // AI behavior based on type
    switch (this.type) {
      case 'deer':  this.aiDeer(dt, playerPositions); break;
      case 'wolf':  this.aiWolf(dt, playerPositions); break;
      case 'peasant': this.aiPeasant(dt, playerPositions); break;
      case 'knight': this.aiKnight(dt, playerPositions); break;
      case 'dragon': this.aiDragon(dt, playerPositions); break;
      case 'titan':  this.aiTitan(dt, playerPositions); break;
    }

    this.x += this.velocity.x;
    this.y += this.velocity.y;

    // Clamp to world
    const buf = this.radius + 10;
    const W = GAME_CONFIG.WORLD_WIDTH;
    const H = GAME_CONFIG.WORLD_HEIGHT;
    if (this.x < buf || this.x > W - buf) this.wanderAngle = Math.PI - this.wanderAngle;
    if (this.y < buf || this.y > H - buf) this.wanderAngle = -this.wanderAngle;
    this.x = MathUtils.clamp(this.x, buf, W - buf);
    this.y = MathUtils.clamp(this.y, buf, H - buf);
    // Keep outside safe zone
    if (isInSafeZone(this.x, this.y)) {
      this.x = SAFE.x + SAFE.width + buf;
      this.y = SAFE.y + SAFE.height + buf;
    }
  }

  private nearestPlayer(playerPositions?: Array<{ x: number; y: number; id: string }>): { x: number; y: number; id: string; dist: number } | null {
    if (!playerPositions || playerPositions.length === 0) return null;
    let best: { x: number; y: number; id: string; dist: number } | null = null;
    for (const p of playerPositions) {
      const d = MathUtils.distance(this.x, this.y, p.x, p.y);
      if (!best || d < best.dist) best = { ...p, dist: d };
    }
    return best;
  }

  private moveToward(tx: number, ty: number, speed: number) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const mag = Math.sqrt(dx * dx + dy * dy);
    if (mag < 1) return;
    this.velocity.x = (dx / mag) * speed;
    this.velocity.y = (dy / mag) * speed;
  }

  private aiDeer(_dt: number, players?: Array<{ x: number; y: number; id: string }>) {
    const nearest = this.nearestPlayer(players);
    // Flee if player is close and deer is hurt
    if (nearest && nearest.dist < 250 && this.health < this.maxHealth * 0.6) {
      const dx = this.x - nearest.x;
      const dy = this.y - nearest.y;
      const mag = Math.sqrt(dx * dx + dy * dy);
      this.velocity.x = (dx / mag) * this.speed * 1.4;
      this.velocity.y = (dy / mag) * this.speed * 1.4;
    } else {
      this.wander();
    }
  }

  private aiWolf(_dt: number, players?: Array<{ x: number; y: number; id: string }>) {
    const nearest = this.nearestPlayer(players);
    if (nearest && nearest.dist < 380) {
      this.moveToward(nearest.x, nearest.y, this.speed * 1.2);
    } else {
      this.wander();
    }
  }

  private aiPeasant(_dt: number, players?: Array<{ x: number; y: number; id: string }>) {
    const nearest = this.nearestPlayer(players);
    // Keeps distance, shoots (handled in GameEngine)
    if (nearest && nearest.dist < 300) {
      if (nearest.dist < 140) {
        // Too close: back off
        const dx = this.x - nearest.x;
        const dy = this.y - nearest.y;
        const mag = Math.sqrt(dx * dx + dy * dy);
        this.velocity.x = (dx / mag) * this.speed * 0.8;
        this.velocity.y = (dy / mag) * this.speed * 0.8;
      } else {
        // Strafe
        this.wanderAngle += 0.03;
        this.velocity.x = Math.cos(this.wanderAngle) * this.speed * 0.5;
        this.velocity.y = Math.sin(this.wanderAngle) * this.speed * 0.5;
      }
      this.aiTarget = { x: nearest.x, y: nearest.y };
    } else {
      this.wander();
    }
  }

  private aiKnight(dt: number, players?: Array<{ x: number; y: number; id: string }>) {
    const nearest = this.nearestPlayer(players);
    if (nearest && nearest.dist < 450) {
      const now = Date.now();
      if (!this.isCharging && now - this.lastAbilityTime > this.chargeCooldown) {
        // Start charge
        this.isCharging = true;
        this.lastAbilityTime = now;
      }
      if (this.isCharging) {
        this.moveToward(nearest.x, nearest.y, this.speed * 3);
        if (nearest.dist < 40) this.isCharging = false;
        setTimeout(() => { this.isCharging = false; }, 800);
      } else {
        this.moveToward(nearest.x, nearest.y, this.speed * 0.9);
      }
    } else {
      this.wander();
    }
  }

  private aiDragon(_dt: number, players?: Array<{ x: number; y: number; id: string }>) {
    const nearest = this.nearestPlayer(players);
    if (nearest) {
      // Always chasing
      this.moveToward(nearest.x, nearest.y, this.speed);
      this.aiTarget = { x: nearest.x, y: nearest.y };
    } else {
      this.wander();
    }
  }

  private aiTitan(_dt: number, players?: Array<{ x: number; y: number; id: string }>) {
    const nearest = this.nearestPlayer(players);
    if (nearest) {
      this.moveToward(nearest.x, nearest.y, this.speed * 0.7);
    } else {
      this.wander();
    }
  }

  private wander() {
    if (Math.random() < 0.02) this.wanderAngle += (Math.random() - 0.5) * 1.2;
    this.velocity.x = Math.cos(this.wanderAngle) * this.speed;
    this.velocity.y = Math.sin(this.wanderAngle) * this.speed;
  }

  // Abstract draw implementation (placeholder — actual drawing in client)
  draw(_ctx: CanvasRenderingContext2D, _cx: number, _cy: number) {}
}

// ─── BOSS ENTITY ─────────────────────────────────────────────────────────────

export class BossEnemy extends Entity {
  bossType: BossType;
  level: number;
  xpValue: number;
  collisionDamage: number;

  damageContributors: Map<string, number> = new Map();
  totalDamageDealt: number = 0;

  // Boss abilities
  abilityTimer: number = 0;
  abilityInterval: number = 8000;  // every 8s uses ability
  currentAbility: number = 0;
  shieldActive: boolean = false;
  shieldUntil: number = 0;
  rageMode: boolean = false;

  velocity: { x: number; y: number } = { x: 0, y: 0 };

  constructor(id: string, x: number, y: number, type: BossType, level: number) {
    const baseHP = 5000 + level * 300;
    const radius = 55 + Math.min(level * 0.5, 20);
    super(id, x, y, radius);

    this.bossType = type;
    this.level = level;
    this.health = baseHP;
    this.maxHealth = baseHP;
    this.xpValue = Math.floor(baseHP * 0.8);
    this.collisionDamage = 40 + level * 3;
    this.speed = this.getBossBaseSpeed(type);
  }

  private getBossBaseSpeed(type: BossType): number {
    const speeds: Record<BossType, number> = {
      kraken: 1.2, demonKing: 1.0, frostGiant: 0.8, shadowReaper: 2.2,
      voidLeviathan: 0.6, ironColossus: 0.5, plagueWitch: 1.8,
      thunderDrake: 1.5, bloodMoon: 2.0, ancientGolem: 0.4,
    };
    return speeds[type] ?? 1.0;
  }

  takeDamage(amount: number, ownerId?: string) {
    if (this.shieldActive) amount = amount * 0.15; // Shield absorbs 85%
    this.health -= amount;
    if (ownerId) {
      const prev = this.damageContributors.get(ownerId) ?? 0;
      this.damageContributors.set(ownerId, prev + amount);
      this.totalDamageDealt += amount;
    }
    if (this.health <= 0 && !this.isDead) {
      this.isDead = true;
    }
    // Rage mode below 30% HP
    if (!this.rageMode && this.health < this.maxHealth * 0.3) {
      this.rageMode = true;
      this.speed *= 1.8;
      this.collisionDamage *= 1.5;
    }
  }

  update(dt: number, playerPositions?: Array<{ x: number; y: number; id: string }>): BossAbilityEvent | null {
    if (this.isDead) return null;

    // Shield cooldown
    if (this.shieldActive && Date.now() > this.shieldUntil) {
      this.shieldActive = false;
    }

    // Chase nearest player
    if (playerPositions && playerPositions.length > 0) {
      let nearest = playerPositions[0];
      let bestDist = MathUtils.distance(this.x, this.y, nearest.x, nearest.y);
      for (const p of playerPositions) {
        const d = MathUtils.distance(this.x, this.y, p.x, p.y);
        if (d < bestDist) { bestDist = d; nearest = p; }
      }
      const dx = nearest.x - this.x;
      const dy = nearest.y - this.y;
      const mag = Math.sqrt(dx * dx + dy * dy);
      if (mag > 1) {
        this.velocity.x = (dx / mag) * this.speed;
        this.velocity.y = (dy / mag) * this.speed;
      }
    }

    this.x += this.velocity.x;
    this.y += this.velocity.y;
    this.x = MathUtils.clamp(this.x, this.radius, GAME_CONFIG.WORLD_WIDTH - this.radius);
    this.y = MathUtils.clamp(this.y, this.radius, GAME_CONFIG.WORLD_HEIGHT - this.radius);

    // Ability timer
    this.abilityTimer += dt;
    if (this.abilityTimer >= this.abilityInterval) {
      this.abilityTimer = 0;
      return this.useAbility();
    }
    return null;
  }

  private useAbility(): BossAbilityEvent {
    const abilities = this.getBossAbilities();
    const ability = abilities[this.currentAbility % abilities.length];
    this.currentAbility++;

    if (ability === 'shield') {
      this.shieldActive = true;
      this.shieldUntil = Date.now() + 5000;
    }

    return { bossId: this.id, bossType: this.bossType, ability, x: this.x, y: this.y };
  }

  private getBossAbilities(): string[] {
    const abilitiesMap: Record<BossType, string[]> = {
      kraken:        ['tentacleWave', 'darkVortex', 'inkBlast', 'shield'],
      demonKing:     ['fireRain', 'summonMinions', 'demonSlash', 'hellGate'],
      frostGiant:    ['iceWave', 'freeze', 'iceSpike', 'blizzard'],
      shadowReaper:  ['shadowClone', 'teleport', 'shadowSlash', 'shield'],
      voidLeviathan: ['gravityWell', 'dimensionRift', 'voidBeam', 'shield'],
      ironColossus:  ['shockwave', 'ironCharge', 'earthquake', 'shield'],
      plagueWitch:   ['poisonCloud', 'curse', 'summonMinions', 'plagueBolt'],
      thunderDrake:  ['lightningBolt', 'thunderStorm', 'dragonBreath', 'electromagnet'],
      bloodMoon:     ['howl', 'lifeSteal', 'bloodRush', 'berserker'],
      ancientGolem:  ['rockThrow', 'earthquake', 'shield', 'stomp'],
    };
    return abilitiesMap[this.bossType] ?? ['shield'];
  }

  draw(_ctx: CanvasRenderingContext2D, _cx: number, _cy: number) {}
}

export interface BossAbilityEvent {
  bossId: string;
  bossType: BossType;
  ability: string;
  x: number;
  y: number;
}
