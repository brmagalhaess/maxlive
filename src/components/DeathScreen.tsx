import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  level: number;
  totalXp: number;
  onRestart: () => void;
}

export const DeathScreen: React.FC<Props> = ({ level, totalXp, onRestart }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      data-ui="true"
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        // Semi-transparent — game is still visible behind
        background: 'rgba(10, 0, 0, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 200 } }}
        style={{
          textAlign: 'center', padding: '40px 48px',
          background: 'rgba(10, 5, 15, 0.88)',
          border: '1px solid rgba(255, 50, 50, 0.3)',
          borderRadius: '24px',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 24px 80px rgba(255,0,0,0.2), 0 0 0 1px rgba(255,0,0,0.1)',
          maxWidth: '480px', width: '90%',
        }}
      >
        {/* Skull icon */}
        <motion.div
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          style={{ fontSize: '60px', marginBottom: '12px' }}
        >
          💀
        </motion.div>

        <motion.h1
          initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1, transition: { delay: 0.2 } }}
          style={{
            fontSize: '36px', fontWeight: 900, margin: '0 0 6px',
            color: '#ff3344',
            textShadow: '0 0 20px #ff0022',
            letterSpacing: '4px',
          }}
        >
          VOCÊ MORREU
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.35 } }}
          style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', margin: '0 0 28px', letterSpacing: '1px' }}
        >
          Sua nave foi destruída
        </motion.p>

        {/* Stats */}
        <motion.div
          initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1, transition: { delay: 0.5 } }}
          style={{
            display: 'flex', gap: '14px', justifyContent: 'center', marginBottom: '28px', flexWrap: 'wrap',
          }}
        >
          {[
            { label: 'NÍVEL', value: `${level}`, icon: '⭐', color: '#00f2ff' },
            { label: 'XP', value: totalXp.toLocaleString(), icon: '✨', color: '#ffcc00' },
            { label: 'RANK', value: level >= 30 ? 'Lendário' : level >= 20 ? 'Épico' : level >= 10 ? 'Raro' : 'Comum',
              icon: '🏆',
              color: level >= 30 ? '#ff88ff' : level >= 20 ? '#ff8800' : level >= 10 ? '#8888ff' : '#aaaaaa' },
          ].map(stat => (
            <div key={stat.label} style={{
              background: 'rgba(255,255,255,0.04)',
              border: `1px solid ${stat.color}30`,
              borderRadius: '12px', padding: '14px 20px', textAlign: 'center',
              minWidth: '90px',
            }}>
              <div style={{ fontSize: '22px', marginBottom: '4px' }}>{stat.icon}</div>
              <div style={{ color: stat.color, fontSize: '18px', fontWeight: 800, marginBottom: '2px' }}>{stat.value}</div>
              <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '9px', letterSpacing: '1px' }}>{stat.label}</div>
            </div>
          ))}
        </motion.div>

        {/* Buttons */}
        <motion.div
          initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1, transition: { delay: 0.7 } }}
          style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}
        >
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: '0 0 28px rgba(0,242,255,0.5)' }}
            whileTap={{ scale: 0.95 }}
            onClick={onRestart}
            style={{
              padding: '14px 36px', fontSize: '16px', fontWeight: 800,
              background: 'linear-gradient(135deg, #00f2ff, #0066ff)',
              border: 'none', borderRadius: '12px', color: '#000',
              cursor: 'pointer', letterSpacing: '2px',
              boxShadow: '0 0 16px rgba(0,242,255,0.3)',
            }}
          >
            ⚡ REVANCHE
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => window.location.href = '/'}
            style={{
              padding: '14px 22px', fontSize: '14px', fontWeight: 700,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '12px', color: 'rgba(255,255,255,0.65)',
              cursor: 'pointer',
            }}
          >
            🏠 Menu
          </motion.button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};
