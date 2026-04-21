import { WebSocket, WebSocketServer } from 'ws';
import { supabase } from './index';
import { Player } from './game/Player';
import { Enemy, BossEnemy } from './game/Enemy';
import { Bullet } from './game/Bullet';
import { MathUtils, SeededRandom } from './game/utils';
import { GAME_CONFIG, ENEMY_CONFIGS, ALL_BOSS_TYPES } from './game/constants';
import type { EnemyType, UpgradeStat, BossType } from './game/types';

const SAFE = GAME_CONFIG.SAFE_ZONE;
const MAX_LEADERBOARD = 10;

function inSafe(x: number, y: number): boolean {
  return x >= SAFE.x && x <= SAFE.x + SAFE.width
    && y >= SAFE.y && y <= SAFE.y + SAFE.height;
}

interface Tombstone {
  x: number; y: number;
  bossType: BossType;
  nextSpawnAt: number;
}

export class GameServerEngine {
  private players: Map<string, Player> = new Map();
  private wsClients: Map<string, WebSocket> = new Map();
  private enemies: Enemy[] = [];
  private boss: BossEnemy | null = null;
  private bullets: Bullet[] = [];
  private bossBullets: Bullet[] = [];  // bullets fired by boss/peasants

  private lastTime: number = Date.now();
  private wss: WebSocketServer;
  private enemySeed: number = GAME_CONFIG.ENEMY_SEED;
  private enemySpawnCounter: number = 0;

  // Boss rotation
  private tombstone: Tombstone | null = null;
  private bossCheckTimer: number = 0;
  private activeBossType: BossType | null = null;

  constructor(wss: WebSocketServer) {
    this.wss = wss;
    this.spawnInitialEnemies();
    setInterval(() => this.update(), 50);         // 20 FPS server tick
    setInterval(() => this.syncToDatabase(), 5000); // DB sync
  }

  // ─── Player Management ────────────────────────────────────────────────────

  public async onPlayerJoin(ws: WebSocket, id: string, name: string) {
    // Spawn in safe zone at random position
    const spawnX = SAFE.x + MathUtils.randomRange(60, SAFE.width - 60);
    const spawnY = SAFE.y + MathUtils.randomRange(60, SAFE.height - 60);
    const player = new Player(id, spawnX, spawnY, name);
    this.players.set(id, player);
    this.wsClients.set(id, ws);

    console.log(`[Engine] Player joined: ${name} — spawn (${Math.round(spawnX)}, ${Math.round(spawnY)})`);

    // Remove stale sessions for same player name
    await supabase.from('sessions').delete().eq('player_name', name).neq('player_id', id);
    await supabase.from('sessions').upsert({
      player_id: id, player_name: name,
      x: Math.round(spawnX), y: Math.round(spawnY), angle: 0,
      level: 1, total_xp: 0, health: 220, max_health: 220,
      ship_class: 'base', last_seen: new Date().toISOString(),
    }, { onConflict: 'player_id' });

    // Notify boss status
    if (this.boss && !this.boss.isDead) {
      ws.send(JSON.stringify({
        type: 'boss_spawn',
        payload: { bossType: this.activeBossType, x: Math.round(this.boss.x), y: Math.round(this.boss.y), level: this.boss.level }
      }));
    }
    if (this.tombstone) {
      ws.send(JSON.stringify({ type: 'tombstone', payload: this.tombstone }));
    }
  }

  public onPlayerInput(id: string, input: any) {
    const player = this.players.get(id);
    if (!player || player.isDead) return;
    player.x = input.x;
    player.y = input.y;
    player.angle = input.angle;
    if (input.shipClass && input.shipClass !== player.shipClass) {
      player.shipClass = input.shipClass;
      this.applyShipDefaults(player);
    }
  }

  private applyShipDefaults(player: Player) {
    switch (player.shipClass) {
      case 'destroyer': player.radius = 35; break;
      case 'sniper':    player.radius = 20; break;
      case 'twin':      player.radius = 26; break;
      case 'shotgun':   player.radius = 28; break;
      case 'laser':     player.radius = 22; break;
    }
  }

  public onPlayerShoot(id: string, data: any) {
    const player = this.players.get(id);
    if (!player || player.isDead) return;
    // Don't allow shooting from inside safe zone
    if (inSafe(data.x, data.y)) return;
    this.bullets.push(new Bullet(data.id, data.x, data.y, data.angle, data.speed, data.damage, id));
  }

