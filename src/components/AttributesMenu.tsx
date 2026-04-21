import React from 'react';
import { GameEngine } from '../game/engine';
import { ATTRIBUTE_INFO, type UpgradeStat, statUpgradeCost } from '../game/types';

interface Props {
  engine: GameEngine | null;
  mode: 'guide' | 'stats' | null;
  onClose: () => void;
}

export const AttributesMenu: React.FC<Props> = ({ engine, mode, onClose }) => {
  if (!mode || !engine) return null;

  const player = engine.player;
  const pts = player.attributePoints ?? 0;
  const MAX_LVL = 15;

  const handleUpgrade = (key: UpgradeStat, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const current = (player.stats as any)[`${key}Lvl`] ?? 0;
    const cost = statUpgradeCost(current);
    if (pts < cost || current >= MAX_LVL) return;
    engine.networkManager?.broadcastUpgrade(key);
  };

  if (mode === 'guide') {
    return (
      <div
        data-ui="true"
        style={{
          position: 'absolute',
          top: '68px', left: '16px',
          width: '270px',
          background: 'rgba(6,6,22,0.95)',
          border: '1px solid rgba(0,242,255,0.25)',
          borderRadius: '12px',
          backdropFilter: 'blur(14px)',
          fontFamily: 'Inter, sans-serif',
          userSelect: 'none',
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        }}
        onMouseDown={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          padding: '10px 14px',
          borderBottom: '1px solid rgba(0,242,255,0.15)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'rgba(0,242,255,0.06)', borderRadius: '12px 12px 0 0',
        }}>
          <span style={{ color: '#00f2ff', fontSize: '12px', fontWeight: 700, letterSpacing: '1.5px' }}>
            📖 GUIA DE ATRIBUTOS  [P]
          </span>
          <button
            data-ui="true"
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            onMouseDown={e => e.stopPropagation()}
            style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: '16px', padding: '0 2px' }}
          >×</button>
        </div>

        <div style={{ padding: '8px 10px', maxHeight: '55vh', overflowY: 'auto' }}>
          {ATTRIBUTE_INFO.map(info => (
            <div key={info.key} style={{
              padding: '8px', marginBottom: '6px',
              background: 'rgba(255,255,255,0.03)',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.06)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                <span style={{ fontSize: '16px' }}>{info.icon}</span>
                <span style={{ color: '#fff', fontSize: '12px', fontWeight: 700 }}>{info.name}</span>
              </div>
              <div style={{ color: '#00f2ff', fontSize: '11px', marginBottom: '2px' }}>▸ {info.description}</div>
              <div style={{ color: '#ffaa44', fontSize: '10px' }}>★ Breakpoint a cada {info.breakpointEvery}pts: {info.synergyDesc}</div>
            </div>
          ))}
          <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: '10px', marginTop: '4px', textAlign: 'center' }}>
            Custo escala: 1→1 | 5→2 | 10→3 | 15→MAX
          </div>
        </div>
      </div>
    );
  }

  // mode === 'stats'
  return (
    <div
      data-ui="true"
      style={{
        position: 'absolute',
        top: '68px', left: '16px',
        width: '270px',
        background: 'rgba(6,6,22,0.95)',
        border: '1px solid rgba(0,242,255,0.25)',
        borderRadius: '12px',
        backdropFilter: 'blur(14px)',
        fontFamily: 'Inter, sans-serif',
        userSelect: 'none',
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
      }}
      onMouseDown={e => e.stopPropagation()}
    >
      {/* Header */}
      <div style={{
        padding: '10px 14px',
        borderBottom: '1px solid rgba(0,242,255,0.15)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: 'rgba(0,242,255,0.06)', borderRadius: '12px 12px 0 0',
      }}>
        <div style={{ flex: 1 }}>
          <span style={{ color: '#00f2ff', fontSize: '12px', fontWeight: 700, letterSpacing: '1.5px' }}>
            ⚔️ ATRIBUTOS  [O]
          </span>
          <div style={{ color: '#ffcc00', fontSize: '11px', marginTop: '2px' }}>
            {pts} ponto{pts !== 1 ? 's' : ''} disponível{pts !== 1 ? 'is' : ''}
          </div>
        </div>
        <button
          data-ui="true"
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          onMouseDown={e => e.stopPropagation()}
          style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: '16px', padding: '0 2px' }}
        >×</button>
      </div>

      <div style={{ padding: '8px 10px', maxHeight: '55vh', overflowY: 'auto' }}>
        {ATTRIBUTE_INFO.map(info => {
          const current = (player.stats as any)[`${info.key}Lvl`] ?? 0;
          const cost = statUpgradeCost(current);
          const canUpgrade = pts >= cost && current < MAX_LVL;
          const pct = (current / MAX_LVL) * 100;
          const atBreakpoint = current > 0 && current % info.breakpointEvery === 0;

          return (
            <div key={info.key} style={{
              padding: '7px 8px', marginBottom: '5px',
              background: 'rgba(255,255,255,0.03)',
              borderRadius: '8px',
              border: `1px solid ${atBreakpoint ? 'rgba(255,170,0,0.4)' : 'rgba(255,255,255,0.06)'}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ fontSize: '14px' }}>{info.icon}</span>
                  <span style={{ color: '#fff', fontSize: '11px', fontWeight: 700 }}>{info.shortName}</span>
                  {atBreakpoint && <span style={{ color: '#ffaa44', fontSize: '9px' }}>✦ Bônus!</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: '10px' }}>{current}/{MAX_LVL}</span>
                  <button
                    data-ui="true"
                    disabled={!canUpgrade}
                    onClick={(e) => handleUpgrade(info.key, e)}
                    onMouseDown={e => e.stopPropagation()}
                    style={{
                      padding: '2px 8px', fontSize: '10px', fontWeight: 700,
                      background: canUpgrade ? 'rgba(0,242,255,0.15)' : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${canUpgrade ? 'rgba(0,242,255,0.5)' : 'rgba(255,255,255,0.1)'}`,
                      borderRadius: '5px',
                      color: canUpgrade ? '#00f2ff' : 'rgba(255,255,255,0.25)',
                      cursor: canUpgrade ? 'pointer' : 'not-allowed',
                      transition: 'all 0.15s',
                    }}
                  >
                    +1 ({cost}pt)
                  </button>
                </div>
              </div>

              {/* Stat bar */}
              <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: '3px', height: '5px', overflow: 'hidden' }}>
                <div style={{
                  width: `${pct}%`, height: '100%',
                  background: `linear-gradient(90deg, #00f2ff, #00ff88)`,
                  transition: 'width 0.3s ease',
                  borderRadius: '3px',
                  boxShadow: current > 0 ? '0 0 6px #00f2ff66' : 'none',
                }} />
              </div>

              <div style={{ color: 'rgba(0,242,255,0.6)', fontSize: '9px', marginTop: '2px' }}>{info.description}</div>
            </div>
          );
        })}
      </div>

      <div style={{ padding: '6px 10px', borderTop: '1px solid rgba(255,255,255,0.06)', fontSize: '10px', color: 'rgba(255,255,255,0.3)', textAlign: 'center' }}>
        Nível Máx {GAME_CONFIG_MAX_LEVEL} • Custo aumenta a cada 5 pts
      </div>
    </div>
  );
};

// Import is at the top but constant needed here
const GAME_CONFIG_MAX_LEVEL = 40;
