import { GameEngine } from '../game/engine';
import { supabase } from './supabase';
import type { UpgradeStat } from '../game/types';

const WS_URL = import.meta.env.VITE_WS_URL ?? 'ws://localhost:8585';

export class NetworkManager {
  private ws: WebSocket | null = null;
  private engine: GameEngine;
  private playerId: string;
  private playerName: string;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isDead = false;
  private isConnected = false;

  constructor(engine: GameEngine, playerId: string, playerName: string) {
    this.engine = engine;
    this.playerId = playerId;
    this.playerName = playerName;
    this.connect();
  }

  /** Only send if WebSocket is fully open */
  private safeSend(data: object) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  private connect() {
    try {
      this.isDead = false;
      this.isConnected = false;
      this.ws = new WebSocket(WS_URL);

      this.ws.onopen = () => {
        console.log('[Network] Connected');
        this.isConnected = true;
        this.safeSend({ type: 'join', id: this.playerId, name: this.playerName });
      };

      this.ws.onmessage = (e) => {
        try { this.handleMessage(JSON.parse(e.data)); }
        catch (err) { console.warn('[Network] Bad message', err); }
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        if (!this.isDead) {
          console.log('[Network] Disconnected — reconnecting in 2s');
          this.reconnectTimer = setTimeout(() => this.connect(), 2000);
        }
      };

      this.ws.onerror = () => {
        this.isConnected = false;
        this.ws?.close();
      };
    } catch (e) {
      console.error('[Network] Connection error', e);
    }
  }

  private handleMessage(msg: any) {
    switch (msg.type) {
      case 'gamestate':     this.engine.applyServerState(msg.payload); break;
      case 'death':         this.engine.handleServerDeath(msg.payload); break;
      case 'level_up':      this.engine.handleLevelUp(msg.payload); break;
      case 'boss_spawn':    this.engine.handleBossSpawn(msg.payload); break;
      case 'boss_defeat':   this.engine.handleBossDefeat(msg.payload); break;
      case 'boss_ability':  this.engine.handleBossAbility(msg.payload); break;
      case 'kill_streak':   this.engine.handleKillStreak(msg.payload); break;
      case 'attr_drop':     this.engine.handleAttrDrop(); break;
      case 'tombstone':     this.engine.handleTombstone(msg.payload); break;
      case 'tombstone_clear': this.engine.handleTombstoneClear(); break;
      case 'attr_update': {
        const p = this.engine.player;
        if (msg.payload.attributePoints !== undefined) p.attributePoints = msg.payload.attributePoints;
        if (msg.payload.stats) p.stats = msg.payload.stats;
        if (msg.payload.maxHealth) p.maxHealth = msg.payload.maxHealth;
        if (msg.payload.reloadTime) p.reloadTime = msg.payload.reloadTime;
        if (msg.payload.bulletDamage) p.bulletDamage = msg.payload.bulletDamage;
        if (msg.payload.bulletSpeed) p.bulletSpeed = msg.payload.bulletSpeed;
        this.engine.onPlayerStateUpdate(p);
        break;
      }
    }
  }

  updatePresence() {
    if (!this.isConnected) return;
    const p = this.engine.player;
    if (!p || p.isDead) return;
    this.safeSend({
      type: 'input',
      id: this.playerId,
      x: Math.round(p.x), y: Math.round(p.y), angle: p.angle,
      shipClass: p.shipClass,
    });
  }

  broadcastShoot(data: { id: string; x: number; y: number; angle: number; speed: number; damage: number; ownerId: string }) {
    const { id: _bulletId, ...rest } = data;
    this.safeSend({ type: 'shoot', id: this.playerId, bulletId: _bulletId, ...rest });
  }

  broadcastUpgrade(stat: UpgradeStat) {
    this.safeSend({ type: 'upgrade', id: this.playerId, stat });
  }

  broadcastEvolution(shipClass: string) {
    this.safeSend({ type: 'evolve', id: this.playerId, shipClass });
  }

  leave() {
    this.isDead = true;
    this.isConnected = false;
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    this.safeSend({ type: 'leave', id: this.playerId });
    try { this.ws?.close(); } catch {}
    this.ws = null;
  }

  static async getOnlinePlayers(): Promise<any[]> {
    try {
      const cutoff = new Date(Date.now() - 15_000).toISOString();
      const { data } = await supabase
        .from('sessions')
        .select('player_name, total_xp, level')
        .gt('last_seen', cutoff)
        .order('total_xp', { ascending: false })
        .limit(10);
      const seen = new Set<string>();
      return (data ?? []).filter(e => {
        if (!e.player_name || seen.has(e.player_name)) return false;
        seen.add(e.player_name);
        return true;
      });
    } catch { return []; }
  }
}
