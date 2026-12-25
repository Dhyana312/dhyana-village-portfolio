import * as THREE from 'three';

let cachedWoodlandTextures: WoodlandTextureSet | null = null;

export interface WoodlandTextureSet {
  barkMap: THREE.CanvasTexture;
  mossRoofMap: THREE.CanvasTexture;
  thatchRoofMap: THREE.CanvasTexture;
  woodPlankMap: THREE.CanvasTexture;
  cobblePathMap: THREE.CanvasTexture;
  plasterWallMap: THREE.CanvasTexture;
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

  // 1. Furrowed Ancient Woodland Oak Bark
  const [barkCanvas, barkCtx] = makeCanvas(256);
  if (barkCtx) {
    barkCtx.fillStyle = '#523420';
    barkCtx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 6) {
      const shade = (Math.sin(x * 0.45) * 0.5 + 0.5) * 24;
      barkCtx.fillStyle = `rgb(${68 + shade}, ${42 + shade * 0.65}, ${26 + shade * 0.4})`;
      barkCtx.fillRect(x, 0, 4, 256);

      barkCtx.fillStyle = '#2B180D';
      barkCtx.fillRect(x + 4, (x * 13) % 40, 2, 210);
    }

    // Subtle organic bark ridges & mossy patches
    for (let i = 0; i < 65; i++) {
      const px = (i * 47) % 256;
      const py = (i * 83) % 256;
      barkCtx.fillStyle = i % 5 === 0 ? 'rgba(63, 108, 52, 0.36)' : 'rgba(34, 19, 10, 0.45)';
      barkCtx.beginPath();
      barkCtx.ellipse(px, py, 4 + (i % 5), 14 + (i % 16), 0.08, 0, Math.PI * 2);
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

  cachedWoodlandTextures = {
    barkMap: finalizeTexture(barkCanvas, 1, 2),
    mossRoofMap: finalizeTexture(roofCanvas, 2, 2),
    thatchRoofMap: finalizeTexture(thatchCanvas, 2, 2),
    woodPlankMap: finalizeTexture(plankCanvas, 1, 1),
    cobblePathMap: finalizeTexture(cobbleCanvas, 2, 32),
    plasterWallMap: finalizeTexture(plasterCanvas, 1, 1),
  };

  return cachedWoodlandTextures;
}
