import { Entity } from './Entity';
import type { EnemyType, BossType } from './types';

export class Enemy extends Entity {
  type: EnemyType;
  level: number;
  velocity: { x: number; y: number } = { x: 0, y: 0 };

  constructor(id: string, x: number, y: number, type: EnemyType, level: number = 1) {
    super(id, x, y, 20);
    this.type = type;
    this.level = level;
  }

  update(_dt: number) {}

  draw(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
    if (this.isDead) return;
    ctx.save();
    ctx.translate(cx, cy);

    // Level badge
    ctx.fillStyle = this.getLevelColor();
    ctx.font = `bold 10px Inter, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`Lv${this.level}`, 0, -this.radius - 14);

    // Health bar
    const bw = this.radius * 2.2;
    const hpPct = Math.max(0, this.health / this.maxHealth);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-bw / 2, -this.radius - 10, bw, 5);
    const hue = Math.round(hpPct * 120);
    ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
    ctx.fillRect(-bw / 2, -this.radius - 10, bw * hpPct, 5);

    switch (this.type) {
      case 'deer':    this.drawDeer(ctx); break;
      case 'wolf':    this.drawWolf(ctx); break;
      case 'peasant': this.drawPeasant(ctx); break;
      case 'knight':  this.drawKnight(ctx); break;
      case 'dragon':  this.drawDragon(ctx); break;
      case 'titan':   this.drawTitan(ctx); break;
    }
    ctx.restore();
  }

  private getLevelColor() {
    if (this.level <= 3) return '#88ffaa';
    if (this.level <= 8) return '#ffee88';
    if (this.level <= 15) return '#ffaa00';
    if (this.level <= 25) return '#ff6600';
    return '#ff2200';
  }

  private drawDeer(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 400;
    // Animated walking: slight body bob
    ctx.save();
    ctx.translate(0, Math.sin(t) * 1.5);

    ctx.shadowBlur = 12;
    ctx.shadowColor = '#cc9944';

    // Body (warm brown with gradient)
    const bGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, this.radius);
    bGrad.addColorStop(0, '#e8a84a');
    bGrad.addColorStop(1, '#886633');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#ffcc88';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.radius, this.radius * 0.7, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Head
    ctx.fillStyle = '#dd9933';
    ctx.beginPath();
    ctx.arc(this.radius * 0.8, -this.radius * 0.35, this.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(this.radius * 0.95, -this.radius * 0.42, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.radius * 0.94, -this.radius * 0.43, 1, 0, Math.PI * 2);
    ctx.fill();

    // Antlers (animated)
    const antAng = Math.sin(t * 0.5) * 0.05;
    ctx.save();
    ctx.translate(this.radius * 0.8, -this.radius * 0.75);
    ctx.rotate(antAng);
    ctx.strokeStyle = '#664422';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, 0); ctx.lineTo(-8, -16); ctx.moveTo(-8, -16); ctx.lineTo(-14, -10);
    ctx.moveTo(-8, -16); ctx.lineTo(-2, -12);
    ctx.moveTo(4, 0); ctx.lineTo(8, -16); ctx.moveTo(8, -16); ctx.lineTo(14, -10);
    ctx.moveTo(8, -16); ctx.lineTo(2, -12);
    ctx.stroke();
    ctx.restore();

    // Legs (animated)
    ctx.strokeStyle = '#aa7733';
    ctx.lineWidth = 3;
    const legOff = Math.sin(t * 2) * 5;
    [[-this.radius*0.3, -this.radius*0.6],[this.radius*0.3, -this.radius*0.6],
     [-this.radius*0.3, this.radius*0.6],[this.radius*0.3, this.radius*0.6]].forEach(([lx, ly], i) => {
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + (i % 2 === 0 ? -legOff : legOff), ly + 14);
      ctx.stroke();
    });

    ctx.restore();
  }

  private drawWolf(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 300;
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.shadowColor = '#555577';

    // Body
    const bGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, this.radius);
    bGrad.addColorStop(0, '#8888aa');
    bGrad.addColorStop(1, '#333355');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#aaaacc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.radius, this.radius * 0.75, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Head
    ctx.fillStyle = '#777799';
    ctx.beginPath();
    ctx.arc(this.radius * 0.85, -this.radius * 0.3, this.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Snout
    ctx.fillStyle = '#555566';
    ctx.beginPath();
    ctx.ellipse(this.radius * 1.15, -this.radius * 0.28, this.radius * 0.22, this.radius * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (glowing)
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ffcc00';
    ctx.fillStyle = '#ffaa00';
    ctx.beginPath(); ctx.arc(this.radius * 0.82, -this.radius * 0.42, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(this.radius * 0.98, -this.radius * 0.42, 3, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // Tail (animated wag)
    const tailAng = Math.sin(t) * 0.5;
    ctx.save();
    ctx.translate(-this.radius * 0.9, 0);
    ctx.rotate(tailAng);
    ctx.strokeStyle = '#666688';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -12); ctx.stroke();
    ctx.restore();

    // Ears
    ctx.fillStyle = '#777799';
    ctx.beginPath();
    ctx.moveTo(this.radius * 0.75, -this.radius * 0.7);
    ctx.lineTo(this.radius * 0.65, -this.radius - 5);
    ctx.lineTo(this.radius * 0.9, -this.radius * 0.7);
    ctx.closePath(); ctx.fill();

    ctx.restore();
  }

  private drawPeasant(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#cc9955';

    // Cloak
    const cGrad = ctx.createLinearGradient(0, -this.radius, 0, this.radius);
    cGrad.addColorStop(0, '#8855aa');
    cGrad.addColorStop(1, '#442266');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = '#bb88dd';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -this.radius);
    ctx.lineTo(this.radius * 0.7, this.radius * 0.4);
    ctx.quadraticCurveTo(0, this.radius * 0.8, -this.radius * 0.7, this.radius * 0.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Hood
    ctx.fillStyle = '#9966bb';
    ctx.beginPath();
    ctx.arc(0, -this.radius * 0.45, this.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = '#ddb988';
    ctx.beginPath();
    ctx.arc(0, -this.radius * 0.48, this.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();

    // Staff
    ctx.strokeStyle = '#885522';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.radius * 0.5, -this.radius * 0.3);
    ctx.lineTo(this.radius * 0.5, this.radius * 0.9);
    ctx.stroke();

    // Orb on staff
    ctx.shadowBlur = 14;
    ctx.shadowColor = '#ff8800';
    ctx.fillStyle = '#ff9900';
    ctx.beginPath();
    ctx.arc(this.radius * 0.5, -this.radius * 0.35, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawKnight(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.shadowBlur = 22;
    ctx.shadowColor = '#4455ff';

    // Armor body
    const aGrad = ctx.createLinearGradient(-this.radius, 0, this.radius, 0);
    aGrad.addColorStop(0, '#446688');
    aGrad.addColorStop(0.5, '#88aacc');
    aGrad.addColorStop(1, '#446688');
    ctx.fillStyle = aGrad;
    ctx.strokeStyle = '#aaccff';
    ctx.lineWidth = 2;

    // Torso
    ctx.beginPath();
    ctx.roundRect(-this.radius * 0.6, -this.radius * 0.5, this.radius * 1.2, this.radius, 6);
    ctx.fill(); ctx.stroke();

    // Helmet
    ctx.fillStyle = '#5577aa';
    ctx.beginPath();
    ctx.arc(0, -this.radius * 0.65, this.radius * 0.42, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Visor
    ctx.fillStyle = '#2244aa';
    ctx.beginPath();
    ctx.roundRect(-this.radius * 0.25, -this.radius * 0.75, this.radius * 0.5, this.radius * 0.2, 3);
    ctx.fill();

    // Sword
    ctx.save();
    ctx.rotate(-0.4);
    ctx.translate(this.radius * 0.6, -this.radius * 0.2);
    ctx.strokeStyle = '#cceeff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -this.radius * 1.4); ctx.stroke();
    // Cross guard
    ctx.strokeStyle = '#aabb88';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-10, -this.radius * 0.55); ctx.lineTo(10, -this.radius * 0.55); ctx.stroke();
    ctx.restore();

    // Shield
    ctx.save();
    ctx.translate(-this.radius * 0.65, 0);
    ctx.fillStyle = '#3355aa';
    ctx.strokeStyle = '#7799cc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -16, 24, 32, 4);
    ctx.fill(); ctx.stroke();
    // Emblem
    ctx.fillStyle = '#aaddff';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', 0, 6);
    ctx.restore();

    ctx.restore();
  }

  private drawDragon(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 500;
    ctx.save();
    ctx.shadowBlur = 30;
    ctx.shadowColor = '#ff4400';

    // Wing animation
    const wingFlap = Math.sin(t * 2) * 0.15;

    // Left wing
    ctx.save();
    ctx.translate(-this.radius * 0.3, -this.radius * 0.2);
    ctx.rotate(-0.5 + wingFlap);
    const wgL = ctx.createLinearGradient(0, 0, -this.radius * 1.4, -this.radius * 0.8);
    wgL.addColorStop(0, 'rgba(220,60,0,0.8)');
    wgL.addColorStop(1, 'rgba(180,30,0,0.3)');
    ctx.fillStyle = wgL;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-this.radius * 1.6, -this.radius * 0.9);
    ctx.lineTo(-this.radius * 0.8, this.radius * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Right wing
    ctx.save();
    ctx.translate(this.radius * 0.3, -this.radius * 0.2);
    ctx.rotate(0.5 - wingFlap);
    const wgR = ctx.createLinearGradient(0, 0, this.radius * 1.4, -this.radius * 0.8);
    wgR.addColorStop(0, 'rgba(220,60,0,0.8)');
    wgR.addColorStop(1, 'rgba(180,30,0,0.3)');
    ctx.fillStyle = wgR;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(this.radius * 1.6, -this.radius * 0.9);
    ctx.lineTo(this.radius * 0.8, this.radius * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Body
    const bGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, this.radius);
    bGrad.addColorStop(0, '#ff5500');
    bGrad.addColorStop(1, '#880000');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#ff8844';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.radius, this.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Head
    ctx.fillStyle = '#dd3300';
    ctx.beginPath();
    ctx.arc(this.radius * 0.9, -this.radius * 0.2, this.radius * 0.38, 0, Math.PI * 2);
    ctx.fill();

    // Dragon eyes (glowing)
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ffcc00';
    ctx.fillStyle = '#ffcc00';
    ctx.beginPath(); ctx.arc(this.radius * 1.0, -this.radius * 0.3, 4, 0, Math.PI * 2); ctx.fill();

    // Fire breath particles
    for (let i = 0; i < 3; i++) {
      const fx = this.radius * 1.2 + i * 10;
      const fy = -this.radius * 0.15 + Math.sin(t * 3 + i) * 6;
      const fSz = 5 - i;
      ctx.shadowColor = '#ff8800';
      ctx.fillStyle = `rgba(255,${150 - i*40},0,${0.8 - i*0.2})`;
      ctx.beginPath();
      ctx.arc(fx, fy, fSz, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawTitan(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 600;
    ctx.save();
    ctx.shadowBlur = 40;
    ctx.shadowColor = '#aa00ff';

    // Outer energy ring
    ctx.strokeStyle = `rgba(170, 0, 255, ${0.4 + 0.3 * Math.sin(t)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
    ctx.stroke();

    // Body segments
    const segCount = 8;
    for (let i = 0; i < segCount; i++) {
      const a = (i / segCount) * Math.PI * 2 + t * 0.5;
      const sx = Math.cos(a) * this.radius * 0.72;
      const sy = Math.sin(a) * this.radius * 0.72;
      ctx.fillStyle = `hsl(${270 + i * 15}, 80%, ${30 + i * 3}%)`;
      ctx.beginPath();
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Core
    const cGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, this.radius * 0.5);
    cGrad.addColorStop(0, '#ffffff');
    cGrad.addColorStop(0.4, '#cc44ff');
    cGrad.addColorStop(1, '#440088');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = '#ee88ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Spikes
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.3;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = '#9900cc';
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.55, 0);
      ctx.lineTo(this.radius * 0.85, -5);
      ctx.lineTo(this.radius * 0.85, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

// ─── BOSS CLIENT RENDERING ────────────────────────────────────────────────────

export class BossEnemy extends Entity {
  bossType: BossType;
  level: number;
  shieldActive: boolean = false;
  rageMode: boolean = false;

  constructor(id: string, x: number, y: number, type: BossType, level: number) {
    super(id, x, y, 65);
    this.bossType = type;
    this.level = level;
  }

  update(_dt: number) {}

  draw(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
    if (this.isDead) return;
    ctx.save();
    ctx.translate(cx, cy);

    // HP bar
    const bw = 90;
    const hpPct = Math.max(0, this.health / this.maxHealth);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(-bw/2, -this.radius - 20, bw, 10);
    const hue = Math.round(hpPct * 120);
    ctx.fillStyle = `hsl(${hue},100%,50%)`;
    ctx.fillRect(-bw/2, -this.radius - 20, bw * hpPct, 10);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-bw/2, -this.radius - 20, bw, 10);

    // Boss name
    ctx.fillStyle = '#ffaa00';
    ctx.font = 'bold 11px Inter, monospace';
    ctx.textAlign = 'center';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ff8800';
    ctx.fillText(`BOSS Lv${this.level}`, 0, -this.radius - 26);
    ctx.shadowBlur = 0;

    // Draw boss by type
    switch(this.bossType) {
      case 'kraken':        this.drawKraken(ctx); break;
      case 'demonKing':     this.drawDemonKing(ctx); break;
      case 'frostGiant':    this.drawFrostGiant(ctx); break;
      case 'shadowReaper':  this.drawShadowReaper(ctx); break;
      case 'voidLeviathan': this.drawVoidLeviathan(ctx); break;
      case 'ironColossus':  this.drawIronColossus(ctx); break;
      case 'plagueWitch':   this.drawPlagueWitch(ctx); break;
      case 'thunderDrake':  this.drawThunderDrake(ctx); break;
      case 'bloodMoon':     this.drawBloodMoon(ctx); break;
      case 'ancientGolem':  this.drawAncientGolem(ctx); break;
    }

    // Shield overlay
    if (this.shieldActive) {
      ctx.save();
      const pulse = 0.4 + 0.4 * Math.sin(Date.now() / 150);
      ctx.strokeStyle = `rgba(255,255,255,${pulse})`;
      ctx.lineWidth = 4;
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Rage overlay
    if (this.rageMode) {
      ctx.save();
      const rPulse = 0.3 + 0.3 * Math.sin(Date.now() / 100);
      ctx.strokeStyle = `rgba(255,0,0,${rPulse})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawKraken(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 500;
    ctx.shadowBlur = 40;
    ctx.shadowColor = '#8800ff';

    // 8 Tentacles
    for (let i = 0; i < 8; i++) {
      const baseAng = (i / 8) * Math.PI * 2;
      const wave = Math.sin(t * 2 + i * 0.8) * 0.4;
      ctx.save();
      ctx.rotate(baseAng + wave);
      const tGrad = ctx.createLinearGradient(0, 0, 0, this.radius * 1.6);
      tGrad.addColorStop(0, '#6600aa');
      tGrad.addColorStop(1, 'rgba(80,0,160,0)');
      ctx.strokeStyle = tGrad;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, this.radius * 0.5);
      ctx.quadraticCurveTo(
        Math.cos(wave) * 20, this.radius,
        Math.sin(wave * 2) * 10, this.radius * 1.7
      );
      ctx.stroke();
      ctx.restore();
    }

    // Main body
    const bGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, this.radius * 0.82);
    bGrad.addColorStop(0, '#aa44ff');
    bGrad.addColorStop(1, '#330055');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#cc88ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.82, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Eye
    ctx.shadowBlur = 20; ctx.shadowColor = '#ffff00';
    ctx.fillStyle = '#ffff00';
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  }

  private drawDemonKing(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 400;
    ctx.shadowBlur = 35; ctx.shadowColor = '#ff2200';

    // Flames around body
    for (let i = 0; i < 6; i++) {
      const fa = (i / 6) * Math.PI * 2 + t;
      const fr = this.radius * 0.85 + Math.sin(t * 3 + i) * 8;
      ctx.fillStyle = `rgba(255,${60+i*20},0,0.7)`;
      ctx.beginPath();
      ctx.ellipse(Math.cos(fa)*fr, Math.sin(fa)*fr, 10, 18, fa, 0, Math.PI*2);
      ctx.fill();
    }

    // Body
    const bGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, this.radius * 0.78);
    bGrad.addColorStop(0, '#880000'); bGrad.addColorStop(1, '#220000');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#ff4422'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, this.radius * 0.78, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Crown
    ctx.fillStyle = '#ffcc00';
    ctx.strokeStyle = '#ffee88';
    ctx.lineWidth = 1.5;
    [-20,-10,0,10,20].forEach((ox, i) => {
      const h = i % 2 === 0 ? 20 : 14;
      ctx.fillRect(ox - 5, -this.radius * 0.78 - h, 10, h);
    });

    // Eyes
    ctx.shadowColor = '#ff8800'; ctx.shadowBlur = 15;
    ctx.fillStyle = '#ff8800';
    ctx.beginPath(); ctx.ellipse(-12, -8, 8, 5, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -8, 8, 5, 0, 0, Math.PI*2); ctx.fill();
  }

  private drawFrostGiant(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 600;
    ctx.shadowBlur = 30; ctx.shadowColor = '#00aaff';

    // Ice crystals orbiting
    for (let i = 0; i < 5; i++) {
      const ca = (i / 5) * Math.PI * 2 + t * 0.7;
      const cr = this.radius + 14;
      ctx.save();
      ctx.translate(Math.cos(ca)*cr, Math.sin(ca)*cr);
      ctx.rotate(ca + t);
      ctx.fillStyle = `rgba(100,200,255,0.8)`;
      ctx.strokeStyle = '#aaddff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -10); ctx.lineTo(5, 0); ctx.lineTo(0, 10); ctx.lineTo(-5, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Body — icy blue
    const bGrad = ctx.createRadialGradient(0,-10,5,0,0,this.radius*0.8);
    bGrad.addColorStop(0, '#88ddff'); bGrad.addColorStop(1, '#0033aa');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#aaeeff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, this.radius * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Face
    ctx.fillStyle = '#cceeff';
    ctx.shadowBlur = 8; ctx.shadowColor = '#ffffff';
    ctx.beginPath(); ctx.arc(-14, -10, 6, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -10, 6, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#003399';
    ctx.beginPath(); ctx.arc(-14, -10, 3, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -10, 3, 0, Math.PI*2); ctx.fill();
  }

  private drawShadowReaper(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 300;
    ctx.shadowBlur = 35; ctx.shadowColor = '#cc00ff';

    // Shadow cloak ripples
    for (let i = 0; i < 4; i++) {
      const cR = this.radius * 0.9 - i * 4;
      const alpha = (0.6 - i * 0.1) * (0.7 + 0.3 * Math.sin(t + i));
      ctx.strokeStyle = `rgba(100,0,180,${alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, cR, 0, Math.PI*2); ctx.stroke();
    }

    // Dark core
    const bGrad = ctx.createRadialGradient(0,0,3,0,0,this.radius*0.75);
    bGrad.addColorStop(0,'#330044'); bGrad.addColorStop(1,'#110011');
    ctx.fillStyle = bGrad;
    ctx.beginPath(); ctx.arc(0,0,this.radius*0.75,0,Math.PI*2); ctx.fill();

    // Scythe
    ctx.save();
    ctx.rotate(t * 0.3);
    ctx.strokeStyle = '#cc88ff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -this.radius*0.2); ctx.lineTo(0, this.radius*1.5); ctx.stroke();
    // Blade
    ctx.fillStyle = '#ee22ff';
    ctx.beginPath();
    ctx.moveTo(0, -this.radius*0.2);
    ctx.bezierCurveTo(this.radius*1.2, -this.radius*0.8, this.radius*1.4, 0, 0, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // Eyes
    ctx.shadowColor = '#ff00ff'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff00ff';
    ctx.beginPath(); ctx.arc(-10,-5,5,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(10,-5,5,0,Math.PI*2); ctx.fill();
  }

  private drawVoidLeviathan(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 700;
    ctx.shadowBlur = 45; ctx.shadowColor = '#0033ff';

    // Void distortion rings
    for (let i = 3; i >= 0; i--) {
      const ring = this.radius * (0.5 + i * 0.18);
      const alpha = (0.2 + i * 0.1) * (0.6 + 0.4 * Math.sin(t * 2 + i));
      ctx.strokeStyle = `rgba(0,80,255,${alpha})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(0, 0, ring, ring * 0.5, t * 0.2, 0, Math.PI*2); ctx.stroke();
    }
    ctx.setLineDash([]);

    // Core
    const cGrad = ctx.createRadialGradient(0,0,5,0,0,this.radius*0.6);
    cGrad.addColorStop(0,'#4488ff'); cGrad.addColorStop(1,'#000033');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = '#6699ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0,0,this.radius*0.6,0,Math.PI*2); ctx.fill(); ctx.stroke();

    // Abyss eye
    ctx.fillStyle = '#0011ff';
    ctx.beginPath(); ctx.arc(0,0,20,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.beginPath(); ctx.arc(0,0,10,0,Math.PI*2); ctx.fill();
    ctx.shadowColor='#ffffff'; ctx.shadowBlur=6;
    ctx.fillStyle='#ffffff';
    ctx.beginPath(); ctx.arc(-5,-5,3,0,Math.PI*2); ctx.fill();
  }

  private drawIronColossus(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 800;
    ctx.shadowBlur = 25; ctx.shadowColor = '#888888';

    // Metal body hexagon
    ctx.fillStyle = '#556677';
    ctx.strokeStyle = '#aabbcc'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI/6;
      const r = this.radius * 0.82;
      if (i === 0) ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r);
      else ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Rivets
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = this.radius * 0.6;
      ctx.fillStyle = '#99aabb';
      ctx.beginPath(); ctx.arc(Math.cos(a)*r,Math.sin(a)*r,5,0,Math.PI*2); ctx.fill();
    }

    // Glowing core
    const cGrad = ctx.createRadialGradient(0,0,3,0,0,18);
    cGrad.addColorStop(0,'#ffffff'); cGrad.addColorStop(0.5,'#ff8800'); cGrad.addColorStop(1,'#cc4400');
    ctx.shadowColor='#ff8800'; ctx.shadowBlur=20;
    ctx.fillStyle = cGrad;
    ctx.beginPath(); ctx.arc(0,0,18,0,Math.PI*2); ctx.fill();

    // Gear animation
    ctx.save();
    ctx.rotate(t * 0.5);
    ctx.strokeStyle = '#778899'; ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const ga = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ga)*(this.radius*0.82-4), Math.sin(ga)*(this.radius*0.82-4));
      ctx.lineTo(Math.cos(ga)*(this.radius*0.82+6), Math.sin(ga)*(this.radius*0.82+6));
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPlagueWitch(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 400;
    ctx.shadowBlur = 30; ctx.shadowColor = '#44ff00';

    // Toxic cloud
    for (let i = 0; i < 5; i++) {
      const ca = i * 1.26 + t * 0.5;
      const cr = this.radius * 0.7 + Math.sin(t + i) * 6;
      ctx.fillStyle = `rgba(60,150,0,${0.15+i*0.04})`;
      ctx.beginPath(); ctx.arc(Math.cos(ca)*cr*0.6, Math.sin(ca)*cr*0.6, 22-i*2, 0, Math.PI*2); ctx.fill();
    }

    // Robes
    const rGrad = ctx.createRadialGradient(0,10,3,0,0,this.radius*0.75);
    rGrad.addColorStop(0,'#224400'); rGrad.addColorStop(1,'#112200');
    ctx.fillStyle = rGrad;
    ctx.strokeStyle = '#55aa00'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-this.radius*0.7, this.radius*0.6);
    ctx.lineTo(this.radius*0.7, this.radius*0.6);
    ctx.lineTo(this.radius*0.5, -this.radius*0.7);
    ctx.lineTo(0, -this.radius*0.85);
    ctx.lineTo(-this.radius*0.5, -this.radius*0.7);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Hat
    ctx.fillStyle = '#1a3300';
    ctx.beginPath();
    ctx.moveTo(-24, -this.radius*0.75);
    ctx.lineTo(24, -this.radius*0.75);
    ctx.lineTo(12, -this.radius*1.4);
    ctx.lineTo(-12, -this.radius*1.4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#33aa00'; ctx.lineWidth = 1.5; ctx.stroke();

    // Eyes
    ctx.shadowColor = '#88ff00'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#88ff00';
    ctx.beginPath(); ctx.arc(-10, -this.radius*0.3, 5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, -this.radius*0.3, 5, 0, Math.PI*2); ctx.fill();

    // Cauldron
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#333300';
    ctx.strokeStyle = '#666600'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, this.radius*0.4, 18, 0, Math.PI);
    ctx.fill(); ctx.stroke();
  }

  private drawThunderDrake(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 350;
    ctx.shadowBlur = 35; ctx.shadowColor = '#ffcc00';

    // Lightning arcs
    const lCount = 3 + Math.floor(Math.sin(t*3)*2);
    for (let i = 0; i < lCount; i++) {
      const la = Math.random() * Math.PI * 2;
      const lr = this.radius * 0.9;
      ctx.strokeStyle = `rgba(255,220,0,${0.3+Math.random()*0.4})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(la)*lr, Math.sin(la)*lr);
      ctx.lineTo(Math.cos(la+0.5)*(lr+20), Math.sin(la+0.5)*(lr+20));
      ctx.stroke();
    }

    // Scales (dragon body)
    const bGrad = ctx.createRadialGradient(0,-5,4,0,0,this.radius*0.78);
    bGrad.addColorStop(0,'#aa8800'); bGrad.addColorStop(1,'#443300');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#ffcc44'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0,0,this.radius*0.78,0,Math.PI*2); ctx.fill(); ctx.stroke();

    // Scale pattern
    ctx.strokeStyle = 'rgba(255,200,0,0.3)'; ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const sa = (i/5)*Math.PI*2;
      const sr = this.radius*0.5;
      ctx.beginPath(); ctx.arc(Math.cos(sa)*sr*0.6, Math.sin(sa)*sr*0.6, 12, 0, Math.PI*2); ctx.stroke();
    }

    // Eyes — electric
    ctx.shadowColor='#ffffff'; ctx.shadowBlur=15;
    ctx.fillStyle='#ffffff';
    ctx.beginPath(); ctx.arc(-14,-8,7,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(14,-8,7,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#00ccff';
    ctx.beginPath(); ctx.arc(-14,-8,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(14,-8,3,0,Math.PI*2); ctx.fill();
  }

  private drawBloodMoon(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 350;
    ctx.shadowBlur = 35; ctx.shadowColor = '#cc0000';

    // Blood moon aura
    const aGrad = ctx.createRadialGradient(0,0, this.radius*0.7, 0,0, this.radius*1.2);
    aGrad.addColorStop(0,'rgba(200,0,0,0.3)'); aGrad.addColorStop(1,'rgba(100,0,0,0)');
    ctx.fillStyle = aGrad;
    ctx.beginPath(); ctx.arc(0,0,this.radius*1.2,0,Math.PI*2); ctx.fill();

    // Werewolf body
    const bGrad = ctx.createRadialGradient(0,0,4,0,0,this.radius*0.75);
    bGrad.addColorStop(0,'#883322'); bGrad.addColorStop(1,'#220000');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#cc4422'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0,0,this.radius*0.75,0,Math.PI*2); ctx.fill(); ctx.stroke();

    // Fur texture
    const angle = t * 0.2;
    for (let i = 0; i < 12; i++) {
      const fa = (i/12)*Math.PI*2 + angle;
      const fr = this.radius * 0.78;
      ctx.fillStyle = 'rgba(140,50,30,0.7)';
      ctx.beginPath();
      ctx.moveTo(Math.cos(fa)*fr, Math.sin(fa)*fr);
      ctx.lineTo(Math.cos(fa+0.2)*(fr+8), Math.sin(fa+0.2)*(fr+8));
      ctx.lineTo(Math.cos(fa-0.2)*(fr+8), Math.sin(fa-0.2)*(fr+8));
      ctx.closePath(); ctx.fill();
    }

    // Eyes — blood red
    ctx.shadowColor='#ff0000'; ctx.shadowBlur=15;
    ctx.fillStyle='#ff0000';
    ctx.beginPath(); ctx.arc(-12,-8,7,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(12,-8,7,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#440000';
    ctx.beginPath(); ctx.arc(-12,-8,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(12,-8,3,0,Math.PI*2); ctx.fill();

    // Fangs
    ctx.fillStyle='#ffffff';
    ctx.beginPath(); ctx.moveTo(-8,5); ctx.lineTo(-5,18); ctx.lineTo(-2,5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2,5); ctx.lineTo(5,18); ctx.lineTo(8,5); ctx.fill();
  }

  private drawAncientGolem(ctx: CanvasRenderingContext2D) {
    const t = Date.now() / 900;
    ctx.shadowBlur = 20; ctx.shadowColor = '#aa8844';

    // Stone texture
    const bGrad = ctx.createRadialGradient(0,0,5,0,0,this.radius*0.82);
    bGrad.addColorStop(0,'#998866'); bGrad.addColorStop(0.6,'#665544'); bGrad.addColorStop(1,'#332211');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#ccaa88'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0,0,this.radius*0.82,0,Math.PI*2); ctx.fill(); ctx.stroke();

    // Crack lines
    ctx.strokeStyle = 'rgba(100,60,20,0.7)'; ctx.lineWidth = 2;
    [[0,-30,15,-10],[-15,-10,-5,20],[5,15,20,-15]].forEach(([x1,y1,x2,y2]) => {
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    });

    // Ancient runes (animated)
    ctx.fillStyle = `rgba(200,160,80,${0.5+0.4*Math.sin(t)})`;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ['ᚱ','ᚢ','ᚾ','ᛖ'].forEach((r, i) => {
      const ra = (i/4)*Math.PI*2 + t*0.1;
      ctx.fillText(r, Math.cos(ra)*28, Math.sin(ra)*28+4);
    });

    // Eyes — ancient glow
    ctx.shadowColor='#ffaa44'; ctx.shadowBlur=14;
    ctx.fillStyle='#ffaa44';
    ctx.beginPath(); ctx.arc(-14,-8,8,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(14,-8,8,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#553300';
    ctx.beginPath(); ctx.arc(-14,-8,4,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(14,-8,4,0,Math.PI*2); ctx.fill();

    // Moss
    ctx.fillStyle = 'rgba(60,100,40,0.4)';
    ctx.beginPath(); ctx.arc(-20,20,12,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(18,25,9,0,Math.PI*2); ctx.fill();
  }
}
