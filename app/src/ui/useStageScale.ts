import { useEffect, useMemo, useState } from 'react';
import { getStageLayout } from './stageScale';

export function useStageScale() {
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));

  useEffect(() => {
    const updateViewport = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  return useMemo(() => getStageLayout(viewport.width, viewport.height), [viewport]);
}
