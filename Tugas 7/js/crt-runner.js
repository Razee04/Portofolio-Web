/**
 * CRT RUNNER - 60 FPS HTML5 Canvas Pixel Runner
 * Latar Siang Hari Cerah: Parallax Langit, Awan, Bukit, & Jalur Rumput.
 * Karakter: Kucing Calico (X ~22%) mengejar Avatar Raze (X ~68%), keduanya Side-View menghadap kanan (->).
 */

(function () {
  'use strict';

  // Canvas & Context Setup
  const canvas = document.getElementById('crtCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  // Internal logical resolution for crisp 90s pixel graphics (4:3 ratio)
  const W = 320;
  const H = 240;
  canvas.width = W;
  canvas.height = H;

  // Crisp pixel rendering without blurring
  ctx.imageSmoothingEnabled = false;
  if (ctx.webkitImageSmoothingEnabled !== undefined) ctx.webkitImageSmoothingEnabled = false;
  if (ctx.mozImageSmoothingEnabled !== undefined) ctx.mozImageSmoothingEnabled = false;
  if (ctx.msImageSmoothingEnabled !== undefined) ctx.msImageSmoothingEnabled = false;

  // DOM Controls
  const pauseBtn = document.getElementById('crtPauseBtn');
  const speedBtn = document.getElementById('crtSpeedBtn');
  const meowBtn = document.getElementById('crtMeowBtn');
  const pausedBanner = document.getElementById('crtPausedBanner');
  const osdSpeedTag = document.getElementById('crtOsdSpeed');
  const crtLed = document.getElementById('crtLed');

  // Animation State
  let isPaused = false;
  let speedMultiplier = 1.0; // 1.0 (Normal) or 2.0 (Turbo)
  let lastTime = performance.now();
  let globalTicks = 0;

  // Parallax offsets
  let cloudsOffset = 0;
  let farHillsOffset = 0;
  let nearHillsOffset = 0;
  let groundOffset = 0;

  // Track & Ground Constants
  const GROUND_Y = 178; // baseline where feet/paws land

  // Web Audio Context for Retro Sound Effects (Meow & Click)
  let audioCtx = null;
  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playRetroMeowSound() {
    try {
      const actx = getAudioContext();
      if (!actx) return;
      const now = actx.currentTime;

      // Cute playful cat chirp / meow frequency modulation
      const osc = actx.createOscillator();
      const gain = actx.createGain();

      osc.type = 'triangle';
      // Pitch envelope: starts ~480Hz, goes up to ~740Hz, then gently slides to ~600Hz
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.linearRampToValueAtTime(740, now + 0.12);
      osc.frequency.linearRampToValueAtTime(580, now + 0.28);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.20);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.32);

      osc.connect(gain);
      gain.connect(actx.destination);

      osc.start(now);
      osc.stop(now + 0.33);
    } catch (e) {
      // Audio context might be restricted before user gesture
    }
  }

  function playRetroBlip(freq = 600) {
    try {
      const actx = getAudioContext();
      if (!actx) return;
      const now = actx.currentTime;
      const osc = actx.createOscillator();
      const gain = actx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.06);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      osc.connect(gain);
      gain.connect(actx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {}
  }

  // ==========================================
  // PARTICLES (Dust puffs & Floating Hearts)
  // ==========================================
  const particles = [];
  const hearts = [];

  function addDust(x, y) {
    particles.push({
      x: x,
      y: y + Math.random() * 2,
      vx: -(1.5 + Math.random() * 1.5) * speedMultiplier,
      vy: -(Math.random() * 0.8),
      size: Math.random() > 0.5 ? 2 : 3,
      alpha: 1.0,
      color: Math.random() > 0.4 ? '#F59E0B' : '#E2E8F0'
    });
  }

  function addHeart(x, y) {
    hearts.push({
      x: x + (Math.random() * 12 - 6),
      y: y,
      vy: -(1.2 + Math.random() * 0.8),
      sinOffset: Math.random() * Math.PI * 2,
      scale: 1,
      alpha: 1.0,
      life: 0
    });
  }

  // ==========================================
  // KARAKTER 1: KUCING CALICO (Side-View -> Right)
  // X ~ 22% = 70px
  // ==========================================
  const cat = {
    x: Math.round(W * 0.22), // ~70px
    baseY: GROUND_Y,
    jumpY: 0,
    jumpVy: 0,
    isJumping: false,
    meowTimer: 0, // frames speech bubble stays
    runPhase: 0,

    update(dtFactor) {
      this.runPhase += 0.28 * speedMultiplier * dtFactor;

      // Jump Physics
      if (this.isJumping) {
        this.jumpY += this.jumpVy * dtFactor;
        this.jumpVy += 0.38 * dtFactor; // gravity

        if (this.jumpY >= 0) {
          this.jumpY = 0;
          this.jumpVy = 0;
          this.isJumping = false;
          // Spawn little landing dust
          addDust(this.x + 8, this.baseY - 2);
          addDust(this.x + 22, this.baseY - 2);
        }
      }

      // Meow bubble countdown
      if (this.meowTimer > 0) {
        this.meowTimer -= dtFactor;
        // Float occasional hearts while meowing
        if (Math.random() < 0.1 * dtFactor) {
          addHeart(this.x + 26, this.baseY + this.jumpY - 28);
        }
      }

      // Running dust
      if (!this.isJumping && Math.random() < 0.2 * speedMultiplier * dtFactor) {
        addDust(this.x + 2, this.baseY - 1);
      }
    },

    jump() {
      if (!this.isJumping) {
        this.isJumping = true;
        this.jumpVy = -5.8;
      }
      this.meowTimer = 110; // ~1.8 seconds at 60fps
      addHeart(this.x + 24, this.baseY + this.jumpY - 28);
      addHeart(this.x + 30, this.baseY + this.jumpY - 32);
    },

    draw(ctx) {
      ctx.save();

      // Vertical bounce while running
      const runBounce = this.isJumping ? 0 : Math.sin(this.runPhase * 2) * 1.5;
      const cy = Math.round(this.baseY + this.jumpY + runBounce);
      const cx = this.x;

      // Ground Shadow
      const shadowW = Math.max(10, 24 - Math.abs(this.jumpY) * 0.4);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx + 14, this.baseY + 1, shadowW / 2, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cat Leg Running Phase Stride Calculation
      // 4 legs: Hind Left (HL), Hind Right (HR), Front Left (FL), Front Right (FR)
      const p = this.runPhase;
      let legFL, legFR, legHL, legHR;

      if (this.isJumping) {
        // Legs stretched out in jump
        legFL = 4;
        legFR = 5;
        legHL = -4;
        legHR = -5;
      } else {
        // Dynamic Galloping cycle: Front legs reach forward, Hind legs kick back
        legFL = Math.sin(p) * 5;
        legFR = Math.sin(p + 0.6) * 5;
        legHL = Math.sin(p + Math.PI) * 5;
        legHR = Math.sin(p + Math.PI + 0.6) * 5;
      }

      // --- BACK LEGS (Drawn behind body) ---
      // Rear Back Leg (HL)
      ctx.fillStyle = '#EA580C'; // Calico orange spot
      ctx.fillRect(cx + 4 + legHL, cy - 6, 3, 7);
      ctx.fillStyle = '#FFFFFF'; // White paw
      ctx.fillRect(cx + 4 + legHL, cy - 1, 3, 2);

      // Front Back Leg (FL)
      ctx.fillStyle = '#1E293B'; // Calico black spot
      ctx.fillRect(cx + 19 + legFL, cy - 6, 3, 7);
      ctx.fillStyle = '#FFFFFF'; // White paw
      ctx.fillRect(cx + 19 + legFL, cy - 1, 3, 2);

      // --- TAIL (Curved upward and swishing) ---
      const tailWag = Math.sin(p * 1.5) * 2;
      ctx.fillStyle = '#EA580C'; // Orange base
      ctx.fillRect(cx - 2, cy - 12, 3, 3);
      ctx.fillRect(cx - 4, cy - 15, 3, 4);
      ctx.fillStyle = '#1E293B'; // Black tip
      ctx.fillRect(cx - 5 + tailWag, cy - 19, 3, 5);
      ctx.fillRect(cx - 3 + tailWag, cy - 21, 3, 3);

      // --- CAT BODY (Calico: White base with Orange & Black Patches) ---
      // Base white torso
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx + 3, cy - 14, 18, 10);
      ctx.fillRect(cx + 4, cy - 15, 16, 2);

      // Calico Orange Patch on back
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(cx + 5, cy - 15, 6, 7);
      ctx.fillRect(cx + 11, cy - 14, 3, 4);

      // Calico Black Patch on rump
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(cx + 3, cy - 14, 3, 8);
      ctx.fillRect(cx + 2, cy - 12, 2, 5);

      // White Chest & Belly accent
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(cx + 8, cy - 6, 12, 3);

      // --- FRONT LEGS (Drawn in foreground) ---
      // Rear Fore Leg (HR)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx + 6 + legHR, cy - 6, 3, 7);
      ctx.fillStyle = '#FBBF24'; // subtle amber tone
      ctx.fillRect(cx + 6 + legHR, cy - 6, 3, 3);

      // Front Fore Leg (FR)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx + 21 + legFR, cy - 6, 3, 7);
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(cx + 21 + legFR, cy - 6, 3, 3);

      // --- HEAD (Side-View Facing Right ->) ---
      const headX = cx + 18;
      const headY = cy - 18;

      // Base White Head
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(headX, headY, 10, 9);
      ctx.fillRect(headX + 2, headY - 1, 7, 2);

      // Calico Orange Patch on forehead/ear
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(headX + 2, headY, 4, 5);

      // Ears (Pointed, facing right)
      // Left Ear (Orange)
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(headX + 1, headY - 4, 3, 4);
      ctx.fillStyle = '#F472B6'; // Pink inner ear
      ctx.fillRect(headX + 2, headY - 3, 1, 2);

      // Right Ear (Black/Dark)
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(headX + 5, headY - 4, 3, 4);
      ctx.fillStyle = '#F472B6';
      ctx.fillRect(headX + 6, headY - 3, 1, 2);

      // Cat Eye (Looking enthusiastically right -> at Raze)
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(headX + 7, headY + 3, 2, 2);
      ctx.fillStyle = '#10B981'; // Emerald glint
      ctx.fillRect(headX + 7, headY + 3, 1, 1);

      // Cute Pink Nose & Snout at front
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(headX + 9, headY + 5, 2, 2);

      // Whiskers (White / Slate)
      ctx.fillStyle = '#64748B';
      ctx.fillRect(headX + 11, headY + 4, 3, 1);
      ctx.fillRect(headX + 11, headY + 6, 3, 1);

      // Red/Blue Collar with tiny gold bell
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(headX - 1, headY + 7, 3, 3);
      ctx.fillStyle = '#FBBF24'; // Gold bell
      ctx.fillRect(headX, headY + 8, 2, 2);

      // --- SPEECH BUBBLE: "NYAAN~ ♥" ---
      if (this.meowTimer > 0) {
        const bubbleX = headX - 16;
        const bubbleY = headY - 26;
        const bubbleW = 56;
        const bubbleH = 18;

        // White bubble background with retro border
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1E3A5F';
        ctx.lineWidth = 1.5;
        ctx.fillRect(bubbleX, bubbleY, bubbleW, bubbleH);
        ctx.strokeRect(bubbleX, bubbleY, bubbleW, bubbleH);

        // Small speech pointer down to cat's head
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(bubbleX + 26, bubbleY + bubbleH);
        ctx.lineTo(bubbleX + 32, bubbleY + bubbleH);
        ctx.lineTo(bubbleX + 28, bubbleY + bubbleH + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Fix seam where pointer joins bubble
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bubbleX + 26, bubbleY + bubbleH - 1, 6, 2);

        // Bubble Text
        ctx.font = 'bold 9px "Silkscreen", monospace';
        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'left';
        ctx.fillText('NYAAN~', bubbleX + 5, bubbleY + 12);

        // Pink Pixel Heart in Bubble
        ctx.fillStyle = '#EC4899';
        ctx.fillText('♥', bubbleX + 44, bubbleY + 12);
      }

      ctx.restore();
    }
  };

  // ==========================================
  // KARAKTER 2: AVATAR RAZE (Side-View -> Right)
  // X ~ 68% = 218px
  // ==========================================
  const raze = {
    x: Math.round(W * 0.68), // ~218px
    baseY: GROUND_Y,
    runPhase: 0,

    update(dtFactor) {
      this.runPhase += 0.24 * speedMultiplier * dtFactor;

      // Dust puff when foot pushes off ground
      if (Math.random() < 0.22 * speedMultiplier * dtFactor) {
        addDust(this.x - 3, this.baseY - 1);
      }
    },

    draw(ctx) {
      ctx.save();

      const p = this.runPhase;
      // Energetic running vertical bounce
      const runBounce = Math.abs(Math.sin(p)) * 2.5;
      const ry = Math.round(this.baseY - runBounce);
      const rx = this.x;

      // Ground Shadow under Raze
      ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.beginPath();
      ctx.ellipse(rx + 6, this.baseY + 1, 12, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs Kinematics (Left & Right legs alternating)
      // Leg angles in radians
      const leftLegAngle = Math.sin(p) * 0.75;
      const rightLegAngle = Math.sin(p + Math.PI) * 0.75;

      // Arms Kinematics (Opposite to legs)
      const leftArmAngle = Math.sin(p + Math.PI) * 0.7;
      const rightArmAngle = Math.sin(p) * 0.7;

      // --- 1. FAR ARM (Left Arm - Behind body) ---
      const hipX = rx + 6;
      const hipY = ry - 17;
      const shoulderX = rx + 6;
      const shoulderY = ry - 29;

      ctx.save();
      ctx.translate(shoulderX, shoulderY);
      ctx.rotate(leftArmAngle);
      // Sleeve
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(-2, 0, 4, 9);
      // Forearm & Hand
      ctx.fillStyle = '#FBCFE8'; // Skin tone
      ctx.fillRect(-2, 9, 3, 5);
      ctx.restore();

      // --- 2. FAR LEG (Left Leg - Behind) ---
      ctx.save();
      ctx.translate(hipX, hipY);
      ctx.rotate(leftLegAngle);
      // Navy Shorts / Pants
      ctx.fillStyle = '#1E3A5F';
      ctx.fillRect(-3, 0, 5, 8);
      // Calf / Skin
      ctx.fillStyle = '#FDE2E4';
      ctx.fillRect(-2, 8, 4, 7);
      // White Sneaker with Blue Stripe
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-2, 14, 7, 4);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(0, 16, 5, 2);
      ctx.restore();

      // --- 3. TORSO & ROYAL BLUE HOODIE ---
      // Hip / Waist
      ctx.fillStyle = '#1E3A5F';
      ctx.fillRect(rx + 2, ry - 20, 8, 5);

      // Royal Blue Jacket / Hoodie
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(rx + 1, ry - 32, 10, 13);
      // Modern white athletic stripe down the side
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(rx + 4, ry - 32, 2, 13);
      // Amber zipper pull / badge
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(rx + 7, ry - 28, 2, 2);

      // --- 4. FORE LEG (Right Leg - Facing viewer) ---
      ctx.save();
      ctx.translate(hipX + 1, hipY);
      ctx.rotate(rightLegAngle);
      // Pants
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-3, 0, 5, 8);
      // Skin
      ctx.fillStyle = '#FED7AA';
      ctx.fillRect(-2, 8, 4, 7);
      // Foreground Sneaker
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-2, 14, 8, 4);
      ctx.fillStyle = '#2563EB'; // Blue heel
      ctx.fillRect(-2, 14, 2, 4);
      ctx.fillStyle = '#38BDF8'; // Cyan sole
      ctx.fillRect(0, 16, 6, 2);
      ctx.restore();

      // --- 5. FORE ARM (Right Arm - Swinging forward/back) ---
      ctx.save();
      ctx.translate(shoulderX + 2, shoulderY);
      ctx.rotate(rightArmAngle);
      // Royal Blue Sleeve
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(-2, 0, 4, 9);
      // White stripe on cuff
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-2, 7, 4, 2);
      // Hand
      ctx.fillStyle = '#FED7AA';
      ctx.fillRect(-2, 9, 4, 5);
      ctx.restore();

      // --- 6. HEAD & HAIR (Side-Profile Facing Right ->) ---
      const headX = rx + 3;
      const headY = ry - 44;

      // Neck
      ctx.fillStyle = '#FED7AA';
      ctx.fillRect(headX + 2, headY + 11, 4, 3);

      // Face (Skin tone)
      ctx.fillStyle = '#FED7AA';
      ctx.fillRect(headX + 2, headY + 2, 8, 9);
      // Nose pointing right ->
      ctx.fillRect(headX + 10, headY + 5, 2, 2);

      // Expressive Eye (Looking right forward)
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(headX + 7, headY + 4, 2, 3);
      ctx.fillStyle = '#38BDF8'; // Cute blue pupil highlight
      ctx.fillRect(headX + 7, headY + 4, 1, 1);

      // Rosy Blush
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(headX + 6, headY + 7, 2, 2);

      // --- HAIR / HEADWEAR (Dark hair with high ponytail swinging) ---
      // Forehead bangs / front hair
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(headX, headY, 9, 3);
      ctx.fillRect(headX, headY + 2, 3, 7); // Sideburn
      ctx.fillRect(headX + 1, headY + 1, 7, 2);

      // Royal Blue Hairband / Ribbon
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(headX - 1, headY + 2, 3, 3);

      // High Ponytail fluttering backward in the wind!
      const ponyWag = Math.sin(p * 1.4) * 3;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(headX - 4, headY + 1, 4, 4);
      ctx.fillRect(headX - 7 + ponyWag, headY + 3, 4, 5);
      ctx.fillRect(headX - 10 + ponyWag * 1.5, headY + 6, 4, 6);
      ctx.fillRect(headX - 12 + ponyWag * 1.8, headY + 10, 3, 4);

      ctx.restore();
    }
  };

  // ==========================================
  // PARALLAX BACKGROUND RENDERING (Daytime)
  // ==========================================
  function drawSky(ctx) {
    // Crisp Sky Gradient (Daylight: Rich Sky Blue down to Soft Warm Cyan)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGrad.addColorStop(0, '#38BDF8'); // Sky Blue
    skyGrad.addColorStop(0.65, '#93C5FD');
    skyGrad.addColorStop(1, '#E0F2FE'); // Horizon glow
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, GROUND_Y);

    // Warm Retro Sun at top right (Pixel Sun with corner rays)
    const sunX = 270;
    const sunY = 32;
    // Outer sun corona
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.fillRect(sunX - 14, sunY - 14, 28, 28);
    // Sun core
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(sunX - 10, sunY - 10, 20, 20);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(sunX - 7, sunY - 7, 14, 14);
  }

  // Pixel Cloud Helper
  function drawPixelCloud(ctx, x, y, size = 1) {
    ctx.fillStyle = '#FFFFFF';
    const s = size;
    ctx.fillRect(x + 6 * s, y, 14 * s, 4 * s);
    ctx.fillRect(x + 2 * s, y + 4 * s, 22 * s, 6 * s);
    ctx.fillRect(x, y + 8 * s, 26 * s, 5 * s);
    // Cloud shade
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(x + 1 * s, y + 11 * s, 24 * s, 2 * s);
  }

  function drawClouds(ctx) {
    const cloudSpeed = 0.25 * speedMultiplier;
    cloudsOffset = (cloudsOffset + cloudSpeed) % 400;

    // 3 distinct clouds scrolling smoothly
    const c1X = (320 - cloudsOffset) % 400;
    drawPixelCloud(ctx, c1X, 22, 1.2);

    const c2X = (160 - cloudsOffset * 0.8) % 360;
    drawPixelCloud(ctx, c2X < -40 ? c2X + 400 : c2X, 48, 0.9);

    const c3X = (380 - cloudsOffset * 1.2) % 440;
    drawPixelCloud(ctx, c3X < -50 ? c3X + 440 : c3X, 30, 1.4);
  }

  function drawFarMountains(ctx) {
    const farSpeed = 0.5 * speedMultiplier;
    farHillsOffset = (farHillsOffset + farSpeed) % W;

    // Distant pastel mountains silhouette
    ctx.fillStyle = '#93C5FD';
    for (let i = -1; i <= 2; i++) {
      const baseX = Math.round(i * 160 - (farHillsOffset % 160));
      ctx.beginPath();
      ctx.moveTo(baseX, GROUND_Y);
      ctx.lineTo(baseX + 40, GROUND_Y - 50);
      ctx.lineTo(baseX + 80, GROUND_Y - 30);
      ctx.lineTo(baseX + 120, GROUND_Y - 60);
      ctx.lineTo(baseX + 160, GROUND_Y);
      ctx.fill();

      // Peak snow cap
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(baseX + 38, GROUND_Y - 50, 5, 6);
      ctx.fillRect(baseX + 118, GROUND_Y - 60, 5, 8);
      ctx.fillStyle = '#93C5FD';
    }
  }

  function drawNearHillsAndBushes(ctx) {
    const nearSpeed = 1.1 * speedMultiplier;
    nearHillsOffset = (nearHillsOffset + nearSpeed) % 240;

    // Rolling green hills
    ctx.fillStyle = '#4ADE80';
    for (let i = -1; i <= 2; i++) {
      const hx = Math.round(i * 120 - (nearHillsOffset % 120));
      ctx.beginPath();
      ctx.arc(hx + 60, GROUND_Y + 10, 48, Math.PI, 0, false);
      ctx.fill();
    }

    // Cute pixel trees & bushes along the hills
    for (let i = -1; i <= 3; i++) {
      const tx = Math.round(i * 90 - (nearHillsOffset * 1.2 % 90));
      // Trunk
      ctx.fillStyle = '#78350F';
      ctx.fillRect(tx + 4, GROUND_Y - 26, 4, 14);
      // Foliage
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(tx - 2, GROUND_Y - 42, 16, 16);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(tx, GROUND_Y - 40, 12, 12);
    }
  }

  function drawGroundTrack(ctx) {
    const groundSpeed = 2.8 * speedMultiplier;
    groundOffset = (groundOffset + groundSpeed) % 24;

    // Grass Top Border
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(0, GROUND_Y, W, 8);

    // Pixel Grass Blades (Repeating tooth pattern moving left)
    ctx.fillStyle = '#4ADE80';
    for (let x = -24; x < W + 24; x += 6) {
      const toothX = Math.round(x - groundOffset);
      ctx.fillRect(toothX, GROUND_Y - 2, 3, 3);
      ctx.fillRect(toothX + 1, GROUND_Y - 4, 2, 2);
    }

    // Dirt / Sandy Path below grass
    const dirtGrad = ctx.createLinearGradient(0, GROUND_Y + 8, 0, H);
    dirtGrad.addColorStop(0, '#D97706'); // Warm amber dirt
    dirtGrad.addColorStop(0.3, '#B45309');
    dirtGrad.addColorStop(1, '#78350F'); // Deep earth
    ctx.fillStyle = dirtGrad;
    ctx.fillRect(0, GROUND_Y + 8, W, H - (GROUND_Y + 8));

    // Path texture & pebbles moving fast to left
    ctx.fillStyle = '#FDE68A';
    for (let x = -24; x < W + 24; x += 18) {
      const px = Math.round(x - (groundOffset * 1.5 % 18));
      ctx.fillRect(px, GROUND_Y + 12, 3, 2);
      ctx.fillRect(px + 8, GROUND_Y + 22, 2, 2);
      ctx.fillRect(px + 4, GROUND_Y + 36, 4, 2);
    }

    // Occasional tiny wildflowers on the grass
    for (let x = -24; x < W + 24; x += 54) {
      const fx = Math.round(x - (groundOffset * 1.0 % 54));
      // Flower petal
      ctx.fillStyle = (x % 108 === 0) ? '#F43F5E' : '#FBBF24';
      ctx.fillRect(fx, GROUND_Y - 5, 3, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(fx + 1, GROUND_Y - 4, 1, 1);
    }
  }

  // ==========================================
  // PARTICLES UPDATE & DRAW
  // ==========================================
  function updateAndDrawParticles(ctx, dtFactor) {
    // 1. Dust Puffs
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dtFactor;
      p.y += p.vy * dtFactor;
      p.alpha -= 0.035 * dtFactor;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.restore();
    }

    // 2. Floating Hearts (from Meow)
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.y += h.vy * dtFactor;
      h.life += dtFactor;
      h.alpha -= 0.015 * dtFactor;
      const waveX = Math.sin(h.life * 0.15 + h.sinOffset) * 2;

      if (h.alpha <= 0) {
        hearts.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, h.alpha);
      const hx = Math.round(h.x + waveX);
      const hy = Math.round(h.y);

      // Pixel Heart Graphic (5x5)
      ctx.fillStyle = '#EC4899';
      ctx.fillRect(hx + 1, hy, 2, 2);
      ctx.fillRect(hx + 4, hy, 2, 2);
      ctx.fillRect(hx, hy + 2, 7, 2);
      ctx.fillRect(hx + 1, hy + 4, 5, 2);
      ctx.fillRect(hx + 2, hy + 6, 3, 2);
      ctx.fillRect(hx + 3, hy + 8, 1, 1);
      ctx.restore();
    }
  }

  // ==========================================
  // MAIN ANIMATION LOOP (60 FPS)
  // ==========================================
  function loop(currentTime) {
    requestAnimationFrame(loop);

    const delta = (currentTime - lastTime) / 1000;
    lastTime = currentTime;
    // Normalized delta factor (1.0 = ~60 FPS)
    const dtFactor = Math.min(2.0, Math.max(0.5, delta * 60));

    if (!isPaused) {
      globalTicks++;

      // Update Characters
      cat.update(dtFactor);
      raze.update(dtFactor);
    }

    // Clear Canvas
    ctx.clearRect(0, 0, W, H);

    // 1. Draw Parallax Background
    drawSky(ctx);
    drawClouds(ctx);
    drawFarMountains(ctx);
    drawNearHillsAndBushes(ctx);
    drawGroundTrack(ctx);

    // 2. Draw Dust & Floating Particles
    updateAndDrawParticles(ctx, dtFactor);

    // 3. Draw Characters
    // Cat is behind Raze (X ~ 22% vs X ~ 68%), running rightward
    cat.draw(ctx);
    raze.draw(ctx);
  }

  // ==========================================
  // CONTROLS INTERACTIVITY (PAUSE, SPEED, MEOW)
  // ==========================================
  function setPaused(paused) {
    isPaused = paused;
    if (isPaused) {
      if (pauseBtn) {
        pauseBtn.innerHTML = '<span class="btn-icon">▶</span> RESUME';
        pauseBtn.classList.add('is-active');
      }
      if (pausedBanner) pausedBanner.classList.add('active');
      if (crtLed) {
        crtLed.className = 'crt-led paused';
      }
    } else {
      if (pauseBtn) {
        pauseBtn.innerHTML = '<span class="btn-icon">⏸</span> PAUSE';
        pauseBtn.classList.remove('is-active');
      }
      if (pausedBanner) pausedBanner.classList.remove('active');
      if (crtLed) {
        crtLed.className = speedMultiplier > 1 ? 'crt-led fast' : 'crt-led';
      }
    }
  }

  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      playRetroBlip(520);
      setPaused(!isPaused);
    });
  }

  if (speedBtn) {
    speedBtn.addEventListener('click', () => {
      playRetroBlip(780);
      // Toggle between 1x and 2x speed
      if (speedMultiplier === 1.0) {
        speedMultiplier = 2.0;
        speedBtn.innerHTML = '<span class="btn-icon">⚡</span> 2X TURBO';
        speedBtn.classList.add('is-active', 'crt-btn-blue');
        if (osdSpeedTag) {
          osdSpeedTag.textContent = 'SPEED: 2X';
          osdSpeedTag.classList.add('speed-tag');
        }
        if (crtLed && !isPaused) crtLed.className = 'crt-led fast';
      } else {
        speedMultiplier = 1.0;
        speedBtn.innerHTML = '<span class="btn-icon">⏩</span> SPEED UP';
        speedBtn.classList.remove('is-active', 'crt-btn-blue');
        if (osdSpeedTag) {
          osdSpeedTag.textContent = 'SPEED: 1X';
          osdSpeedTag.classList.remove('speed-tag');
        }
        if (crtLed && !isPaused) crtLed.className = 'crt-led';
      }
    });
  }

  if (meowBtn) {
    meowBtn.addEventListener('click', () => {
      playRetroMeowSound();
      cat.jump();
      meowBtn.classList.add('is-active');
      setTimeout(() => meowBtn.classList.remove('is-active'), 250);
    });
  }

  // Also trigger Meow if canvas is clicked directly!
  canvas.addEventListener('click', () => {
    playRetroMeowSound();
    cat.jump();
  });

  // Start the 60 FPS animation loop
  requestAnimationFrame(loop);

  // Expose global controller if needed
  window.CRTRunner = {
    pause: () => setPaused(true),
    resume: () => setPaused(false),
    togglePause: () => setPaused(!isPaused),
    meow: () => {
      playRetroMeowSound();
      cat.jump();
    },
    setSpeed: (spd) => {
      speedMultiplier = spd;
    }
  };
})();
