/* ---------- 아이콘 ---------- */
export const ICONS = {
  board: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 16l3-4 3 3 2-2 2 3" /><circle cx="9" cy="8" r="1.2" /></>,
  closet: <><path d="M12 8.5V11" /><path d="M12 8.5a2 2 0 1 0-2-2" /><path d="M3 19l9-8 9 8z" /></>,
  saved: <path d="M6 3h12v18l-6-4-6 4z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  up: <path d="M12 19V5M5 12l7-7 7 7" />,
  trash: <><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  left: <path d="M15 5l-7 7 7 7" />,
  right: <path d="M9 5l7 7-7 7" />,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 16l5-5 4 4 3-3 6 6" /></>,
  download: <><path d="M12 4v11M7 11l5 5 5-5" /><path d="M5 20h14" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
};
export function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

/* ---------- 공통 UI ---------- */
export function Chip({ active, onClick, children, small }) {
  return (
    <button
      onClick={onClick}
      className={'flex-none whitespace-nowrap rounded-full border transition-colors ' + (small ? 'px-3 py-1 text-[12px] ' : 'px-3.5 py-1.5 text-[13px] ') +
        (active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-mute')}
    >{children}</button>
  );
}
export function ChipRow({ children }) {
  return <div className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto py-1">{children}</div>;
}
export function Confirm({ text, okLabel = '삭제', onOk, onCancel }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-6" onClick={onCancel}>
      <div className="w-full max-w-[320px] rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-[14px] leading-relaxed text-ink">{text}</p>
        <div className="mt-4 flex gap-2">
          <button onClick={onCancel} className="h-10 flex-1 rounded-full border border-line bg-white text-[14px] text-mute">취소</button>
          <button onClick={onOk} className="h-10 flex-1 rounded-full bg-ink text-[14px] text-white">{okLabel}</button>
        </div>
      </div>
    </div>
  );
}
export function Sheet({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="flex max-h-[92dvh] w-full max-w-[480px] min-w-0 flex-col rounded-t-3xl bg-paper"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-none items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-[16px] font-medium">{title}</h2>
          <button onClick={onClose} className="-mr-2 flex h-9 w-9 items-center justify-center text-mute" aria-label="닫기"><Icon name="x" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 pb-5">{children}</div>
      </div>
    </div>
  );
}
