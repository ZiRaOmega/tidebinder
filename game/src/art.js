// Procedural art: the sea, the creatures, the Tidebinder, the icons and a card's face.
import { PALETTE, FONT } from './config.js';
import { CARDS, KEYWORDS, cardCost, cardName, cardText } from './cards.js';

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

function razer(ctx, s, t) {
  const w = s * 0.95;
  const h = s * 0.6;
  const cy = -h * 0.62;
  outlined(ctx, s);
  ctx.fillStyle = '#d9602f';
  ctx.beginPath();
  ctx.moveTo(w * 0.3, cy);
  ctx.lineTo(w * 0.64, cy - h * 0.55);
  ctx.lineTo(w * 0.52, cy);
  ctx.lineTo(w * 0.64, cy + h * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const body = ctx.createLinearGradient(0, cy - h * 0.5, 0, cy + h * 0.5);
  body.addColorStop(0, '#ff9d62');
  body.addColorStop(1, '#a8371b');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, cy, w * 0.48, h * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffb07a';
  ctx.beginPath();
  ctx.moveTo(-w * 0.1, cy - h * 0.46);
  ctx.lineTo(w * 0.08, cy - h * 0.85);
  ctx.lineTo(w * 0.3, cy - h * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a0d0a';
  ctx.beginPath();
  ctx.moveTo(-w * 0.47, cy - h * 0.05);
  ctx.lineTo(-w * 0.1, cy - h * 0.2);
  ctx.lineTo(-w * 0.1, cy + h * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff4dc';
  for (let i = 0; i < 4; i += 1) tooth(ctx, -w * 0.4 + i * w * 0.08, cy - h * 0.1 + i * 2, s * 0.035);
  eye(ctx, -w * 0.26, cy - h * 0.26, s * 0.07);
}

function wisp(ctx, s, t) {
  const cy = -s * 0.62 + Math.sin(t * 2.4) * s * 0.05;
  // a drowned glow: cold, deep, and lit from within
  const halo = ctx.createRadialGradient(0, cy, s * 0.1, 0, cy, s * 0.66);
  halo.addColorStop(0, 'rgba(120, 255, 235, 0.55)');
  halo.addColorStop(0.45, 'rgba(40, 180, 190, 0.3)');
  halo.addColorStop(1, 'rgba(20, 90, 130, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, cy, s * 0.66, 0, Math.PI * 2);
  ctx.fill();
  // tattered strands hanging under the core
  ctx.strokeStyle = 'rgba(90, 230, 220, 0.7)';
  ctx.lineWidth = s * 0.03;
  ctx.lineCap = 'round';
  for (let strand = -2; strand <= 2; strand += 1) {
    const sway = Math.sin(t * 3 + strand) * s * 0.07;
    ctx.beginPath();
    ctx.moveTo(strand * s * 0.06, cy + s * 0.12);
    ctx.bezierCurveTo(strand * s * 0.12 + sway, cy + s * 0.3, strand * s * 0.05 + sway, cy + s * 0.42, strand * s * 0.11 + sway, cy + s * 0.54);
    ctx.stroke();
  }
  // the core: a dark pearl with a bright heart
  const core = ctx.createRadialGradient(-s * 0.03, cy - s * 0.04, 0, 0, cy, s * 0.21);
  core.addColorStop(0, '#c8fff4');
  core.addColorStop(0.35, '#22b8a8');
  core.addColorStop(1, '#083a44');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, cy, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = s * 0.025;
  ctx.stroke();
  // two eyes like lanterns, and no mouth: the silence is the threat
  for (const side of [-1, 1]) {
    const glow = ctx.createRadialGradient(side * s * 0.06, cy - s * 0.03, 0, side * s * 0.06, cy - s * 0.03, s * 0.06);
    glow.addColorStop(0, 'rgba(190, 255, 250, 0.9)');
    glow.addColorStop(1, 'rgba(190, 255, 250, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(side * s * 0.06, cy - s * 0.03, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eafffb';
    ctx.beginPath();
    ctx.ellipse(side * s * 0.06, cy - s * 0.03, s * 0.022, s * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // the ring of cold water it drags around itself
  ctx.strokeStyle = 'rgba(170, 255, 240, 0.5)';
  ctx.lineWidth = s * 0.012;
  ctx.beginPath();
  ctx.ellipse(0, cy + s * 0.02, s * 0.31, s * 0.35, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function brute(ctx, s, t) {
  const w = s * 0.95;
  const h = s * 0.8;
  outlined(ctx, s);
  for (const side of [-1, 1]) {
    const arm = ctx.createLinearGradient(0, -h * 0.55, 0, 0);
    arm.addColorStop(0, '#8aa39a');
    arm.addColorStop(1, '#42554f');
    ctx.fillStyle = arm;
    ctx.beginPath();
    ctx.ellipse(side * w * 0.46, -h * 0.26, w * 0.12, h * 0.26, side * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#cfc4a6';
    ctx.lineWidth = s * 0.018;
    ctx.lineCap = 'round';
    for (let claw = 0; claw < 3; claw += 1) {
      const cx2 = side * w * (0.42 + claw * 0.05);
      ctx.beginPath();
      ctx.moveTo(cx2, -h * 0.05);
      ctx.quadraticCurveTo(cx2 + side * s * 0.04, 0, cx2 + side * s * 0.02, s * 0.012);
      ctx.stroke();
    }
  }
  const shell = ctx.createLinearGradient(0, -h * 1.02, 0, 0);
  shell.addColorStop(0, '#7f948b');
  shell.addColorStop(0.45, '#4a5f57');
  shell.addColorStop(1, '#26332f');
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.02);
  ctx.quadraticCurveTo(-w * 0.5, -h * 0.9, 0, -h * 1.0);
  ctx.quadraticCurveTo(w * 0.5, -h * 0.9, w * 0.42, -h * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230, 255, 245, 0.5)';
  ctx.lineWidth = s * 0.014;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -h * 0.86);
  ctx.quadraticCurveTo(0, -h * 1.02, w * 0.3, -h * 0.86);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(10, 24, 20, 0.55)';
  ctx.lineWidth = s * 0.018;
  for (const line of [0.68, 0.42, 0.18]) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.4 * (1 - line * 0.3), -h * line);
    ctx.quadraticCurveTo(0, -h * (line + 0.12), w * 0.4 * (1 - line * 0.3), -h * line);
    ctx.stroke();
  }
  for (const [bx, by, size] of [[-0.26, -0.74, 0.032], [0.24, -0.62, 0.026]]) {
    ctx.fillStyle = '#b9b09a';
    ctx.beginPath();
    ctx.arc(bx * w, by * h, s * size, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5e574a';
    ctx.lineWidth = s * 0.008;
    ctx.stroke();
    ctx.fillStyle = '#3f3a32';
    ctx.beginPath();
    ctx.arc(bx * w, by * h, s * size * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#101a17';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.56, w * 0.24, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  eye(ctx, -w * 0.09, -h * 0.56, s * 0.03, '#ffd35c');
  eye(ctx, w * 0.09, -h * 0.56, s * 0.03, '#ffd35c');
  ctx.fillStyle = '#101a17';
  ctx.beginPath();
  ctx.moveTo(-w * 0.17, -h * 0.44);
  ctx.quadraticCurveTo(0, -h * 0.34, w * 0.17, -h * 0.44);
  ctx.quadraticCurveTo(0, -h * 0.4, -w * 0.17, -h * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f1e9d6';
  for (let fang = -2; fang <= 2; fang += 1) {
    const fx = fang * w * 0.055;
    ctx.beginPath();
    ctx.moveTo(fx - s * 0.016, -h * 0.425);
    ctx.lineTo(fx + s * 0.016, -h * 0.425);
    ctx.lineTo(fx, -h * 0.385);
    ctx.closePath();
    ctx.fill();
  }
}

function harpy(ctx, s, t) {
  const flap = Math.sin(t * 4) * 0.2;
  const cy = -s * 0.58;
  outlined(ctx, s);
  // wings: three ragged feathers a side
  for (const side of [-1, 1]) {
    for (let feather = 0; feather < 3; feather += 1) {
      const wing = ctx.createLinearGradient(0, cy - s * 0.3, side * s * 0.6, cy + s * 0.15);
      wing.addColorStop(0, '#6c7f96');
      wing.addColorStop(1, '#2a3646');
      ctx.fillStyle = wing;
      ctx.beginPath();
      ctx.moveTo(side * s * 0.06, cy - s * 0.04);
      ctx.quadraticCurveTo(side * s * 0.3, cy - s * 0.38 - feather * s * 0.04 + flap * s * 0.4, side * (s * 0.62 - feather * s * 0.05), cy - s * 0.26 + feather * s * 0.15 - flap * s);
      ctx.lineTo(side * (s * 0.5 - feather * s * 0.05), cy - s * 0.16 + feather * s * 0.16 - flap * s * 0.8);
      ctx.quadraticCurveTo(side * s * 0.28, cy + s * 0.04 + feather * s * 0.1, side * s * 0.06, cy + s * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  // body: bone-white chest, slate back
  const body = ctx.createLinearGradient(0, cy - s * 0.28, 0, cy + s * 0.34);
  body.addColorStop(0, '#d8dee7');
  body.addColorStop(1, '#5d6c80');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, cy + s * 0.02, s * 0.19, s * 0.31, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // a vulture's bare head, hooked beak and red eye
  ctx.fillStyle = '#c9b9a6';
  ctx.beginPath();
  ctx.arc(-s * 0.05, cy - s * 0.36, s * 0.125, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4b4038';
  ctx.beginPath();
  ctx.moveTo(-s * 0.15, cy - s * 0.42);
  ctx.quadraticCurveTo(-s * 0.34, cy - s * 0.4, -s * 0.3, cy - s * 0.28);
  ctx.quadraticCurveTo(-s * 0.24, cy - s * 0.3, -s * 0.16, cy - s * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7d2f2a';
  ctx.beginPath();
  ctx.moveTo(-s * 0.02, cy - s * 0.48);
  ctx.lineTo(s * 0.08, cy - s * 0.62);
  ctx.lineTo(s * 0.12, cy - s * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  eye(ctx, -s * 0.08, cy - s * 0.38, s * 0.032, '#ff4f4f');
  // breast feathers
  ctx.strokeStyle = 'rgba(40, 52, 68, 0.45)';
  ctx.lineWidth = s * 0.014;
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    ctx.arc(0, cy + s * 0.02 + row * s * 0.08, s * 0.09, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // talons gripping the ledge
  ctx.strokeStyle = '#b9a06a';
  ctx.lineWidth = s * 0.03;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.07, cy + s * 0.3);
    ctx.lineTo(side * s * 0.08, -s * 0.01);
    ctx.stroke();
    for (const toe of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.08, -s * 0.005);
      ctx.lineTo(side * s * 0.08 + toe * s * 0.045, s * 0.005);
      ctx.stroke();
    }
  }
}

function sailor(ctx, s, t) {
  const sway = Math.sin(t * 1.4) * s * 0.03;
  const h = s * 0.95;
  outlined(ctx, s);
  const coat = ctx.createLinearGradient(0, -h, 0, 0);
  coat.addColorStop(0, '#3f6f7a');
  coat.addColorStop(1, '#1d3b44');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-s * 0.2 + sway, -h * 0.55);
  ctx.lineTo(s * 0.2 + sway, -h * 0.55);
  ctx.lineTo(s * 0.26, 0);
  ctx.lineTo(-s * 0.26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#2f5a63';
  ctx.lineWidth = s * 0.08;
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, -h * 0.5);
  ctx.lineTo(-s * 0.34, -h * 0.72);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s * 0.18, -h * 0.5);
  ctx.lineTo(s * 0.3, -h * 0.3);
  ctx.stroke();
  ctx.strokeStyle = '#8c6b3e';
  ctx.lineWidth = s * 0.035;
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, -h * 0.72);
  ctx.lineTo(-s * 0.48, -h * 1.05);
  ctx.stroke();
  ctx.fillStyle = '#8fb7a3';
  ctx.beginPath();
  ctx.arc(sway, -h * 0.68, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e9eef2';
  ctx.beginPath();
  ctx.ellipse(sway, -h * 0.8, s * 0.17, s * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  eye(ctx, sway - s * 0.06, -h * 0.69, s * 0.03, '#7dffe9');
  eye(ctx, sway + s * 0.05, -h * 0.69, s * 0.03, '#7dffe9');
  ctx.strokeStyle = 'rgba(90, 190, 120, 0.8)';
  ctx.lineWidth = s * 0.025;
  ctx.beginPath();
  ctx.moveTo(s * 0.05, -h * 0.55);
  ctx.quadraticCurveTo(s * 0.14 + sway, -h * 0.3, s * 0.08, -h * 0.05);
  ctx.stroke();
}

function eelBody(ctx, s, h, wig) {
  ctx.beginPath();
  ctx.moveTo(s * 0.28, 0);
  ctx.bezierCurveTo(s * 0.5, -h * 0.35, -s * 0.45, -h * 0.4, -s * 0.1 + wig, -h * 0.75);
  ctx.bezierCurveTo(-s * 0.02, -h * 0.86, -s * 0.14, -h * 0.88, -s * 0.2 + wig, -h * 0.9);
}

function eel(ctx, s, t) {
  const h = s * 0.95;
  const wig = Math.sin(t * 2.6) * s * 0.05;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = s * 0.19;
  eelBody(ctx, s, h, wig);
  ctx.stroke();
  const skin = ctx.createLinearGradient(-s * 0.3, 0, s * 0.3, 0);
  skin.addColorStop(0, '#78e08f');
  skin.addColorStop(1, '#2f9556');
  ctx.strokeStyle = skin;
  ctx.lineWidth = s * 0.13;
  eelBody(ctx, s, h, wig);
  ctx.stroke();
  outlined(ctx, s);
  ctx.fillStyle = '#8df0a2';
  ctx.beginPath();
  ctx.ellipse(-s * 0.2 + wig, -h * 0.9, s * 0.15, s * 0.1, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd35c';
  ctx.beginPath();
  ctx.moveTo(-s * 0.05, -h * 0.72);
  ctx.lineTo(s * 0.1, -h * 0.82);
  ctx.lineTo(s * 0.12, -h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  eye(ctx, -s * 0.27 + wig, -h * 0.93, s * 0.035);
}

function snapper(ctx, s, t) {
  const w = s * 0.95;
  const h = s * 0.62;
  outlined(ctx, s);
  ctx.fillStyle = '#6ea86a';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * w * 0.3, -h * 0.08, w * 0.1, h * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const shell = ctx.createRadialGradient(0, -h * 0.62, 0, 0, -h * 0.42, w * 0.5);
  shell.addColorStop(0, '#5fb3a1');
  shell.addColorStop(1, '#23574f');
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.22, w * 0.4, h * 0.5, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230, 255, 240, 0.5)';
  ctx.lineWidth = s * 0.018;
  for (let plate = -2; plate <= 2; plate += 1) {
    ctx.beginPath();
    ctx.moveTo(plate * w * 0.15, -h * 0.23);
    ctx.lineTo(plate * w * 0.1, -h * 0.66);
    ctx.stroke();
  }
  outlined(ctx, s);
  ctx.fillStyle = '#7fb37a';
  ctx.beginPath();
  ctx.ellipse(-w * 0.42, -h * 0.42, w * 0.17, h * 0.2, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8e3c8';
  ctx.beginPath();
  ctx.moveTo(-w * 0.53, -h * 0.4);
  ctx.lineTo(-w * 0.7, -h * 0.32);
  ctx.lineTo(-w * 0.5, -h * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  eye(ctx, -w * 0.44, -h * 0.5, s * 0.035, '#ffb340');
}

function block(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.2);
  ctx.fill();
  ctx.stroke();
}

function golem(ctx, s, t) {
  const w = s * 0.95;
  const h = s;
  const glow = 0.6 + Math.sin(t * 2) * 0.2;
  outlined(ctx, s);
  const stone = ctx.createLinearGradient(0, -h, 0, 0);
  stone.addColorStop(0, '#e58fb0');
  stone.addColorStop(1, '#8e3b63');
  ctx.fillStyle = stone;
  block(ctx, -w * 0.18, -h * 0.5, w * 0.36, h * 0.5);
  block(ctx, -w * 0.16, -h * 0.74, w * 0.32, h * 0.22);
  ctx.fillStyle = '#c86f95';
  block(ctx, -w * 0.5, -h * 0.5, w * 0.3, h * 0.22);
  block(ctx, w * 0.2, -h * 0.5, w * 0.3, h * 0.22);
  block(ctx, -w * 0.26, -h * 0.3, w * 0.16, h * 0.3);
  block(ctx, w * 0.1, -h * 0.3, w * 0.16, h * 0.3);
  ctx.strokeStyle = `rgba(255, 120, 190, ${glow})`;
  ctx.lineWidth = s * 0.025;
  ctx.beginPath();
  ctx.moveTo(-w * 0.1, -h * 0.48);
  ctx.lineTo(0, -h * 0.36);
  ctx.lineTo(-w * 0.06, -h * 0.2);
  ctx.lineTo(w * 0.08, -h * 0.05);
  ctx.stroke();
  eye(ctx, -w * 0.07, -h * 0.63, s * 0.03, '#ffd0e6');
  eye(ctx, w * 0.06, -h * 0.63, s * 0.03, '#ffd0e6');
  ctx.strokeStyle = '#ff9ac2';
  ctx.lineWidth = s * 0.04;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * w * 0.3, -h * 0.74);
    ctx.lineTo(side * w * 0.36, -h * 0.94);
    ctx.moveTo(side * w * 0.34, -h * 0.86);
    ctx.lineTo(side * w * 0.46, -h * 0.92);
    ctx.stroke();
  }
}

function mawEel(ctx, s, t) {
  const h = s * 0.9;
  const wig = Math.sin(t * 2.2) * s * 0.04;
  ctx.lineCap = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = s * 0.28;
  ctx.beginPath();
  ctx.moveTo(s * 0.42, 0);
  ctx.bezierCurveTo(s * 0.56, -h * 0.5, s * 0.1, -h * 0.5, s * 0.12 + wig, -h * 0.8);
  ctx.stroke();
  ctx.strokeStyle = '#4a5fd6';
  ctx.lineWidth = s * 0.21;
  ctx.stroke();
  outlined(ctx, s);
  ctx.fillStyle = '#6f84f2';
  ctx.beginPath();
  ctx.moveTo(s * 0.22 + wig, -h * 0.86);
  ctx.quadraticCurveTo(-s * 0.3, -h * 1.06, -s * 0.5, -h * 0.72);
  ctx.quadraticCurveTo(-s * 0.2, -h * 0.7, s * 0.22 + wig, -h * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4453b8';
  ctx.beginPath();
  ctx.moveTo(s * 0.22 + wig, -h * 0.6);
  ctx.quadraticCurveTo(-s * 0.2, -h * 0.5, -s * 0.44, -h * 0.58);
  ctx.quadraticCurveTo(-s * 0.1, -h * 0.4, s * 0.22 + wig, -h * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  for (let i = 0; i < 5; i += 1) {
    const x = s * 0.1 - i * s * 0.12 + wig;
    tooth(ctx, x, -h * 0.69, s * 0.05);
    tooth(ctx, x + s * 0.05, -h * 0.45, -s * 0.045);
  }
  eye(ctx, s * 0.06 + wig, -h * 0.84, s * 0.05, '#ff4f66');
  ctx.fillStyle = '#9fb0ff';
  ctx.beginPath();
  ctx.moveTo(s * 0.2, -h * 0.88);
  ctx.lineTo(s * 0.36, -h * 1.1);
  ctx.lineTo(s * 0.4, -h * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function leviathan(ctx, s, t) {
  const h = s * 1.05;
  const w = s * 1.25;
  const wig = Math.sin(t * 1.6) * s * 0.03;
  ctx.lineCap = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = s * 0.24;
  ctx.beginPath();
  ctx.moveTo(w * 0.45, 0);
  ctx.bezierCurveTo(w * 0.66, -h * 0.3, w * 0.1, -h * 0.3, w * 0.25, -h * 0.55);
  ctx.stroke();
  ctx.strokeStyle = '#1f8a7a';
  ctx.lineWidth = s * 0.17;
  ctx.stroke();
  outlined(ctx, s);
  const hide = ctx.createLinearGradient(0, -h, 0, -h * 0.3);
  hide.addColorStop(0, '#49d6b4');
  hide.addColorStop(1, '#156b60');
  ctx.fillStyle = hide;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, -h * 0.92 + wig);
  ctx.quadraticCurveTo(-w * 0.2, -h * 1.14, -w * 0.5, -h * 0.8);
  ctx.quadraticCurveTo(-w * 0.25, -h * 0.62, w * 0.2, -h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2aa58d';
  ctx.beginPath();
  ctx.moveTo(w * 0.2, -h * 0.52);
  ctx.quadraticCurveTo(-w * 0.2, -h * 0.34, -w * 0.46, -h * 0.5);
  ctx.quadraticCurveTo(-w * 0.1, -h * 0.26, w * 0.2, -h * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  for (let i = 0; i < 6; i += 1) {
    const x = w * 0.1 - i * w * 0.1 + wig;
    tooth(ctx, x, -h * 0.63, s * 0.08);
    tooth(ctx, x + w * 0.04, -h * 0.5, -s * 0.07);
  }
  ctx.fillStyle = '#bff5e6';
  for (const side of [0.02, 0.13]) {
    ctx.beginPath();
    ctx.moveTo(w * side, -h * 1.0);
    ctx.lineTo(w * (side + 0.08), -h * 1.34);
    ctx.lineTo(w * (side + 0.11), -h * 0.94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  const halo = ctx.createRadialGradient(-w * 0.2, -h * 0.84, 0, -w * 0.2, -h * 0.84, s * 0.15);
  halo.addColorStop(0, 'rgba(255, 230, 120, 0.9)');
  halo.addColorStop(1, 'rgba(255, 230, 120, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(-w * 0.2, -h * 0.84, s * 0.15, 0, Math.PI * 2);
  ctx.fill();
  eye(ctx, -w * 0.2, -h * 0.84, s * 0.06);
  ctx.strokeStyle = 'rgba(220, 255, 240, 0.35)';
  ctx.lineWidth = s * 0.018;
  for (let scale = 0; scale < 4; scale += 1) {
    ctx.beginPath();
    ctx.arc(-w * 0.1 + scale * w * 0.08, -h * 0.8, s * 0.08, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.stroke();
  }
}

/** The Tidebinder: a hooded figure in a sea-blue cloak, a lit lantern held high on a driftwood staff. */
function tidebinder(ctx, s, t) {
  const bob = Math.sin(t * 2.2) * s * 0.018;
  ctx.translate(0, bob);
  outlined(ctx, s);
  const cloak = ctx.createLinearGradient(0, -s * 0.86, 0, 0);
  cloak.addColorStop(0, '#2fb9d8');
  cloak.addColorStop(0.55, '#1a7fa0');
  cloak.addColorStop(1, '#0e4460');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.86);
  ctx.quadraticCurveTo(s * 0.22, -s * 0.7, s * 0.26, -s * 0.34);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.1, s * 0.32, 0);
  for (let scallop = 3; scallop >= -3; scallop -= 1) {
    ctx.arc(scallop * s * 0.092, -s * 0.012, s * 0.048, 0, Math.PI, false);
  }
  ctx.quadraticCurveTo(-s * 0.34, -s * 0.1, -s * 0.26, -s * 0.34);
  ctx.quadraticCurveTo(-s * 0.22, -s * 0.7, 0, -s * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160, 240, 255, 0.35)';
  ctx.lineWidth = s * 0.012;
  ctx.beginPath();
  ctx.moveTo(-s * 0.1, -s * 0.62);
  ctx.quadraticCurveTo(-s * 0.18, -s * 0.3, -s * 0.16, -s * 0.06);
  ctx.moveTo(s * 0.08, -s * 0.58);
  ctx.quadraticCurveTo(s * 0.16, -s * 0.28, s * 0.14, -s * 0.06);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = s * 0.03;
  ctx.beginPath();
  ctx.moveTo(-s * 0.2, -s * 0.32);
  ctx.lineTo(s * 0.2, -s * 0.32);
  ctx.stroke();
  ctx.fillStyle = '#e8feff';
  ctx.beginPath();
  ctx.arc(0, -s * 0.32, s * 0.03, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c6a8c';
  ctx.beginPath();
  ctx.moveTo(-s * 0.19, -s * 0.72);
  ctx.quadraticCurveTo(-s * 0.16, -s * 1.02, 0, -s * 1.04);
  ctx.quadraticCurveTo(s * 0.16, -s * 1.02, s * 0.19, -s * 0.72);
  ctx.quadraticCurveTo(s * 0.1, -s * 0.62, 0, -s * 0.62);
  ctx.quadraticCurveTo(-s * 0.1, -s * 0.62, -s * 0.19, -s * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#06161f';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.795, s * 0.115, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#d9fbff';
    ctx.beginPath();
    ctx.ellipse(side * s * 0.048, -s * 0.8, s * 0.021, s * 0.028, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#7d5836';
  ctx.lineWidth = s * 0.032;
  ctx.beginPath();
  ctx.moveTo(s * 0.3, s * 0.02);
  ctx.quadraticCurveTo(s * 0.42, -s * 0.45, s * 0.5, -s * 0.88);
  ctx.stroke();
  const glow = ctx.createRadialGradient(s * 0.53, -s * 1.02, 0, s * 0.53, -s * 1.02, s * 0.34);
  glow.addColorStop(0, 'rgba(255, 240, 170, 0.95)');
  glow.addColorStop(0.3, 'rgba(255, 205, 110, 0.5)');
  glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(s * 0.53, -s * 1.02, s * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a6';
  ctx.beginPath();
  ctx.roundRect(s * 0.47, -s * 1.1, s * 0.12, s * 0.15, s * 0.03);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#2b9cbd';
  ctx.lineWidth = s * 0.055;
  ctx.beginPath();
  ctx.moveTo(s * 0.16, -s * 0.5);
  ctx.quadraticCurveTo(s * 0.3, -s * 0.52, s * 0.36, -s * 0.6);
  ctx.stroke();
}

const CREATURES = { razer, wisp, brute, harpy, sailor, eel, snapper, golem, mawEel, leviathan, tidebinder };

/** Draws a creature standing on (x, y), `size` pixels tall, with a white burst over it while `flash` is above zero. */
export function drawCreature(ctx, art, x, y, size, clock, flash = 0, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  CREATURES[art]?.(ctx, size, clock);
  ctx.restore();
  if (flash > 0) {
    const burst = ctx.createRadialGradient(x, y - size * 0.45, 0, x, y - size * 0.45, size * 0.62);
    burst.addColorStop(0, `rgba(255, 255, 255, ${0.8 * flash})`);
    burst.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = burst;
    ctx.beginPath();
    ctx.arc(x, y - size * 0.45, size * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
}


const trace = (ctx, points, close = false) => {
  ctx.beginPath();
  points.forEach(([px, py], index) => (index ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  if (close) ctx.closePath();
};
const poly = (ctx, points, fill, stroke, width = 0.06) => {
  trace(ctx, points, true);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
};
const disc = (ctx, x, y, r, fill, stroke, width = 0.06) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
};
const ring = (ctx, x, y, r, from, to) => { ctx.beginPath(); ctx.arc(x, y, r, from, to); ctx.stroke(); };
const line = (ctx, points) => { trace(ctx, points); ctx.stroke(); };

const ICONS = {
  slash: (c, k) => {
    poly(c, [[-0.1, -0.46], [0.02, -0.34], [0.22, 0.16], [0.04, 0.3]], k);
    c.lineWidth = 0.09;
    line(c, [[-0.16, 0.16], [0.24, 0.02]]);
    c.lineWidth = 0.1;
    line(c, [[-0.02, 0.3], [-0.16, 0.44]]);
    c.lineWidth = 0.06;
    c.beginPath();
    c.arc(0, 0.02, 0.44, -Math.PI * 0.15, Math.PI * 0.55);
    c.stroke();
  },
  shield: (c, k, o) => { poly(c, [[-0.36, -0.4], [0.36, -0.4], [0.36, 0.04], [0, 0.44], [-0.36, 0.04]], k, o, 0.05); c.lineWidth = 0.06; line(c, [[0, -0.32], [0, 0.32]]); },
  wave: (c) => { c.beginPath(); c.moveTo(-0.44, 0.06); c.bezierCurveTo(-0.26, -0.32, -0.1, -0.32, 0, 0.06); c.bezierCurveTo(0.1, 0.34, 0.3, 0.34, 0.44, 0); c.stroke(); },
  tide: (c) => {
    for (const row of [-0.24, 0, 0.24]) {
      c.beginPath();
      c.moveTo(-0.42, row + 0.07);
      c.bezierCurveTo(-0.24, row - 0.2, -0.08, row - 0.2, 0, row + 0.07);
      c.bezierCurveTo(0.1, row + 0.3, 0.28, row + 0.3, 0.42, row + 0.02);
      c.stroke();
    }
  },
  bolt: (c, k) => poly(c, [[0.08, -0.46], [-0.26, 0.06], [-0.02, 0.06], [-0.1, 0.46], [0.26, -0.1], [0.02, -0.1]], k),
  spear: (c, k) => { c.lineWidth = 0.1; line(c, [[-0.34, 0.42], [0.2, -0.14]]); poly(c, [[0.1, -0.3], [0.44, -0.44], [0.3, -0.1]], k); },
  whirl: (c) => {
    c.beginPath();
    for (let angle = 0; angle < Math.PI * 4.2; angle += 0.2) {
      const radius = 0.05 + angle * 0.033;
      if (angle === 0) c.moveTo(radius, 0);
      else c.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    c.stroke();
  },
  eye: (c, k, o) => { c.beginPath(); c.moveTo(-0.44, 0); c.quadraticCurveTo(0, -0.5, 0.44, 0); c.quadraticCurveTo(0, 0.5, -0.44, 0); c.closePath(); c.fillStyle = k; c.fill(); disc(c, 0, 0, 0.15, o); disc(c, 0, 0, 0.06, '#ffffff'); },
  net: (c) => {
    trace(c, [[0, -0.44], [0.44, 0], [0, 0.44], [-0.44, 0]], true);
    c.stroke();
    c.lineWidth = 0.06;
    for (const d of [-0.2, 0, 0.2]) {
      line(c, [[d, -0.44 + Math.abs(d)], [d, 0.44 - Math.abs(d)]]);
      line(c, [[-0.44 + Math.abs(d), d], [0.44 - Math.abs(d), d]]);
    }
  },
  drop: (c, k) => { c.beginPath(); c.moveTo(0, -0.46); c.bezierCurveTo(0.26, -0.1, 0.3, 0.14, 0, 0.42); c.bezierCurveTo(-0.3, 0.14, -0.26, -0.1, 0, -0.46); c.fillStyle = k; c.fill(); },
  snap: (c, k) => { ring(c, -0.06, 0, 0.3, -Math.PI * 0.85, Math.PI * 0.85); ring(c, 0.2, 0, 0.3, Math.PI * 0.75, Math.PI * 1.25); poly(c, [[0.3, -0.46], [0.47, -0.35], [0.38, -0.19]], k); },
  harpoon: (c, k) => { c.lineWidth = 0.09; line(c, [[-0.4, 0.4], [0.22, -0.22]]); poly(c, [[0.12, -0.42], [0.44, -0.44], [0.42, -0.12]], k); c.lineWidth = 0.07; line(c, [[-0.06, -0.12], [0.12, 0.06]]); line(c, [[-0.16, -0.02], [0.02, 0.16]]); },
  fang: (c, k) => { poly(c, [[-0.36, -0.3], [-0.06, -0.3], [-0.24, 0.42]], k); poly(c, [[0.06, -0.3], [0.36, -0.3], [0.2, 0.42]], k); },
  bomb: (c, k, o) => { disc(c, -0.04, 0.08, 0.3, k, o, 0.04); c.lineWidth = 0.07; line(c, [[0.14, -0.14], [0.3, -0.36]]); disc(c, 0.34, -0.4, 0.07, '#ffd35c'); },
  veil: (c, k) => { c.lineWidth = 0.09; ring(c, 0, 0, 0.4, 0, Math.PI * 2); c.lineWidth = 0.07; ring(c, -0.08, -0.08, 0.26, Math.PI * 1.05, Math.PI * 1.6); disc(c, 0.16, 0.14, 0.06, k); },
  pearl: (c, k, o) => { disc(c, 0, 0.04, 0.32, k, o, 0.04); disc(c, -0.1, -0.08, 0.09, 'rgba(255, 255, 255, 0.85)'); c.lineWidth = 0.06; for (let spoke = 0; spoke < 6; spoke += 1) { const angle = spoke * Math.PI / 3; line(c, [[Math.cos(angle) * 0.4, Math.sin(angle) * 0.4 + 0.04], [Math.cos(angle) * 0.47, Math.sin(angle) * 0.47 + 0.04]]); } },
  heart: (c, k) => { c.beginPath(); c.moveTo(0, 0.42); c.bezierCurveTo(-0.5, 0.06, -0.4, -0.42, 0, -0.16); c.bezierCurveTo(0.4, -0.42, 0.5, 0.06, 0, 0.42); c.fillStyle = k; c.fill(); },
  coat: (c, k, o) => { c.beginPath(); c.moveTo(0, 0.42); c.arc(0, 0.42, 0.76, -Math.PI * 0.82, -Math.PI * 0.18); c.closePath(); c.fillStyle = k; c.fill(); c.strokeStyle = o; c.lineWidth = 0.04; c.stroke(); for (const share of [-0.66, -0.5, -0.34]) { c.beginPath(); c.moveTo(0, 0.42); c.lineTo(Math.cos(Math.PI * share) * 0.74, 0.42 + Math.sin(Math.PI * share) * 0.74); c.stroke(); } },
  note: (c, k) => { disc(c, -0.18, 0.3, 0.13, k); disc(c, 0.26, 0.2, 0.13, k); c.lineWidth = 0.09; line(c, [[-0.06, 0.3], [-0.06, -0.36], [0.38, -0.46], [0.38, 0.2]]); },
  strong: (c, k) => poly(c, [[0, -0.44], [0.34, -0.06], [0.14, -0.06], [0.14, 0.44], [-0.14, 0.44], [-0.14, -0.06], [-0.34, -0.06]], k),
  weak: (c, k) => poly(c, [[0, 0.44], [0.34, 0.06], [0.14, 0.06], [0.14, -0.44], [-0.14, -0.44], [-0.14, 0.06], [-0.34, 0.06]], k),
  vulnerable: (c, k, o) => { poly(c, [[-0.34, -0.38], [0.34, -0.38], [0.34, 0.04], [0, 0.42], [-0.34, 0.04]], k); c.strokeStyle = o; c.lineWidth = 0.06; line(c, [[-0.04, -0.36], [0.1, -0.1], [-0.08, 0.1], [0.04, 0.34]]); },
  frail: (c) => { c.lineWidth = 0.11; line(c, [[-0.1, -0.44], [0.08, -0.16], [-0.12, 0.04], [0.12, 0.22], [-0.02, 0.44]]); c.lineWidth = 0.07; line(c, [[0.08, -0.16], [0.36, -0.22]]); line(c, [[-0.12, 0.04], [-0.38, 0]]); },
  thorns: (c, k) => { ring(c, 0, 0.12, 0.36, Math.PI * 1.05, Math.PI * 1.95); poly(c, [[-0.3, -0.2], [-0.2, -0.48], [-0.1, -0.2]], k); poly(c, [[-0.06, -0.26], [0.04, -0.58], [0.14, -0.26]], k); poly(c, [[0.2, -0.2], [0.3, -0.46], [0.38, -0.12]], k); },
  heal: (c, k) => { disc(c, 0, 0, 0.4, k); c.strokeStyle = '#062a1c'; c.lineWidth = 0.13; line(c, [[-0.2, 0], [0.2, 0]]); line(c, [[0, -0.2], [0, 0.2]]); },
  silt: (c, k) => { c.beginPath(); c.moveTo(-0.44, 0.34); c.quadraticCurveTo(-0.4, -0.06, -0.16, 0); c.quadraticCurveTo(-0.04, -0.36, 0.14, -0.14); c.quadraticCurveTo(0.42, -0.2, 0.42, 0.34); c.closePath(); c.fillStyle = k; c.fill(); disc(c, -0.12, 0.14, 0.05, OUTLINE); disc(c, 0.12, 0.16, 0.05, OUTLINE); },
  skull: (c, k, o) => { disc(c, 0, -0.08, 0.34, k, o, 0.04); poly(c, [[-0.2, 0.14], [0.2, 0.14], [0.16, 0.42], [-0.16, 0.42]], k); disc(c, -0.13, -0.1, 0.09, OUTLINE); disc(c, 0.13, -0.1, 0.09, OUTLINE); },
  question: (c) => { c.lineWidth = 0.13; ring(c, 0, -0.14, 0.22, Math.PI * 0.85, Math.PI * 0.15); line(c, [[0.14, 0.02], [0, 0.14]]); disc(c, 0, 0.38, 0.08, c.strokeStyle); },
  campfire: (c, k) => { c.beginPath(); c.moveTo(0, -0.46); c.bezierCurveTo(0.34, -0.1, 0.3, 0.2, 0, 0.26); c.bezierCurveTo(-0.3, 0.2, -0.34, -0.1, 0, -0.46); c.fillStyle = k; c.fill(); c.beginPath(); c.moveTo(0, -0.12); c.bezierCurveTo(0.16, 0.06, 0.14, 0.22, 0, 0.24); c.bezierCurveTo(-0.14, 0.22, -0.16, 0.06, 0, -0.12); c.fillStyle = '#fff3b0'; c.fill(); c.lineWidth = 0.1; line(c, [[-0.36, 0.44], [0.36, 0.3]]); line(c, [[0.36, 0.44], [-0.36, 0.3]]); },
  coin: (c, k, o) => { disc(c, 0, 0, 0.4, k, o, 0.04); c.lineWidth = 0.07; ring(c, 0, 0, 0.26, 0, Math.PI * 2); },
  chest: (c, k, o) => { poly(c, [[-0.4, -0.06], [0.4, -0.06], [0.4, 0.38], [-0.4, 0.38]], k, o, 0.04); c.beginPath(); c.moveTo(-0.4, -0.08); c.quadraticCurveTo(0, -0.5, 0.4, -0.08); c.closePath(); c.fillStyle = k; c.fill(); c.strokeStyle = o; c.lineWidth = 0.04; c.stroke(); disc(c, 0, 0.1, 0.09, o); },
  crown: (c, k) => poly(c, [[-0.42, 0.3], [-0.42, -0.2], [-0.2, 0.02], [0, -0.4], [0.2, 0.02], [0.42, -0.2], [0.42, 0.3]], k),
  swords: (c, k) => ICONS.slash(c, k),
  branch: (c) => { c.lineWidth = 0.11; line(c, [[0, 0.44], [0, -0.04], [-0.24, -0.4]]); line(c, [[0, -0.04], [0.3, -0.36]]); c.lineWidth = 0.08; line(c, [[0, 0.2], [0.26, 0.04]]); },
  stone: (c, k, o) => poly(c, [[-0.38, 0.1], [-0.24, -0.3], [0.14, -0.38], [0.4, -0.06], [0.3, 0.32], [-0.16, 0.38]], k, o, 0.04),
  scale: (c, k) => { c.beginPath(); c.moveTo(-0.42, -0.3); c.arc(0, -0.3, 0.42, Math.PI, 0); c.closePath(); c.fillStyle = k; c.fill(); c.lineWidth = 0.06; ring(c, -0.2, 0.02, 0.2, Math.PI, 0); ring(c, 0.2, 0.02, 0.2, Math.PI, 0); ring(c, 0, 0.3, 0.2, Math.PI, 0); },
  tooth: (c, k) => poly(c, [[-0.3, -0.3], [0.3, -0.3], [0.1, 0.44]], k),
  mirror: (c, k, o) => { c.beginPath(); c.ellipse(0, -0.12, 0.26, 0.32, 0, 0, Math.PI * 2); c.fillStyle = '#bfeaff'; c.fill(); c.strokeStyle = k; c.lineWidth = 0.09; c.stroke(); c.lineWidth = 0.11; line(c, [[0, 0.22], [0, 0.46]]); c.lineWidth = 0.05; c.strokeStyle = '#ffffff'; line(c, [[-0.1, -0.32], [0.06, -0.02]]); },
  urchin: (c, k) => { c.lineWidth = 0.08; for (let spike = 0; spike < 10; spike += 1) { const angle = spike * Math.PI / 5; line(c, [[Math.cos(angle) * 0.2, Math.sin(angle) * 0.2], [Math.cos(angle) * 0.46, Math.sin(angle) * 0.46]]); } disc(c, 0, 0, 0.22, k, OUTLINE, 0.03); },
  coral: (c) => { c.lineWidth = 0.13; line(c, [[0, 0.44], [0, -0.02], [-0.24, -0.4]]); line(c, [[0, 0.2], [0.3, 0.06], [0.38, -0.26]]); line(c, [[-0.12, -0.2], [-0.38, -0.3]]); },
  voice: (c, k) => ICONS.note(c, k),
  conch: (c) => ICONS.whirl(c),
  bell: (c, k) => { c.beginPath(); c.moveTo(-0.34, 0.2); c.quadraticCurveTo(-0.3, -0.12, -0.2, -0.26); c.quadraticCurveTo(0, -0.48, 0.2, -0.26); c.quadraticCurveTo(0.3, -0.12, 0.34, 0.2); c.closePath(); c.fillStyle = k; c.fill(); poly(c, [[-0.42, 0.2], [0.42, 0.2], [0.42, 0.3], [-0.42, 0.3]], k); disc(c, 0, 0.38, 0.08, k); },
  map: (c) => { poly(c, [[-0.4, -0.3], [-0.14, -0.4], [0.14, -0.3], [0.4, -0.4], [0.4, 0.3], [0.14, 0.4], [-0.14, 0.3], [-0.4, 0.4]], null, c.strokeStyle, 0.07); c.lineWidth = 0.05; line(c, [[-0.14, -0.4], [-0.14, 0.3]]); line(c, [[0.14, -0.3], [0.14, 0.4]]); },
};

/** Draws the icon `name`, `size` pixels wide, centred on (x, y), in `color`. */
export function drawIcon(ctx, name, x, y, size, color, accent = OUTLINE) {
  const icon = ICONS[name] ?? ICONS.question;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 0.11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  icon(ctx, color, accent);
  ctx.restore();
}


/** The sea: a gradient, shafts of light from the surface and drifting plankton; with `ledge`, the reef the fighters stand on and its kelp. */
export function drawSea(ctx, width, height, clock, ledge) {
  const water = ctx.createLinearGradient(0, 0, 0, height);
  water.addColorStop(0, PALETTE.seaTop);
  water.addColorStop(0.55, PALETTE.seaMid);
  water.addColorStop(1, PALETTE.seaBottom);
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let shaft = 0; shaft < 6; shaft += 1) {
    const x = 90 + shaft * 230 + Math.sin(clock * 0.25 + shaft * 1.3) * 40;
    const beam = ctx.createLinearGradient(0, 0, 0, 600);
    beam.addColorStop(0, 'rgba(130, 225, 255, 0.17)');
    beam.addColorStop(1, 'rgba(130, 225, 255, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 30, 0);
    ctx.lineTo(x + 30, 0);
    ctx.lineTo(x + 170, 600);
    ctx.lineTo(x - 30, 600);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(200, 242, 255, 0.5)';
  for (let mote = 0; mote < 64; mote += 1) {
    const speed = 7 + (mote % 5) * 4;
    const x = ((mote * 127.3) % width) + Math.sin(clock * 0.5 + mote) * 10;
    const y = height - ((mote * 53.7 + clock * speed) % height);
    ctx.beginPath();
    ctx.arc(x, y, 0.9 + (mote % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!ledge) return;

  const rock = ctx.createLinearGradient(0, 344, 0, 452);
  rock.addColorStop(0, '#16506b');
  rock.addColorStop(0.35, '#0d3249');
  rock.addColorStop(1, '#061622');
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.bezierCurveTo(300, 340, 900, 346, width, 356);
  ctx.lineTo(width, 452);
  ctx.lineTo(0, 452);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(150, 230, 255, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.bezierCurveTo(300, 340, 900, 346, width, 356);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 190, 220, 0.18)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(1090, 360);
  ctx.lineTo(1010, 170);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(1042, 258);
  ctx.lineTo(1130, 220);
  ctx.stroke();
  ctx.lineCap = 'round';
  for (let stalk = 0; stalk < 6; stalk += 1) {
    const x = [60, 150, 430, 520, 1256, 1214][stalk];
    const tall = 120 + (stalk % 3) * 46;
    const sway = Math.sin(clock * 0.9 + stalk * 1.7) * 15;
    ctx.strokeStyle = stalk % 2 ? 'rgba(46, 160, 128, 0.55)' : 'rgba(38, 132, 118, 0.5)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, 366);
    ctx.quadraticCurveTo(x + sway * 0.3, 366 - tall * 0.5, x + sway, 366 - tall);
    ctx.stroke();
  }
}

/** The vignette of a room that is not a battle: one glowing emblem on dark water, standing for what is found there. */
export function drawScene(ctx, scene, x, y, w, h, clock) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.clip();
  const water = ctx.createLinearGradient(0, y, 0, y + h);
  water.addColorStop(0, '#0f4a66');
  water.addColorStop(1, '#061826');
  ctx.fillStyle = water;
  ctx.fillRect(x, y, w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pulse = 0.7 + Math.sin(clock * 2) * 0.15;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, h * 0.62);
  glow.addColorStop(0, `rgba(140, 240, 255, ${0.38 * pulse})`);
  glow.addColorStop(1, 'rgba(140, 240, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
  const emblem = { shrine: 'pearl', merchant: 'coin', conch: 'conch', library: 'chest', whale: 'wave', campfire: 'campfire', vault: 'chest', market: 'coin' }[scene] ?? 'question';
  drawIcon(ctx, emblem, cx, cy, h * 0.46, '#ffe9a6');
  ctx.restore();
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.stroke();
}


const FRAME = {
  attack: ['#6b2a22', '#26100d'],
  skill: ['#144a5a', '#0a2029'],
  power: ['#3a2460', '#170f28'],
  status: ['#2c333c', '#15181d'],
};

function wrapCached(ctx, str, maxWidth) {
  const space = ctx.measureText(' ').width;
  const lines = [[]];
  for (const word of str.split(' ')) {
    const width = ctx.measureText(word).width;
    const current = lines[lines.length - 1];
    if (current.length && current.reduce((sum, entry) => sum + entry.width, 0) + space * current.length + width > maxWidth) lines.push([]);
    lines[lines.length - 1].push({ word, width });
  }
  return lines.map((words) => ({ words, space }));
}

function richTextLines(ctx, lines, cx, top, lineHeight, colors) {
  lines.forEach((line, index) => {
    const total = line.words.reduce((sum, entry) => sum + entry.width, 0) + line.space * (line.words.length - 1);
    let x = cx - total / 2;
    ctx.textAlign = 'left';
    for (const entry of line.words) {
      ctx.fillStyle = /^\d+$/.test(entry.word) ? colors.number : KEYWORDS[entry.word] ? colors.word : '#e9f3fa';
      ctx.fillText(entry.word, x, top + index * lineHeight);
      x += entry.width + line.space;
    }
  });
}

function text(ctx, str, x, y, size, color, { weight = 700, align = 'left', baseline = 'alphabetic', maxWidth, family = FONT.ui } = {}) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y, maxWidth);
}

/** A card as it lies on the table: its frame by type, cost, name, emblem, type line and what it does. */
export function drawCardFace(ctx, inst, x, y, w, h, state = {}) {
  const def = CARDS[inst.id];
  const k = w / 176;
  const tint = PALETTE[def.type] ?? PALETTE.status;
  const cost = cardCost(inst);
  const playable = state.playable !== false;
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 16 * k;
  ctx.shadowOffsetY = 6 * k;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 12 * k);
  ctx.fillStyle = '#0b1622';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.roundRect(4 * k, 4 * k, w - 8 * k, h - 8 * k, 9 * k);
  const frame = ctx.createLinearGradient(0, 0, 0, h);
  frame.addColorStop(0, FRAME[def.type][0]);
  frame.addColorStop(1, FRAME[def.type][1]);
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.lineWidth = 2 * k;
  ctx.strokeStyle = inst.up ? PALETTE.gold : tint;
  ctx.stroke();
  if (inst.up) {
    ctx.beginPath();
    ctx.roundRect(8 * k, 8 * k, w - 16 * k, h - 16 * k, 6 * k);
    ctx.strokeStyle = 'rgba(255, 211, 107, 0.4)';
    ctx.lineWidth = k;
    ctx.stroke();
  }

  if (cost !== null) {
    ctx.beginPath();
    ctx.arc(21 * k, 21 * k, 18 * k, 0, Math.PI * 2);
    const gem = ctx.createRadialGradient(16 * k, 15 * k, 0, 21 * k, 21 * k, 18 * k);
    gem.addColorStop(0, '#a8e9ff');
    gem.addColorStop(1, '#155a86');
    ctx.fillStyle = gem;
    ctx.fill();
    ctx.lineWidth = 2 * k;
    ctx.strokeStyle = '#e6f9ff';
    ctx.stroke();
    text(ctx, String(cost), 21 * k, 22 * k, 22 * k, '#062033', { weight: 900, align: 'center', baseline: 'middle' });
  }
  const name = cardName(inst);
  text(ctx, name, w / 2 + 7 * k, 53 * k, (name.length > 12 ? 15.5 : 18) * k, inst.up ? PALETTE.gold : '#f4fbff', { weight: 800, align: 'center', maxWidth: w - 22 * k });

  const top = 62 * k;
  const artHeight = 70 * k;
  ctx.beginPath();
  ctx.roundRect(14 * k, top, w - 28 * k, artHeight, 7 * k);
  const well = ctx.createRadialGradient(w / 2, top + artHeight / 2, 0, w / 2, top + artHeight / 2, artHeight * 0.85);
  well.addColorStop(0, `${tint}66`);
  well.addColorStop(1, '#050b12');
  ctx.fillStyle = well;
  ctx.fill();
  ctx.strokeStyle = `${tint}77`;
  ctx.lineWidth = k;
  ctx.stroke();
  drawIcon(ctx, def.icon, w / 2, top + artHeight / 2, 46 * k, tint);

  text(ctx, `${def.type.toUpperCase()}${def.exhaust ? ' · EXHAUST' : ''}`, w / 2, 150 * k, 10.5 * k, tint, { weight: 700, align: 'center' });
  const words = cardText(inst);
  let size = 15 * k;
  let lines = [];
  for (; size >= 10.5 * k; size -= 0.5 * k) {
    ctx.font = `600 ${size}px ${FONT.ui}`;
    lines = wrapCached(ctx, words, w - 28 * k);
    if (lines.length * (size * 1.3) <= h - 170 * k) break;
  }
  richTextLines(ctx, lines, w / 2, 167 * k, size * 1.3, { number: PALETTE.gold, word: tint });

  if (!playable) {
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 12 * k);
    ctx.fillStyle = 'rgba(30, 38, 48, 0.55)';
    ctx.fill();
  }
  ctx.restore();
}
