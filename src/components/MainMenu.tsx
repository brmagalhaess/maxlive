import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';

interface MainMenuProps {
  onStart: (name: string) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onStart }) => {
  const [name, setName] = useState('');

  React.useEffect(() => {
    const saved = localStorage.getItem('maxlive_player_name');
    if (saved) setName(saved);
  }, []);

  const handlePlay = () => {
    const finalName = name.trim() || 'Player';
    localStorage.setItem('maxlive_player_name', finalName);
    onStart(finalName);
  };

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(circle, #1a1a2e 0%, #0a0a14 100%)',
      zIndex: 200
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel"
        style={{
          padding: '40px',
          width: '400px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '24px'
        }}
      >
        <h1 className="neon-text" style={{ fontSize: '48px', margin: 0, letterSpacing: '4px' }}>
          MAXLIVE.IO
        </h1>
        
        <p style={{ color: 'rgba(255,255,255,0.6)', margin: 0 }}>
          Evolua sua nave caçando animais e conquistando o mapa.
        </p>

        <input 
          type="text"
          placeholder="Seu Apelido"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handlePlay(); }}
          style={{
            width: '100%',
            padding: '12px 20px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
            color: '#fff',
            fontSize: '18px',
            outline: 'none',
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        />

        <motion.button
          whileHover={{ scale: 1.05, boxShadow: '0 0 20px rgba(0, 242, 255, 0.4)' }}
          whileTap={{ scale: 0.95 }}
          onClick={handlePlay}
          style={{
            width: '100%',
            padding: '15px',
            background: '#00f2ff',
            color: '#0a0a14',
            border: 'none',
            borderRadius: '8px',
            fontSize: '20px',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px'
          }}
        >
          <Play fill="currentColor" /> JOGAR
        </motion.button>
      </motion.div>
    </div>
  );
};
