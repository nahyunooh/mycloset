import { Icon, Sheet } from './ui.jsx';

/* ---------- 백업 시트 ---------- */
export function BackupSheet({ itemCount, outfitCount, placeCount, lastBackup, persisted, busy, ready, onExport, onSaveReady, onImport, onClose }) {
  const fmt = (t) => new Date(t).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  const pick = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (f) onImport(f);
  };
  return (
    <Sheet title="데이터 백업" onClose={onClose}>
      <div className="rounded-xl border border-line bg-white p-3 text-[13px] leading-relaxed">
        <div className="flex justify-between"><span className="text-mute">옷</span><span>{itemCount}개</span></div>
        <div className="flex justify-between"><span className="text-mute">저장한 코디</span><span>{outfitCount}개</span></div>
        <div className="flex justify-between"><span className="text-mute">장소 사진</span><span>{placeCount}개</span></div>
        <div className="flex justify-between"><span className="text-mute">마지막 백업</span><span>{lastBackup ? fmt(lastBackup) : '없음'}</span></div>
      </div>
      <button onClick={onExport} disabled={busy || (itemCount === 0 && outfitCount === 0 && placeCount === 0)} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-[15px] text-white disabled:opacity-35">
        <Icon name="download" className="h-4 w-4" />{busy ? '백업 파일 만드는 중…' : ready ? '다시 만들기' : '백업 파일 만들기'}
      </button>
      {ready && (
        <div className="mt-2 rounded-xl border border-ink bg-white p-3">
          <p className="text-[12px] text-mute">{ready.name} · {(ready.blob.size / 1048576).toFixed(1)}MB 준비됐어요</p>
          <button onClick={onSaveReady} className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-[15px] text-white">
            <Icon name="download" className="h-4 w-4" />저장하기
          </button>
        </div>
      )}
      <label className={'mt-2 flex h-12 w-full cursor-pointer items-center justify-center rounded-full border border-ink text-[15px] text-ink ' + (busy ? 'pointer-events-none opacity-35' : '')}>
        파일에서 가져오기
        <input type="file" accept="application/json,.json" className="hidden" onChange={pick} />
      </label>
      <p className="mt-4 text-[12px] leading-relaxed text-mute">
        옷과 저장한 코디가 사진까지 파일 하나(.json)로 저장돼요. 옷이 많으면 파일이 클 수 있어요.
        같은 파일을 여러 번 불러와도 이미 있는 항목은 건너뛰어서 중복되지 않아요.
      </p>
      {!persisted && (
        <p className="mt-2 rounded-lg bg-sand px-3 py-2 text-[12px] leading-relaxed text-mute">
          이 브라우저는 앱 데이터를 자동으로 지울 수 있어요. 백업을 자주 해 두세요.
        </p>
      )}
    </Sheet>
  );
}
