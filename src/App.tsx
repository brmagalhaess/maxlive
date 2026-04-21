import { useState, useEffect, useRef, useCallback } from 'react';
import { GameEngine } from './game/engine';
import { GameHUD } from './components/GameHUD';
import { Leaderboard } from './components/Leaderboard';
import { AttributesMenu } from './components/AttributesMenu';
import { EvolutionMenu } from './components/EvolutionMenu';
import { DeathScreen } from './components/DeathScreen';
import { LandingPage } from './components/LandingPage';

type AppState = 'landing' | 'playing' | 'dead';

interface HudData {
  level: number; xp: number; maxXp: number;
  health: number; maxHealth: number;
  totalXp: number; attributePoints: number;
}

// MVP Status indicator component
function MvpIndicator({ bossAlive, engineRef }: { bossAlive: boolean; engineRef: React.RefObject<GameEngine | null> }) {
  const [countdown, setCountdown] = useState('');
  const [hasTombstone, setHasTombstone] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const engine = engineRef.current;
      if (!engine) return;
      if (engine.tombstone && engine.tombstone.nextSpawnAt) {
        setHasTombstone(true);
        const remaining = Math.max(0, engine.tombstone.nextSpawnAt - Date.now());
        const min = Math.floor(remaining / 60000);
        const sec = Math.floor((remaining % 60000) / 1000);
        setCountdown(`${min}:${sec.toString().padStart(2, '0')}`);
      } else {
        setHasTombstone(false);
        setCountdown('');
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [engineRef]);

  let text: string;
  let bg: string;
  let border: string;
  let color: string;
  let shadow: string;
  let icon: string;

  if (bossAlive) {
    text = 'MVP VIVO'; icon = '⚠';
    bg = 'rgba(180,0,0,0.85)'; border = 'rgba(255,50,50,0.6)';
    color = '#ff4444'; shadow = '0 0 20px rgba(255,0,0,0.4)';
  } else if (hasTombstone) {
    text = `MVP MORTO — ressurge em ${countdown}`; icon = '💀';
    bg = 'rgba(80,50,0,0.85)'; border = 'rgba(255,180,50,0.5)';
    color = '#ffaa33'; shadow = '0 0 12px rgba(255,150,0,0.3)';
  } else {
    text = 'MVP: aguardando spawn...'; icon = '⏳';
    bg = 'rgba(30,30,50,0.75)'; border = 'rgba(100,100,150,0.3)';
    color = 'rgba(255,255,255,0.5)'; shadow = 'none';
  }

  return (
    <div
      data-ui="true"
      style={{
        position: 'absolute', top: '16px', left: '50%', transform: 'translateX(-50%)',
        background: bg, border: `1px solid ${border}`,
        borderRadius: '10px', padding: '6px 20px',
        color, fontWeight: 800, fontSize: '13px',
        fontFamily: 'Inter, sans-serif', letterSpacing: '1.5px',
        boxShadow: shadow,
        animation: bossAlive ? 'pulse 1.5s ease-in-out infinite' : 'none',
        zIndex: 100, whiteSpace: 'nowrap',
      }}
    >
      {icon} {text}
    </div>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const rafRef    = useRef<number>(0);

  const [appState, setAppState] = useState<AppState>('landing');
  const [hudData, setHudData] = useState<HudData>({
    level: 1, xp: 0, maxXp: 100, health: 220, maxHealth: 220, totalXp: 0, attributePoints: 0,
  });
  const [deadData, setDeadData] = useState({ level: 1, totalXp: 0 });
  const [attrMode, setAttrMode] = useState<'guide' | 'stats' | null>(null);
  const [evolutionState, setEvolutionState] = useState<{ open: boolean; level: number }>({ open: false, level: 15 });
  const [bossAlive, setBossAlive] = useState(false);

  // Game loop
  const startLoop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    const loop = (t: number) => {
      if (engineRef.current) engineRef.current.update(t);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, []);

  const stopLoop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  }, []);

  // Cleanup previous engine completely
  const destroyEngine = useCallback(() => {
    stopLoop();
    if (engineRef.current) {
      engineRef.current.restart();
      engineRef.current = null;
    }
  }, [stopLoop]);

  const initGame = useCallback((playerName: string) => {
    if (!canvasRef.current) return;

    // Ensure canvas is sized
    const canvas = canvasRef.current;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const engine = new GameEngine(canvas);
    engineRef.current = engine;

    engine.onPlayerStateUpdate = (p) => {
      setHudData({
        level: p.level, xp: p.xp, maxXp: p.maxXp,
        health: p.health, maxHealth: p.maxHealth,
        totalXp: p.totalXp, attributePoints: p.attributePoints,
      });
    };

    engine.player.onDeath = () => {
      setDeadData({ level: engine.player.level, totalXp: engine.player.totalXp });
      setAppState('dead');
    };

    engine.onEvolutionTrigger = (level) => {
      setEvolutionState({ open: true, level });
    };

    engine.onLevelUp = () => {};

    engine.onAttributeGain = () => {};

    engine.onBossStateChange = (alive: boolean) => {
      setBossAlive(alive);
    };

    engine.initNetwork(playerName);
    startLoop();
  }, [startLoop]);

  // Canvas resize
  useEffect(() => {
    const resize = () => {
      if (canvasRef.current) {
        canvasRef.current.width  = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Stop loop only when going to landing
  useEffect(() => {
    if (appState === 'landing') {
      destroyEngine();
    }
  }, [appState, destroyEngine]);

  // Global keyboard shortcuts (P = guide, O = stats)
  useEffect(() => {
    if (appState !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'p' || e.key === 'P') setAttrMode(m => m === 'guide' ? null : 'guide');
      if (e.key === 'o' || e.key === 'O') setAttrMode(m => m === 'stats' ? null : 'stats');
      if (e.key === 'Escape') setAttrMode(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appState]);

  const handlePlay = useCallback((playerName?: string) => {
    destroyEngine();
    const name = playerName ?? localStorage.getItem('maxlive_player_name') ?? 'Piloto';
    setAppState('playing');
    // Wait for React to render canvas before init
    setTimeout(() => initGame(name), 150);
  }, [initGame, destroyEngine]);

  const handleEvolutionSelect = useCallback((optionId: string) => {
    if (engineRef.current) {
      engineRef.current.player.shipClass = optionId as any;
      engineRef.current.networkManager?.broadcastEvolution(optionId);
    }
    setEvolutionState({ open: false, level: 15 });
  }, []);

  const handleRestart = useCallback(() => {
    destroyEngine();
    setAttrMode(null);
    setEvolutionState({ open: false, level: 15 });
    setHudData({ level: 1, xp: 0, maxXp: 100, health: 220, maxHealth: 220, totalXp: 0, attributePoints: 0 });
    setBossAlive(false);
    setAppState('playing');

    const savedName = localStorage.getItem('maxlive_player_name') ?? 'Piloto';
    setTimeout(() => initGame(savedName), 200);
  }, [initGame, destroyEngine]);

  const isGameVisible = appState === 'playing' || appState === 'dead';

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#060612' }}>
      {appState === 'landing' && <LandingPage onPlay={handlePlay} />}

      <canvas
        ref={canvasRef}
        style={{
          display: isGameVisible ? 'block' : 'none',
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        }}
      />

      {appState === 'playing' && (
        <>
          <GameHUD
            level={hudData.level} xp={hudData.xp} maxXp={hudData.maxXp}
            health={hudData.health} maxHealth={hudData.maxHealth}
            totalXp={hudData.totalXp} attributePoints={hudData.attributePoints}
          />

          <AttributesMenu engine={engineRef.current} mode={attrMode} onClose={() => setAttrMode(null)} />

          <Leaderboard />

          {/* MVP status indicator */}
          <MvpIndicator bossAlive={bossAlive} engineRef={engineRef} />

          {/* Keyboard shortcuts hint */}
          {attrMode === null && (
            <div
              data-ui="true"
              style={{
                position: 'absolute', top: '68px', left: '16px',
                color: 'rgba(255,255,255,0.25)', fontSize: '11px',
                fontFamily: 'Inter, monospace', lineHeight: 1.8, pointerEvents: 'none',
              }}
            >
              <div>[P] Guia de Atributos</div>
              <div>[O] Seus Atributos {hudData.attributePoints > 0 ? `— ✦ ${hudData.attributePoints} ptos disponíveis!` : ''}</div>
              <div>[WASD] Mover  [Mouse] Mirar  [LMB] Atirar</div>
            </div>
          )}

          <EvolutionMenu isOpen={evolutionState.open} evolutionLevel={evolutionState.level} onSelect={handleEvolutionSelect} />
        </>
      )}

      {appState === 'dead' && (
        <DeathScreen level={deadData.level} totalXp={deadData.totalXp} onRestart={handleRestart} />
      )}
    </div>
  );
}
