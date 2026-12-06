import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Eye, EyeOff, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import {
  buildLuxuryCarRig,
  createSoftContactShadowTexture,
  SHOWROOM_BODY_OPTIONS,
  SHOWROOM_PAINT_OPTIONS,
  type ShowroomBodyClass,
  type ShowroomCarRig,
  type ShowroomPaintId,
} from '../three/luxuryShowroomBuilder';

type CameraPreset = 'three-quarter' | 'profile' | 'front';

const CAMERA_PRESET_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  'three-quarter': [5.2, 2.25, 4.9],
  profile: [0.0, 1.8, 6.6],
  front: [6.4, 1.75, 0.25],
};

interface Home3DShowroomStageProps {
  onReserveClass?: (vehicleId: string) => void;
}

export function Home3DShowroomStage({ onReserveClass }: Home3DShowroomStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [bodyClass, setBodyClass] = useState<ShowroomBodyClass>('sedan');
  const [paintId, setPaintId] = useState<ShowroomPaintId>('champagne');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('three-quarter');
  const [autoRotate, setAutoRotate] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [zenMode, setZenMode] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const stateRef = useRef({
    bodyClass,
    paintId,
    autoRotate,
    desiredCameraPos: new THREE.Vector3(...CAMERA_PRESET_POSITIONS['three-quarter']),
    cameraTweenActive: false,
  });

  useEffect(() => {
    stateRef.current.bodyClass = bodyClass;
    stateRef.current.paintId = paintId;
    stateRef.current.autoRotate = autoRotate;
  }, [bodyClass, paintId, autoRotate]);

  const rebuildCarRef = useRef<((nextBody: ShowroomBodyClass, nextPaint: ShowroomPaintId) => void) | null>(
    null
  );

  useEffect(() => {
    rebuildCarRef.current?.(bodyClass, paintId);
  }, [bodyClass, paintId]);

  const selectCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    const coords = CAMERA_PRESET_POSITIONS[preset];
    stateRef.current.desiredCameraPos.set(coords[0], coords[1], coords[2]);
    stateRef.current.cameraTweenActive = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererString = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererString);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialW = container.clientWidth || 960;
    const initialH = container.clientHeight || 520;
    renderer.setSize(initialW, initialH);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf6ecd2);
    scene.fog = new THREE.FogExp2(0xf6ecd2, 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, initialW / initialH, 0.1, 60);
    camera.position.set(...CAMERA_PRESET_POSITIONS['three-quarter']);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.72, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.2;
    controls.maxDistance = 10.5;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.update();

    const stopAutoTweenOnUserDrag = () => {
      stateRef.current.cameraTweenActive = false;
    };
    controls.addEventListener('start', stopAutoTweenOnUserDrag);

    // Warm Champagne Three-Point Showroom Lighting
    const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xd8b86a, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3d6, 2.2);
    keyLight.position.set(6, 9, 5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0004;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd9e8ff, 0.85);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    // Showroom Floor & Rotating Golden Turntable Pedestal
    const turntableGroup = new THREE.Group();
    scene.add(turntableGroup);

    const floorGeo = new THREE.CircleGeometry(24, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf3e5c0,
      roughness: 0.45,
      metalness: 0.08,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.14;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const plinthGeo = new THREE.CylinderGeometry(3.75, 3.92, 0.14, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xfbf6e8,
      roughness: 0.25,
      metalness: 0.15,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -0.07;
    plinthMesh.receiveShadow = true;
    turntableGroup.add(plinthMesh);

    const outerGoldRingGeo = new THREE.TorusGeometry(3.82, 0.032, 16, 96);
    outerGoldRingGeo.rotateX(Math.PI / 2);
    const goldRingMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.94,
      roughness: 0.16,
      emissive: 0x8f6b12,
      emissiveIntensity: 0.25,
    });
    const outerGoldRing = new THREE.Mesh(outerGoldRingGeo, goldRingMat);
    outerGoldRing.position.y = 0.004;
    turntableGroup.add(outerGoldRing);

    const innerGoldRingGeo = new THREE.TorusGeometry(3.25, 0.015, 12, 96);
    innerGoldRingGeo.rotateX(Math.PI / 2);
    const innerGoldRing = new THREE.Mesh(innerGoldRingGeo, goldRingMat);
    innerGoldRing.position.y = 0.005;
    turntableGroup.add(innerGoldRing);

    // Floating Champagne Gold Light Dust Motes
    const particleCount = isSoftwareGl ? 36 : 80;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const radius = 2.6 + Math.random() * 4.5;
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 0.35 + Math.random() * 3.0;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xc9961a,
      size: 0.065,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const contactShadowTexture = createSoftContactShadowTexture();
    let currentCarRig: ShowroomCarRig | null = null;

    const mountVehicleRig = (nextBody: ShowroomBodyClass, nextPaintId: ShowroomPaintId) => {
      if (currentCarRig) {
        turntableGroup.remove(currentCarRig.group);
        currentCarRig.dispose();
        currentCarRig = null;
      }
      const paint =
        SHOWROOM_PAINT_OPTIONS.find((p) => p.id === nextPaintId) || SHOWROOM_PAINT_OPTIONS[0];
      currentCarRig = buildLuxuryCarRig(nextBody, paint, contactShadowTexture);
      currentCarRig.group.position.y = 0.006;
      turntableGroup.add(currentCarRig.group);
    };

    rebuildCarRef.current = mountVehicleRig;
    mountVehicleRig(stateRef.current.bodyClass, stateRef.current.paintId);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;

    // Pacing helper for software WebGL contexts (SwiftShader/llvmpipe)
    const afterDraw = (done: () => void) => {
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl2.fenceSync?.(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        timeoutId = window.setTimeout(done, 80);
        return;
      }
      gl2.flush();
      const poll = () => {
        if (disposed) {
          gl2.deleteSync(sync);
          return;
        }
        const status = gl2.clientWaitSync(sync, 0, 0);
        if (status === gl2.TIMEOUT_EXPIRED) {
          timeoutId = window.setTimeout(poll, 16);
        } else {
          gl2.deleteSync(sync);
          timeoutId = window.setTimeout(done, 80);
        }
      };
      poll();
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      if (stateRef.current.autoRotate) {
        turntableGroup.rotation.y += delta * 0.34;
        if (currentCarRig) {
          for (const w of currentCarRig.wheels) {
            w.rotation.z -= delta * 0.45;
          }
        }
      }

      particles.rotation.y = elapsed * 0.06;

      if (stateRef.current.cameraTweenActive) {
        const dest = stateRef.current.desiredCameraPos;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, dest.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, dest.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, dest.z, 5.5, delta);
        if (camera.position.distanceToSquared(dest) < 0.0025) {
          camera.position.copy(dest);
          stateRef.current.cameraTweenActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        });
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      rebuildCarRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', stopAutoTweenOnUserDrag);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      if (currentCarRig) currentCarRig.dispose();
      contactShadowTexture.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      outerGoldRingGeo.dispose();
      innerGoldRingGeo.dispose();
      goldRingMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeBodyMeta =
    SHOWROOM_BODY_OPTIONS.find((b) => b.id === bodyClass) || SHOWROOM_BODY_OPTIONS[0];

  if (webglUnavailable) {
    return (
      <div className="relative h-[460px] sm:h-[520px] rounded-3xl border border-[#C99A2E]/40 bg-gradient-to-br from-[#FFFDF7] via-[#F7ECCE] to-[#EBD69C] flex flex-col items-center justify-center p-8 text-center shadow-xl">
        <Sparkles className="w-8 h-8 text-[#9E720B] mb-3" />
        <h3 className="font-display text-2xl font-bold text-[#1C1508]">
          360° Luxury Showcase Pavilion
        </h3>
        <p className="text-sm text-[#4E3D1E] mt-2 max-w-md">
          Interactive 3D acceleration is paused on this device. Explore our live fleet collection and
          automated showcase slides below.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[460px] sm:h-[540px] w-full rounded-3xl overflow-hidden border border-[#C99A2E]/50 bg-[#F6ECD2] shadow-[0_24px_60px_-20px_rgba(140,98,8,0.28)]">
      {/* Isolated WebGL mount */}
      <div
        ref={mountRef}
        aria-label="Interactive 3D Usama Motors Luxury Showroom"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Minimal Top-Left Showroom Caption (opaque cream card, zero backdrop-blur) */}
      {!zenMode && (
        <div className="pointer-events-none absolute top-4 left-4 sm:top-5 sm:left-5 z-10">
          <div className="bg-[#FFFCF3]/95 border border-[#C99A2E]/55 rounded-xl px-4 py-2.5 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#855D06]">
              3D Virtual Showroom · Drag to Orbit
            </p>
            <p className="font-display text-base sm:text-lg font-bold text-[#1C1508] mt-0.5">
              {activeBodyMeta.showcaseTitle}
            </p>
          </div>
        </div>
      )}

      {/* Top-Right Compact Action Cluster */}
      <div className="absolute top-4 right-4 sm:top-5 sm:right-5 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAutoRotate((prev) => !prev)}
          title={autoRotate ? 'Pause turntable spin' : 'Resume turntable spin'}
          className="h-9 px-3 rounded-lg bg-[#FFFCF3]/95 border border-[#C99A2E]/55 text-[#1C1508] hover:border-[#855D06] text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5 text-[#855D06]" /> : <Play className="w-3.5 h-3.5 text-[#855D06]" />}
          <span className="hidden sm:inline">{autoRotate ? 'Spinning' : 'Paused'}</span>
        </button>

        <button
          type="button"
          onClick={() => selectCameraPreset('three-quarter')}
          title="Reset 3D camera"
          className="w-9 h-9 rounded-lg bg-[#FFFCF3]/95 border border-[#C99A2E]/55 text-[#1C1508] hover:border-[#855D06] inline-flex items-center justify-center shadow-sm cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#855D06]" />
        </button>

        <button
          type="button"
          onClick={() => setZenMode((prev) => !prev)}
          title={zenMode ? 'Show 3D controls' : 'Hide 3D controls'}
          className="w-9 h-9 rounded-lg bg-[#FFFCF3]/95 border border-[#C99A2E]/55 text-[#1C1508] hover:border-[#855D06] inline-flex items-center justify-center shadow-sm cursor-pointer"
        >
          {zenMode ? <Eye className="w-3.5 h-3.5 text-[#855D06]" /> : <EyeOff className="w-3.5 h-3.5 text-[#855D06]" />}
        </button>
      </div>

      {/* Unified Bottom Control Dock — Zero Backdrop Blur, Keeps Center Viewport Clear */}
      {!zenMode && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-4 z-10 flex justify-center">
          <div className="pointer-events-auto max-w-full bg-[#FFFCF3]/95 border border-[#C99A2E]/60 rounded-2xl px-3.5 py-2.5 shadow-lg flex flex-wrap items-center justify-center gap-3">
            {/* Vehicle Silhouette Switcher */}
            <div className="flex flex-wrap items-center gap-1">
              {SHOWROOM_BODY_OPTIONS.map((opt) => {
                const active = bodyClass === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBodyClass(opt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#241A08] text-[#F5DC84]'
                        : 'bg-[#F5E9CA] text-[#3B2E16] hover:bg-[#EBDAAB]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <span aria-hidden="true" className="hidden md:block h-5 w-px bg-[#C99A2E]/40" />

            {/* Metallic Paint Finish Swatches */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Showroom paint finish">
              {SHOWROOM_PAINT_OPTIONS.map((swatch) => {
                const selected = paintId === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => setPaintId(swatch.id)}
                    title={swatch.label}
                    aria-label={swatch.label}
                    className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                      selected ? 'border-[#241A08] scale-110 ring-2 ring-[#D4AF37]' : 'border-[#B8860B]/50'
                    }`}
                    style={{ backgroundColor: swatch.swatch }}
                  />
                );
              })}
            </div>

            <span aria-hidden="true" className="hidden md:block h-5 w-px bg-[#C99A2E]/40" />

            {/* Camera Angle Presets */}
            <div className="hidden sm:flex items-center gap-1">
              {(
                [
                  { id: 'three-quarter', label: '3/4' },
                  { id: 'profile', label: 'Side' },
                  { id: 'front', label: 'Front' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => selectCameraPreset(cam.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                    cameraPreset === cam.id
                      ? 'bg-[#C89B2B] text-[#1C1508]'
                      : 'text-[#4E3D1E] hover:bg-[#F5E9CA]'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            {onReserveClass && (
              <button
                type="button"
                onClick={() => onReserveClass(activeBodyMeta.showcaseVehicleId)}
                className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#C89B2B] via-[#E2BE53] to-[#C89B2B] text-[#1C1508] text-[11px] font-bold uppercase tracking-wider hover:brightness-105 cursor-pointer whitespace-nowrap shadow-sm"
              >
                Book This Class
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
