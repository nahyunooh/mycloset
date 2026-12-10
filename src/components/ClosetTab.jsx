import { useState } from 'react';
import { Chip, ChipRow, Confirm, Icon } from './ui.jsx';
import { CATS } from '../constants';
import { urlOf } from '../lib/image';

/* ---------- 탭 2: 내 옷장 ---------- */
export function ClosetTab({ items, lastBackup, onBackup, onAdd, onEdit, onToggle, onDelete, onOpen }) {
  const [cat, setCat] = useState('전체');
  const [st, setSt] = useState('전체');
  const [askDel, setAskDel] = useState(null);
  const shown = items.filter((i) => (cat === '전체' || i.category === cat) && (st === '전체' || i.status === st));
  const needBackup = items.length > 0 && (!lastBackup || Date.now() - lastBackup > 14 * 86400000);
  return (
    <div className="pb-4">
      {needBackup && (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-sand px-3 py-2.5 text-[12px] leading-relaxed text-mute">
          <span className="min-w-0">{lastBackup ? '백업한 지 오래됐어요.' : '아직 백업한 적이 없어요.'} 데이터가 지워지기 전에 파일로 저장해 두세요.</span>
          <button onClick={onBackup} className="h-8 flex-none rounded-full bg-ink px-3 text-[12px] text-white">백업하기</button>
        </div>
      )}
      <ChipRow>{['전체', ...CATS].map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</ChipRow>
      <div className="mt-1 flex gap-2 py-1">
        {['전체', '보유중', '고민중'].map((s) => <Chip key={s} small active={st === s} onClick={() => setSt(s)}>{s}</Chip>)}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[12px] text-mute">{shown.length}개</span>
        <button onClick={onAdd} className="flex h-9 items-center gap-1 rounded-full bg-ink px-4 text-[13px] text-white"><Icon name="plus" className="h-4 w-4" />옷 추가</button>
      </div>

      {items.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line px-4 py-10 text-center text-[13px] leading-relaxed text-mute">
          옷장이 비어 있어요.<br />사진을 올려 첫 번째 옷을 추가해 보세요.
        </div>
      ) : shown.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line px-4 py-10 text-center text-[13px] text-mute">조건에 맞는 옷이 없어요.</div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {shown.map((it) => (
            <div key={it.id} className="min-w-0 rounded-[14px] border border-[#E5E2DC] bg-white p-[10px]">
              <div className="relative aspect-square w-full overflow-hidden rounded-[10px] bg-[#F5F4F0]">
                <button onClick={() => onOpen(it)} className="block h-full w-full" aria-label={it.name + ' 크게 보기'}>
                  <img src={urlOf(it.photo)} alt={it.name} draggable={false} className="h-full w-full object-contain" />
                </button>
                <button
                  onClick={() => onToggle(it)}
                  className={'absolute left-2 top-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-normal ' + (it.status === '보유중' ? 'bg-[#E3F0FA] text-[#1F5B88]' : 'bg-[#FDF2DE] text-[#8C5B12]')}
                >{it.status}</button>
              </div>
              <div className="mt-2.5">
                <div className="truncate text-[13px]">{it.name}</div>
                <div className="text-[11px] text-mute">{it.category}</div>
                <div className="mt-2 flex items-center gap-2">
                  <button onClick={() => onOpen(it)} className="h-8 min-w-0 flex-1 rounded-full border border-line text-[12px]">착샷 {it.shots.length}장</button>
                  <button onClick={() => onEdit(it)} className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-mute" aria-label={it.name + ' 수정'}><Icon name="edit" className="h-4 w-4" /></button>
                  <button onClick={() => setAskDel(it)} className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-mute" aria-label="삭제"><Icon name="trash" className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {askDel && (
        <Confirm text={'"' + askDel.name + '"을(를) 옷장에서 삭제할까요? 이미 저장한 코디에는 영향이 없어요.'} onCancel={() => setAskDel(null)}
          onOk={() => { onDelete(askDel); setAskDel(null); }} />
      )}
    </div>
  );
}
