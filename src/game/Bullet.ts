import { Entity } from './Entity';
import { COLORS } from './constants';

export class Bullet extends Entity {
  ownerId: string;
  damage: number;
  life: number = 2000; // ms

  constructor(id: string, x: number, y: number, angle: number, speed: number, damage: number, ownerId: string) {
    super(id, x, y, 5);
    this.angle = angle;
    this.speed = speed;
    this.damage = damage;
    this.ownerId = ownerId;
  }

  update(dt: number) {
    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;
    this.life -= dt;
    if (this.life <= 0) {
      this.isDead = true;
    }
  }

  draw(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, color?: string) {
    ctx.save();
    ctx.translate(centerX, centerY);
    const c = color ?? COLORS.BULLET;
    const isEnemy = !!color; // Enemy bullets have explicit color

    if (isEnemy) {
      // Enemy bullets: bigger, brighter, with warning pulse
      const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 80);
      const r = 7;
      ctx.shadowBlur = 22 * pulse;
      ctx.shadowColor = '#ff0000';

      // Outer warning ring
      ctx.strokeStyle = `rgba(255,50,0,${0.5 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.stroke();

      // Core
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();

      // Bright center
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else {
      // Player bullets: normal
      ctx.shadowBlur = 10;
      ctx.shadowColor = c;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    }
    ctx.restore();
  }
}
