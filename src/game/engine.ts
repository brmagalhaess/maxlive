import { Player } from './Player';
import { Enemy, BossEnemy } from './Enemy';
import { Bullet } from './Bullet';
import { MathUtils } from './utils';
import { GAME_CONFIG, COLORS } from './constants';
import { type ShipClass, type BossType } from './types';
import { NetworkManager } from '../network/NetworkManager';

const SAFE = GAME_CONFIG.SAFE_ZONE;

interface BossState {
  id: string; x: number; y: number;
  h: number; m: number;
  type: BossType; level: number;
  shieldActive: boolean; rageMode: boolean;
}

interface Tombstone {
  x: number; y: number;
  bossType: BossType;
  nextSpawnAt: number;
}

export class GameEngine {
  player: Player;
  remotePlayers: Map<string, Player> = new Map();
  enemies: Enemy[] = [];
  bullets: Bullet[] = [];
  enemyBullets: Bullet[] = [];
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  networkManager: NetworkManager | null = null;

  private bossEntity: BossEnemy | null = null;
  private tombstone: Tombstone | null = null;

  private kingPlayerId: string | null = null;
  private kingPos: { x: number; y: number } | null = null;

  private bossActive: boolean = false;
  private bossNotification: { text: string; until: number } | null = null;
  private streakNotification: { streak: number; multiplier: number; until: number } | null = null;
  private attrDropNotification: { until: number } | null = null;

  // Level-up flash
  levelUpEffect: { active: boolean; level: number; until: number } = { active: false, level: 1, until: 0 };

  lastFrameTime: number = 0;

