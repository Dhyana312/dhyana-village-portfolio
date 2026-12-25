import * as THREE from 'three';

let cachedWoodlandTextures: WoodlandTextureSet | null = null;

export interface WoodlandTextureSet {
  barkMap: THREE.CanvasTexture;
  mossRoofMap: THREE.CanvasTexture;
  thatchRoofMap: THREE.CanvasTexture;
  woodPlankMap: THREE.CanvasTexture;
  cobblePathMap: THREE.CanvasTexture;
  meadowGroundMap: THREE.CanvasTexture;
  mountainRockMap: THREE.CanvasTexture;
  plasterWallMap: THREE.CanvasTexture;
  oakLeafCardMap: THREE.CanvasTexture;
  oakUnderLeafCardMap: THREE.CanvasTexture;
  shrubCardMap: THREE.CanvasTexture;
  grassBladeMap: THREE.CanvasTexture;
  wildflowerMap: THREE.CanvasTexture;
  daisyFlowerMap: THREE.CanvasTexture;
  tulipFlowerMap: THREE.CanvasTexture;
  lavenderFlowerMap: THREE.CanvasTexture;
}

function finalizeSpriteTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext('2d')];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates lightweight cached procedural 3D PBR color maps for the woodland village:
 * furrowed ancient oak bark, scalloped moss-green cottage roof shingles, warm oak planks,
 * mossy cobblestone road, and mottled warm plaster walls.
 */
