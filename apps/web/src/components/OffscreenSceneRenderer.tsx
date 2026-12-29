import { useCallback, useRef, useState } from 'react';
import type { Scene } from '@loom/shared';
import { ScenePlayer } from './ScenePlayer';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../lib/layoutEngine';
import { captureSceneContainerAsJpeg, type CapturedSceneImage } from '../lib/sceneCapture';

/**
 * Provides a hidden offscreen chalkboard container + `captureScene(scene)` helper
 * so the self-correction loop can render any scene, wait a frame, and snapshot it
 * via lazy-loaded `html-to-image`.
 */
export function useOffscreenSceneCapture() {
  const [sceneToRender, setSceneToRender] = useState<Scene | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const captureScene = useCallback(async (scene: Scene): Promise<CapturedSceneImage> => {
    setSceneToRender(scene);
    // Give React + Framer Motion two frames to paint the final step state offscreen
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    await new Promise<void>((resolve) => setTimeout(resolve, 60));

    if (!containerRef.current) {
      throw new Error('Offscreen capture container not mounted.');
    }
    return captureSceneContainerAsJpeg(containerRef.current);
  }, []);

  const OffscreenHost = (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: '-10000px',
        top: '0',
        width: `${BOARD_WIDTH}px`,
        height: `${BOARD_HEIGHT}px`,
        pointerEvents: 'none',
        zIndex: -1,
        backgroundColor: '#2C4A3E',
      }}
    >
      <div ref={containerRef} style={{ width: `${BOARD_WIDTH}px`, height: `${BOARD_HEIGHT}px` }}>
        {sceneToRender && (
          <ScenePlayer
            scene={sceneToRender}
            currentStepIndex={Math.max(0, sceneToRender.steps.length - 1)}
          />
        )}
      </div>
    </div>
  );

  return { captureScene, OffscreenHost };
}
