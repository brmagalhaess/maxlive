import { Entity } from './Entity';
import { COLORS, GAME_CONFIG } from './constants';
import { MathUtils } from './utils';
import { type ShipClass, type PlayerStats } from './types';

const SAFE = GAME_CONFIG.SAFE_ZONE;

export class Player extends Entity {
  level: number = 1;
  xp: number = 0;
  maxXp: number = 100;
  totalXp: number = 0;
  shipClass: ShipClass = 'base';

  keys: { [key: string]: boolean } = {};
  mouseX: number = 0;
  mouseY: number = 0;
  isFiring: boolean = false;
  lastShot: number = 0;
  reloadTime: number = 500;
  bulletDamage: number = 22;
  bulletSpeed: number = 8;
  bulletRange: number = 1.0;
  critChance: number = 0;

  name: string = '';
  onDeath: (() => void) | null = null;
  attributePoints: number = 0;
  isInvulnerable: boolean = false;
  killStreak: number = 0;
  collisionCooldowns: Map<string, number> = new Map();

  // Burst fire state for Destroyer
  burstCount: number = 0;
  burstTimer: number = 0;

  // Laser state
  laserFiring: boolean = false;
  laserAngle: number = 0;

  stats: PlayerStats = { strLvl: 0, agiLvl: 0, vitLvl: 0, dexLvl: 0, resLvl: 0, lukLvl: 0 };

  constructor(id: string, x: number, y: number, name: string = '') {
    super(id, x, y, 25);
    this.name = name;
    this.speed = 4;
    this.health = 220;
    this.maxHealth = 220;
  }

