import { useState, useEffect, useRef, useCallback } from 'react';
import { Confirm, Icon } from './ui.jsx';
import { canvasToBlob } from '../lib/image';
import { makePattern, strokeLine, pushUndo, popUndo } from '../lib/brush';

const ZOOMS = [1, 2, 3];

/* 전체 화면 브러시 편집기. work: 지금 결과 캔버스, base: 되살리기용 원본(같은 크기) */
export function BrushEditor({ work, base, limitedRestore, onCancel, onDone }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const ringRef = useRef(null);
  const undoRef = useRef([]);
  const patternRef = useRef(null);
  const activeRef = useRef(null); // { id, last, startX, startY, panX, panY }
  const [tool, setTool] = useState('erase'); // erase | restore | pan
  const [size, setSize] = useState(24);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [undoCount, setUndoCount] = useState(0);
  const [askCancel, setAskCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  // 캔버스 초기화
  useEffect(() => {
    const c = canvasRef.current;
    c.width = work.width; c.height = work.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(work, 0, 0);
    patternRef.current = makePattern(ctx, base);
  }, [work, base]);

  // 화면 영역 크기
  useEffect(() => {
    const el = wrapRef.current;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = box.w && box.h ? Math.min(box.w / work.width, box.h / work.height) : 0;
  const dispW = work.width * fit * zoom;
  const dispH = work.height * fit * zoom;
  const clampPan = useCallback((p) => {
    const mx = Math.max(0, (dispW - box.w) / 2);
    const my = Math.max(0, (dispH - box.h) / 2);
    return { x: Math.max(-mx, Math.min(mx, p.x)), y: Math.max(-my, Math.min(my, p.y)) };
  }, [dispW, dispH, box.w, box.h]);

  useEffect(() => { setPan((p) => clampPan(p)); }, [clampPan]);

  const toCanvas = (e) => {
    const c = canvasRef.current;
    const r = c.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) };
  };
  const moveRing = (e) => {
    const ring = ringRef.current;
    if (!ring) return;
    const r = wrapRef.current.getBoundingClientRect();
    const d = size * (dispW / work.width);
    ring.style.display = tool === 'pan' ? 'none' : 'block';
    ring.style.width = d + 'px'; ring.style.height = d + 'px';
    ring.style.transform = 'translate(' + (e.clientX - r.left - d / 2) + 'px,' + (e.clientY - r.top - d / 2) + 'px)';
  };

  const onDown = (e) => {
    if (activeRef.current) return; // 두 번째 손가락은 무시
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'pan') {
      activeRef.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
      return;
    }
    const c = canvasRef.current;
    const ctx = c.getContext('2d');
    setUndoCount(pushUndo(undoRef.current, ctx, c.width, c.height));
    const pt = toCanvas(e);
    strokeLine(ctx, tool, pt, pt, size, patternRef.current);
    activeRef.current = { id: e.pointerId, last: pt };
    moveRing(e);
  };
  const onMove = (e) => {
    moveRing(e);
    const a = activeRef.current;
    if (!a || a.id !== e.pointerId) return;
    if (tool === 'pan') {
      setPan(clampPan({ x: a.panX + (e.clientX - a.startX), y: a.panY + (e.clientY - a.startY) }));
      return;
    }
    const pt = toCanvas(e);
    strokeLine(canvasRef.current.getContext('2d'), tool, a.last, pt, size, patternRef.current);
    a.last = pt;
  };
  const onUp = (e) => {
    const a = activeRef.current;
    if (a && a.id === e.pointerId) activeRef.current = null;
    if (e.pointerType !== 'mouse' && ringRef.current) ringRef.current.style.display = 'none';
  };

  const undo = () => {
    const c = canvasRef.current;
    if (popUndo(undoRef.current, c.getContext('2d'))) setUndoCount(undoRef.current.length);
  };
  const done = async () => {
    if (busy) return;
    setBusy(true);
    try { onDone(await canvasToBlob(canvasRef.current, 'image/png')); }
    catch (e) { setBusy(false); }
  };
  const cancel = () => (undoCount > 0 ? setAskCancel(true) : onCancel());
  const changeZoom = (z) => { setZoom(z); setPan({ x: 0, y: 0 }); };

  const toolBtn = (id, label) => (
    <button
      onClick={() => setTool(id)}
      className={'h-10 flex-1 rounded-full border text-[13px] ' + (tool === id ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink')}
    >{label}</button>
  );

  return (
    <div className="fixed inset-0 z-[60] flex justify-center bg-paper" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex h-full w-full min-w-0 max-w-[480px] flex-col">
        <div className="flex flex-none items-center justify-between px-4 py-3">
          <button onClick={cancel} className="h-9 px-2 text-[14px] text-mute">취소</button>
          <div className="text-[15px] font-medium">브러시로 다듬기</div>
          <button onClick={done} disabled={busy} className="h-9 rounded-full bg-ink px-4 text-[14px] text-white disabled:opacity-40">{busy ? '…' : '완료'}</button>
        </div>

        <div
          ref={wrapRef}
          className="checker relative mx-3 min-h-0 flex-1 overflow-hidden rounded-xl border border-line"
          style={{ touchAction: 'none' }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          onPointerEnter={moveRing} onPointerLeave={() => { if (ringRef.current) ringRef.current.style.display = 'none'; }}
        >
          <canvas
            ref={canvasRef}
            style={{
              position: 'absolute', left: '50%', top: '50%', maxWidth: 'none',
              width: dispW + 'px', height: dispH + 'px',
              transform: 'translate(calc(-50% + ' + pan.x + 'px), calc(-50% + ' + pan.y + 'px))',
              touchAction: 'none',
            }}
          />
          <div ref={ringRef} className="pointer-events-none absolute left-0 top-0 hidden rounded-full border-2 border-accent bg-white/20" />
        </div>

        <div className="flex-none px-4 pb-3 pt-3">
          <div className="flex gap-2">
            {toolBtn('erase', '지우기')}
            {toolBtn('restore', '되살리기')}
            {toolBtn('pan', '이동')}
            <button
              onClick={undo} disabled={undoCount === 0}
              className="flex h-10 w-12 flex-none items-center justify-center rounded-full border border-line bg-white text-[12px] text-ink disabled:opacity-35"
            >되돌리기</button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="w-14 flex-none text-[12px] text-mute">크기 {size}</span>
            <input type="range" min="4" max="80" value={size} onChange={(e) => setSize(+e.target.value)} />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="w-14 flex-none text-[12px] text-mute">확대</span>
            {ZOOMS.map((z) => (
              <button
                key={z} onClick={() => changeZoom(z)}
                className={'h-8 flex-1 rounded-full border text-[12px] ' + (zoom === z ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink')}
              >{z}배</button>
            ))}
          </div>
          {limitedRestore && (
            <p className="mt-2 text-[11px] leading-relaxed text-mute">저장된 사진은 원본이 없어서, 이번 편집에서 지운 곳만 되살릴 수 있어요.</p>
          )}
        </div>
      </div>
      {askCancel && <Confirm text="수정한 내용을 버리고 나갈까요?" okLabel="버리기" onOk={onCancel} onCancel={() => setAskCancel(false)} />}
    </div>
  );
}