  public onPlayerUpgrade(id: string, stat: UpgradeStat) {
    const player = this.players.get(id);
    if (!player || player.isDead) return;
    player.applyUpgrade(stat);
    // Send back updated stats immediately
    const ws = this.wsClients.get(id);
    if (ws) {
      ws.send(JSON.stringify({
        type: 'attr_update',
        payload: {
          attributePoints: player.attributePoints,
          stats: player.stats,
          maxHealth: player.maxHealth,
          reloadTime: player.reloadTime,
          bulletDamage: player.bulletDamage,
          bulletSpeed: player.bulletSpeed,
        }
      }));
    }
  }

  public onPlayerEvolve(id: string, shipClass: string) {
    const player = this.players.get(id);
    if (!player || player.isDead) return;
    player.shipClass = shipClass as any;
    this.applyShipDefaults(player);
    console.log(`[Engine] Player ${player.name} evolved to ${shipClass}`);
  }

  public async onPlayerLeave(id: string) {
    const player = this.players.get(id);
    if (player) {
      console.log(`[Engine] Player left: ${player.name}`);
      if (player.totalXp > 0) await this.saveToLeaderboard(player);
      await supabase.from('sessions').delete().eq('player_id', id);
      this.players.delete(id);
      this.wsClients.delete(id);
    }
  }

  // ─── Enemy Management ─────────────────────────────────────────────────────

  private spawnInitialEnemies() {
    const rng = new SeededRandom(this.enemySeed);
    const count = GAME_CONFIG.ENEMY_BASE_COUNT;
    for (let i = 0; i < count; i++) {
      let x: number, y: number;
      do {
        x = rng.range(100, GAME_CONFIG.WORLD_WIDTH - 100);
        y = rng.range(100, GAME_CONFIG.WORLD_HEIGHT - 100);
      } while (inSafe(x, y));

      const roll = rng.next();
      let type: EnemyType;
      let level: number;
      if (roll < 0.25) { type = 'deer'; level = rng.intRange(1, 4); }
      else if (roll < 0.45) { type = 'peasant'; level = rng.intRange(1, 6); }
      else if (roll < 0.65) { type = 'wolf'; level = rng.intRange(2, 10); }
      else if (roll < 0.85) { type = 'knight'; level = rng.intRange(4, 18); }
      else if (roll < 0.95) { type = 'dragon'; level = rng.intRange(10, 35); }
      else { type = 'titan'; level = rng.intRange(20, 50); }

      this.enemies.push(new Enemy(`e-${this.enemySeed}-${i}`, x, y, type, level));
      this.enemySpawnCounter++;
    }
  }

  private topUpEnemies() {
    if (this.enemies.length >= GAME_CONFIG.ENEMY_BASE_COUNT) return;
    const maxPlayerLevel = Math.max(1, ...Array.from(this.players.values()).map(p => p.level));
    const needed = Math.min(3, GAME_CONFIG.ENEMY_BASE_COUNT - this.enemies.length);
    for (let i = 0; i < needed; i++) {
      let x: number, y: number;
      do {
        x = MathUtils.randomRange(100, GAME_CONFIG.WORLD_WIDTH - 100);
        y = MathUtils.randomRange(100, GAME_CONFIG.WORLD_HEIGHT - 100);
      } while (inSafe(x, y));

      const roll = Math.random();
      let type: EnemyType = 'deer';
      if (maxPlayerLevel >= 25 && roll < 0.1) type = 'titan';
      else if (maxPlayerLevel >= 12 && roll < 0.2) type = 'dragon';
      else if (roll < 0.35) type = 'knight';
      else if (roll < 0.55) type = 'wolf';
      else if (roll < 0.72) type = 'peasant';

      const cfg = ENEMY_CONFIGS[type];
      const lvl = MathUtils.randomRange(cfg.minLevel, Math.min(cfg.maxLevel, maxPlayerLevel + 8)) | 0;
      this.enemies.push(new Enemy(`e-${this.enemySeed}-${this.enemySpawnCounter++}`, x, y, type, lvl));
    }
  }

  // ─── Boss System ──────────────────────────────────────────────────────────

