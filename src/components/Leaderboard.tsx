import { useEffect, useRef, useState } from 'react';
import { NetworkManager } from '../network/NetworkManager';

interface RankEntry { player_name: string; total_xp: number; level?: number; }

export const Leaderboard: React.FC = () => {
  const [entries, setEntries] = useState<RankEntry[]>([]);
  const [visible, setVisible] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const fetchPlayers = async () => {
    const data = await NetworkManager.getOnlinePlayers();
    setEntries(data);
  };

  useEffect(() => {
    fetchPlayers();
    intervalRef.current = setInterval(fetchPlayers, 3000);
    return () => clearInterval(intervalRef.current);
  }, []);

  return (
    <div
      data-ui="true"
      style={{
        position: 'absolute', top: '16px', right: '16px',
        width: '190px',
        background: 'rgba(6,6,22,0.88)',
        border: '1px solid rgba(0,242,255,0.2)',
        borderRadius: '12px',
        backdropFilter: 'blur(10px)',
        fontFamily: 'Inter, monospace',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          padding: '8px 12px',
          background: 'rgba(0,242,255,0.08)',
          borderBottom: '1px solid rgba(0,242,255,0.15)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          cursor: 'pointer',
        }}
        onClick={() => setVisible(v => !v)}
      >
        <span style={{ color: '#00f2ff', fontSize: '11px', fontWeight: 700, letterSpacing: '1.5px' }}>
          🏆 ONLINE AGORA
        </span>
        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '10px' }}>{visible ? '▲' : '▼'}</span>
      </div>

      {visible && (
        <div style={{ padding: '6px 0' }}>
          {entries.length === 0 ? (
            <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '11px', textAlign: 'center', padding: '10px' }}>
              Sem jogadores online
            </div>
          ) : entries.map((e, i) => (
            <div key={`${e.player_name}-${i}`} style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '5px 12px',
              background: i === 0 ? 'rgba(255,200,0,0.07)' : 'transparent',
              borderBottom: i < entries.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
            }}>
              <span style={{
                fontSize: '11px', fontWeight: 700, minWidth: '18px', textAlign: 'center',
                color: i === 0 ? '#ffcc00' : i === 1 ? '#aaaaaa' : i === 2 ? '#cc8844' : 'rgba(255,255,255,0.35)',
              }}>
                {i === 0 ? '👑' : `#${i + 1}`}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: '#fff', fontSize: '12px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {e.player_name}
                </div>
                <div style={{ color: 'rgba(0,242,255,0.7)', fontSize: '10px' }}>
                  {e.total_xp.toLocaleString()} XP {e.level ? `• Lv${e.level}` : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
