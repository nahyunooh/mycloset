import { useState, useEffect, useRef } from 'react';
import { Icon } from './ui.jsx';
import { urlOf } from '../lib/image';
import { clamp } from '../lib/util';

/* ---------- 착샷 뷰어 ---------- */
export function Viewer({ item, onClose, onUse }) {
  const slides = [{ blob: item.photo, label: '대표 사진' }, ...item.shots.map((b, i) => ({ blob: b, label: '착샷 ' + (i + 1) }))];
  const [idx, setIdx] = useState(0);
  const sc = useRef(null);
  const go = (i) => {
    const el = sc.current;
    if (!el) return;
    const n = clamp(i, 0, slides.length - 1);
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
  };
  const onScroll = () => {
    const el = sc.current;
    if (el) setIdx(clamp(Math.round(el.scrollLeft / el.clientWidth), 0, slides.length - 1));
  };
  useEffect(() => {
    const k = (e) => { if (e.key === 'ArrowLeft') go(idx - 1); if (e.key === 'ArrowRight') go(idx + 1); if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-[480px] min-w-0 flex-col bg-paper"
        style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-none items-center justify-between px-4 py-3">
          <div className="min-w-0">
            <div className="truncate text-[15px] font-medium">{item.name}</div>
            <div className="text-[12px] text-mute">{slides[idx].label} · {idx + 1}/{slides.length}</div>
          </div>
          <button onClick={onClose} className="flex h-9 w-9 flex-none items-center justify-center text-mute" aria-label="닫기"><Icon name="x" /></button>
        </div>
        <div className="relative min-h-0 flex-1">
          <div ref={sc} onScroll={onScroll} className="no-scrollbar flex h-full min-w-0 snap-x snap-mandatory overflow-x-auto overflow-y-hidden">
            {slides.map((s, i) => (
              <div key={i} className="checker flex h-full w-full min-w-0 flex-none snap-center items-center justify-center">
                <img src={urlOf(s.blob)} alt={s.label} draggable={false} className="max-h-full max-w-full object-contain" />
              </div>
            ))}
          </div>
          {slides.length > 1 && idx > 0 && (
            <button onClick={() => go(idx - 1)} className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 shadow" aria-label="이전"><Icon name="left" /></button>
          )}
          {slides.length > 1 && idx < slides.length - 1 && (
            <button onClick={() => go(idx + 1)} className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 shadow" aria-label="다음"><Icon name="right" /></button>
          )}
        </div>
        <div className="flex flex-none flex-col items-center gap-3 px-4 py-3">
          <div className="flex gap-1.5">
            {slides.map((_, i) => <span key={i} className={'h-1.5 rounded-full transition-all ' + (i === idx ? 'w-4 bg-ink' : 'w-1.5 bg-line')} />)}
          </div>
          <button onClick={() => onUse(slides[idx].blob, idx === 0)} className="h-12 w-full rounded-full bg-ink text-[15px] text-white">이 사진으로 코디하기</button>
        </div>
      </div>
    </div>
  );
}
