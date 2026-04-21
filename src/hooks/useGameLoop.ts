import { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/engine';

export function useGameLoop(canvasRef: React.RefObject<HTMLCanvasElement>) {
  const engineRef = useRef<GameEngine | null>(null);
  const [engine, setEngine] = useState<GameEngine | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Create engine once
    if (!engineRef.current) {
      engineRef.current = new GameEngine(canvasRef.current);
      setEngine(engineRef.current); // Trigger React to know engine is ready
    }

    let animationId: number;
    let running = true;

    const loop = (time: number) => {
      if (!running) return;
      if (engineRef.current) {
        engineRef.current.update(time);
      }
      animationId = requestAnimationFrame(loop);
    };

    animationId = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(animationId);
    };
  }, [canvasRef]);

  return engine;
}
