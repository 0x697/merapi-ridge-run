// The view out of the window: dawn sky, Merapi's cone, terraced hills,
// the river, the town, the sea and the dirt strip — all drawn from the
// flight state, so the screenshots are the game itself, not a picture.
import { CONFIG } from './config.js';
import { drawChasePlane, drawCockpit } from './aircraft.js';

export const SCREEN_TITLE = 'title';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = CONFIG.canvasWidth;
  const H = CONFIG.canvasHeight;

  function sky(horizonY, time) {
    const g = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
    g.addColorStop(0, '#1b2350');
    g.addColorStop(0.45, '#5a4a7d');
    g.addColorStop(0.75, '#d97b4f');
    g.addColorStop(1, '#f7c873');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, horizonY + 40);
    // Sun, low over the sea to the east
    const sunX = W * 0.78;
    const sunY = horizonY - 118;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 190, 110, 0.45)');
    glow.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = '#ffedbb';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    // A few high stars still out at dawn
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 24; i += 1) {
      const sx = (i * 173) % W;
      const sy = (i * 47) % 90;
      ctx.fillRect(sx, sy, 2, 2);
    }
    void time;
  }

  function clouds(horizonY, world, dt) {
    void dt;
    const f = world.flight;
    ctx.fillStyle = 'rgba(255, 226, 196, 0.6)';
    for (const c of world.terrain.clouds) {
      const drift = ((c.x * W + world.time * c.v - f.lateral * 30) % (W + 300) + W + 300) % (W + 300) - 150;
      const cy = 90 + (c.y % 140) * (horizonY / 330);
      ctx.beginPath();
      ctx.ellipse(drift, cy, c.s * 0.62, c.s * 0.16, 0, 0, Math.PI * 2);
      ctx.ellipse(drift + c.s * 0.3, cy + 5, c.s * 0.4, c.s * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function farRidge(horizonY, world) {
    const f = world.flight;
    ctx.fillStyle = '#3d3a63';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= W; x += 40) {
      const y = horizonY - 34 - Math.sin((x + f.heading * 6 + f.dist * 12) * 0.006) * 26
        - Math.sin((x + f.dist * 30) * 0.017) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, horizonY);
    ctx.closePath();
    ctx.fill();
  }

  function volcano(horizonY, world) {
    const f = world.flight;
    const d = CONFIG.landmarks.merapi - f.dist;
    if (d < -6 || d > 26) return;
    const depth = Math.max(0.25, 1 - d / 30);
    const baseW = 360 * depth + 70;
    const height = 180 * depth + 25;
    const cx = W * 0.28 + (f.lateral * -34 + (90 - f.heading) * 2.2) * depth + world.lookX * 26;
    const baseY = horizonY + 6;
    // Cone
    const cone = ctx.createLinearGradient(cx, baseY - height, cx, baseY);
    cone.addColorStop(0, '#4a3348');
    cone.addColorStop(1, '#241d33');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(cx - baseW / 2, baseY);
    ctx.quadraticCurveTo(cx - baseW * 0.22, baseY - height * 0.72, cx - 26, baseY - height);
    ctx.lineTo(cx + 26, baseY - height);
    ctx.quadraticCurveTo(cx + baseW * 0.22, baseY - height * 0.72, cx + baseW / 2, baseY);
    ctx.closePath();
    ctx.fill();
    // Dawn rim light on the east face
    ctx.strokeStyle = 'rgba(247, 160, 90, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 26, baseY - height);
    ctx.quadraticCurveTo(cx + baseW * 0.22, baseY - height * 0.72, cx + baseW / 2, baseY);
    ctx.stroke();
    // Smoke plume
    ctx.fillStyle = 'rgba(232, 222, 210, 0.75)';
    const sway = Math.sin(world.time * 0.7) * 14;
    ctx.beginPath();
    ctx.ellipse(cx + sway, baseY - height - 26, 46, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + sway + 26, baseY - height - 44, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Label on the cone's lit flank, clear of the HUD bar.
    label(world, cx + baseW * 0.34, baseY - height * 0.52, 'MT MERAPI · 2,930 m');
  }

  function ground(horizonY, world) {
    const f = world.flight;
    const g = ctx.createLinearGradient(0, horizonY, 0, H);
    g.addColorStop(0, '#7a9a4e');
    g.addColorStop(0.5, '#5d7f3a');
    g.addColorStop(1, '#3d5c28');
    ctx.fillStyle = g;
    ctx.fillRect(0, horizonY, W, H - horizonY);
    // Terraced paddy bands scrolling with distance, with patchy fields
    // breaking the stripes so the ground reads as farmland, not wallpaper.
    const bandH = 34;
    const offset = (f.dist * 90) % bandH;
    let band = 0;
    for (let y = horizonY + offset; y < H; y += bandH, band += 1) {
      const t = (y - horizonY) / (H - horizonY);
      ctx.fillStyle = t < 0.5 ? 'rgba(168, 196, 90, 0.32)' : 'rgba(120, 160, 70, 0.36)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= W; x += 80) {
        ctx.lineTo(x, y + Math.sin((x + f.dist * 60) * 0.008) * 6 * t);
      }
      ctx.lineTo(W, y + bandH * 0.55);
      ctx.lineTo(0, y + bandH * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(46, 84, 32, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= W; x += 80) {
        ctx.lineTo(x, y + Math.sin((x + f.dist * 60) * 0.008) * 6 * t);
      }
      ctx.stroke();
      // A few field patches on this band, seeded by band + distance
      for (let p = 0; p < 3; p += 1) {
        const frac = ((Math.sin((band * 7 + p * 13 + Math.floor(f.dist)) * 12.9898) * 43758.5453) % 1 + 1) % 1;
        const px = frac * W;
        const pw = 90 + frac * 160;
        ctx.fillStyle = p % 2 === 0 ? 'rgba(90, 130, 52, 0.35)' : 'rgba(190, 205, 110, 0.3)';
        ctx.fillRect(px, y + 3, pw, bandH * 0.45);
      }
    }
    // The Progo river: a blue ribbon where the route crosses it
    const rd = CONFIG.landmarks.riverAt - f.dist;
    if (rd > -4 && rd < 8) {
      const ry = horizonY + 60 + Math.max(0, 4 - rd) * 46;
      ctx.strokeStyle = '#3f7fb8';
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(-20, ry + 30);
      ctx.bezierCurveTo(W * 0.3, ry - 26, W * 0.6, ry + 34, W + 20, ry - 6);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(190, 225, 250, 0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-20, ry + 26);
      ctx.bezierCurveTo(W * 0.3, ry - 30, W * 0.6, ry + 30, W + 20, ry - 10);
      ctx.stroke();
      label(world, W * 0.62, ry - 44, 'KALI PROGO');
    }
    // Coastal town: one street of houses with red roofs, clustered so it
    // reads as a town, plus a small mosque tower for the skyline.
    if (f.dist > CONFIG.landmarks.townStart - 2 && f.dist < CONFIG.landmarks.townStart + 12) {
      const depth = Math.max(0.25, 1 - Math.abs(f.dist - (CONFIG.landmarks.townStart + 4)) / 8);
      const streetY = horizonY + 150 + depth * 130;
      for (let i = 0; i < 16; i += 1) {
        const hx = W * 0.52 + i * 26 * depth - f.lateral * 30 * depth + Math.sin(i * 3.7) * 8;
        const hw = 20 * depth + 6;
        const hh = 13 * depth + 5;
        ctx.fillStyle = '#e8dcc0';
        ctx.fillRect(hx, streetY - hh, hw, hh);
        ctx.fillStyle = i % 3 === 0 ? '#b8453f' : '#c96a4a';
        ctx.beginPath();
        ctx.moveTo(hx - 2, streetY - hh);
        ctx.lineTo(hx + hw / 2, streetY - hh - 9 * depth - 3);
        ctx.lineTo(hx + hw + 2, streetY - hh);
        ctx.closePath();
        ctx.fill();
      }
      // Mosque tower at the end of the street
      const tx = W * 0.52 + 16 * 26 * depth - f.lateral * 30 * depth;
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(tx, streetY - 46 * depth - 8, 10 * depth + 4, 46 * depth + 8);
      ctx.fillStyle = '#2f6e4f';
      ctx.beginPath();
      ctx.moveTo(tx - 2, streetY - 46 * depth - 8);
      ctx.lineTo(tx + 5 * depth + 2, streetY - 46 * depth - 8 - 14 * depth);
      ctx.lineTo(tx + 10 * depth + 6, streetY - 46 * depth - 8);
      ctx.closePath();
      ctx.fill();
    }
    // The sea past the coast
    if (f.dist > CONFIG.landmarks.coastAt - 4) {
      const seaTop = horizonY + Math.max(0, (f.dist - CONFIG.landmarks.coastAt + 4)) * 12;
      const sg = ctx.createLinearGradient(0, seaTop, 0, H);
      sg.addColorStop(0, '#2f6ea6');
      sg.addColorStop(1, '#17456e');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(W * 0.66, seaTop);
      ctx.lineTo(W, seaTop - 20);
      ctx.lineTo(W, H);
      ctx.lineTo(W * 0.66, H);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 5; i += 1) {
        const wy = seaTop + 40 + i * 60;
        ctx.beginPath();
        ctx.moveTo(W * 0.7 + i * 8, wy);
        ctx.quadraticCurveTo(W * 0.82, wy - 6, W * 0.95, wy);
        ctx.stroke();
      }
    }
  }

  function runway(horizonY, world) {
    const f = world.flight;
    const d = CONFIG.airstripAt - f.dist;
    if (d > 10 || d < -3) return;
    const cx = W / 2 + (f.lateral * -46 + (90 - f.heading) * 3) + world.lookX * 20;
    const depth = Math.max(0.12, 1 - d / 12);
    const topW = 26 + depth * 30;
    const botW = 60 + depth * 320;
    const topY = horizonY + 8;
    const botY = H + 20;
    // Dirt strip
    ctx.fillStyle = '#a9805a';
    ctx.beginPath();
    ctx.moveTo(cx - topW, topY);
    ctx.lineTo(cx + topW, topY);
    ctx.lineTo(cx + botW, botY);
    ctx.lineTo(cx - botW, botY);
    ctx.closePath();
    ctx.fill();
    // Centreline dashes, stretched by perspective
    ctx.fillStyle = '#fff3d6';
    const n = 6;
    for (let i = 0; i < n; i += 1) {
      const t0 = i / n;
      const t1 = (i + 0.45) / n;
      const y0 = lerp(topY, botY, t0 * t0);
      const y1 = lerp(topY, botY, t1 * t1);
      const w0 = lerp(topW, botW, t0) * 0.035;
      const w1 = lerp(topW, botW, t1) * 0.035;
      ctx.beginPath();
      ctx.moveTo(cx - w0, y0);
      ctx.lineTo(cx + w0, y0);
      ctx.lineTo(cx + w1, y1);
      ctx.lineTo(cx - w1, y1);
      ctx.closePath();
      ctx.fill();
    }
    // Threshold bars + "09"
    ctx.fillStyle = '#fff3d6';
    ctx.font = `bold ${Math.round(14 + depth * 26)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('09', cx, lerp(topY, botY, 0.22));
    if (d < 4) label(world, cx, topY - 14, 'MERAPI AIRSTRIP · RWY 09');
  }

  function rings(horizonY, world) {
    const f = world.flight;
    for (const ring of world.rings) {
      if (ring.passed || ring.missed) continue;
      const depth = ring.dist - f.dist;
      if (depth < 0.15 || depth > 16) continue;
      const scale = 1 / (0.12 + depth * 0.32);
      const sx = W / 2 + (ring.x - f.lateral) * 110 * scale + (90 - f.heading) * 1.6 * scale + world.lookX * 24;
      const sy = horizonY - (ring.alt - f.alt) * 0.34 * scale - 40 * scale;
      const r = 34 * scale + 8;
      const glow = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 1.6);
      glow.addColorStop(0, 'rgba(255, 196, 66, 0.5)');
      glow.addColorStop(1, 'rgba(255, 196, 66, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sx - r * 1.7, sy - r * 1.7, r * 3.4, r * 3.4);
      ctx.strokeStyle = '#ffc442';
      ctx.lineWidth = Math.max(2, 5 * scale);
      ctx.beginPath();
      ctx.ellipse(sx, sy, r, r * 0.82, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * 0.86, r * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function label(world, x, y, text) {
    ctx.save();
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    const wpx = ctx.measureText(text).width + 18;
    ctx.fillStyle = 'rgba(10, 14, 24, 0.62)';
    ctx.beginPath();
    ctx.roundRect(x - wpx / 2, y - 11, wpx, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(text, x, y + 4);
    ctx.restore();
  }

  function drawWorld(world) {
    const f = world.flight;
    const horizonY = CONFIG.horizonRest - f.pitch * 5 + world.lookY * 18 - (f.alt - 1850) * 0.012;
    ctx.save();
    // A touch of bank in the whole view, so turns feel like turns.
    ctx.translate(W / 2, H / 2);
    ctx.rotate((-f.roll * 0.12 * Math.PI) / 180);
    ctx.translate(-W / 2, -H / 2);
    sky(horizonY, world.time);
    clouds(horizonY, world, 0);
    farRidge(horizonY, world);
    volcano(horizonY, world);
    ground(horizonY, world);
    runway(horizonY, world);
    rings(horizonY, world);
    ctx.restore();
    if (world.camera === 'chase') {
      const px = W / 2 + world.lookX * 18;
      const py = H - 178 + f.pitch * 2.2;
      drawChasePlane(ctx, px, py, 1.15, f.roll, f.throttle, world.time);
    } else {
      drawCockpit(ctx, W, H, f, world.time);
    }
  }

  return { drawWorld, ctx, W, H };
}
