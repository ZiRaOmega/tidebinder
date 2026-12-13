// The marks every creature is drawn with: a common outline, its eyes, its teeth.
const OUTLINE = '#06121f';

function outlined(ctx, size) {
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = size * 0.03;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function eye(ctx, x, y, radius, iris = '#ffe45c') {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 1.25, radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = radius * 0.35;
  ctx.stroke();
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(x - radius * 0.25, y, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(x - radius * 0.3, y, radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function tooth(ctx, x, y, length) {
  const half = Math.abs(length) * 0.32;
  ctx.beginPath();
  ctx.moveTo(x - half, y);
  ctx.lineTo(x + half, y);
  ctx.lineTo(x, y + length * 1.5);
  ctx.closePath();
  ctx.fill();
}

export { OUTLINE, outlined, eye, tooth };
