import { useState } from 'react';
import { RenameSheet } from './RenameSheet.jsx';
import { Confirm, Icon } from './ui.jsx';
import { urlOf } from '../lib/image';

export function SavedTab({ outfits, onLoad, onDelete, onRename }) {
  const [askDel, setAskDel] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const fmt = (t) => {
    const d = new Date(t);
    return d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) + ' ' + d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  };
  if (outfits.length === 0) {
    return (
      <div className="mt-6 rounded-xl border border-dashed border-line px-4 py-10 text-center text-[13px] leading-relaxed text-mute">
        저장한 코디가 없어요.<br />코디 보드에서 '코디 저장'을 눌러 보세요.
      </div>
    );
  }
  return (
    <div className="pb-4">
      <div className="mb-2 text-[12px] text-mute">{outfits.length}개</div>
      <div className="grid grid-cols-2 gap-3">
        {outfits.map((o) => (
          <div key={o.id} className="min-w-0 overflow-hidden rounded-xl border border-line bg-white">
            <img src={urlOf(o.thumb)} alt="저장한 코디" draggable={false} className="aspect-[3/4] w-full object-cover" />
            <div className="p-2.5">
              <div className="flex items-center justify-between gap-1">
                <div className="min-w-0 truncate text-[13px]">{o.name || '이름 없는 코디'}</div>
                <button onClick={() => setRenaming(o)} className="-mr-1 flex h-7 w-7 flex-none items-center justify-center rounded-full text-mute" aria-label="이름 수정"><Icon name="edit" className="h-4 w-4" /></button>
              </div>
              <div className="text-[11px] text-mute">{fmt(o.createdAt)}</div>
              <div className="mt-2 flex gap-2">
                <button onClick={() => onLoad(o)} className="h-8 min-w-0 flex-1 rounded-full bg-ink text-[12px] text-white">보드에 불러오기</button>
                <button onClick={() => setAskDel(o)} className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-mute" aria-label="삭제"><Icon name="trash" className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {askDel && <Confirm text="이 코디를 삭제할까요?" onCancel={() => setAskDel(null)} onOk={() => { onDelete(askDel); setAskDel(null); }} />}
      {renaming && <RenameSheet title="코디 이름 수정" initial={renaming.name} onClose={() => setRenaming(null)} onSave={(n) => onRename(renaming.id, n)} />}
    </div>
  );
}
