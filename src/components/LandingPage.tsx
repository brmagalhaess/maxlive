import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';

interface Props { onPlay: (name?: string) => void; }

const FEATURES = [
  { icon: '⚔️', title: 'RPG Profundo', desc: '6 atributos inspirados em Ragnarok Online com custos escalantes e breakpoints' },
  { icon: '👹', title: '10 Boss Épicos', desc: 'Kraken, Rei Demônio, Gigante do Gelo e mais — cada um com habilidades únicas' },
  { icon: '🛸', title: '5 Classes de Nave', desc: 'Destroyer, Sniper, Twin, Shotgun e Laser com modos de disparo únicos' },
  { icon: '⛺', title: 'Zona de Descanso', desc: 'Área segura para recuperar e planejar sua próxima batalha' },
  { icon: '🌍', title: 'Multijogador Real', desc: 'WebSocket em tempo real — enfrente outros jogadores no mesmo servidor' },
  { icon: '🏆', title: 'King of the Map', desc: 'Seja o rei do servidor — todos verão sua coroa e seta apontando para você' },
];

export const LandingPage: React.FC<Props> = ({ onPlay }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showName, setShowName] = useState(false);
  const [name, setName] = useState(() => localStorage.getItem('maxlive_player_name') ?? '');

  // Animated starfield
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let w = window.innerWidth, h = window.innerHeight;
    canvas.width = w; canvas.height = h;

    const resize = () => { w = window.innerWidth; h = window.innerHeight; canvas.width = w; canvas.height = h; };
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 200 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.8 + 0.3,
      speed: Math.random() * 0.3 + 0.08,
      alpha: Math.random(),
    }));

    let ships: { x: number; y: number; angle: number; speed: number; length: number; hue: number }[] = [];
    for (let i = 0; i < 4; i++) {
      ships.push({ x: Math.random() * w, y: Math.random() * h, angle: Math.random() * Math.PI * 2, speed: 0.6 + Math.random() * 1.0, length: 20 + Math.random() * 20, hue: [180,220,280,330][i] });
    }

    let raf: number;
    const animate = () => {
      ctx.fillStyle = '#060612';
      ctx.fillRect(0, 0, w, h);

      stars.forEach(s => {
        s.y += s.speed;
        if (s.y > h) { s.y = 0; s.x = Math.random() * w; }
        s.alpha = 0.5 + 0.5 * Math.sin(Date.now() / 1000 + s.x);
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;

      ships.forEach(ship => {
        ship.x += Math.cos(ship.angle) * ship.speed;
        ship.y += Math.sin(ship.angle) * ship.speed;
        if (ship.x < -50) ship.x = w + 50;
        if (ship.x > w + 50) ship.x = -50;
        if (ship.y < -50) ship.y = h + 50;
        if (ship.y > h + 50) ship.y = -50;

        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);
        ctx.shadowBlur = 16;
        ctx.shadowColor = `hsl(${ship.hue}, 100%, 60%)`;
        ctx.fillStyle = `hsl(${ship.hue}, 100%, 60%)`;
        ctx.beginPath();
        ctx.moveTo(ship.length, 0); ctx.lineTo(-ship.length * 0.7, -ship.length * 0.5);
        ctx.lineTo(-ship.length * 0.3, 0); ctx.lineTo(-ship.length * 0.7, ship.length * 0.5);
        ctx.closePath(); ctx.fill();
        ctx.restore();

        // Trail
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);
        const trailGrad = ctx.createLinearGradient(-ship.length * 0.8, 0, -ship.length * 3, 0);
        trailGrad.addColorStop(0, `hsla(${ship.hue},100%,60%,0.5)`);
        trailGrad.addColorStop(1, 'transparent');
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-ship.length * 0.8, 0); ctx.lineTo(-ship.length * 3, 0); ctx.stroke();
        ctx.restore();
      });

      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);

  const handlePlay = () => {
    const finalName = name.trim() || 'Piloto';
    localStorage.setItem('maxlive_player_name', finalName);
    onPlay(finalName);
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflowX: 'hidden', fontFamily: 'Inter, sans-serif', background: '#060612' }}>
      <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }} />

      {/* Hero */}
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '40px 20px', textAlign: 'center' }}>
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 180 }}>
          <div style={{ fontSize: '72px', marginBottom: '8px' }}>🚀</div>
        </motion.div>

        <motion.h1
          initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1, transition: { delay: 0.2 } }}
          style={{
            fontSize: 'clamp(42px, 8vw, 80px)', fontWeight: 900, margin: '0 0 8px',
            background: 'linear-gradient(135deg, #00f2ff, #0066ff, #aa44ff)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            textShadow: 'none', letterSpacing: '4px',
          }}
        >
          MAXLIVE.IO
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.4 } }}
          style={{ color: 'rgba(255,255,255,0.6)', fontSize: '18px', margin: '0 0 48px', maxWidth: '500px', lineHeight: 1.7 }}
        >
          O jogo .io mais épico do universo.<br/>Evolua, conquiste e domine o servidor.
        </motion.p>

        {!showName ? (
          <motion.button
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.6 } }}
            whileHover={{ scale: 1.06, boxShadow: '0 0 40px rgba(0,242,255,0.6)' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowName(true)}
            style={{
              padding: '18px 56px', fontSize: '20px', fontWeight: 800,
              background: 'linear-gradient(135deg, #00f2ff, #0044ff)',
              border: 'none', borderRadius: '14px', color: '#000',
              cursor: 'pointer', letterSpacing: '2px',
              boxShadow: '0 0 24px rgba(0,242,255,0.35)',
              display: 'flex', alignItems: 'center', gap: '10px',
            }}
          >
            <Play fill="currentColor" size={22} />
            JOGAR AGORA
          </motion.button>
        ) : (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            style={{ display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center', minWidth: '320px' }}
          >
            <input
              autoFocus
              type="text"
              placeholder="Seu nome de piloto..."
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handlePlay(); }}
              style={{
                width: '100%', padding: '14px 22px', fontSize: '18px',
                background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(0,242,255,0.4)',
                borderRadius: '12px', color: '#fff', outline: 'none',
                textAlign: 'center', fontFamily: 'Inter, sans-serif',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
              <motion.button
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                onClick={handlePlay}
                style={{
                  flex: 1, padding: '14px', fontSize: '17px', fontWeight: 800,
                  background: 'linear-gradient(135deg, #00f2ff, #0044ff)',
                  border: 'none', borderRadius: '12px', color: '#000', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                }}
              >
                <Play fill="currentColor" size={18} /> ENTRAR NA BATALHA
              </motion.button>
              <button
                onClick={() => setShowName(false)}
                style={{
                  padding: '14px 20px', fontSize: '15px',
                  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '12px', color: 'rgba(255,255,255,0.6)', cursor: 'pointer',
                }}
              >✕</button>
            </div>
          </motion.div>
        )}

        {/* Features grid */}
        <motion.div
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.8 } }}
          style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px', marginTop: '72px', maxWidth: '900px', width: '100%',
          }}
        >
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: 1 + i * 0.07 } }}
              whileHover={{ y: -4, boxShadow: '0 12px 40px rgba(0,242,255,0.15)' }}
              style={{
                background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(0,242,255,0.1)',
                borderRadius: '16px', padding: '24px 20px', textAlign: 'left',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ fontSize: '32px', marginBottom: '10px' }}>{f.icon}</div>
              <h3 style={{ color: '#00f2ff', fontSize: '16px', fontWeight: 700, margin: '0 0 6px' }}>{f.title}</h3>
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '13px', margin: 0, lineHeight: 1.6 }}>{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 1.4 } }}
          style={{ marginTop: '60px', color: 'rgba(255,255,255,0.2)', fontSize: '12px' }}
        >
          © 2025 Crowntech · MaxLive.io
        </motion.div>
      </div>
    </div>
  );
};