  takeDamage(amount: number) {
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0 && !this.isDead) {
      this.isDead = true;
      if (this.onDeath) this.onDeath();
    }
  }

  update(_dt: number) {
    if (this.isDead) return;
    this.angle = Math.atan2(this.mouseY - this.y, this.mouseX - this.x);
    this.x = MathUtils.clamp(this.x, this.radius, GAME_CONFIG.WORLD_WIDTH - this.radius);
    this.y = MathUtils.clamp(this.y, this.radius, GAME_CONFIG.WORLD_HEIGHT - this.radius);
  }

  gainXp(amount: number) {
    this.xp += amount;
    this.totalXp += amount;
    while (this.xp >= this.maxXp) {
      this.xp -= this.maxXp;
      this.levelUp();
    }
  }

  levelUp() {
    this.level++;
    this.maxXp = Math.floor(this.maxXp * 1.22);
    this.maxHealth += 20;
    this.health = Math.min(this.health + 30, this.maxHealth);
    this.radius = Math.min(this.radius + 0.4, 40);
    this.bulletDamage += 2;
  }

  isInSafeZone(): boolean {
    return this.x >= SAFE.x && this.x <= SAFE.x + SAFE.width
      && this.y >= SAFE.y && this.y <= SAFE.y + SAFE.height;
  }

  draw(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, isRemote: boolean = false, showHealthBar: boolean = true) {
    if (this.isDead) return;

    ctx.save();
    ctx.translate(centerX, centerY);

    // Invulnerability flash
    if (this.isInvulnerable) {
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(Date.now() / 70);
    }

    ctx.rotate(this.angle);

    const color = isRemote ? '#ff2266' : COLORS.PLAYER;
    ctx.shadowBlur = isRemote ? 28 : 22;
    ctx.shadowColor = color;

    switch (this.shipClass) {
      case 'base':      this.drawBase(ctx, color); break;
      case 'destroyer': this.drawDestroyer(ctx); break;
      case 'sniper':    this.drawSniper(ctx); break;
      case 'twin':      this.drawTwin(ctx); break;
      case 'shotgun':   this.drawShotgun(ctx); break;
      case 'laser':     this.drawLaser(ctx); break;
    }

    ctx.restore();

    // Name tag
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 6;
    ctx.shadowColor = isRemote ? '#ff2266' : '#00f2ff';
    ctx.fillStyle = isRemote ? '#ffaacc' : '#fff';
    ctx.font = `bold 12px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(isRemote ? `${this.name} [${this.level}]` : this.name, centerX, centerY - this.radius - 22);
    ctx.restore();

    // Health bar (local only)
    if (showHealthBar) {
      const bw = 60, bh = 7;
      const bx = centerX - bw / 2;
      const by = centerY - this.radius - 14;
      const pct = Math.max(0, this.health / this.maxHealth);
      const hue = Math.round(pct * 120);
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = `hsl(${hue},100%,50%)`;
      ctx.fillRect(bx, by, bw * pct, bh);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
    }
  }

  private drawBase(ctx: CanvasRenderingContext2D, color: string) {
    // Create gradient
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, this.radius);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = color;
    ctx.strokeStyle = '#aaffff';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(this.radius, 0);
    ctx.lineTo(-this.radius * 0.8, -this.radius * 0.7);
    ctx.lineTo(-this.radius * 0.32, 0);
    ctx.lineTo(-this.radius * 0.8, this.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Engine glow
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(-this.radius * 0.55, 0, this.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawDestroyer(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#ff4422';
    ctx.strokeStyle = '#ff8866';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#ff4422';

    // Wide hull
    ctx.beginPath();
    ctx.moveTo(this.radius * 1.2, -this.radius * 0.45);
    ctx.lineTo(this.radius * 1.2, this.radius * 0.45);
    ctx.lineTo(-this.radius, this.radius);
    ctx.lineTo(-this.radius, -this.radius);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Cannon
    ctx.fillStyle = '#ff6644';
    ctx.fillRect(10, -8, 50, 16);
    ctx.strokeRect(10, -8, 50, 16);
    ctx.fillStyle = '#ff8866';
    ctx.fillRect(54, -5, 12, 10);
  }

  private drawSniper(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#00ffcc';
    ctx.strokeStyle = '#88ffee';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00ffcc';

    // Slim body
    ctx.beginPath();
    ctx.moveTo(this.radius * 1.7, 0);
    ctx.lineTo(-this.radius * 0.8, -this.radius * 0.5);
    ctx.lineTo(-this.radius * 0.8, this.radius * 0.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Long barrel
    ctx.fillStyle = '#00ddaa';
    ctx.fillRect(-4, -3, 80, 6);
    ctx.strokeRect(-4, -3, 80, 6);
    // Scope
    ctx.beginPath();
    ctx.arc(40, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#00ffcc55';
    ctx.fill();
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private drawTwin(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#ffcc00';
    ctx.strokeStyle = '#ffee44';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#ffcc00';

    ctx.beginPath();
    ctx.roundRect(-this.radius * 0.9, -this.radius * 0.9, this.radius * 1.8, this.radius * 1.8, 8);
    ctx.fill(); ctx.stroke();

    // Twin barrels
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(8, -18, 38, 10); ctx.strokeRect(8, -18, 38, 10);
    ctx.fillRect(8,   8, 38, 10); ctx.strokeRect(8,   8, 38, 10);
  }

  private drawShotgun(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#aa44ff';
    ctx.strokeStyle = '#cc88ff';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#aa44ff';

    // Wide front spread shape
    ctx.beginPath();
    ctx.moveTo(this.radius, 0);
    ctx.lineTo(-this.radius * 0.6, -this.radius * 1.0);
    ctx.lineTo(-this.radius * 0.9, 0);
    ctx.lineTo(-this.radius * 0.6, this.radius * 1.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 3 short barrels
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = '#8833cc';
      ctx.fillRect(8, i * 14 - 4, 28, 8);
      ctx.strokeRect(8, i * 14 - 4, 28, 8);
    }
  }

  private drawLaser(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#00ff88';
    ctx.strokeStyle = '#88ffcc';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00ff88';

    ctx.beginPath();
    ctx.moveTo(this.radius * 1.5, 0);
    ctx.lineTo(-this.radius * 0.5, -this.radius * 0.6);
    ctx.lineTo(-this.radius * 0.8, 0);
    ctx.lineTo(-this.radius * 0.5, this.radius * 0.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Emitter
    const emitGrad = ctx.createRadialGradient(this.radius, 0, 0, this.radius, 0, 14);
    emitGrad.addColorStop(0, '#ffffff');
    emitGrad.addColorStop(0.5, '#00ff88');
    emitGrad.addColorStop(1, 'rgba(0,255,136,0)');
    ctx.fillStyle = emitGrad;
    ctx.beginPath();
    ctx.arc(this.radius, 0, 14, 0, Math.PI * 2);
    ctx.fill();
  }
}