  private checkBossSpawn(dt: number) {
    this.bossCheckTimer += dt;

    // Boss still alive — nothing to do
    if (this.boss && !this.boss.isDead) return;

    // Tombstone exists: wait for respawn timer
    if (this.tombstone) {
      const now = Date.now();
      if (now >= this.tombstone.nextSpawnAt && this.players.size > 0) {
        // Tombstone expires → spawn new boss at tombstone location
        this.spawnBoss(this.tombstone.x, this.tombstone.y);
        this.tombstone = null;
        this.broadcast({ type: 'tombstone_clear' });
      }
      return;
    }

    // No boss, no tombstone: first spawn after 2 minutes
    const FIRST_SPAWN_MS = 2 * 60 * 1000; // 2 minutes
    if (this.bossCheckTimer >= FIRST_SPAWN_MS && this.players.size > 0) {
      this.bossCheckTimer = 0;
      let bx: number, by: number;
      do {
        bx = MathUtils.randomRange(500, GAME_CONFIG.WORLD_WIDTH - 500);
        by = MathUtils.randomRange(500, GAME_CONFIG.WORLD_HEIGHT - 500);
      } while (inSafe(bx, by) || MathUtils.distance(bx, by, SAFE.x, SAFE.y) < 800);
      this.spawnBoss(bx, by);
    }
  }

  private spawnBoss(x: number, y: number) {
    // Pick random boss type
    const type = ALL_BOSS_TYPES[Math.floor(Math.random() * ALL_BOSS_TYPES.length)];
    this.activeBossType = type;

    // Level = 10x the max player level (min 10)
    const maxPLvl = Math.max(1, ...Array.from(this.players.values()).map(p => p.level));
    const bossLevel = Math.max(10, maxPLvl * 10);

    this.boss = new BossEnemy(`boss-${Date.now()}`, x, y, type, bossLevel);
    console.log(`[Engine] 🔥 BOSS SPAWNED: ${type} Lvl ${bossLevel} at (${Math.round(x)}, ${Math.round(y)})`);

    this.broadcast({
      type: 'boss_spawn',
      payload: { bossType: type, x: Math.round(x), y: Math.round(y), level: bossLevel }
    });
  }

  private handleBossDeath() {
    if (!this.boss) return;
    const spawnX = this.boss.x;
    const spawnY = this.boss.y;
    const nextType = this.activeBossType;

    // Tombstone
    this.tombstone = {
      x: spawnX, y: spawnY,
      bossType: nextType ?? 'kraken',
      nextSpawnAt: Date.now() + GAME_CONFIG.BOSS_TOMBSTONE_DURATION_MS,
    };

    // Reward all players in range or that dealt damage
    this.boss.damageContributors.forEach((_dmg, playerId) => {
      const p = this.players.get(playerId);
      if (p) {
        p.grantAttributeDrop(); // +1 attr point for boss kill
        p.grantAttributeDrop(); // +1 more = +2 total
        this.gainXp(p, Math.floor(this.boss!.xpValue / Math.max(1, this.boss!.damageContributors.size)));
      }
    });

    this.broadcast({ type: 'boss_defeat', payload: { x: Math.round(spawnX), y: Math.round(spawnY), tombstone: this.tombstone } });
    console.log(`[Engine] 🏆 Boss defeated! Tombstone at (${Math.round(spawnX)}, ${Math.round(spawnY)})`);
    this.boss = null;
    this.activeBossType = null;
  }

  // ─── Game Loop ────────────────────────────────────────────────────────────

  private update() {
    const now = Date.now();
    const dt = Math.min(now - this.lastTime, 60);
    this.lastTime = now;

    // Player updates
    this.players.forEach(p => p.update(dt));

    // Build player positions array for enemy AI
    const playerPositions = Array.from(this.players.values())
      .filter(p => !p.isDead && !inSafe(p.x, p.y))
      .map(p => ({ x: p.x, y: p.y, id: p.id }));

    // Enemy updates + peasant shooting
    this.enemies.forEach(e => {
      e.update(dt, playerPositions);
      // Peasant ranged attack
      if (e.type === 'peasant' && e.aiTarget && Math.random() < 0.008) {
        const angle = Math.atan2(e.aiTarget.y - e.y, e.aiTarget.x - e.x);
        this.bossBullets.push(new Bullet(
          `pb-${Date.now()}-${Math.random()}`, e.x, e.y, angle,
          5, e.collisionDamage * 0.5, 'enemy'
        ));
      }
    });

    // Boss update
    if (this.boss && !this.boss.isDead) {
      const event = this.boss.update(dt, playerPositions);
      if (event) {
        this.broadcast({ type: 'boss_ability', payload: event });
      }
      if (this.boss.isDead) this.handleBossDeath();
    }
    this.checkBossSpawn(dt);

    if (Math.random() < 0.05) this.topUpEnemies();

    // Bullets
    this.bullets.forEach(b => b.update(dt));
    this.bossBullets.forEach(b => b.update(dt));

    this.handleCollisions();

    // Cleanup
    this.enemies = this.enemies.filter(e => !e.isDead);
    this.bullets = this.bullets.filter(b => !b.isDead && !inSafe(b.x, b.y));
    this.bossBullets = this.bossBullets.filter(b => !b.isDead && !inSafe(b.x, b.y));

    this.broadcastState();
  }

