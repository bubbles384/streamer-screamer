import { useEffect, useRef } from 'react';
import type { StageGameFactory, StageGameHandle } from '../session/gameFactory';
import { STAGE_HEIGHT, STAGE_WIDTH } from './stageScale';
import { useStageScale } from './useStageScale';

interface AppProps {
  gameFactory: StageGameFactory;
}

export function App({ gameFactory }: AppProps) {
  const gameHost = useRef<HTMLDivElement>(null);
  const pendingDestroy = useRef<number | null>(null);
  const game = useRef<StageGameHandle | null>(null);
  const layout = useStageScale();

  useEffect(() => {
    if (!gameHost.current) return;

    if (pendingDestroy.current !== null) {
      cancelAnimationFrame(pendingDestroy.current);
      pendingDestroy.current = null;
    } else if (!game.current) {
      game.current = gameFactory(gameHost.current);
    }

    return () => {
      pendingDestroy.current = requestAnimationFrame(() => {
        game.current?.destroy(true);
        game.current = null;
        pendingDestroy.current = null;
      });
    };
  }, [gameFactory]);

  const stageStyle = {
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    transform: `translate(${layout.offsetX}px, ${layout.offsetY}px) scale(${layout.scale})`,
  };

  return (
    <main className="viewport" aria-label="Streamer Screamer game">
      <div className="phaser-host" ref={gameHost} aria-hidden="true" />
      <div className="react-stage" style={stageStyle} aria-hidden="true" />
      {!layout.supported && (
        <div className="size-warning" role="status">
          <div className="size-warning__panel">
            <h1>Window too small</h1>
            <p>Streamer Screamer needs a landscape window at least 1280 × 720.</p>
          </div>
        </div>
      )}
    </main>
  );
}
