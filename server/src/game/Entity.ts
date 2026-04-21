import { MathUtils } from './utils';

export abstract class Entity {
  id: string;
  x: number;
  y: number;
  radius: number;
  angle: number;
  health: number;
  maxHealth: number;
  speed: number;
  isDead: boolean = false;

  constructor(id: string, x: number, y: number, radius: number) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.angle = 0;
    this.health = 100;
    this.maxHealth = 100;
    this.speed = 2;
  }

  abstract update(dt: number): void;
  // Server-side entity doesn't need canvas rendering; subclasses may override
  draw(_ctx: unknown, _cx: number, _cy: number): void {}

  takeDamage(amount: number) {
    this.health -= amount;
    if (this.health <= 0) {
      this.isDead = true;
    }
  }

  collidesWith(other: Entity): boolean {
    const dist = MathUtils.distance(this.x, this.y, other.x, other.y);
    return dist < this.radius + other.radius;
  }
}
