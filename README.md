# 🚀 MaxLive.io

**MaxLive.io** é um jogo multiplayer estilo .io com sistema RPG inspirado em Ragnarok Online, construído com React + Canvas + WebSockets.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![WebSocket](https://img.shields.io/badge/WebSocket-010101?style=flat-square&logo=socketdotio&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

---

## 🎮 Sobre o Jogo

MaxLive.io é um jogo de ação online onde jogadores controlam naves espaciais, lutam contra inimigos e evoluem através de um sistema de atributos inspirado no Ragnarok Online.

### Funcionalidades

- 🚀 **Multiplayer Tempo Real** — WebSocket com servidor dedicado Node.js
- ⚔️ **6 Tipos de Inimigos** — Deer, Peasant, Wolf, Knight, Dragon, Titan (com dificuldade progressiva)
- 🐙 **10 Bosses MVP** — Kraken, Rei Demônio, Gigante de Gelo, Ceifador, Leviatã, Colosso, Bruxa da Praga, Dragão Trovão, Lua de Sangue, Golem Antigo
- 📊 **Sistema de Atributos RO** — STR, AGI, VIT, DEX, RES, LUK com sinergias
- 🏆 **Ranking Online** — Leaderboard de jogadores ativos em tempo real
- ⛺ **Zona Segura** — Área de descanso com regeneração 3× mais rápida
- 🎯 **5 Classes de Naves** — Base, Destroyer, Sniper, Twin, Shotgun, Laser
- 💀 **Sistema de Lápide** — MVP morto deixa lápide; novo MVP nasce no mesmo local após 30 min
- 🔥 **Kill Streaks** — Bônus de XP multiplicativo por eliminações consecutivas
- 🎨 **Visual Premium** — Efeitos de partículas, glow neon, micro-animações

---

## 🏗️ Arquitetura

```
maxlive/
├── src/                    # Cliente (React + Canvas + Vite)
│   ├── components/         # UI: HUD, Leaderboard, DeathScreen, LandingPage
│   ├── game/               # Engine: Player, Enemy, Bullet, Boss, Types
│   │   ├── engine.ts       # Game loop, rendering, state sync
│   │   ├── Player.ts       # Lógica do jogador + atributos
│   │   ├── Enemy.ts        # 6 tipos de inimigo com IA
│   │   ├── Bullet.ts       # Projéteis (player + enemy)
│   │   └── constants.ts    # Configs de gameplay
│   └── network/            # NetworkManager (WebSocket client)
├── server/                 # Servidor Dedicado (Node.js + Express + WS)
│   └── src/
│       ├── index.ts         # HTTP + WebSocket server
│       ├── GameServerEngine.ts  # Authoritative game loop
│       └── game/            # Entidades server-side
└── index.html
```

### Stack Técnica

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 19 + TypeScript + Vite |
| Rendering | HTML5 Canvas 2D |
| Network | WebSocket (ws) |
| Backend | Node.js + Express + ts-node-dev |
| Database | Supabase (PostgreSQL) |
| Auth/Sessions | Supabase RLS |

---

## 🚀 Rodando Localmente

### Pré-requisitos

- Node.js 18+
- npm 9+
- Conta Supabase (para sessões e leaderboard)

### Setup

```bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/maxlive.git
cd maxlive

# 2. Instale dependências do cliente
npm install

# 3. Instale dependências do servidor
cd server && npm install && cd ..

# 4. Configure variáveis de ambiente
# Crie server/.env com:
# SUPABASE_URL=sua_url
# SUPABASE_ANON_KEY=sua_key
```

### Executando

**Terminal 1 — Servidor (porta 8585):**
```bash
cd server
npm run dev
# → [Server] Listening on port 8585
```

**Terminal 2 — Cliente (porta 8181):**
```bash
npm run dev
# → http://localhost:8181/
```

---

## 🎮 Controles

| Tecla | Ação |
|-------|------|
| `W A S D` | Mover nave |
| `Mouse` | Mirar |
| `LMB` (clique) | Atirar |
| `O` | Abrir/fechar atributos |
| `P` | Guia de atributos |
| `ESC` | Fechar menus |

---

## ⚔️ Sistema de Atributos (RO-Inspired)

| Atributo | Efeito |
|----------|--------|
| **STR** | +8 dano por nível, +5 bônus a cada 5 |
| **AGI** | +0.35 velocidade por nível |
| **VIT** | +50 HP por nível, +30 bônus a cada 5, +regen |
| **DEX** | -40ms reload, +0.5 velocidade de bala + range |
| **RES** | +7% redução de dano (cap 65%) |
| **LUK** | +3% crit, +20% XP bônus a cada 5 |

---

## 🐙 Bosses MVP

| Boss | HP Base | Dano | Velocidade | Habilidade |
|------|---------|------|-----------|-----------|
| 🐙 Kraken | 8,000 | 90 | 1.2 | Tentáculos |
| 👹 Rei Demônio | 7,000 | 110 | 1.0 | Fogo infernal |
| 🧊 Gigante Gelo | 12,000 | 70 | 0.8 | Congelamento |
| 💀 Ceifador | 5,000 | 130 | 2.2 | Teleporte |
| 🌀 Leviatã | 15,000 | 80 | 0.6 | Vórtice |
| ⚙️ Colosso | 18,000 | 60 | 0.5 | Escudo |
| 🧙 Bruxa Praga | 6,000 | 95 | 1.8 | Veneno |
| ⚡ Dragão Trovão | 9,000 | 100 | 1.5 | Raio |
| 🐺 Lua de Sangue | 7,500 | 120 | 2.0 | Fúria |
| 🗿 Golem Antigo | 20,000 | 55 | 0.4 | Terremoto |

---

## 📜 Licença

MIT License — feito com ❤️ por [Crowntech](https://github.com/crowntech)