export function getWoodlandTextures(): WoodlandTextureSet {
  if (cachedWoodlandTextures) return cachedWoodlandTextures;

  // 1. Furrowed Dark-Umber Woodland Bark (matching fluted flared reference tree trunk)
  const [barkCanvas, barkCtx] = makeCanvas(256);
  if (barkCtx) {
    barkCtx.fillStyle = '#4B3624';
    barkCtx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 5) {
      const wave = Math.sin(x * 0.35) * 0.5 + 0.5;
      barkCtx.fillStyle = `rgb(${64 + wave * 34}, ${46 + wave * 24}, ${30 + wave * 16})`;
      barkCtx.fillRect(x, 0, 3, 256);

      barkCtx.fillStyle = '#24170D';
      barkCtx.fillRect(x + 3, (x * 11) % 32, 2, 224);
    }

    // Subtle organic bark ridges & warm highlight streaks
    for (let i = 0; i < 70; i++) {
      const px = (i * 47) % 256;
      const py = (i * 83) % 256;
      barkCtx.fillStyle = i % 4 === 0 ? 'rgba(130, 102, 74, 0.28)' : 'rgba(28, 17, 9, 0.48)';
      barkCtx.beginPath();
      barkCtx.ellipse(px, py, 3 + (i % 4), 16 + (i % 18), 0.05, 0, Math.PI * 2);
      barkCtx.fill();
    }
  }

  // 2. Moss-Green Woodland Scalloped Roof Shingles
  const [roofCanvas, roofCtx] = makeCanvas(256);
  if (roofCtx) {
    roofCtx.fillStyle = '#29633B';
    roofCtx.fillRect(0, 0, 256, 256);

    const rows = 8;
    const cols = 8;
    const rowH = 256 / rows;
    const colW = 256 / cols;
    const shingleGreens = ['#2E7043', '#39814C', '#245B35', '#428D51', '#316C40'];

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : colW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const sx = c * colW + offset;
        const sy = r * rowH;
        roofCtx.fillStyle = shingleGreens[(r * 3 + c + 10) % shingleGreens.length];
        roofCtx.beginPath();
        roofCtx.roundRect(sx + 1.5, sy + 1.5, colW - 3, rowH - 2, [4, 4, 10, 10]);
        roofCtx.fill();

        roofCtx.strokeStyle = 'rgba(18, 45, 25, 0.55)';
        roofCtx.lineWidth = 2;
        roofCtx.stroke();

        // Sunlit moss highlight tip
        roofCtx.fillStyle = 'rgba(125, 196, 98, 0.28)';
        roofCtx.beginPath();
        roofCtx.ellipse(sx + colW * 0.5, sy + rowH * 0.65, colW * 0.26, rowH * 0.16, 0, 0, Math.PI * 2);
        roofCtx.fill();
      }
    }
  }

  // 3. Aged Storybook Timber Planks (bridges, signs, beams, doors)
  const [plankCanvas, plankCtx] = makeCanvas(256);
  if (plankCtx) {
    plankCtx.fillStyle = '#7E4D2B';
    plankCtx.fillRect(0, 0, 256, 256);

    const plankCount = 6;
    const pH = 256 / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const py = p * pH;
      plankCtx.fillStyle = p % 2 === 0 ? '#8C5832' : '#764626';
      plankCtx.fillRect(0, py + 1.5, 256, pH - 3);

      // Wood grain streaks
      plankCtx.strokeStyle = 'rgba(58, 30, 14, 0.35)';
      plankCtx.lineWidth = 1.5;
      for (let g = 0; g < 4; g++) {
        plankCtx.beginPath();
        plankCtx.moveTo(0, py + 6 + g * 8);
        plankCtx.bezierCurveTo(85, py + 2 + g * 8, 170, py + 12 + g * 8, 256, py + 6 + g * 8);
        plankCtx.stroke();
      }

      // Plank bevel seam
      plankCtx.fillStyle = '#472814';
      plankCtx.fillRect(0, py, 256, 2.2);
    }
  }

  // 4. Warm Mossy Cobblestone Trail Surface
  const [cobbleCanvas, cobbleCtx] = makeCanvas(256);
  if (cobbleCtx) {
    cobbleCtx.fillStyle = '#8F7A5B';
    cobbleCtx.fillRect(0, 0, 256, 256);

    // Subtle earthy grain
    for (let i = 0; i < 110; i++) {
      const x = (i * 59) % 256;
      const y = (i * 97) % 256;
      cobbleCtx.fillStyle = i % 4 === 0 ? 'rgba(84, 128, 62, 0.25)' : 'rgba(65, 50, 34, 0.22)';
      cobbleCtx.beginPath();
      cobbleCtx.arc(x, y, 3 + (i % 6), 0, Math.PI * 2);
      cobbleCtx.fill();
    }

    // Irregular flagstones embedded in trail dirt
    const stoneColors = ['#CBB898', '#B8A484', '#D7C6A7', '#A99679'];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const cx = c * 42 + ((r % 2) * 18) + ((r * 7 + c * 11) % 9);
        const cy = r * 42 + ((r * 5 + c * 13) % 8);
        cobbleCtx.fillStyle = stoneColors[(r + c) % stoneColors.length];
        cobbleCtx.beginPath();
        cobbleCtx.ellipse(cx % 256, cy % 256, 15, 11, (r + c) * 0.35, 0, Math.PI * 2);
        cobbleCtx.fill();
        cobbleCtx.strokeStyle = 'rgba(72, 56, 38, 0.42)';
        cobbleCtx.lineWidth = 1.6;
        cobbleCtx.stroke();
      }
    }
  }

  // 5. Warm Textured Cottage Stucco Plaster
  const [plasterCanvas, plasterCtx] = makeCanvas(256);
  if (plasterCtx) {
    plasterCtx.fillStyle = '#F2E5C9';
    plasterCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 160; i++) {
      const x = (i * 41) % 256;
      const y = (i * 73) % 256;
      plasterCtx.fillStyle = i % 2 === 0 ? 'rgba(220, 198, 162, 0.25)' : 'rgba(255, 248, 232, 0.28)';
      plasterCtx.beginPath();
      plasterCtx.arc(x, y, 6 + (i % 10), 0, Math.PI * 2);
      plasterCtx.fill();
    }
  }

  // 6. Warm Golden-Orange / Russet-Brown Thatched Straw Cottage Roof
  const [thatchCanvas, thatchCtx] = makeCanvas(256);
  if (thatchCtx) {
    thatchCtx.fillStyle = '#B86228';
    thatchCtx.fillRect(0, 0, 256, 256);

    const tierCount = 10;
    const tierH = 256 / tierCount;
    const strawShades = ['#CE7332', '#B55B22', '#DE893E', '#9C4B1B', '#C46C2B'];

    for (let tier = 0; tier < tierCount; tier++) {
      const yTop = tier * tierH;
      thatchCtx.fillStyle = strawShades[tier % strawShades.length];
      thatchCtx.fillRect(0, yTop, 256, tierH - 2);

      // Vertical straw reeds & layered tufts
      for (let x = 0; x < 256; x += 4) {
        const reedShade = (Math.sin(x * 0.7 + tier * 1.9) * 0.5 + 0.5);
        thatchCtx.strokeStyle = reedShade > 0.5
          ? 'rgba(246, 189, 108, 0.42)'
          : 'rgba(110, 48, 16, 0.45)';
        thatchCtx.lineWidth = 1.6;
        thatchCtx.beginPath();
        thatchCtx.moveTo(x, yTop + 1);
        thatchCtx.lineTo(x + (reedShade - 0.5) * 3, yTop + tierH - 1);
        thatchCtx.stroke();
      }

      // Layered thatch shadow overhang seam
      thatchCtx.fillStyle = 'rgba(72, 31, 10, 0.55)';
      thatchCtx.fillRect(0, yTop + tierH - 3, 256, 3);
    }
  }

  // 7. Painted Botanical Rosette Leaf Cluster Cutout Card (emerald outer leaves + sunny chartreuse-lime crown bursts)
  const paintRosetteCard = (ctx: CanvasRenderingContext2D | null, darkUnderstory: boolean) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 256, 256);

    const drawPointedLeaf = (cx: number, cy: number, ang: number, len: number, wid: number, fill: string, vein: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.32, -wid, len * 0.78, -wid * 0.72, len, 0);
      ctx.bezierCurveTo(len * 0.78, wid * 0.72, len * 0.32, wid, 0, 0);
      ctx.fill();

      ctx.strokeStyle = vein;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(len * 0.14, 0);
      ctx.lineTo(len * 0.85, 0);
      ctx.stroke();
      ctx.restore();
    };

    // Rosette sub-centers arranged organically across the card
    const rosettes = [
      { cx: 128, cy: 128, r: 1.05 },
      { cx: 74, cy: 96, r: 0.78 },
      { cx: 182, cy: 98, r: 0.78 },
      { cx: 80, cy: 168, r: 0.75 },
      { cx: 178, cy: 166, r: 0.75 },
      { cx: 128, cy: 64, r: 0.74 },
      { cx: 128, cy: 190, r: 0.7 },
    ];

    const backCols = darkUnderstory
      ? ['#143B18', '#19491D', '#205824']
      : ['#245F25', '#2D722C', '#388533'];
    const midCols = darkUnderstory
      ? ['#225A25', '#2B6B2B', '#357D32']
      : ['#52A436', '#67BA3D', '#7ECA42'];
    const tipCols = darkUnderstory
      ? ['#3A8234', '#46913B', '#549E42']
      : ['#9CE03B', '#B8EC48', '#CCF458'];

    for (let ri = 0; ri < rosettes.length; ri++) {
      const ros = rosettes[ri];
      // Outer deep green base leaves
      for (let k = 0; k < 11; k++) {
        const a = (k / 11) * Math.PI * 2 + ri * 0.4;
        drawPointedLeaf(
          ros.cx,
          ros.cy,
          a,
          (42 + (k % 3) * 8) * ros.r,
          (11 + (k % 2) * 3) * ros.r,
          backCols[(k + ri) % backCols.length],
          'rgba(120, 190, 90, 0.25)'
        );
      }
      // Mid layer leaves
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2 + 0.2 + ri * 0.5;
        drawPointedLeaf(
          ros.cx,
          ros.cy,
          a,
          (31 + (k % 2) * 6) * ros.r,
          (9 + (k % 2) * 2) * ros.r,
          midCols[(k + ri) % midCols.length],
          'rgba(210, 245, 130, 0.35)'
        );
      }
      // Inner sunlit lime-yellow rosette crown burst
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + 0.45 + ri * 0.3;
        drawPointedLeaf(
          ros.cx,
          ros.cy,
          a,
          (20 + (k % 2) * 5) * ros.r,
          (6.5 + (k % 2) * 1.5) * ros.r,
          tipCols[(k + ri) % tipCols.length],
          'rgba(245, 255, 180, 0.48)'
        );
      }
    }
  };

  const [leafCanvas, leafCtx] = makeCanvas(256);
  paintRosetteCard(leafCtx, false);

  const [underLeafCanvas, underLeafCtx] = makeCanvas(256);
  paintRosetteCard(underLeafCtx, true);

  // 8. Painted Layered Fern & Shrub Branch Cutout Card
  const [shrubCanvas, shrubCtx] = makeCanvas(256);
  if (shrubCtx) {
    shrubCtx.clearRect(0, 0, 256, 256);
    const shrubGreens = ['#266932', '#35803D', '#4A9946', '#5BAD4E'];
    for (let s = 0; s < 13; s++) {
      const spread = (s - 6) * 0.16;
      const stemLen = 145 + (s % 3) * 28;
      shrubCtx.save();
      shrubCtx.translate(128, 242);
      shrubCtx.rotate(spread);
      shrubCtx.strokeStyle = '#385F2C';
      shrubCtx.lineWidth = 4;
      shrubCtx.beginPath();
      shrubCtx.moveTo(0, 0);
      shrubCtx.lineTo(0, -stemLen);
      shrubCtx.stroke();

      for (let k = 1; k <= 6; k++) {
        const yPos = -k * (stemLen / 6.5);
        const w = (7 - k) * 5.2;
        shrubCtx.fillStyle = shrubGreens[(s + k) % shrubGreens.length];
        shrubCtx.beginPath();
        shrubCtx.ellipse(-w * 0.7, yPos, w, w * 0.42, -0.45, 0, Math.PI * 2);
        shrubCtx.ellipse(w * 0.7, yPos, w, w * 0.42, 0.45, 0, Math.PI * 2);
        shrubCtx.fill();
      }
      shrubCtx.restore();
    }
  }

  // 9. Natural Countryside Grass-Blade Tuft Cutout
  const [grassCanvas, grassCtx] = makeCanvas(128);
  if (grassCtx) {
    grassCtx.clearRect(0, 0, 128, 128);
    const bladeColors = ['#3B873A', '#4EA247', '#2E6E30', '#6AB553'];
    for (let b = 0; b < 11; b++) {
      const bx = 28 + b * 7;
      const tilt = (b - 5) * 6.5;
      const bh = 68 + (b % 3) * 20;
      grassCtx.fillStyle = bladeColors[b % bladeColors.length];
      grassCtx.beginPath();
      grassCtx.moveTo(bx - 4, 126);
      grassCtx.quadraticCurveTo(bx + tilt * 0.35, 126 - bh * 0.55, bx + tilt, 126 - bh);
      grassCtx.quadraticCurveTo(bx + tilt * 0.45 + 3, 126 - bh * 0.5, bx + 4, 126);
      grassCtx.fill();
    }
  }

  // 10. Delicate Painted Botanical Wildflower Sprig Cutout (with leaves & stems)
  const [flowerCanvas, flowerCtx] = makeCanvas(128);
  if (flowerCtx) {
    flowerCtx.clearRect(0, 0, 128, 128);
    // Basal leaves fanning out at soil line
    flowerCtx.fillStyle = '#337939';
    for (const [ang, len] of [[-0.55, 28], [0.55, 28], [-0.22, 22], [0.22, 22]]) {
      flowerCtx.save();
      flowerCtx.translate(64, 122);
      flowerCtx.rotate(ang);
      flowerCtx.beginPath();
      flowerCtx.ellipse(0, -len * 0.5, 4.5, len * 0.55, 0, 0, Math.PI * 2);
      flowerCtx.fill();
      flowerCtx.restore();
    }
    flowerCtx.strokeStyle = '#37823C';
    flowerCtx.lineWidth = 3.2;
    for (const [tx, ty] of [
      [64, 30],
      [40, 50],
      [88, 46],
    ]) {
      flowerCtx.beginPath();
      flowerCtx.moveTo(64, 124);
      flowerCtx.quadraticCurveTo((64 + tx) * 0.5, 86, tx, ty);
      flowerCtx.stroke();

      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        flowerCtx.fillStyle = '#FFFDF9';
        flowerCtx.beginPath();
        flowerCtx.ellipse(
          tx + Math.cos(pa) * 9.5,
          ty + Math.sin(pa) * 9.5,
          6.8,
          4.2,
          pa,
          0,
          Math.PI * 2
        );
        flowerCtx.fill();
      }
      flowerCtx.fillStyle = '#F5BE3A';
      flowerCtx.beginPath();
      flowerCtx.arc(tx, ty, 4.6, 0, Math.PI * 2);
      flowerCtx.fill();
    }
  }

  // 11. Garden Daisy Variety (multi-petal ray blossoms & slender foliage)
  const [daisyCanvas, daisyCtx] = makeCanvas(128);
  if (daisyCtx) {
    daisyCtx.clearRect(0, 0, 128, 128);
    daisyCtx.fillStyle = '#2F7A38';
    for (const ang of [-0.6, 0.58, -0.25, 0.25]) {
      daisyCtx.save();
      daisyCtx.translate(64, 123);
      daisyCtx.rotate(ang);
      daisyCtx.beginPath();
      daisyCtx.ellipse(0, -16, 4.2, 16, 0, 0, Math.PI * 2);
      daisyCtx.fill();
      daisyCtx.restore();
    }
    daisyCtx.strokeStyle = '#3B8A42';
    daisyCtx.lineWidth = 3;
    for (const [dx, dy, r] of [[64, 34, 13], [41, 56, 10], [87, 52, 11]]) {
      daisyCtx.beginPath();
      daisyCtx.moveTo(64, 124);
      daisyCtx.quadraticCurveTo((64 + dx) * 0.5, 90, dx, dy);
      daisyCtx.stroke();

      for (let p = 0; p < 10; p++) {
        const pa = (p / 10) * Math.PI * 2;
        daisyCtx.fillStyle = '#FFFDF8';
        daisyCtx.beginPath();
        daisyCtx.ellipse(
          dx + Math.cos(pa) * r,
          dy + Math.sin(pa) * r,
          r * 0.58,
          2.9,
          pa,
          0,
          Math.PI * 2
        );
        daisyCtx.fill();
      }
      daisyCtx.fillStyle = '#F2B632';
      daisyCtx.beginPath();
      daisyCtx.arc(dx, dy, r * 0.42, 0, Math.PI * 2);
      daisyCtx.fill();
    }
  }

  // 12. Tulip Garden Variety (layered cup blossoms & broad clasping green leaves)
  const [tulipCanvas, tulipCtx] = makeCanvas(128);
  if (tulipCtx) {
    tulipCtx.clearRect(0, 0, 128, 128);
    tulipCtx.fillStyle = '#327F3B';
    for (const ang of [-0.36, 0.36]) {
      tulipCtx.save();
      tulipCtx.translate(64, 124);
      tulipCtx.rotate(ang);
      tulipCtx.beginPath();
      tulipCtx.ellipse(0, -34, 8, 34, 0, 0, Math.PI * 2);
      tulipCtx.fill();
      tulipCtx.restore();
    }
    tulipCtx.strokeStyle = '#398A42';
    tulipCtx.lineWidth = 3.8;
    for (const [tx, ty] of [[64, 28], [44, 44], [84, 46]]) {
      tulipCtx.beginPath();
      tulipCtx.moveTo(64, 124);
      tulipCtx.quadraticCurveTo((64 + tx) * 0.52, 82, tx, ty + 8);
      tulipCtx.stroke();

      // Cup-shaped tulip petals (tinted cleanly by instanceColor / color prop)
      tulipCtx.fillStyle = '#FFF9F4';
      tulipCtx.beginPath();
      tulipCtx.moveTo(tx - 11, ty + 6);
      tulipCtx.quadraticCurveTo(tx - 14, ty - 14, tx - 4, ty - 16);
      tulipCtx.lineTo(tx, ty - 8);
      tulipCtx.lineTo(tx + 4, ty - 16);
      tulipCtx.quadraticCurveTo(tx + 14, ty - 14, tx + 11, ty + 6);
      tulipCtx.quadraticCurveTo(tx, ty + 14, tx - 11, ty + 6);
      tulipCtx.fill();

      tulipCtx.fillStyle = 'rgba(255, 220, 210, 0.5)';
      tulipCtx.beginPath();
      tulipCtx.ellipse(tx, ty - 2, 5, 10, 0, 0, Math.PI * 2);
      tulipCtx.fill();
    }
  }

  // 13. Woodland Lavender Spikes (silvery-green tufts + tiered purple flower florets)
  const [lavCanvas, lavCtx] = makeCanvas(128);
  if (lavCtx) {
    lavCtx.clearRect(0, 0, 128, 128);
    lavCtx.fillStyle = '#4E7D54';
    for (let l = -3; l <= 3; l++) {
      lavCtx.save();
      lavCtx.translate(64, 124);
      lavCtx.rotate(l * 0.14);
      lavCtx.beginPath();
      lavCtx.ellipse(0, -18, 2.8, 18, 0, 0, Math.PI * 2);
      lavCtx.fill();
      lavCtx.restore();
    }
    lavCtx.strokeStyle = '#538659';
    lavCtx.lineWidth = 2.6;
    for (const [lx, topY] of [[64, 20], [46, 34], [82, 32]]) {
      lavCtx.beginPath();
      lavCtx.moveTo(64, 124);
      lavCtx.quadraticCurveTo((64 + lx) * 0.5, 80, lx, topY + 12);
      lavCtx.stroke();

      for (let row = 0; row < 6; row++) {
        const fy = topY + row * 6.5;
        lavCtx.fillStyle = row % 2 === 0 ? '#A784E8' : '#8A64D4';
        lavCtx.beginPath();
        lavCtx.ellipse(lx - 4, fy, 3.8, 2.8, -0.35, 0, Math.PI * 2);
        lavCtx.ellipse(lx + 4, fy, 3.8, 2.8, 0.35, 0, Math.PI * 2);
        lavCtx.fill();
      }
      lavCtx.fillStyle = '#BC9FF2';
      lavCtx.beginPath();
      lavCtx.ellipse(lx, topY - 2, 3.2, 4.2, 0, 0, Math.PI * 2);
      lavCtx.fill();
    }
  }

  // 13. Natural Textured Alpine Meadow Ground (grass blade wisps, clover & soil grain for realistic turf)
  const [meadowCanvas, meadowCtx] = makeCanvas(256);
  if (meadowCtx) {
    meadowCtx.fillStyle = '#D8EED2';
    meadowCtx.fillRect(0, 0, 256, 256);

    const patches = ['rgba(176, 224, 162, 0.45)', 'rgba(210, 236, 175, 0.4)', 'rgba(138, 194, 130, 0.35)'];
    for (let i = 0; i < 140; i++) {
      const px = (i * 73 + (i % 7) * 19) % 256;
      const py = (i * 137 + (i % 5) * 23) % 256;
      meadowCtx.fillStyle = patches[i % patches.length];
      meadowCtx.beginPath();
      meadowCtx.ellipse(px, py, 8 + (i % 10), 5 + (i % 7), (i * 0.6) % Math.PI, 0, Math.PI * 2);
      meadowCtx.fill();
    }

    // Fine grass wisps
    for (let i = 0; i < 380; i++) {
      const gx = (i * 59) % 256;
      const gy = (i * 97) % 256;
      meadowCtx.strokeStyle = i % 2 === 0 ? 'rgba(104, 168, 92, 0.42)' : 'rgba(232, 246, 196, 0.42)';
      meadowCtx.lineWidth = 1.3;
      meadowCtx.beginPath();
      meadowCtx.moveTo(gx, gy);
      meadowCtx.lineTo(gx + ((i % 5) - 2) * 2, gy - 6 - (i % 5));
      meadowCtx.stroke();
    }
  }

  // 14. Jagged Dolomites Alpine Limestone Rock Texture (vertical striations, crags & scree chutes)
  const [mtnCanvas, mtnCtx] = makeCanvas(256);
  if (mtnCtx) {
    mtnCtx.fillStyle = '#D0D8E0';
    mtnCtx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 4) {
      const cliffBand = Math.sin(x * 0.16) * 18 + Math.cos(x * 0.43) * 10;
      const shade = Math.round(188 + cliffBand);
      mtnCtx.fillStyle = `rgb(${shade - 6}, ${shade}, ${shade + 7})`;
      mtnCtx.fillRect(x, 0, 4, 256);
    }

    // Diagonal rock fractures & pale limestone ledges
    for (let i = 0; i < 95; i++) {
      const rx = (i * 41) % 256;
      const ry = (i * 67) % 256;
      mtnCtx.strokeStyle = i % 3 === 0 ? 'rgba(242, 248, 252, 0.42)' : 'rgba(64, 76, 92, 0.36)';
      mtnCtx.lineWidth = 1.5 + (i % 3);
      mtnCtx.beginPath();
      mtnCtx.moveTo(rx, ry);
      mtnCtx.lineTo(rx + ((i % 2 === 0 ? 1 : -1) * 14), ry + 26 + (i % 18));
      mtnCtx.stroke();
    }
  }

  cachedWoodlandTextures = {
    barkMap: finalizeTexture(barkCanvas, 1, 2),
    mossRoofMap: finalizeTexture(roofCanvas, 2, 2),
    thatchRoofMap: finalizeTexture(thatchCanvas, 2, 2),
    woodPlankMap: finalizeTexture(plankCanvas, 1, 1),
    cobblePathMap: finalizeTexture(cobbleCanvas, 2, 32),
    meadowGroundMap: finalizeTexture(meadowCanvas, 22, 22),
    mountainRockMap: finalizeTexture(mtnCanvas, 10, 2),
    plasterWallMap: finalizeTexture(plasterCanvas, 1, 1),
    oakLeafCardMap: finalizeSpriteTexture(leafCanvas),
    oakUnderLeafCardMap: finalizeSpriteTexture(underLeafCanvas),
    shrubCardMap: finalizeSpriteTexture(shrubCanvas),
    grassBladeMap: finalizeSpriteTexture(grassCanvas),
    wildflowerMap: finalizeSpriteTexture(flowerCanvas),
    daisyFlowerMap: finalizeSpriteTexture(daisyCanvas),
    tulipFlowerMap: finalizeSpriteTexture(tulipCanvas),
    lavenderFlowerMap: finalizeSpriteTexture(lavCanvas),
  };

  return cachedWoodlandTextures;
}