  private handleCollisions() {
    // Player bullets vs enemies
    for (const bullet of this.bullets) {
      if (bullet.ownerId === 'enemy') continue;
      for (const enemy of this.enemies) {
        if (enemy.isDead) continue;
        if (bullet.collidesWith(enemy)) {
          const wasDead = enemy.isDead;
          enemy.takeDamage(bullet.damage, bullet.ownerId);
          bullet.isDead = true;
          if (enemy.isDead && !wasDead) this.handleEnemyKill(enemy, bullet.ownerId);
          break;
        }
      }
      // Boss hit
      if (!bullet.isDead && this.boss && !this.boss.isDead) {
        if (bullet.collidesWith(this.boss)) {
          this.boss.takeDamage(bullet.damage, bullet.ownerId);
          bullet.isDead = true;
          if (this.boss.isDead) this.handleBossDeath();
        }
      }
    }

    // Enemy bullets vs players
    const now = Date.now();
    for (const bullet of this.bossBullets) {
      for (const [, player] of this.players) {
        if (player.isDead || inSafe(player.x, player.y)) continue;
        if (bullet.collidesWith(player)) {
          player.takeDamage(bullet.damage);
          bullet.isDead = true;
          if (player.isDead) this.notifyDeath(player);
          break;
        }
      }
    }

    // Players vs enemies (melee collision)
    for (const [, player] of this.players) {
      if (player.isDead || inSafe(player.x, player.y)) continue;
      for (const enemy of this.enemies) {
        if (enemy.isDead) continue;
        if (player.collidesWith(enemy)) {
          const lastHit = player.collisionCooldowns.get(enemy.id) ?? 0;
          if (now - lastHit < 1200) continue;
          player.collisionCooldowns.set(enemy.id, now);

          player.takeDamage(enemy.collisionDamage);
          const wasDead = enemy.isDead;
          enemy.takeDamage(10 * player.level, player.id);

          if (enemy.isDead && !wasDead) this.handleEnemyKill(enemy, player.id);
          if (player.isDead) this.notifyDeath(player);
        }
      }
      // Player vs boss
      if (this.boss && !this.boss.isDead && player.collidesWith(this.boss)) {
        const lastHit = player.collisionCooldowns.get('boss') ?? 0;
        if (now - lastHit >= 1200) {
          player.collisionCooldowns.set('boss', now);
          player.takeDamage(this.boss.collisionDamage);
          if (player.isDead) this.notifyDeath(player);
        }
      }
    }
  }

  private handleEnemyKill(enemy: Enemy, killerId: string) {
    const totalDmg = enemy.totalDamageDealt;
    const killerPlayer = this.players.get(killerId);

    if (totalDmg <= 0) {
      if (killerPlayer) {
        killerPlayer.registerKill();
        this.gainXp(killerPlayer, enemy.xpValue);
        this.notifyKillStreak(killerPlayer);
        this.checkAttrDrop(killerPlayer, enemy);
      }
    } else {
      enemy.damageContributors.forEach((dmg, playerId) => {
        const p = this.players.get(playerId);
        if (!p) return;
        const ratio = dmg / totalDmg;
        let xp = Math.floor(enemy.xpValue * ratio);
        if (playerId === killerId) {
          xp = Math.floor(xp * 1.1);
          p.registerKill();
          this.notifyKillStreak(p);
          this.checkAttrDrop(p, enemy);
        }
        if (xp > 0) this.gainXp(p, xp);
      });
    }

    this.broadcast({
      type: 'enemy_kill',
      payload: { enemy_id: enemy.id, x: enemy.x, y: enemy.y, xp: enemy.xpValue }
    });
  }

  private checkAttrDrop(player: Player, enemy: Enemy) {
    if (Math.random() < enemy.attrDropChance) {
      player.grantAttributeDrop();
      const ws = this.wsClients.get(player.id);
      if (ws) {
        ws.send(JSON.stringify({
          type: 'attr_drop',
          payload: { message: `+1 ponto de atributo ganho!`, points: player.attributePoints }
        }));
      }
    }
  }

