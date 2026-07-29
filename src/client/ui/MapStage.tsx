/**
 * The one React component that touches the renderer.
 *
 * Mounted once with no props and an empty dependency array, so React never
 * participates in a frame. Host state (active level, selection, camera mode) is
 * pushed imperatively into the renderer rather than passed as props, which is what
 * keeps the reconciler out of the 60fps path entirely.
 */
import { useEffect, useRef, useState } from 'react';
import type { SimSource } from '../source/SimSource';
import { MapRenderer, type PickResult, type RenderHostState } from '../render/MapRenderer';

interface Props {
  source: SimSource;
  hostState: RenderHostState;
  onPickWanderer: (id: number) => void;
  /** Entity table index of a creature the viewer clicked, for its field plate. */
  onPickEntity: (defIdx: number) => void;
  onManualPan: () => void;
}

export function MapStage({
  source,
  hostState,
  onPickWanderer,
  onPickEntity,
  onManualPan,
}: Props): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<MapRenderer | null>(null);
  const [hover, setHover] = useState<PickResult | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Latest callbacks in a ref, so the renderer is created exactly once and never
  // torn down just because a parent re-rendered.
  const cbs = useRef({ onPickWanderer, onPickEntity, onManualPan });
  cbs.current = { onPickWanderer, onPickEntity, onManualPan };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const renderer = new MapRenderer(canvas, source);
    rendererRef.current = renderer;

    renderer.onHoverChange = (pick) => setHover(pick);
    renderer.onPick = (pick) => {
      if (pick === null) return;
      // The renderer hit-tests both kinds and the tooltip names both, so both are
      // clickable: a person opens their file, a creature opens its field plate.
      if (pick.kind === 'wanderer') cbs.current.onPickWanderer(pick.id);
      else cbs.current.onPickEntity(pick.defIdx);
    };
    renderer.onFreePan = () => cbs.current.onManualPan();

    return () => {
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [source]);

  useEffect(() => {
    rendererRef.current?.setHostState(hostState);
  }, [hostState]);

  const table = source.getEntityTable();
  const hoverInfo =
    hover === null
      ? null
      : hover.kind === 'wanderer'
        ? source.getWanderer(hover.id)
        : table[hover.defIdx];

  return (
    <div
      className="map-wrap"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPointer({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
    >
      <canvas ref={canvasRef} />
      {hover !== null && hoverInfo !== undefined && hoverInfo !== null && (
        <div
          className="map-tooltip"
          style={{
            left: Math.min(pointer.x + 14, 9999),
            top: pointer.y + 14,
          }}
        >
          {'tag' in hoverInfo ? (
            <>
              <div style={{ color: 'var(--ui-text)' }}>
                {hoverInfo.tag} {hoverInfo.name}
              </div>
              <div style={{ color: 'var(--ui-dim)' }}>
                {hoverInfo.archetypeName} · click to follow
              </div>
            </>
          ) : (
            <>
              <div style={{ color: hoverInfo.color }}>
                {hoverInfo.designation === null
                  ? hoverInfo.name
                  : `${hoverInfo.designation} — ${hoverInfo.name}`}
              </div>
              <div style={{ color: 'var(--ui-dim)' }}>
                {hoverInfo.behaviour} · hostility {hoverInfo.hostility}/10 · click for its file
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
