import * as THREE from 'three';

export type ShowroomBodyClass = 'sedan' | 'suv' | 'coupe' | 'limousine';
export type ShowroomPaintId = 'champagne' | 'ivory' | 'obsidian' | 'emerald';

export interface ShowroomPaintOption {
  id: ShowroomPaintId;
  label: string;
  swatch: string;
  colorHex: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
}

export const SHOWROOM_PAINT_OPTIONS: ShowroomPaintOption[] = [
  {
    id: 'champagne',
    label: 'Champagne Gold',
    swatch: '#D8B458',
    colorHex: 0xd8b458,
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 1.0,
  },
  {
    id: 'ivory',
    label: 'Pearl Ivory',
    swatch: '#F7F1E1',
    colorHex: 0xf4ecda,
    metalness: 0.22,
    roughness: 0.22,
    clearcoat: 1.0,
  },
  {
    id: 'obsidian',
    label: 'Obsidian Bronze',
    swatch: '#1F1A12',
    colorHex: 0x1e1912,
    metalness: 0.82,
    roughness: 0.2,
    clearcoat: 1.0,
  },
  {
    id: 'emerald',
    label: 'Royal Emerald',
    swatch: '#114A38',
    colorHex: 0x0f4c3a,
    metalness: 0.65,
    roughness: 0.25,
    clearcoat: 1.0,
  },
];

export interface ShowroomBodyOption {
  id: ShowroomBodyClass;
  label: string;
  showcaseTitle: string;
  showcaseVehicleId: string;
}

export const SHOWROOM_BODY_OPTIONS: ShowroomBodyOption[] = [
  {
    id: 'sedan',
    label: 'Luxury Sedan',
    showcaseTitle: 'Mercedes-Maybach / BMW i7',
    showcaseVehicleId: 'um_mercedes_maybach',
  },
  {
    id: 'suv',
    label: '4x4 SUV',
    showcaseTitle: 'Land Cruiser V8 / Prado',
    showcaseVehicleId: 'um_land_cruiser_v8',
  },
  {
    id: 'coupe',
    label: 'Sports Coupe',
    showcaseTitle: 'BMW i8 / Audi A5',
    showcaseVehicleId: 'um_bmw_i8',
  },
  {
    id: 'limousine',
    label: 'VIP Limousine',
    showcaseTitle: 'Stretch Wedding Limo',
    showcaseVehicleId: 'um_vip_limousine',
  },
];

interface BodyProfileDimensions {
  halfLength: number;
  halfWidth: number;
  beltHeight: number;
  roofHeight: number;
  wheelRadius: number;
  wheelWidth: number;
  frontAxleX: number;
  rearAxleX: number;
  groundClearance: number;
  cabinFrontX: number;
  cabinRearX: number;
  windshieldTopX: number;
  rearGlassTopX: number;
}

const BODY_DIMENSIONS: Record<ShowroomBodyClass, BodyProfileDimensions> = {
  sedan: {
    halfLength: 2.38,
    halfWidth: 0.94,
    beltHeight: 0.66,
    roofHeight: 1.24,
    wheelRadius: 0.36,
    wheelWidth: 0.24,
    frontAxleX: 1.48,
    rearAxleX: -1.46,
    groundClearance: 0.19,
    cabinFrontX: 0.72,
    cabinRearX: -1.78,
    windshieldTopX: 0.14,
    rearGlassTopX: -1.16,
  },
  suv: {
    halfLength: 2.35,
    halfWidth: 1.0,
    beltHeight: 0.8,
    roofHeight: 1.56,
    wheelRadius: 0.42,
    wheelWidth: 0.28,
    frontAxleX: 1.42,
    rearAxleX: -1.42,
    groundClearance: 0.28,
    cabinFrontX: 0.76,
    cabinRearX: -2.1,
    windshieldTopX: 0.24,
    rearGlassTopX: -1.85,
  },
  coupe: {
    halfLength: 2.32,
    halfWidth: 0.98,
    beltHeight: 0.56,
    roofHeight: 1.08,
    wheelRadius: 0.36,
    wheelWidth: 0.26,
    frontAxleX: 1.42,
    rearAxleX: -1.42,
    groundClearance: 0.15,
    cabinFrontX: 0.52,
    cabinRearX: -1.75,
    windshieldTopX: -0.1,
    rearGlassTopX: -1.18,
  },
  limousine: {
    halfLength: 3.15,
    halfWidth: 0.94,
    beltHeight: 0.68,
    roofHeight: 1.26,
    wheelRadius: 0.36,
    wheelWidth: 0.24,
    frontAxleX: 2.2,
    rearAxleX: -2.18,
    groundClearance: 0.18,
    cabinFrontX: 1.38,
    cabinRearX: -2.55,
    windshieldTopX: 0.78,
    rearGlassTopX: -1.96,
  },
};