  private gainXp(player: Player, amount: number) {
    const levelBefore = player.level;
    player.gainXp(amount);
    if (player.level > levelBefore) {
      const ws = this.wsClients.get(player.id);
      if (ws) {
        ws.send(JSON.stringify({
          type: 'level_up',
          payload: { level: player.level, attributePoints: player.attributePoints }
        }));
      }
    }
  }

  private notifyKillStreak(player: Player) {
    if (player.killStreak < 3) return;
    const ws = this.wsClients.get(player.id);
    if (ws) {
      ws.send(JSON.stringify({
        type: 'kill_streak',
        payload: { streak: player.killStreak, multiplier: player.streakMultiplier }
      }));
    }
  }

  private notifyDeath(player: Player) {
    const ws = this.wsClients.get(player.id);
    if (ws) {
      ws.send(JSON.stringify({
        type: 'death',
        payload: { level: player.level, totalXp: player.totalXp }
      }));
    }
  }

  // ─── Network ─────────────────────────────────────────────────────────────

  private broadcastState() {
    const payload = {
      type: 'gamestate',
      payload: {
        players: Array.from(this.players.values()).map(p => ({
          id: p.id, name: p.name,
          x: Math.round(p.x), y: Math.round(p.y), angle: p.angle,
          level: p.level, health: Math.round(p.health), maxHealth: p.maxHealth,
          shipClass: p.shipClass, totalXp: p.totalXp, isDead: p.isDead,
          attributePoints: p.attributePoints, stats: p.stats,
          isInvulnerable: p.isInvulnerable, streak: p.killStreak,
          xp: p.xp, maxXp: p.maxXp,
        })),
        enemies: this.enemies.map(e => ({
          id: e.id, x: Math.round(e.x), y: Math.round(e.y),
          h: Math.round(e.health), m: Math.round(e.maxHealth), t: e.type, l: e.level,
          r: Math.round(e.radius), // collision radius sent to client
        })),
        bullets: this.bullets.map(b => ({
          id: b.id, x: Math.round(b.x), y: Math.round(b.y), angle: b.angle,
          isEnemy: false,
        })),
        enemyBullets: this.bossBullets.map(b => ({
          id: b.id, x: Math.round(b.x), y: Math.round(b.y), angle: b.angle,
        })),
        boss: this.boss && !this.boss.isDead ? {
          id: this.boss.id, x: Math.round(this.boss.x), y: Math.round(this.boss.y),
          h: Math.round(this.boss.health), m: this.boss.maxHealth,
          type: this.boss.bossType, level: this.boss.level,
          shieldActive: this.boss.shieldActive, rageMode: this.boss.rageMode,
        } : null,
        tombstone: this.tombstone,
      }
    };
    this.broadcast(payload);
  }

  private broadcast(msg: any) {
    const data = JSON.stringify(msg);
    this.wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) client.send(data);
    });
  }

  // ─── DB ──────────────────────────────────────────────────────────────────

  private async syncToDatabase() {
    for (const [id, p] of this.players) {
      if (p.isDead) continue;
      await supabase.from('sessions').update({
        x: Math.round(p.x), y: Math.round(p.y), level: p.level,
        total_xp: p.totalXp, health: Math.round(p.health), last_seen: new Date().toISOString(),
      }).eq('player_id', id);
    }
  }

  private async saveToLeaderboard(p: Player) {
    if (!p.name || p.totalXp <= 0) return;
    try {
      const { data } = await supabase.from('leaderboard').select('total_xp').eq('player_name', p.name).maybeSingle();
      if (data) {
        if (p.totalXp > data.total_xp) {
          await supabase.from('leaderboard').update({ total_xp: p.totalXp, best_level: p.level, played_at: new Date().toISOString() }).eq('player_name', p.name);
        }
      } else {
        await supabase.from('leaderboard').insert({ player_name: p.name, total_xp: p.totalXp, best_level: p.level, played_at: new Date().toISOString() });
      }
      // Trim to top 10
      const { data: all } = await supabase.from('leaderboard').select('player_name, total_xp').order('total_xp', { ascending: false });
      if (all && all.length > MAX_LEADERBOARD) {
        for (const e of all.slice(MAX_LEADERBOARD)) {
          await supabase.from('leaderboard').delete().eq('player_name', e.player_name);
        }
      }
    } catch (e) { console.error('[Engine] saveToLeaderboard error:', e); }
  }
}
