// The aeroplane itself: a high-wing bush plane in chase view, and the
// cockpit frame with lit instruments for the cockpit camera. Drawn with
// flat shapes and a warm dawn palette so it reads at a glance.
export function drawChasePlane(ctx, x, y, scale, roll, throttle, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((roll * Math.PI) / 180);
  ctx.scale(scale, scale);
  // Soft shadow on the ground far below is skipped: the plane is airborne.
  // Tailplane
  ctx.fillStyle = '#c94f2e';
  ctx.beginPath();
  ctx.moveTo(-14, 26);
  ctx.lineTo(14, 26);
  ctx.lineTo(10, 34);
  ctx.lineTo(-10, 34);
  ctx.closePath();
  ctx.fill();
  // Tail fin with the registration
  ctx.fillStyle = '#d95d33';
  ctx.beginPath();
  ctx.moveTo(-4, 26);
  ctx.lineTo(-2, -2);
  ctx.lineTo(6, -2);
  ctx.lineTo(8, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PK-MRR', 2, 12);
  // Fuselage
  const body = ctx.createLinearGradient(0, -18, 0, 34);
  body.addColorStop(0, '#f4e3c0');
  body.addColorStop(0.55, '#e8c98f');
  body.addColorStop(1, '#b98a4e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.quadraticCurveTo(13, -22, 15, 2);
  ctx.quadraticCurveTo(15, 26, 7, 32);
  ctx.lineTo(-7, 32);
  ctx.quadraticCurveTo(-15, 26, -15, 2);
  ctx.quadraticCurveTo(-13, -22, 0, -30);
  ctx.fill();
  // Cabin windows
  ctx.fillStyle = '#20344d';
  ctx.beginPath();
  ctx.roundRect(-9, -14, 18, 12, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 214, 130, 0.55)';
  ctx.fillRect(-7, -12, 5, 8);
  // High wing
  ctx.fillStyle = '#c94f2e';
  ctx.beginPath();
  ctx.moveTo(-86, -8);
  ctx.quadraticCurveTo(-40, -16, 0, -12);
  ctx.quadraticCurveTo(40, -16, 86, -8);
  ctx.lineTo(80, 2);
  ctx.quadraticCurveTo(0, -4, -80, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(-86, -6, 172, 3);
  // Struts
  ctx.strokeStyle = '#8a5a28';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-52, -6);
  ctx.lineTo(-12, 16);
  ctx.moveTo(52, -6);
  ctx.lineTo(12, 16);
  ctx.stroke();
  // Propeller: from behind, the spinning disc reads as a faint horizontal
  // blur across the nose, with a small spinner at its centre.
  const spin = 0.25 + throttle * 0.75;
  ctx.fillStyle = `rgba(40, 40, 46, ${0.14 + spin * 0.16})`;
  ctx.beginPath();
  ctx.ellipse(0, -30, 26, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b30';
  ctx.beginPath();
  ctx.arc(0, -30, 4, 0, Math.PI * 2);
  ctx.fill();
  // Navigation lights, blinking
  const blink = Math.sin(time * 5) > 0;
  if (blink) {
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(-86, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#34d17b';
    ctx.beginPath();
    ctx.arc(86, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fixed gear
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 30);
  ctx.lineTo(-16, 44);
  ctx.moveTo(10, 30);
  ctx.lineTo(16, 44);
  ctx.stroke();
  ctx.fillStyle = '#1c1c20';
  ctx.beginPath();
  ctx.arc(-16, 45, 5, 0, Math.PI * 2);
  ctx.arc(16, 45, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Cockpit camera: the dashboard, its lit dials and the windscreen frame.
// The world is drawn first; this sits on top of it.
export function drawCockpit(ctx, w, h, flight, time) {
  const panelY = h - 168;
  // Glare shield
  const shield = ctx.createLinearGradient(0, panelY - 26, 0, panelY + 30);
  shield.addColorStop(0, '#1a1d24');
  shield.addColorStop(1, '#2c2f38');
  ctx.fillStyle = shield;
  ctx.beginPath();
  ctx.moveTo(0, panelY + 10);
  ctx.lineTo(0, panelY - 14);
  ctx.quadraticCurveTo(w / 2, panelY - 34, w, panelY - 14);
  ctx.lineTo(w, panelY + 10);
  ctx.closePath();
  ctx.fill();
  // Panel
  const panel = ctx.createLinearGradient(0, panelY, 0, h);
  panel.addColorStop(0, '#23262e');
  panel.addColorStop(1, '#14161b');
  ctx.fillStyle = panel;
  ctx.fillRect(0, panelY, w, h - panelY);
  ctx.strokeStyle = 'rgba(255, 190, 90, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(1, panelY, w - 2, h - panelY - 1);

  function dial(cx, cy, r, label, value, max, unit) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#0d0f13';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb84d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i += 1) {
      const a = -Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
      ctx.lineTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
      ctx.stroke();
    }
    const frac = Math.max(0, Math.min(1, value / max));
    const na = -Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.strokeStyle = '#ff5a3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(na) * (r - 7), Math.sin(na) * (r - 7));
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(value)), 0, r * 0.42);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#9aa3b2';
    ctx.fillText(label, 0, r + 15);
    ctx.fillText(unit, 0, r + 27);
    ctx.restore();
  }

  dial(150, panelY + 62, 46, 'AIRSPEED', flight.speed, 180, 'KT');
  dial(280, panelY + 62, 46, 'ALTITUDE', flight.alt, 6000, 'FT');
  dial(410, panelY + 62, 46, 'V/SPEED', Math.abs(flight.vs), 2000, 'FPM');
  // Compass tape
  ctx.save();
  ctx.translate(560, panelY + 62);
  ctx.fillStyle = '#0d0f13';
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(flight.heading)).padStart(3, '0'), 0, 8);
  ctx.font = '10px sans-serif';
  ctx.fillStyle = '#9aa3b2';
  ctx.fillText('HEADING', 0, 62);
  ctx.fillStyle = '#34d17b';
  ctx.beginPath();
  ctx.moveTo(-6, -46);
  ctx.lineTo(0, -36);
  ctx.lineTo(6, -46);
  ctx.fill();
  ctx.restore();
  // Fuel + throttle column
  ctx.fillStyle = '#0d0f13';
  ctx.fillRect(700, panelY + 22, 180, 96);
  ctx.strokeStyle = '#ffb84d';
  ctx.strokeRect(700, panelY + 22, 180, 96);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FUEL', 714, panelY + 42);
  const fuelW = 150 * (flight.fuel / 100);
  ctx.fillStyle = flight.fuel < 20 ? '#ff3b30' : '#34d17b';
  ctx.fillRect(714, panelY + 52, fuelW, 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(714, panelY + 52, 150, 12);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`THR ${Math.round(flight.throttle * 100)}%`, 714, panelY + 88);
  ctx.fillStyle = '#2c6e4f';
  ctx.fillRect(714, panelY + 96, 150 * flight.throttle, 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(714, panelY + 96, 150, 8);
  // Flap lights
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('FLAPS', 920, panelY + 42);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = flight.flaps >= i ? '#ffb84d' : '#33363d';
    ctx.beginPath();
    ctx.arc(930 + i * 26, panelY + 62, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#9aa3b2';
  ctx.font = '10px sans-serif';
  ctx.fillText(['UP', 'APP', 'FULL'][flight.flaps], 920, panelY + 88);
  // Windscreen pillars
  ctx.fillStyle = '#14161b';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(46, 0);
  ctx.lineTo(18, panelY - 20);
  ctx.lineTo(0, panelY - 20);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(w - 46, 0);
  ctx.lineTo(w - 18, panelY - 20);
  ctx.lineTo(w, panelY - 20);
  ctx.closePath();
  ctx.fill();
  // Nose peeking over the shield, low and narrow so it reads as the
  // aeroplane's nose, not a hill.
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 34, panelY - 16);
  ctx.quadraticCurveTo(w / 2, panelY - 30, w / 2 + 34, panelY - 16);
  ctx.lineTo(w / 2 + 22, panelY - 6);
  ctx.lineTo(w / 2 - 22, panelY - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b2b30';
  ctx.beginPath();
  ctx.arc(w / 2, panelY - 22, 3, 0, Math.PI * 2);
  ctx.fill();
}
