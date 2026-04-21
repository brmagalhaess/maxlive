import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  isOpen: boolean;
  evolutionLevel: number;
  onSelect: (optionId: string) => void;
}

const LEVEL15_OPTIONS = [
  {
    id: 'destroyer', name: 'DESTROYER', icon: '💥', color: '#ff4422', glow: '#ff4422',
    stats: ['Disparo: RAJADA 3x', 'Dano: ★★★★★', 'Cadência: ★★☆☆☆'],
    description: 'Canhão de rajada. 3 tiros em sequência rápida. STR aumenta dano.',
    attr: 'STR → +dano por tiro',
  },
  {
    id: 'sniper', name: 'SNIPER', icon: '🎯', color: '#00ffcc', glow: '#00ffcc',
    stats: ['Disparo: ÚNICO PERFURANTE', 'Alcance: ★★★★★', 'Cadência: ★☆☆☆☆'],
    description: 'Bala supersônica de longo alcance. DEX aumenta velocidade e alcance.',
    attr: 'DEX → +alcance e velocidade',
  },
  {
    id: 'twin', name: 'TWIN', icon: '♊', color: '#ffcc00', glow: '#ffcc00',
    stats: ['Disparo: DUPLO PARALELO', 'Cadência: ★★★★★', 'Área: ★★★☆☆'],
    description: 'Dois canhões paralelos. Taxa de fogo surpreendente. AGI reduz recarga.',
    attr: 'AGI → -recarga',
  },
];

const LEVEL30_OPTIONS = [
  {
    id: 'shotgun', name: 'SHOTGUN', icon: '🔱', color: '#aa44ff', glow: '#aa44ff',
    stats: ['Disparo: ESPALHA 5 BALAS', 'Dano perto: ★★★★★', 'Alcance: ★★☆☆☆'],
    description: 'Espalha 5 projéteis em cone. Devastador de curta distância. LUK melhora spread.',
    attr: 'LUK → spread menor',
  },
  {
    id: 'laser', name: 'LASER', icon: '⚡', color: '#00ff88', glow: '#00ff88',
    stats: ['Disparo: FEIXE CONTÍNUO', 'Dano/tick: ★★★☆☆', 'Precisão: ★★★★★'],
    description: 'Feixe de energia contínuo. Dano por tick. DEX aumenta duração e precisão.',
    attr: 'DEX → +duração do feixe',
  },
];

export const EvolutionMenu: React.FC<Props> = ({ isOpen, evolutionLevel, onSelect }) => {
  const options = evolutionLevel >= 30 ? LEVEL30_OPTIONS : LEVEL15_OPTIONS;
  const title = evolutionLevel >= 30 ? '🌟 NÍVEL 30 — EVOLUÇÃO FINAL' : '⚡ NÍVEL 15 — ESCOLHA SUA CLASSE';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-ui="true"
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.82)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: '24px', zIndex: 300,
            backdropFilter: 'blur(6px)',
          }}
          onMouseDown={e => e.stopPropagation()}
        >
          <motion.h2
            initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            style={{
              color: '#00f2ff', fontSize: '26px', fontWeight: 700, textAlign: 'center',
              textShadow: '0 0 24px #00f2ff', fontFamily: 'Inter, sans-serif',
              letterSpacing: '2px', margin: 0,
            }}
          >
            {title}
          </motion.h2>

          <p style={{ color: 'rgba(255,255,255,0.55)', margin: '-12px 0 0', fontSize: '13px', fontFamily: 'Inter, sans-serif' }}>
            Escolha o modo de disparo da sua nave
          </p>

          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {options.map((opt, idx) => (
              <motion.div
                key={opt.id}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: { delay: idx * 0.12 } }}
                whileHover={{ scale: 1.06, y: -6 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelect(opt.id)}
                style={{
                  width: '210px', padding: '24px 20px', cursor: 'pointer', textAlign: 'center',
                  background: 'rgba(6,6,18,0.95)',
                  border: `2px solid ${opt.color}44`,
                  borderRadius: '16px',
                  backdropFilter: 'blur(14px)',
                  boxShadow: `0 0 30px ${opt.glow}22`,
                  transition: 'box-shadow 0.2s, border-color 0.2s',
                  fontFamily: 'Inter, sans-serif',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLDivElement).style.boxShadow = `0 0 50px ${opt.glow}55`;
                  (e.currentTarget as HTMLDivElement).style.borderColor = `${opt.color}99`;
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLDivElement).style.boxShadow = `0 0 30px ${opt.glow}22`;
                  (e.currentTarget as HTMLDivElement).style.borderColor = `${opt.color}44`;
                }}
              >
                <div style={{ fontSize: '44px', marginBottom: '10px' }}>{opt.icon}</div>
                <h3 style={{
                  color: opt.color, margin: '0 0 8px', fontSize: '17px',
                  letterSpacing: '2px', textShadow: `0 0 10px ${opt.glow}`,
                }}>{opt.name}</h3>
                <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', margin: '0 0 10px', lineHeight: 1.5 }}>
                  {opt.description}
                </p>
                <div style={{
                  fontSize: '10px', color: opt.color, fontWeight: 600,
                  background: `${opt.color}18`, borderRadius: '6px', padding: '4px 8px', marginBottom: '10px',
                }}>
                  {opt.attr}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', color: 'rgba(255,255,255,0.45)' }}>
                  {opt.stats.map(s => <div key={s}>{s}</div>)}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
