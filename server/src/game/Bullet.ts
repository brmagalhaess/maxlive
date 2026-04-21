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
    // Escalar a velocidade para compensar o tick rate menor do servidor
    // No cliente rodava a 60fps (16.6ms), aqui roda a 20fps (50ms).
    const frameFactor = dt / 16.666;
    this.x += Math.cos(this.angle) * (this.speed * frameFactor);
    this.y += Math.sin(this.angle) * (this.speed * frameFactor);
    
    // Diminui o life. Balas duravam 2000ms antes, vou manter 2000ms.
    this.life -= dt;
    if (this.life <= 0) {
      this.isDead = true;
    }
  }

  draw(ctx: CanvasRenderingContext2D, centerX: number, centerY: number) {
    ctx.save();
    ctx.translate(centerX, centerY);
    
    ctx.shadowBlur = 10;
    ctx.shadowColor = COLORS.BULLET;
    
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.BULLET;
    ctx.fill();
    
    ctx.restore();
  }
}