export function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.48
    );
    gradient.addColorStop(0, 'rgba(38, 26, 8, 0.55)');
    gradient.addColorStop(0.55, 'rgba(56, 38, 12, 0.25)');
    gradient.addColorStop(1, 'rgba(56, 38, 12, 0.0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExtrudedProfileGeometry(
  shape: THREE.Shape,
  width: number,
  bevelSize = 0.08
): THREE.ExtrudeGeometry {
  const depth = width - bevelSize * 2;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.2, depth),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 16,
  });
  geo.translate(0, 0, -Math.max(0.2, depth) / 2);
  geo.computeVertexNormals();
  return geo;
}

export interface ShowroomCarRig {
  group: THREE.Group;
  paintMaterial: THREE.MeshPhysicalMaterial;
  wheels: THREE.Group[];
  dispose: () => void;
}

export function buildLuxuryCarRig(
  bodyClass: ShowroomBodyClass,
  paintOption: ShowroomPaintOption,
  shadowTexture: THREE.Texture
): ShowroomCarRig {
  const dim = BODY_DIMENSIONS[bodyClass];
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const paintMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: paintOption.colorHex,
      metalness: paintOption.metalness,
      roughness: paintOption.roughness,
      clearcoat: paintOption.clearcoat,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
    })
  );

  const goldTrimMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.18,
      envMapIntensity: 1.4,
    })
  );

  const darkTrimMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b1711,
      metalness: 0.35,
      roughness: 0.55,
    })
  );

  const glassMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d1a14,
      metalness: 0.1,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 1.6,
    })
  );

  const headlightMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe89e,
      emissiveIntensity: 1.75,
      roughness: 0.1,
    })
  );

  const taillightMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3b47,
      emissive: 0xd91b2b,
      emissiveIntensity: 1.45,
      roughness: 0.18,
    })
  );

  const tireMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x171512,
      roughness: 0.82,
      metalness: 0.08,
    })
  );

  // 1. Lower sculpted chassis body (+X = front, +Y = up)
  const lowerShape = new THREE.Shape();
  const hl = dim.halfLength;
  const gc = dim.groundClearance;
  const bh = dim.beltHeight;

  lowerShape.moveTo(-hl + 0.12, gc);
  lowerShape.lineTo(hl - 0.16, gc);
  lowerShape.quadraticCurveTo(hl + 0.05, gc + 0.05, hl, gc + 0.24);
  lowerShape.lineTo(hl - 0.08, bh - 0.08);
  lowerShape.quadraticCurveTo(hl - 0.38, bh + 0.04, dim.cabinFrontX, bh);
  lowerShape.lineTo(dim.cabinRearX, bh + 0.02);
  lowerShape.lineTo(-hl + 0.06, bh - 0.04);
  lowerShape.quadraticCurveTo(-hl - 0.03, gc + 0.22, -hl + 0.12, gc);

  const lowerGeo = trackGeo(createExtrudedProfileGeometry(lowerShape, dim.halfWidth * 2, 0.09));
  const lowerMesh = new THREE.Mesh(lowerGeo, paintMaterial);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  group.add(lowerMesh);

  // 2. Dark underbody diffuser & rocker skirt
  const underGeo = trackGeo(
    new THREE.BoxGeometry(dim.halfLength * 1.88, 0.08, dim.halfWidth * 1.84)
  );
  const underMesh = new THREE.Mesh(underGeo, darkTrimMaterial);
  underMesh.position.set(0, gc + 0.03, 0);
  group.add(underMesh);

  // 3. Sculpted Greenhouse Cabin (Outer Paint Pillars + Tinted Glass Core)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(dim.cabinRearX + 0.08, bh - 0.02);
  roofShape.lineTo(dim.cabinFrontX - 0.06, bh - 0.02);
  roofShape.quadraticCurveTo(dim.windshieldTopX + 0.26, dim.roofHeight - 0.06, dim.windshieldTopX, dim.roofHeight);
  roofShape.lineTo(dim.rearGlassTopX, dim.roofHeight);
  roofShape.quadraticCurveTo(
    dim.cabinRearX + 0.24,
    dim.roofHeight - 0.06,
    dim.cabinRearX + 0.08,
    bh - 0.02
  );

  const cabinGeo = trackGeo(createExtrudedProfileGeometry(roofShape, dim.halfWidth * 1.62, 0.06));
  const cabinMesh = new THREE.Mesh(cabinGeo, glassMaterial);
  cabinMesh.castShadow = true;
  group.add(cabinMesh);

  // Roof Crown Sheet (Painted Metallic Roof Panel)
  const roofLen = Math.max(0.8, dim.windshieldTopX - dim.rearGlassTopX - 0.08);
  const roofCenterX = (dim.windshieldTopX + dim.rearGlassTopX) / 2;
  const roofCapGeo = trackGeo(new THREE.BoxGeometry(roofLen, 0.05, dim.halfWidth * 1.46));
  const roofCapMesh = new THREE.Mesh(roofCapGeo, paintMaterial);
  roofCapMesh.position.set(roofCenterX, dim.roofHeight + 0.015, 0);
  roofCapMesh.castShadow = true;
  group.add(roofCapMesh);

  // 4. Brushed Gold Side Trim Beltlines & Front Grille
  const sideSillGeo = trackGeo(new THREE.BoxGeometry(dim.halfLength * 1.45, 0.032, 0.03));
  for (const side of [-1, 1]) {
    const sill = new THREE.Mesh(sideSillGeo, goldTrimMaterial);
    sill.position.set(0, gc + 0.11, side * (dim.halfWidth + 0.005));
    group.add(sill);

    const mirrorArmGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.17));
    const mirror = new THREE.Mesh(mirrorArmGeo, paintMaterial);
    mirror.position.set(dim.cabinFrontX - 0.14, bh + 0.08, side * (dim.halfWidth + 0.02));
    group.add(mirror);
  }

  // Signature Golden Front Grille
  const grilleWidth = dim.halfWidth * 0.88;
  const grilleHeight = bodyClass === 'suv' ? 0.34 : 0.25;
  const grilleGeo = trackGeo(new THREE.BoxGeometry(0.06, grilleHeight, grilleWidth));
  const grilleMesh = new THREE.Mesh(grilleGeo, darkTrimMaterial);
  grilleMesh.position.set(hl + 0.01, gc + 0.26, 0);
  group.add(grilleMesh);

  const grilleFrameGeo = trackGeo(new THREE.BoxGeometry(0.075, grilleHeight + 0.04, grilleWidth + 0.05));
  const grilleFrameMesh = new THREE.Mesh(grilleFrameGeo, goldTrimMaterial);
  grilleFrameMesh.position.set(hl - 0.004, gc + 0.26, 0);
  group.add(grilleFrameMesh);

  // Vertical golden slats on front grille
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.07, grilleHeight - 0.03, 0.018));
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(slatGeo, goldTrimMaterial);
    slat.position.set(hl + 0.012, gc + 0.26, i * (grilleWidth / 8.5));
    group.add(slat);
  }

  // 5. LED Headlights & Rear Taillight Bar
  const headlightGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.075, 0.28));
  for (const side of [-1, 1]) {
    const hlMesh = new THREE.Mesh(headlightGeo, headlightMaterial);
    hlMesh.position.set(hl - 0.06, bh - 0.16, side * (dim.halfWidth - 0.23));
    group.add(hlMesh);
  }

  const tailBarGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.065, dim.halfWidth * 1.66));
  const tailBarMesh = new THREE.Mesh(tailBarGeo, taillightMaterial);
  tailBarMesh.position.set(-hl + 0.03, bh - 0.13, 0);
  group.add(tailBarMesh);

  // 6. 4 Multi-Part Alloy Wheels
  const wheels: THREE.Group[] = [];
  const tireGeo = trackGeo(
    new THREE.CylinderGeometry(dim.wheelRadius, dim.wheelRadius, dim.wheelWidth, 32)
  );
  tireGeo.rotateX(Math.PI / 2);

  const rimGeo = trackGeo(
    new THREE.CylinderGeometry(dim.wheelRadius * 0.68, dim.wheelRadius * 0.68, dim.wheelWidth + 0.015, 24)
  );
  rimGeo.rotateX(Math.PI / 2);

  const hubGeo = trackGeo(
    new THREE.CylinderGeometry(dim.wheelRadius * 0.22, dim.wheelRadius * 0.22, dim.wheelWidth + 0.035, 16)
  );
  hubGeo.rotateX(Math.PI / 2);

  const spokeGeo = trackGeo(new THREE.BoxGeometry(dim.wheelRadius * 1.24, 0.04, dim.wheelWidth + 0.025));

  const axlePositions = [
    { x: dim.frontAxleX, z: dim.halfWidth - 0.06 },
    { x: dim.frontAxleX, z: -(dim.halfWidth - 0.06) },
    { x: dim.rearAxleX, z: dim.halfWidth - 0.06 },
    { x: dim.rearAxleX, z: -(dim.halfWidth - 0.06) },
  ];

  for (const pos of axlePositions) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(pos.x, dim.wheelRadius, pos.z);

    const tire = new THREE.Mesh(tireGeo, tireMaterial);
    tire.castShadow = true;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(rimGeo, darkTrimMaterial);
    wheelGroup.add(rim);

    const hub = new THREE.Mesh(hubGeo, goldTrimMaterial);
    wheelGroup.add(hub);

    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeo, goldTrimMaterial);
      spoke.rotation.z = (s * Math.PI) / 5;
      wheelGroup.add(spoke);
    }

    group.add(wheelGroup);
    wheels.push(wheelGroup);
  }

  // 7. Grounding soft contact shadow underneath chassis
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const shadowGeo = trackGeo(
    new THREE.PlaneGeometry(dim.halfLength * 2.4, dim.halfWidth * 2.8)
  );
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.set(0, 0.015, 0);
  group.add(shadowPlane);

  return {
    group,
    paintMaterial,
    wheels,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
