import React from 'react';

interface Props {
  level: number;
  xp: number;
  maxXp: number;
  health: number;
  maxHealth: number;
  totalXp: number;
  attributePoints: number;
}

export const GameHUD: React.FC<Props> = ({ level, xp, maxXp, health, maxHealth, totalXp, attributePoints }) => {
  const xpPct  = Math.min(100, maxXp > 0 ? (xp / maxXp) * 100 : 0);
  const hpPct  = Math.max(0, Math.min(100, (health / maxHealth) * 100));
  const hpHue  = Math.round((hpPct / 100) * 120);
  const isMaxLevel = level >= 40;

  return (
    <div
      data-ui="true"
      style={{
        position: 'absolute', bottom: '18px', left: '50%', transform: 'translateX(-50%)',
        pointerEvents: 'none',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '7px',
        minWidth: '340px',
        userSelect: 'none',
      }}
    >
      {/* Level + XP text */}
      <div style={{
        background: 'rgba(6,6,18,0.88)',
        border: `1px solid ${isMaxLevel ? 'rgba(255,200,0,0.5)' : 'rgba(0,242,255,0.25)'}`,
        borderRadius: '12px', padding: '7px 22px', textAlign: 'center',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', gap: '16px',
      }}>
        <span style={{
          color: isMaxLevel ? '#ffcc00' : '#00f2ff',
          fontSize: '20px', fontWeight: 800, fontFamily: 'Inter, sans-serif',
          textShadow: isMaxLevel ? '0 0 14px #ffcc00' : '0 0 12px #00f2ff',
          letterSpacing: '0.5px',
        }}>
          {isMaxLevel ? '👑' : '⭐'} Nível {level}
        </span>

        {attributePoints > 0 && (
          <span style={{
            background: 'rgba(255,200,0,0.15)', border: '1px solid rgba(255,200,0,0.4)',
            color: '#ffcc00', fontSize: '11px', fontWeight: 700,
            borderRadius: '6px', padding: '2px 8px',
            animation: 'pulse 1s infinite',
          }}>
            +{attributePoints} pts [O]
          </span>
        )}

        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '11px', fontFamily: 'Inter, monospace' }}>
          {Math.floor(totalXp).toLocaleString()} XP
        </span>
      </div>

      {/* XP Bar */}
      <div style={{
        width: '340px', height: '10px',
        background: 'rgba(0,0,0,0.55)',
        borderRadius: '5px',
        border: '1px solid rgba(0,242,255,0.18)',
        overflow: 'hidden', position: 'relative',
      }}>
        {isMaxLevel ? (
          <div style={{
            width: '100%', height: '100%',
            background: 'linear-gradient(90deg, #ffcc00, #ff8800)',
            boxShadow: '0 0 12px #ffcc0066',
          }} />
        ) : (
          <div style={{
            width: `${xpPct}%`, height: '100%',
            background: 'linear-gradient(90deg, #00f2ff, #00ff88)',
            transition: 'width 0.2s ease',
            boxShadow: xpPct > 0 ? '0 0 10px #00f2ff88' : 'none',
          }} />
        )}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ color: isMaxLevel ? '#000' : 'rgba(255,255,255,0.5)', fontSize: '8px', fontWeight: 700, fontFamily: 'Inter, monospace' }}>
            {isMaxLevel ? 'NÍVEL MÁXIMO' : `${Math.floor(xp)} / ${maxXp} XP`}
          </span>
        </div>
      </div>

      {/* Health Bar */}
      <div style={{
        width: '340px', height: '16px',
        background: 'rgba(0,0,0,0.65)',
        borderRadius: '8px',
        border: '1px solid rgba(255,255,255,0.12)',
        overflow: 'hidden', position: 'relative',
      }}>
        <div style={{
          width: `${hpPct}%`, height: '100%',
          background: `linear-gradient(90deg, hsl(${hpHue},100%,36%), hsl(${hpHue},100%,56%))`,
          borderRadius: '8px',
          transition: 'width 0.1s ease, background 0.3s ease',
          boxShadow: `0 0 12px hsl(${hpHue},100%,45%)44`,
        }} />
        <span style={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
          color: 'rgba(255,255,255,0.95)', fontSize: '11px', fontWeight: 700,
          fontFamily: 'Inter, sans-serif', userSelect: 'none',
          textShadow: '0 1px 4px rgba(0,0,0,0.9)', whiteSpace: 'nowrap',
        }}>
          {Math.ceil(health)} / {Math.ceil(maxHealth)} HP
        </span>
      </div>
    </div>
  );
};