  onPlayerStateUpdate: (player: Player) => void = () => {};
  onEvolutionTrigger: (level: number) => void = () => {};
  onLevelUp: (level: number) => void = () => {};
  onAttributeGain: () => void = () => {};
  onBossStateChange: (alive: boolean) => void = () => {};

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    const id = `player-${Math.random().toString(36).substr(2, 9)}`;
    this.player = new Player(id, SAFE.x + 300, SAFE.y + 300);
    this.setupInput();
  }

  public initNetwork(playerName: string) {
    this.player.name = playerName;
    if (this.networkManager) this.networkManager.leave();
    this.networkManager = new NetworkManager(this, this.player.id, playerName);
  }

  public restart() {
    const id = `player-${Math.random().toString(36).substr(2, 9)}`;
    this.player = new Player(id, SAFE.x + 300, SAFE.y + 300);
    this.setupInput();
    this.bullets = []; this.enemyBullets = [];
    this.remotePlayers.clear(); this.enemies = [];
    this.kingPlayerId = null; this.kingPos = null;
    this.bossActive = false; this.bossEntity = null; this.tombstone = null;
    this.streakNotification = null; this.attrDropNotification = null;
    this.levelUpEffect = { active: false, level: 1, until: 0 };
    if (this.networkManager) { this.networkManager.leave(); this.networkManager = null; }
  }

  private setupInput() {
    // Remove old listeners by recreating them via flag
    window.onkeydown = (e) => { this.player.keys[e.code] = true; };
    window.onkeyup   = (e) => { this.player.keys[e.code] = false; };
    window.onmousemove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.player.mouseX = e.clientX - rect.left - this.canvas.width / 2 + this.player.x;
      this.player.mouseY = e.clientY - rect.top - this.canvas.height / 2 + this.player.y;
    };
    window.onmousedown = (e) => {
      // Don't fire if click is on UI element
      if ((e.target as HTMLElement).closest('[data-ui]')) return;
      this.player.isFiring = true;
    };
    window.onmouseup = () => { this.player.isFiring = false; };
  }

  // ─── Server Events ─────────────────────────────────────────────────────────

  public applyServerState(payload: any) {
    const me = payload.players.find((p: any) => p.id === this.player.id);
    if (me) {
      const oldLevel = this.player.level;
      this.player.level   = me.level;
      this.player.health  = me.health;
      this.player.maxHealth = me.maxHealth;
      this.player.totalXp = me.totalXp;
      this.player.xp      = me.xp ?? this.player.xp;
      this.player.maxXp   = me.maxXp ?? this.player.maxXp;
      this.player.attributePoints = me.attributePoints ?? 0;
      this.player.isInvulnerable  = me.isInvulnerable ?? false;
      this.player.killStreak      = me.streak ?? 0;
      if (me.stats) this.player.stats = me.stats;
      if (me.reloadTime) this.player.reloadTime = me.reloadTime;
      if (me.bulletDamage) this.player.bulletDamage = me.bulletDamage;
      if (me.bulletSpeed) this.player.bulletSpeed = me.bulletSpeed;
      if (me.critChance !== undefined) this.player.critChance = me.critChance;

      if (me.level > oldLevel && GAME_CONFIG.EVOLUTION_LEVELS.includes(me.level)) {
        this.onEvolutionTrigger(me.level);
      }
      this.onPlayerStateUpdate(this.player);
    }

    // Remote players + king
    const remoteIds = new Set<string>();
    let topXp = this.player.totalXp;
    this.kingPlayerId = this.player.id;
    this.kingPos = { x: this.player.x, y: this.player.y };

    payload.players.forEach((p: any) => {
      if (p.id === this.player.id) return;
      remoteIds.add(p.id);
      let remote = this.remotePlayers.get(p.id);
      if (!remote) { remote = new Player(p.id, p.x, p.y, p.name); this.remotePlayers.set(p.id, remote); }
      remote.x = p.x; remote.y = p.y; remote.angle = p.angle;
      remote.health = p.health; remote.maxHealth = p.maxHealth;
      remote.level = p.level; remote.totalXp = p.totalXp;
      remote.shipClass = p.shipClass as ShipClass;
      remote.isDead = p.isDead; remote.isInvulnerable = p.isInvulnerable ?? false;
      if (p.totalXp > topXp) { topXp = p.totalXp; this.kingPlayerId = p.id; this.kingPos = { x: p.x, y: p.y }; }
    });
    for (const id of this.remotePlayers.keys()) { if (!remoteIds.has(id)) this.remotePlayers.delete(id); }

    // Enemies
    this.enemies = payload.enemies.map((e: any) => {
      const enemy = new Enemy(e.id, e.x, e.y, e.t, e.l);
      enemy.health = e.h; enemy.maxHealth = e.m;
      if (e.r) enemy.radius = e.r; // Use server's collision radius for accurate visual
      return enemy;
    });

    // Player bullets
    this.bullets = payload.bullets?.map((b: any) => new Bullet(b.id, b.x, b.y, b.angle, 8, 0, '')) ?? [];

    // Enemy bullets
    this.enemyBullets = payload.enemyBullets?.map((b: any) => new Bullet(b.id, b.x, b.y, b.angle, 5, 0, 'enemy')) ?? [];

    // Boss
    if (payload.boss) {
      const bs: BossState = payload.boss;
      if (!this.bossEntity || this.bossEntity.id !== bs.id) {
        this.bossEntity = new BossEnemy(bs.id, bs.x, bs.y, bs.type, bs.level);
      }
      this.bossEntity.x = bs.x; this.bossEntity.y = bs.y;
      this.bossEntity.health = bs.h; this.bossEntity.maxHealth = bs.m;
      this.bossEntity.shieldActive = bs.shieldActive;
      this.bossEntity.rageMode = bs.rageMode;
      this.bossActive = true;
    } else {
      this.bossActive = false;
      this.bossEntity = null;
    }

    // Tombstone
    if (payload.tombstone) this.tombstone = payload.tombstone;

    // Update king pos for local player
    if (this.kingPlayerId === this.player.id) this.kingPos = { x: this.player.x, y: this.player.y };
  }

  public handleServerDeath(payload: any) {
    this.player.isDead = true;
    this.player.level = payload.level;
    this.player.totalXp = payload.totalXp;
    if (this.player.onDeath) this.player.onDeath();
  }

  public handleLevelUp(payload: any) {
    this.levelUpEffect = { active: true, level: payload.level, until: Date.now() + 2500 };
    this.onLevelUp(payload.level);
    // Auto-open attributes menu if player has points
    if (payload.attributePoints && payload.attributePoints > 0) {
      this.onAttributeGain();
    }
  }

  public handleBossSpawn(payload: any) {
    this.bossActive = true;
    this.bossNotification = {
      text: `⚠️ MVP APARECEU! — ${String(payload.bossType ?? 'BOSS').toUpperCase()} Nível ${payload.level}`,
      until: Date.now() + 8000
    };
    this.onBossStateChange(true);
  }

  public handleBossDefeat(payload: any) {
    this.bossActive = false;
    this.bossEntity = null;
    this.tombstone = payload.tombstone ?? null;
    this.bossNotification = { text: '🏆 MVP DERROTADO! Túmulo permanecerá por 30 min.', until: Date.now() + 6000 };
    this.onBossStateChange(false);
  }

  public handleBossAbility(payload: any) {
    this.bossNotification = { text: `💀 Boss usa ${payload.ability}!`, until: Date.now() + 3000 };
  }

  public handleKillStreak(payload: any) {
    this.streakNotification = { streak: payload.streak, multiplier: payload.multiplier, until: Date.now() + 4000 };
  }

  public handleAttrDrop() {
    this.attrDropNotification = { until: Date.now() + 2500 };
    this.onAttributeGain();
  }

  public handleTombstone(payload: Tombstone) {
    this.tombstone = payload;
    this.onBossStateChange(false);
  }

  public handleTombstoneClear() {
    this.tombstone = null;
  }

  // ─── Main Loop ────────────────────────────────────────────────────────────

  update(time: number) {
    if (this.player.isDead) return;
    this.lastFrameTime = time;

    // Movement
    if (this.player.keys['KeyW'] || this.player.keys['ArrowUp'])    this.player.y -= this.player.speed;
    if (this.player.keys['KeyS'] || this.player.keys['ArrowDown'])  this.player.y += this.player.speed;
    if (this.player.keys['KeyA'] || this.player.keys['ArrowLeft'])  this.player.x -= this.player.speed;
    if (this.player.keys['KeyD'] || this.player.keys['ArrowRight']) this.player.x += this.player.speed;

    this.player.x = MathUtils.clamp(this.player.x, this.player.radius, GAME_CONFIG.WORLD_WIDTH - this.player.radius);
    this.player.y = MathUtils.clamp(this.player.y, this.player.radius, GAME_CONFIG.WORLD_HEIGHT - this.player.radius);
    this.player.angle = Math.atan2(this.player.mouseY - this.player.y, this.player.mouseX - this.player.x);

    if (this.kingPlayerId === this.player.id) this.kingPos = { x: this.player.x, y: this.player.y };

    if (this.networkManager) this.networkManager.updatePresence();

    const inSafe = this.player.isInSafeZone();
    if (this.player.isFiring && !inSafe && Date.now() - this.player.lastShot > this.player.reloadTime) {
      this.fireBullet();
    }

    this.draw();
  }

  private fireBullet() {
    const time = Date.now();
    const ox = Math.cos(this.player.angle) * (this.player.radius + 8);
    const oy = Math.sin(this.player.angle) * (this.player.radius + 8);

    const shoot = (angleOffset = 0, dmgMult = 1) => {
      const angle = this.player.angle + angleOffset;
      const isCrit = Math.random() < this.player.critChance;
      const damage = this.player.bulletDamage * dmgMult * (isCrit ? 2 : 1);
      const bd = {
        id: `b-${this.player.id}-${time}-${angleOffset}`,
        x: this.player.x + ox, y: this.player.y + oy,
        angle, speed: this.player.bulletSpeed, damage, ownerId: this.player.id
      };
      if (this.networkManager) this.networkManager.broadcastShoot(bd);
    };

    switch (this.player.shipClass) {
      case 'twin':
        shoot(-0.11); shoot(0.11); break;
      case 'shotgun':
        shoot(-0.35, 0.7); shoot(-0.17, 0.9); shoot(0, 1); shoot(0.17, 0.9); shoot(0.35, 0.7); break;
      case 'destroyer':
        // Burst: 3 bullets in quick sequence
        shoot(0, 1.1);
        setTimeout(() => shoot(0, 1.1), 120);
        setTimeout(() => shoot(0, 1.1), 240);
        break;
      case 'laser':
        // Laser fires continuous thin beams (very fast small bullets)
        shoot(0, 0.5);
        break;
      default:
        shoot();
    }
    this.player.lastShot = time;
  }

  // ─── Drawing ─────────────────────────────────────────────────────────────

  draw() {
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;

    ctx.fillStyle = '#060612';
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(cw / 2 - this.player.x, ch / 2 - this.player.y);

    this.drawGrid(ctx);
    this.drawSafeZone(ctx);

    // World border
    ctx.strokeStyle = '#1122ff';
    ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, GAME_CONFIG.WORLD_WIDTH, GAME_CONFIG.WORLD_HEIGHT);

    // Tombstone
    if (this.tombstone) this.drawTombstone(ctx, this.tombstone);

    this.enemies.forEach(e  => e.draw(ctx, e.x, e.y));
    this.bullets.forEach(b  => b.draw(ctx, b.x, b.y));
    this.enemyBullets.forEach(b => b.draw(ctx, b.x, b.y, '#ff4422'));

    // Boss with MVP label
    if (this.bossEntity) {
      this.bossEntity.draw(ctx, this.bossEntity.x, this.bossEntity.y);
      // MVP label above boss
      ctx.save();
      ctx.translate(this.bossEntity.x, this.bossEntity.y);
      const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 200);
      ctx.shadowBlur = 20 * pulse;
      ctx.shadowColor = '#ff0000';
      ctx.fillStyle = '#ff3344';
      ctx.font = 'bold 22px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ MVP', 0, -this.bossEntity.radius - 28);
      // Boss name
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.fillText(`Lv${this.bossEntity.level}`, 0, -this.bossEntity.radius - 12);
      ctx.restore();
    }

    this.remotePlayers.forEach(p => { if (!p.isDead) p.draw(ctx, p.x, p.y, true, false); });
    this.player.draw(ctx, this.player.x, this.player.y, false, true);

    // Level-up effect ON the player character
    if (this.levelUpEffect.active && Date.now() < this.levelUpEffect.until) {
      const remaining = (this.levelUpEffect.until - Date.now()) / 2500;
      const alpha = Math.min(1, remaining * 2);
      ctx.save();
      ctx.translate(this.player.x, this.player.y);

      // Expanding golden ring
      const ringRadius = this.player.radius + 15 + (1 - remaining) * 40;
      ctx.globalAlpha = alpha * 0.7;
      ctx.strokeStyle = '#ffcc00';
      ctx.shadowBlur = 25;
      ctx.shadowColor = '#ffcc00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner glow
      ctx.globalAlpha = alpha * 0.3;
      const glow = ctx.createRadialGradient(0, 0, this.player.radius * 0.5, 0, 0, this.player.radius + 20);
      glow.addColorStop(0, 'rgba(255,220,0,0.6)');
      glow.addColorStop(1, 'rgba(255,220,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, this.player.radius + 20, 0, Math.PI * 2);
      ctx.fill();

      // Sparkle particles
      ctx.globalAlpha = alpha;
      for (let i = 0; i < 8; i++) {
        const angle = (Date.now() / 300 + i * Math.PI / 4) % (Math.PI * 2);
        const dist = this.player.radius + 10 + Math.sin(Date.now() / 200 + i) * 8;
        const px = Math.cos(angle) * dist;
        const py = Math.sin(angle) * dist;
        ctx.fillStyle = '#ffee88';
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating text above character
      const float = (1 - remaining) * 30;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffcc00';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#ffaa00';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⬆ NÍVEL ${this.levelUpEffect.level}!`, 0, -this.player.radius - 30 - float);

      // Attribute points hint
      if (this.player.attributePoints > 0) {
        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#ffffff';
        ctx.fillText(`+${this.player.attributePoints} ponto(s) — [O] p/ usar`, 0, -this.player.radius - 14 - float);
      }

      ctx.restore();
    }

    ctx.restore();

    this.drawOverlay(ctx, cw, ch);
  }

  private drawGrid(ctx: CanvasRenderingContext2D) {
    ctx.strokeStyle = '#0d0d1e';
    ctx.lineWidth = 1;
    for (let x = 0; x <= GAME_CONFIG.WORLD_WIDTH; x += GAME_CONFIG.GRID_SIZE) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, GAME_CONFIG.WORLD_HEIGHT); ctx.stroke();
    }
    for (let y = 0; y <= GAME_CONFIG.WORLD_HEIGHT; y += GAME_CONFIG.GRID_SIZE) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(GAME_CONFIG.WORLD_WIDTH, y); ctx.stroke();
    }
  }

  private drawSafeZone(ctx: CanvasRenderingContext2D) {
    const { x, y, width, height } = GAME_CONFIG.SAFE_ZONE;
    const t = Date.now() / 1000;

    // Fill
    ctx.fillStyle = COLORS.SAFE_ZONE;
    ctx.fillRect(x, y, width, height);

    // Animated border
    const alpha = 0.4 + 0.3 * Math.sin(t * 2);
    ctx.strokeStyle = `rgba(0, 255, 100, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 8]);
    ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
    ctx.setLineDash([]);

    // Label
    ctx.fillStyle = `rgba(0, 255, 100, ${0.6 + 0.2 * Math.sin(t)})`;
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowBlur = 12; ctx.shadowColor = '#00ff88';
    ctx.fillText('⛺ ZONA DE DESCANSO', x + width / 2, y + height / 2 - 12);
    ctx.font = '12px Inter, sans-serif';
    ctx.fillStyle = 'rgba(0,255,100,0.55)';
    ctx.fillText('Sem dano • Sem combate', x + width / 2, y + height / 2 + 12);
    ctx.shadowBlur = 0;
  }

  private drawTombstone(ctx: CanvasRenderingContext2D, ts: Tombstone) {
    const t = Date.now() / 1000;
    const timeLeft = Math.max(0, ts.nextSpawnAt - Date.now());
    const mins = Math.floor(timeLeft / 60000);
    const secs = Math.floor((timeLeft % 60000) / 1000);

    ctx.save();
    ctx.translate(ts.x, ts.y);

    // Tombstone shape
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#8800ff';

    // Stone
    const sg = ctx.createLinearGradient(0, -40, 0, 20);
    sg.addColorStop(0, '#665544'); sg.addColorStop(1, '#332211');
    ctx.fillStyle = sg;
    ctx.strokeStyle = '#aa8866'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-20, -10, 40, 30, 3);
    ctx.fill(); ctx.stroke();

    // Arch top
    ctx.beginPath();
    ctx.arc(0, -10, 20, Math.PI, 0);
    ctx.fill(); ctx.stroke();

    // RIP text
    ctx.fillStyle = '#ddbbaa';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('R.I.P.', 0, -15);
    ctx.font = '7px monospace';
    ctx.fillText(ts.bossType, 0, -5);
    ctx.fillStyle = 'rgba(255,150,50,0.8)';
    ctx.fillText('reaparece:', 0, 6);
    ctx.fillText(`${mins}m${secs}s`, 0, 16);

    // Floating skull
    const yOff = Math.sin(t * 2) * 4;
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💀', 0, -42 + yOff);

    ctx.restore();
  }

  private drawOverlay(ctx: CanvasRenderingContext2D, cw: number, ch: number) {
    // Level-up effect — drawn ON the character, not as screen overlay
    if (this.levelUpEffect.active && Date.now() < this.levelUpEffect.until) {
      // No fullscreen overlay — the effect is drawn in drawLevelUpOnPlayer() during the render pass
    } else if (this.levelUpEffect.active && Date.now() >= this.levelUpEffect.until) {
      this.levelUpEffect.active = false;
    }

    // Boss notification
    if (this.bossNotification && Date.now() < this.bossNotification.until) {
      const alive = (this.bossNotification.until - Date.now()) / 8000;
      ctx.save();
      ctx.globalAlpha = Math.min(1, alive * 8);
      ctx.fillStyle = this.bossActive ? `rgba(200,0,0,${0.6 + 0.4 * Math.sin(Date.now()/300)})` : '#00ff88';
      ctx.font = 'bold 17px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 18; ctx.shadowColor = this.bossActive ? '#ff0000' : '#00ff88';
      ctx.fillText(this.bossNotification.text, cw / 2, 55);
      ctx.restore();
    }

    // Kill streak
    if (this.streakNotification && Date.now() < this.streakNotification.until) {
      const p = (this.streakNotification.until - Date.now()) / 4000;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = '#ffcc00';
      ctx.font = 'bold 22px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 22; ctx.shadowColor = '#ffaa00';
      ctx.fillText(`🔥 KILL STREAK ×${this.streakNotification.streak}! XP ×${this.streakNotification.multiplier.toFixed(1)}`, cw / 2, ch / 2 - 140);
      ctx.restore();
    }

    // Attr drop
    if (this.attrDropNotification && Date.now() < this.attrDropNotification.until) {
      const p = (this.attrDropNotification.until - Date.now()) / 2500;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = '#00ff88';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 18; ctx.shadowColor = '#00ff88';
      ctx.fillText('✨ +1 PONTO DE ATRIBUTO GANHO!', cw / 2, ch / 2 - 100);
      ctx.restore();
    }

    // Safe zone indicator — TOP of screen
    if (this.player.isInSafeZone()) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,255,100,0.9)';
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 12; ctx.shadowColor = '#00ff88';
      ctx.fillText('⛺ ZONA SEGURA — Você não pode ser atacado aqui | HP regenerando', cw / 2, 40);
      ctx.restore();
    }

    // Spawn invulnerability
    if (this.player.isInvulnerable && !this.player.isInSafeZone()) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🛡️ INVULNERÁVEL...', cw / 2, ch - 55);
      ctx.restore();
    }

    // Online indicator
    if (this.networkManager) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,242,255,0.4)';
      ctx.font = '11px Inter, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`Online: ${this.remotePlayers.size + 1}`, cw - 14, ch - 16);
      ctx.restore();
    }

    // King arrow
    if (this.kingPos && this.kingPlayerId !== this.player.id) {
      this.drawKingArrow(ctx, cw, ch);
    }

    this.drawMinimap(ctx, cw, ch);
  }

  private drawKingArrow(ctx: CanvasRenderingContext2D, cw: number, ch: number) {
    if (!this.kingPos) return;
    const sx = (this.kingPos.x - this.player.x) + cw / 2;
    const sy = (this.kingPos.y - this.player.y) + ch / 2;
    const margin = 100;
    if (sx > margin && sx < cw - margin && sy > margin && sy < ch - margin) return;

    const dx = sx - cw / 2;
    const dy = sy - ch / 2;
    const angle = Math.atan2(dy, dx);
    const pad = 64;
    const halfW = cw / 2 - pad, halfH = ch / 2 - pad;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const t = Math.min(Math.abs(halfW / cos), Math.abs(halfH / sin));
    const arrowX = cw / 2 + cos * t;
    const arrowY = ch / 2 + sin * t;

    ctx.save();
    ctx.translate(arrowX, arrowY);
    ctx.rotate(angle);
    const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 280);
    ctx.shadowBlur = 20 * pulse; ctx.shadowColor = '#ffcc00';
    ctx.fillStyle = `rgba(255,200,0,${pulse})`;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(18, 0); ctx.lineTo(-10, -10); ctx.lineTo(-5, 0); ctx.lineTo(-10, 10);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.rotate(-angle);
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👑', 0, -22);
    ctx.restore();
  }

  private drawMinimap(ctx: CanvasRenderingContext2D, cw: number, ch: number) {
    const SZ = 160, PAD = 16;
    const mx = cw - SZ - PAD, my = ch - SZ - PAD;
    const sx = SZ / GAME_CONFIG.WORLD_WIDTH;
    const sy = SZ / GAME_CONFIG.WORLD_HEIGHT;

    ctx.save();

    // Background
    ctx.fillStyle = 'rgba(6,6,18,0.85)';
    ctx.strokeStyle = 'rgba(0,242,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(mx, my, SZ, SZ, 8); ctx.fill(); ctx.stroke();

    ctx.beginPath(); ctx.roundRect(mx, my, SZ, SZ, 8); ctx.clip();

    // Safe zone on minimap (green corner)
    ctx.fillStyle = 'rgba(0,200,80,0.3)';
    ctx.fillRect(mx, my, GAME_CONFIG.SAFE_ZONE.width * sx, GAME_CONFIG.SAFE_ZONE.height * sy);

    // Tombstone
    if (this.tombstone) {
      const tx = mx + this.tombstone.x * sx;
      const ty = my + this.tombstone.y * sy;
      ctx.fillStyle = '#aa6633';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💀', tx, ty + 4);
    }

    // Enemies
    ctx.fillStyle = 'rgba(255,50,50,0.5)';
    for (const e of this.enemies) {
      ctx.beginPath(); ctx.arc(mx + e.x * sx, my + e.y * sy, 1.5, 0, Math.PI * 2); ctx.fill();
    }

    // Boss location hidden — player must find the MVP

    // Remote players
    this.remotePlayers.forEach(p => {
      if (p.isDead) return;
      const isKing = p.id === this.kingPlayerId;
      const px = mx + p.x * sx, py = my + p.y * sy;
      ctx.fillStyle = isKing ? '#ffcc00' : 'rgba(255,80,120,0.85)';
      ctx.beginPath(); ctx.arc(px, py, isKing ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
      if (isKing) {
        ctx.font = '9px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('👑', px, py - 5);
      }
    });

    // Local player
    const ppx = mx + this.player.x * sx, ppy = my + this.player.y * sy;
    ctx.fillStyle = '#00f2ff';
    ctx.shadowBlur = 8; ctx.shadowColor = '#00f2ff';
    ctx.beginPath(); ctx.arc(ppx, ppy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // FOV rect
    const fovW = this.canvas.width * sx, fovH = this.canvas.height * sy;
    ctx.strokeStyle = 'rgba(0,242,255,0.25)'; ctx.lineWidth = 1;
    ctx.strokeRect(ppx - fovW / 2, ppy - fovH / 2, fovW, fovH);

    ctx.restore();

    // Label
    ctx.save();
    ctx.fillStyle = 'rgba(0,242,255,0.5)';
    ctx.font = '10px Inter, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('MINIMAPA', cw - PAD, ch - SZ - PAD - 4);
    ctx.restore();
  }
}
