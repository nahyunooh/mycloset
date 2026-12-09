import { useState, useRef } from 'react';
import { PlaceAddSheet } from './PlaceAddSheet.jsx';
import { PlaceManager } from './PlaceManager.jsx';
import { Chip, ChipRow, Confirm, Icon } from './ui.jsx';
import { BGS, CATS, DEFAULT_W, MAX_PLACES } from '../constants';
import { canvasToBlob, fileToCanvas, urlOf } from '../lib/image';
import { clamp } from '../lib/util';

/* ---------- 탭 1: 코디 보드 ---------- */
export function BoardTab({ items, board, setBoard, sel, setSel, addLayer, onSave, onExport, busy, goCloset, places, onAddPlace, onRenamePlace, onDeletePlace, say }) {
  const canvasRef = useRef(null);
  const drag = useRef(null);
  const [cat, setCat] = useState('전체');
  const [askClear, setAskClear] = useState(false);
  const [pendingPlace, setPendingPlace] = useState(null);
  const [managing, setManaging] = useState(false);

  const setLayer = (id, patch) => setBoard((b) => ({ ...b, layers: b.layers.map((l) => (l.uid === id ? { ...l, ...patch } : l)) }));
  const selLayer = board.layers.find((l) => l.uid === sel) || null;

  const bringFront = () => {
    if (!selLayer) return;
    setBoard((b) => ({ ...b, layers: [...b.layers.filter((l) => l.uid !== sel), b.layers.find((l) => l.uid === sel)] }));
  };
  const removeSel = () => {
    if (!selLayer) return;
    setBoard((b) => ({ ...b, layers: b.layers.filter((l) => l.uid !== sel) }));
    setSel(null);
  };
  const onPickPlace = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const c = await fileToCanvas(f, 1600);
      const blob = await canvasToBlob(c, 'image/jpeg', 0.85);
      setPendingPlace(blob);
    } catch (err) { say('사진을 열 수 없어요'); }
  };
  const full = places.length >= MAX_PLACES;

  const bgStyle = board.bgType === 'photo' && board.photo
    ? { backgroundImage: 'url("' + urlOf(board.photo) + '")', backgroundSize: 'cover', backgroundPosition: 'center' }
    : { backgroundColor: board.bgColor };

  const shown = cat === '전체' ? items : items.filter((i) => i.category === cat);

  return (
    <div className="pb-4">
      {/* 배경 선택 */}
      <div className="mb-2 flex items-center justify-between text-[12px] text-mute">
        <span>배경</span>
        <button onClick={() => setManaging(true)} className="text-accent underline">장소 사진 관리 {places.length}/{MAX_PLACES}</button>
      </div>
      <div className="no-scrollbar flex min-w-0 items-center gap-2.5 overflow-x-auto py-1">
        {BGS.map((b) => {
          const active = board.bgType === 'color' && board.bgColor === b.color;
          return (
            <button key={b.id} onClick={() => setBoard((s) => ({ ...s, bgType: 'color', bgColor: b.color }))} className="flex flex-none flex-col items-center gap-1" aria-label={b.name}>
              <span className={'block h-9 w-9 rounded-full border-2 ' + (active ? 'border-accent' : 'border-line')} style={{ backgroundColor: b.color }} />
              <span className={'text-[10px] ' + (active ? 'text-ink' : 'text-mute')}>{b.name}</span>
            </button>
          );
        })}
        {places.map((p) => {
          const active = board.bgType === 'photo' && board.placeId === p.id;
          return (
            <button key={p.id} onClick={() => setBoard((s) => ({ ...s, bgType: 'photo', photo: p.blob, placeId: p.id }))} className="flex flex-none flex-col items-center gap-1" aria-label={p.name}>
              <span className={'block h-9 w-9 rounded-full border-2 bg-cover bg-center ' + (active ? 'border-accent' : 'border-line')} style={{ backgroundImage: 'url("' + urlOf(p.blob) + '")' }} />
              <span className={'block max-w-[44px] truncate text-center text-[10px] ' + (active ? 'text-ink' : 'text-mute')}>{p.name}</span>
            </button>
          );
        })}
        {full ? (
          <button onClick={() => say('장소 사진은 최대 ' + MAX_PLACES + '개까지 등록할 수 있어요')} className="flex flex-none flex-col items-center gap-1 opacity-50">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-mute text-mute"><Icon name="plus" className="h-4 w-4" /></span>
            <span className="text-[10px] text-mute">가득 참</span>
          </button>
        ) : (
          <label className="flex flex-none cursor-pointer flex-col items-center gap-1">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-mute text-mute"><Icon name="plus" className="h-4 w-4" /></span>
            <span className="text-[10px] text-mute">장소 추가</span>
            <input type="file" accept="image/*" className="hidden" onChange={onPickPlace} />
          </label>
        )}
      </div>

      {/* 캔버스 */}
      <div
        ref={canvasRef}
        onPointerDown={() => setSel(null)}
        className="relative mt-2 w-full select-none overflow-hidden rounded-xl border border-line"
        style={{ aspectRatio: '3 / 4', touchAction: 'pan-y', ...bgStyle }}
      >
        {board.layers.length === 0 && (
          <div className={'pointer-events-none absolute inset-0 flex items-center justify-center px-8 text-center text-[13px] leading-relaxed ' + (board.bgType === 'color' && board.bgColor === '#3B3E43' ? 'text-white/60' : 'text-mute')}>
            아래 옷 목록에서 아이템을 누르면<br />여기에 올라와요
          </div>
        )}
        {board.layers.map((l) => (
          <img
            key={l.uid} src={urlOf(l.blob)} alt="" draggable={false} className="layer"
            style={{
              left: l.x * 100 + '%', top: l.y * 100 + '%', width: l.w * 100 + '%', transform: 'translate(-50%, -50%)',
              outline: sel === l.uid ? '1.5px dashed #8A6F52' : 'none', outlineOffset: 2,
              boxShadow: sel === l.uid ? '0 0 0 4px rgba(255,255,255,0.55)' : 'none',
            }}
            onDragStart={(e) => e.preventDefault()}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.stopPropagation();
              setSel(l.uid);
              const r = canvasRef.current.getBoundingClientRect();
              drag.current = { id: l.uid, sx: e.clientX, sy: e.clientY, ox: l.x, oy: l.y, w: r.width, h: r.height };
              try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.id !== l.uid) return;
              setLayer(l.uid, { x: clamp(d.ox + (e.clientX - d.sx) / d.w, 0, 1), y: clamp(d.oy + (e.clientY - d.sy) / d.h, 0, 1) });
            }}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
          />
        ))}
      </div>

      {/* 선택 아이템 컨트롤 */}
      <div className="mt-3 rounded-xl border border-line bg-white p-3">
        <div className="flex items-center gap-3">
          <span className="w-8 flex-none text-[12px] text-mute">크기</span>
          <input
            type="range" min="8" max="100" disabled={!selLayer}
            value={selLayer ? Math.round(selLayer.w * 100) : 40}
            onChange={(e) => selLayer && setLayer(selLayer.uid, { w: +e.target.value / 100 })}
            className="disabled:opacity-40"
          />
        </div>
        <div className="mt-3 flex gap-2">
          <button onClick={bringFront} disabled={!selLayer} className="flex h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-full border border-line text-[12.5px] disabled:opacity-35"><Icon name="up" className="h-4 w-4" />맨 앞으로</button>
          <button onClick={removeSel} disabled={!selLayer} className="flex h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-full border border-line text-[12.5px] disabled:opacity-35"><Icon name="trash" className="h-4 w-4" />선택 삭제</button>
          <button onClick={() => setAskClear(true)} disabled={board.layers.length === 0} className="flex h-10 min-w-0 flex-1 items-center justify-center rounded-full border border-line text-[12.5px] disabled:opacity-35">전체 비우기</button>
        </div>
        {!selLayer && board.layers.length > 0 && <p className="mt-2 text-[11px] text-mute">캔버스의 아이템을 눌러 선택하면 크기를 조절할 수 있어요.</p>}
      </div>

      {/* 저장 / 다운로드 */}
      <div className="mt-3 flex gap-2">
        <button onClick={onSave} disabled={busy} className="h-12 min-w-0 flex-1 rounded-full bg-ink text-[14px] text-white disabled:opacity-40">코디 저장</button>
        <button onClick={onExport} disabled={busy} className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-ink text-[14px] text-ink disabled:opacity-40">
          <Icon name="download" className="h-4 w-4" />{busy ? '합성 중…' : 'PNG 저장'}
        </button>
      </div>

      {/* 옷 목록 */}
      <div className="mb-1 mt-6 text-[12px] text-mute">내 옷 (탭하면 캔버스에 올라가요)</div>
      <ChipRow>{['전체', ...CATS].map((c) => <Chip key={c} small active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</ChipRow>
      {items.length === 0 ? (
        <div className="mt-2 rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-mute">
          아직 등록한 옷이 없어요.
          <button onClick={goCloset} className="mt-2 block w-full text-accent underline">내 옷장에서 추가하기</button>
        </div>
      ) : shown.length === 0 ? (
        <div className="mt-2 rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-mute">이 카테고리에는 옷이 없어요.</div>
      ) : (
        <div className="no-scrollbar mt-2 flex min-w-0 gap-2.5 overflow-x-auto pb-1">
          {shown.map((it) => (
            <button key={it.id} onClick={() => addLayer(it.photo, DEFAULT_W[it.category] || 0.4)} className="w-[76px] flex-none text-left">
              <span className={'checker flex h-[96px] w-[76px] items-center justify-center overflow-hidden rounded-lg border ' + (it.status === '고민중' ? 'border-dashed border-accent' : 'border-line')}>
                <img src={urlOf(it.photo)} alt={it.name} draggable={false} className="h-full w-full object-contain" />
              </span>
              <span className="mt-1 block truncate text-[11px] text-mute">{it.name}</span>
            </button>
          ))}
        </div>
      )}

      {askClear && (
        <Confirm text="캔버스의 모든 아이템을 비울까요?" okLabel="비우기" onCancel={() => setAskClear(false)}
          onOk={() => { setBoard((b) => ({ ...b, layers: [], outfitId: null })); setSel(null); setAskClear(false); }} />
      )}
      {pendingPlace && <PlaceAddSheet blob={pendingPlace} count={places.length} onClose={() => setPendingPlace(null)} onSave={onAddPlace} />}
      {managing && <PlaceManager places={places} onRename={onRenamePlace} onDelete={onDeletePlace} onClose={() => setManaging(false)} />}
    </div>
  );
}
