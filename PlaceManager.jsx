import { useState } from 'react';
import { Confirm, Icon, Sheet } from './ui.jsx';
import { MAX_PLACES } from '../constants';
import { urlOf } from '../lib/image';

export function PlaceManager({ places, onRename, onDelete, onClose }) {
  const [drafts, setDrafts] = useState({});
  const [askDel, setAskDel] = useState(null);
  return (
    <Sheet title={'장소 사진 관리 (' + places.length + '/' + MAX_PLACES + ')'} onClose={onClose}>
      {places.length === 0 && <p className="py-6 text-center text-[13px] text-mute">등록한 장소 사진이 없어요.</p>}
      <div className="flex flex-col gap-3">
        {places.map((p) => (
          <div key={p.id} className="flex items-center gap-3">
            <img src={urlOf(p.blob)} alt="" className="h-16 w-12 flex-none rounded-lg border border-line object-cover" />
            <input
              value={drafts[p.id] !== undefined ? drafts[p.id] : p.name} maxLength={20}
              onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: e.target.value }))}
              onBlur={() => {
                if (drafts[p.id] !== undefined) {
                  const v = drafts[p.id].trim();
                  if (v && v !== p.name) onRename(p.id, v);
                  setDrafts((d) => { const n = { ...d }; delete n[p.id]; return n; });
                }
              }}
              className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-[14px] outline-none focus:border-accent"
            />
            <button onClick={() => setAskDel(p)} className="flex h-9 w-9 flex-none items-center justify-center text-mute" aria-label="삭제"><Icon name="trash" className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
      {askDel && (
        <Confirm text={'"' + askDel.name + '" 사진을 삭제할까요? 이미 저장한 코디에는 영향이 없어요.'} onCancel={() => setAskDel(null)}
          onOk={() => { onDelete(askDel.id); setAskDel(null); }} />
      )}
    </Sheet>
  );
}
