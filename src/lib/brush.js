/* 브러시 보정: 그리기 로직 (화면과 분리, 순수 함수) */
export const MAX_UNDO = 10;

/* 되살리기용 원본 캔버스를 패턴으로 만든다. 같은 좌표에만 칠해지도록 no-repeat. */
export function makePattern(ctx, base) {
  return ctx.createPattern(base, 'no-repeat');
}

function paint(ctx, a, b, size) {
  if (a.x === b.x && a.y === b.y) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, size / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

/* mode: 'erase' = 투명하게, 'restore' = 원본으로 되돌리기 */
export function strokeLine(ctx, mode, a, b, size, pattern) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size;
  // 먼저 해당 영역을 비운다 (반투명 가장자리와 겹쳐 쌓이지 않도록)
  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#000';
  paint(ctx, a, b, size);
  if (mode === 'restore' && pattern) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = pattern;
    ctx.fillStyle = pattern;
    paint(ctx, a, b, size);
  }
  ctx.restore();
}

/* 되돌리기: 획을 시작하기 전에 스냅샷을 저장한다. 오래된 것부터 버린다. */
export function pushUndo(stack, ctx, w, h) {
  stack.push(ctx.getImageData(0, 0, w, h));
  while (stack.length > MAX_UNDO) stack.shift();
  return stack.length;
}

export function popUndo(stack, ctx) {
  const img = stack.pop();
  if (!img) return false;
  ctx.putImageData(img, 0, 0);
  return true;
}

/* 같은 크기의 빈 캔버스 + 내용 복사 */
export function cloneCanvas(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}
