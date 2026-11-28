import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ArrowRight, Sparkles, Layers, Compass } from 'lucide-react';
import { createBlobCreature } from './blobCreature.js';
import { createGPUFurPhysics } from './gpuPhysics.js';
import { createGPUFurSystem } from './furSystem.js';
import { createMinimalUI, FUR_PRESETS } from './ui.js';
import { createEnvironmentManager } from './environments.js';
import {
  DIRT_VERTEX_SHADER,
  DIRT_FRAGMENT_SHADER,
  GRASS_VERTEX_SHADER,
  GRASS_FRAGMENT_SHADER,
} from './grassShaders.js';
import { createGrassUI, GRASS_PRESETS } from './grassUI.js';
import { TiltedGridHero } from '@/components/ui/tilted-grid-hero';
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler';
import { LiquidMetalButton } from '@/components/ui/liquid-metal-button';
import { AuthComponent } from '@/components/ui/sign-up';
import { TILTED_GRID_DEMO_IMAGES } from '@/components/ui/demo';
import NateeLogo from '@/components/common/NateeLogo';
import { WORK_CONFIGS, openWorkWindow, closeWorkWindow } from '@/lib/crd-work-store';
import { useIntroPortal } from '@/lib/intro-store';
import './style.css';

// Strictly use the 9 cartoon workflow images (WORK 1 to WORK 9 according to the workflow plan)
const ENTRANCE_HERO_IMAGES = WORK_CONFIGS.filter((w) => w.image).map((w) => ({
  src: w.image,
  alt: w.name,
}));

export default function FurSimIntroPortal({ onEnterApp }) {
  const { introMode, setIntroMode } = useIntroPortal();
  const activeMode = introMode || 'tilted-grid';

  const portalRef = useRef(null);
  const canvasContainerRef = useRef(null);
  const uiContainerRef = useRef(null);
  const hudHintRef = useRef(null);

  const [isEntering, setIsEntering] = useState(false);
  const [showAuthSignUp, setShowAuthSignUp] = useState(false);

  const handleEnterMainApp = (workIdToOpen = null) => {
    if (isEntering) return;
    setIsEntering(true);

    setTimeout(async () => {
      const finalizeEnter = () => {
        closeWorkWindow();
        onEnterApp();
        if (workIdToOpen) {
          setTimeout(() => openWorkWindow(workIdToOpen), 120);
        }
      };

      if (typeof document.startViewTransition === 'function') {
        try {
          await document.startViewTransition(() => {
            flushSync(finalizeEnter);
          }).ready;

          const centerX = window.innerWidth / 2;
          const centerY = window.innerHeight / 2;
          const maxDistance = Math.hypot(centerX, centerY);

          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${centerX}px ${centerY}px)`,
                `circle(${maxDistance}px at ${centerX}px ${centerY}px)`,
              ],
            },
            {
              duration: 540,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        } catch {
          finalizeEnter();
        }
      } else {
        finalizeEnter();
      }
    }, 640);
  };

  // =========================================================================
  // 100% ORIGINAL MOCHI-PUFF 3D GPU FUR SIMULATION & GPU GRASS PAINTER ENGINE
  // =========================================================================
  useEffect(() => {
    if (activeMode !== 'mochi' && activeMode !== 'grass') {
      // Clean up any helper elements appended to document.body by ui.js when in tilted-grid mode
      const sceneNavEl = document.getElementById('scene-nav');
      if (sceneNavEl && sceneNavEl.parentNode === document.body) {
        sceneNavEl.parentNode.removeChild(sceneNavEl);
      }
      const mobileBackdropEl = document.getElementById('mobile-sheet-backdrop');
      if (mobileBackdropEl && mobileBackdropEl.parentNode) {
        mobileBackdropEl.parentNode.removeChild(mobileBackdropEl);
      }
      const mobileControlsBtnEl = document.getElementById('mobile-controls-btn');
      if (mobileControlsBtnEl && mobileControlsBtnEl.parentNode) {
        mobileControlsBtnEl.parentNode.removeChild(mobileControlsBtnEl);
      }
      return undefined;
    }

    const container = canvasContainerRef.current;
    const uiContainer = uiContainerRef.current;
    const hudHint = hudHintRef.current;
    const portalEl = portalRef.current;
    if (!container || !uiContainer) return undefined;

    let isDisposed = false;
    let animationFrameId = null;
    let enterTimeoutId = null;

    // -----------------------------------------------------------------------
    // MODE B: 100% ORIGINAL GPU GRASS PAINTER (from grass.html + grassMain.js)
    // -----------------------------------------------------------------------
    if (activeMode === 'grass') {
      if (hudHint) {
        hudHint.textContent =
          'Left-drag on dirt to paint grass · Hold Shift + drag (or drag background) to orbit camera · Scroll to zoom';
      }

      const PATCH_SIZE = 11.5;
      const MAX_BLADE_COUNT = 100000;
      const MAP_RES = 256;

      const state = {
        ...GRASS_PRESETS[0],
        brushMode: 'grow',
        brushRadius: 1.2,
        brushStrength: 0.55,
        brushSoftness: 0.65,
      };

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      container.replaceChildren(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        42,
        window.innerWidth / window.innerHeight,
        0.1,
        80
      );
      camera.position.set(0.0, 6.8, 9.8);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.minDistance = 2.8;
      controls.maxDistance = 24.0;
      controls.maxPolarAngle = Math.PI * 0.47;
      controls.target.set(0, 0.0, 0);

      function evaluateTerrainHeight(x, z) {
        const r2 = (x * x + z * z) / (PATCH_SIZE * PATCH_SIZE * 0.25);
        const mound = Math.max(0.0, 1.0 - r2 * 0.35) * 0.22;
        const hills =
          Math.sin(x * 0.45 + 0.4) * Math.cos(z * 0.42 - 0.3) * 0.18 +
          Math.sin(x * 0.95 - z * 0.8) * 0.06;
        const clods =
          Math.sin(x * 2.4 + Math.cos(z * 2.1)) * 0.025 +
          Math.cos(z * 3.8 - Math.sin(x * 3.3)) * 0.014 +
          Math.sin(x * 7.5 + z * 6.8) * 0.006;
        return mound + hills + clods;
      }

      const growthData = new Uint8Array(MAP_RES * MAP_RES * 4);

      function resetGrowthMap(fillValue = 0) {
        for (let i = 0; i < MAP_RES * MAP_RES; i++) {
          const idx = i * 4;
          growthData[idx] = fillValue;
          growthData[idx + 1] = 128;
          growthData[idx + 2] = 128;
          growthData[idx + 3] = (i * 73) & 255;
        }
      }

      function stampBrushAtUV(
        u,
        v,
        radiusMeters,
        strength,
        softness,
        mode,
        strokeDirX,
        strokeDirZ
      ) {
        const radiusUV = radiusMeters / PATCH_SIZE;
        const minX = Math.max(0, Math.floor((u - radiusUV) * MAP_RES));
        const maxX = Math.min(MAP_RES - 1, Math.ceil((u + radiusUV) * MAP_RES));
        const minY = Math.max(0, Math.floor((v - radiusUV) * MAP_RES));
        const maxY = Math.min(MAP_RES - 1, Math.ceil((v + radiusUV) * MAP_RES));

        const innerR = radiusUV * (1.0 - softness * 0.82);

        for (let py = minY; py <= maxY; py++) {
          const texV = (py + 0.5) / MAP_RES;
          const dv = texV - v;
          for (let px = minX; px <= maxX; px++) {
            const texU = (px + 0.5) / MAP_RES;
            const du = texU - u;
            const dist = Math.sqrt(du * du + dv * dv);
            if (dist > radiusUV) continue;

            let falloff = 1.0;
            if (dist > innerR && radiusUV > innerR) {
              const t = (dist - innerR) / (radiusUV - innerR);
              falloff = 1.0 - t * t * (3.0 - 2.0 * t);
            }

            const idx = (py * MAP_RES + px) * 4;
            const delta = falloff * strength;

            if (mode === 'grow') {
              const cur = growthData[idx] / 255.0;
              const next = Math.min(1.0, cur + delta * 0.42);
              growthData[idx] = Math.round(next * 255);
            } else if (mode === 'erase') {
              const cur = growthData[idx] / 255.0;
              const next = Math.max(0.0, cur - delta * 0.55);
              growthData[idx] = Math.round(next * 255);
            }

            if (mode === 'grow' || mode === 'comb') {
              const combBlend = Math.min(
                1.0,
                delta * (mode === 'comb' ? 0.65 : 0.25)
              );
              const curCX = (growthData[idx + 1] / 255.0) * 2.0 - 1.0;
              const curCZ = (growthData[idx + 2] / 255.0) * 2.0 - 1.0;
              const nextCX = Math.max(
                -1.0,
                Math.min(1.0, curCX * (1.0 - combBlend) + strokeDirX * combBlend)
              );
              const nextCZ = Math.max(
                -1.0,
                Math.min(1.0, curCZ * (1.0 - combBlend) + strokeDirZ * combBlend)
              );
              growthData[idx + 1] = Math.round((nextCX * 0.5 + 0.5) * 255);
              growthData[idx + 2] = Math.round((nextCZ * 0.5 + 0.5) * 255);
            }
          }
        }
      }

      resetGrowthMap(0);
      stampBrushAtUV(0.5, 0.5, 1.85, 1.0, 0.75, 'grow', 0.2, 0.1);
      stampBrushAtUV(0.38, 0.45, 1.15, 0.9, 0.7, 'grow', -0.15, 0.2);

      const growthTexture = new THREE.DataTexture(
        growthData,
        MAP_RES,
        MAP_RES,
        THREE.RGBAFormat,
        THREE.UnsignedByteType
      );
      growthTexture.wrapS = THREE.ClampToEdgeWrapping;
      growthTexture.wrapT = THREE.ClampToEdgeWrapping;
      growthTexture.minFilter = THREE.LinearFilter;
      growthTexture.magFilter = THREE.LinearFilter;
      growthTexture.needsUpdate = true;

      function createSeamlessSoilTextures(glRenderer, size = 256) {
        const heightMap = new Float32Array(size * size);
        const albedoData = new Uint8Array(size * size * 4);
        const normalData = new Uint8Array(size * size * 4);

        function tileHash(ix, iy, period) {
          const wx = ((ix % period) + period) % period;
          const wy = ((iy % period) + period) % period;
          let n = (wx * 374761393 + wy * 668265263 + period * 1442695041) | 0;
          n = ((n ^ (n >> 13)) * 1274126177) | 0;
          return ((n ^ (n >> 16)) >>> 0) / 4294967296;
        }

        function tileNoise(u, v, period) {
          const x = u * period;
          const y = v * period;
          const ix = Math.floor(x);
          const iy = Math.floor(y);
          const fx = x - ix;
          const fy = y - iy;
          const sx = fx * fx * (3.0 - 2.0 * fx);
          const sy = fy * fy * (3.0 - 2.0 * fy);

          const n00 = tileHash(ix, iy, period);
          const n10 = tileHash(ix + 1, iy, period);
          const n01 = tileHash(ix, iy + 1, period);
          const n11 = tileHash(ix + 1, iy + 1, period);

          const nx0 = n00 + (n10 - n00) * sx;
          const nx1 = n01 + (n11 - n01) * sx;
          return nx0 + (nx1 - nx0) * sy;
        }

        for (let y = 0; y < size; y++) {
          const v = y / size;
          for (let x = 0; x < size; x++) {
            const u = x / size;
            const n1 = tileNoise(u, v, 8);
            const n2 = tileNoise(u, v, 16);
            const n3 = tileNoise(u, v, 32);
            const n4 = tileNoise(u, v, 64);
            const fineGrain = tileHash(x, y, size);
            const crumb =
              n1 * 0.28 + n2 * 0.26 + n3 * 0.24 + n4 * 0.16 + fineGrain * 0.06;
            heightMap[y * size + x] = crumb;

            const h = Math.max(0.0, Math.min(1.0, (crumb - 0.18) / 0.64));
            const organicPatch = tileNoise(u + 0.31, v + 0.17, 12);
            const rBase =
              44 + h * 54 + (organicPatch - 0.5) * 18 + (fineGrain - 0.5) * 14;
            const gBase =
              30 + h * 37 + (organicPatch - 0.5) * 12 + (fineGrain - 0.5) * 10;
            const bBase =
              20 + h * 24 + (organicPatch - 0.5) * 8 + (fineGrain - 0.5) * 8;
            const ao = Math.max(0.45, Math.min(1.0, 0.52 + h * 0.55));

            const idx = (y * size + x) * 4;
            albedoData[idx] = Math.max(0, Math.min(255, Math.round(rBase)));
            albedoData[idx + 1] = Math.max(0, Math.min(255, Math.round(gBase)));
            albedoData[idx + 2] = Math.max(0, Math.min(255, Math.round(bBase)));
            albedoData[idx + 3] = Math.round(ao * 255);
          }
        }

        const bumpScale = 5.5;
        for (let y = 0; y < size; y++) {
          const ym = (y - 1 + size) % size;
          const yp = (y + 1) % size;
          for (let x = 0; x < size; x++) {
            const xm = (x - 1 + size) % size;
            const xp = (x + 1) % size;
            const hL = heightMap[y * size + xm];
            const hR = heightMap[y * size + xp];
            const hD = heightMap[ym * size + x];
            const hU = heightMap[yp * size + x];

            let nx = (hL - hR) * bumpScale;
            let ny = (hD - hU) * bumpScale;
            let nz = 1.0;
            const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1.0;
            nx /= len;
            ny /= len;
            nz /= len;

            const hVal = heightMap[y * size + x];
            const roughness = Math.max(0.55, Math.min(0.95, 0.9 - hVal * 0.25));
            const idx = (y * size + x) * 4;
            normalData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
            normalData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
            normalData[idx + 2] = Math.round(roughness * 255);
            normalData[idx + 3] = 255;
          }
        }

        const maxAniso = glRenderer.capabilities.getMaxAnisotropy();
        const albedoTex = new THREE.DataTexture(
          albedoData,
          size,
          size,
          THREE.RGBAFormat,
          THREE.UnsignedByteType
        );
        albedoTex.wrapS = THREE.RepeatWrapping;
        albedoTex.wrapT = THREE.RepeatWrapping;
        albedoTex.generateMipmaps = true;
        albedoTex.minFilter = THREE.LinearMipmapLinearFilter;
        albedoTex.magFilter = THREE.LinearFilter;
        albedoTex.anisotropy = maxAniso;
        albedoTex.needsUpdate = true;

        const normalTex = new THREE.DataTexture(
          normalData,
          size,
          size,
          THREE.RGBAFormat,
          THREE.UnsignedByteType
        );
        normalTex.wrapS = THREE.RepeatWrapping;
        normalTex.wrapT = THREE.RepeatWrapping;
        normalTex.generateMipmaps = true;
        normalTex.minFilter = THREE.LinearMipmapLinearFilter;
        normalTex.magFilter = THREE.LinearFilter;
        normalTex.anisotropy = maxAniso;
        normalTex.needsUpdate = true;

        return { albedoTex, normalTex };
      }

      const { albedoTex: soilAlbedoTex, normalTex: soilNormalTex } =
        createSeamlessSoilTextures(renderer, 256);

      const dirtGeo = new THREE.PlaneGeometry(PATCH_SIZE, PATCH_SIZE, 160, 160);
      dirtGeo.rotateX(-Math.PI / 2);
      const dPos = dirtGeo.attributes.position;
      for (let i = 0; i < dPos.count; i++) {
        const x = dPos.getX(i);
        const z = dPos.getZ(i);
        dPos.setY(i, evaluateTerrainHeight(x, z));
      }
      dirtGeo.computeVertexNormals();

      const sharedUniforms = {
        uGrowthMap: { value: growthTexture },
        uSoilAlbedoTex: { value: soilAlbedoTex },
        uSoilNormalTex: { value: soilNormalTex },
        uBladeHeight: { value: state.bladeHeight },
        uBladeDensity: { value: state.bladeDensity },
        uBladeBend: { value: state.bladeBend },
        uBaseColor: { value: new THREE.Color(state.baseColor) },
        uTipColor: { value: new THREE.Color(state.tipColor) },
        uRoughness: { value: state.roughness },
        uSpecular: { value: state.specular },
        uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.5).normalize() },
        uSunColor: { value: new THREE.Color('#fffbeb') },
        uSunIntensity: { value: state.sunIntensity },
        uRimIntensity: { value: state.rimIntensity },
        uTime: { value: 0.0 },
        uWindStrength: { value: state.windStrength },
        uBrushUV: { value: new THREE.Vector2(0.5, 0.5) },
        uBrushRadiusUV: { value: state.brushRadius / PATCH_SIZE },
        uBrushSoftness: { value: state.brushSoftness },
        uBrushActive: { value: 0.0 },
        uBrushColor: { value: new THREE.Color('#4ade80') },
      };

      const dirtMaterial = new THREE.ShaderMaterial({
        vertexShader: DIRT_VERTEX_SHADER,
        fragmentShader: DIRT_FRAGMENT_SHADER,
        uniforms: sharedUniforms,
      });

      const dirtMesh = new THREE.Mesh(dirtGeo, dirtMaterial);
      scene.add(dirtMesh);

      const subsoilGeo = new THREE.BoxGeometry(
        PATCH_SIZE + 0.06,
        0.28,
        PATCH_SIZE + 0.06
      );
      const subsoilMat = new THREE.MeshStandardMaterial({
        color: '#3d281a',
        roughness: 0.92,
      });
      const subsoilMesh = new THREE.Mesh(subsoilGeo, subsoilMat);
      subsoilMesh.position.y = -0.14;
      scene.add(subsoilMesh);

      const basePedestalGeo = new THREE.BoxGeometry(
        PATCH_SIZE + 0.22,
        0.36,
        PATCH_SIZE + 0.22
      );
      const basePedestalMat = new THREE.MeshStandardMaterial({
        color: '#1b140e',
        roughness: 0.95,
      });
      const basePedestal = new THREE.Mesh(basePedestalGeo, basePedestalMat);
      basePedestal.position.y = -0.44;
      scene.add(basePedestal);

      const dirLight = new THREE.DirectionalLight('#fffbeb', 1.6);
      dirLight.position.set(5, 8, 5);
      scene.add(dirLight);
      scene.add(new THREE.AmbientLight('#475569', 0.8));

      function createGrassBladeTemplate(segments = 14) {
        const positions = [];
        const indices = [];
        for (let s = 0; s <= segments; s++) {
          const h = s / segments;
          positions.push(-1.0, h, 0.0);
          positions.push(1.0, h, 0.0);
        }
        for (let s = 0; s < segments; s++) {
          const r0 = s * 2;
          const r1 = r0 + 2;
          indices.push(r0, r0 + 1, r1);
          indices.push(r0 + 1, r1 + 1, r1);
        }
        const geom = new THREE.BufferGeometry();
        geom.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(positions, 3)
        );
        geom.setIndex(indices);
        return geom;
      }

      const templateGeo = createGrassBladeTemplate(14);
      const grassGeometry = new THREE.InstancedBufferGeometry();
      grassGeometry.index = templateGeo.index;
      grassGeometry.attributes.position = templateGeo.attributes.position;

      const rootPosArray = new Float32Array(MAX_BLADE_COUNT * 3);
      const rootUVArray = new Float32Array(MAX_BLADE_COUNT * 2);
      const bladeSeedArray = new Float32Array(MAX_BLADE_COUNT);
      const yawAngleArray = new Float32Array(MAX_BLADE_COUNT);

      let prng = 987654321;
      const nextRand = () => {
        prng = (prng * 1664525 + 1013904223) >>> 0;
        return prng / 4294967296;
      };

      const margin = 0.22;
      const usableSpan = PATCH_SIZE - margin * 2.0;

      for (let i = 0; i < MAX_BLADE_COUNT; i++) {
        const rx = (nextRand() - 0.5) * usableSpan;
        const rz = (nextRand() - 0.5) * usableSpan;
        const ry = evaluateTerrainHeight(rx, rz);
        const u = rx / PATCH_SIZE + 0.5;
        const v = 0.5 - rz / PATCH_SIZE;

        rootPosArray[i * 3] = rx;
        rootPosArray[i * 3 + 1] = ry;
        rootPosArray[i * 3 + 2] = rz;
        rootUVArray[i * 2] = u;
        rootUVArray[i * 2 + 1] = v;
        bladeSeedArray[i] = i / MAX_BLADE_COUNT;
        yawAngleArray[i] = nextRand() * Math.PI * 2.0;
      }

      grassGeometry.setAttribute(
        'aRootPos',
        new THREE.InstancedBufferAttribute(rootPosArray, 3)
      );
      grassGeometry.setAttribute(
        'aRootUV',
        new THREE.InstancedBufferAttribute(rootUVArray, 2)
      );
      grassGeometry.setAttribute(
        'aBladeSeed',
        new THREE.InstancedBufferAttribute(bladeSeedArray, 1)
      );
      grassGeometry.setAttribute(
        'aYawAngle',
        new THREE.InstancedBufferAttribute(yawAngleArray, 1)
      );
      grassGeometry.instanceCount = Math.floor(
        MAX_BLADE_COUNT * state.bladeDensity
      );

      const grassMaterial = new THREE.ShaderMaterial({
        vertexShader: GRASS_VERTEX_SHADER,
        fragmentShader: GRASS_FRAGMENT_SHADER,
        uniforms: sharedUniforms,
        side: THREE.DoubleSide,
      });

      const grassMesh = new THREE.Mesh(grassGeometry, grassMaterial);
      grassMesh.frustumCulled = false;
      scene.add(grassMesh);

      function updateLightingAndBrushUniforms() {
        const rad = (state.sunAngle * Math.PI) / 180.0;
        const sx = Math.sin(rad) * 3.5;
        const sy = 2.6;
        const sz = Math.cos(rad) * 3.5;

        dirLight.position.set(sx * 2.0, sy * 2.0, sz * 2.0);
        dirLight.intensity = state.sunIntensity * 1.25;

        sharedUniforms.uSunDir.value.set(sx, sy, sz).normalize();
        sharedUniforms.uSunIntensity.value = state.sunIntensity;
        sharedUniforms.uRimIntensity.value = state.rimIntensity;
        sharedUniforms.uBrushRadiusUV.value = state.brushRadius / PATCH_SIZE;
        sharedUniforms.uBrushSoftness.value = state.brushSoftness;

        if (state.brushMode === 'grow') {
          sharedUniforms.uBrushColor.value.set('#4ade80');
        } else if (state.brushMode === 'erase') {
          sharedUniforms.uBrushColor.value.set('#fb7185');
        } else {
          sharedUniforms.uBrushColor.value.set('#38bdf8');
        }
      }

      updateLightingAndBrushUniforms();

      createGrassUI(uiContainer, state, {
        onChange(key, value) {
          switch (key) {
            case 'brushMode':
            case 'brushRadius':
            case 'brushSoftness':
            case 'sunAngle':
            case 'sunIntensity':
            case 'rimIntensity':
              updateLightingAndBrushUniforms();
              break;
            case 'bladeHeight':
              sharedUniforms.uBladeHeight.value = value;
              break;
            case 'bladeDensity':
              sharedUniforms.uBladeDensity.value = value;
              grassGeometry.instanceCount = Math.floor(MAX_BLADE_COUNT * value);
              break;
            case 'bladeBend':
              sharedUniforms.uBladeBend.value = value;
              break;
            case 'baseColor':
              sharedUniforms.uBaseColor.value.set(value);
              break;
            case 'tipColor':
              sharedUniforms.uTipColor.value.set(value);
              break;
            case 'roughness':
              sharedUniforms.uRoughness.value = value;
              break;
            case 'specular':
              sharedUniforms.uSpecular.value = value;
              break;
            case 'windStrength':
              sharedUniforms.uWindStrength.value = value;
              break;
            default:
              break;
          }
        },
        onClearDirt() {
          resetGrowthMap(0);
          growthTexture.needsUpdate = true;
        },
        onFillMeadow() {
          resetGrowthMap(235);
          growthTexture.needsUpdate = true;
        },
      });

      const raycaster = new THREE.Raycaster();
      const pointerNDC = new THREE.Vector2();
      const currentBrushUV = new THREE.Vector2(0.5, 0.5);
      const prevBrushUV = new THREE.Vector2(0.5, 0.5);
      let isHoveringDirt = false;
      let isPaintingStroke = false;

      function applyInterpolatedStroke(fromUV, toUV) {
        const dxWorld = (toUV.x - fromUV.x) * PATCH_SIZE;
        const dzWorld = -(toUV.y - fromUV.y) * PATCH_SIZE;
        const worldDist = Math.hypot(dxWorld, dzWorld);

        let strokeDirX = 0.15;
        let strokeDirZ = 0.05;
        if (worldDist > 0.002) {
          strokeDirX = dxWorld / worldDist;
          strokeDirZ = dzWorld / worldDist;
        }

        const stepSizeUV = Math.max(
          0.004,
          (state.brushRadius / PATCH_SIZE) * 0.22
        );
        const uvDist = fromUV.distanceTo(toUV);
        const steps = Math.max(1, Math.ceil(uvDist / stepSizeUV));

        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const u = fromUV.x + (toUV.x - fromUV.x) * t;
          const v = fromUV.y + (toUV.y - fromUV.y) * t;
          stampBrushAtUV(
            u,
            v,
            state.brushRadius,
            state.brushStrength * (1.0 / Math.sqrt(steps)),
            state.brushSoftness,
            state.brushMode,
            strokeDirX,
            strokeDirZ
          );
        }
        growthTexture.needsUpdate = true;
      }

      const handleGrassPointerMove = (e) => {
        pointerNDC.x = (e.clientX / window.innerWidth) * 2.0 - 1.0;
        pointerNDC.y = -(e.clientY / window.innerHeight) * 2.0 + 1.0;

        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObject(dirtMesh, false);

        if (hits.length > 0 && hits[0].uv) {
          prevBrushUV.copy(currentBrushUV);
          currentBrushUV.copy(hits[0].uv);
          sharedUniforms.uBrushUV.value.copy(currentBrushUV);
          sharedUniforms.uBrushActive.value = 1.0;
          isHoveringDirt = true;
          container.style.cursor = 'crosshair';

          if (isPaintingStroke) {
            applyInterpolatedStroke(prevBrushUV, currentBrushUV);
          }
        } else {
          isHoveringDirt = false;
          sharedUniforms.uBrushActive.value = 0.0;
          container.style.cursor = 'grab';
        }
      };

      const handleGrassPointerDown = (e) => {
        if (
          e.button === 0 &&
          !e.shiftKey &&
          !e.altKey &&
          !e.metaKey &&
          isHoveringDirt
        ) {
          isPaintingStroke = true;
          controls.enabled = false;
          prevBrushUV.copy(currentBrushUV);
          applyInterpolatedStroke(currentBrushUV, currentBrushUV);
        }
      };

      const handleGrassPointerUp = () => {
        if (isPaintingStroke) {
          isPaintingStroke = false;
          controls.enabled = true;
        }
      };

      const handleGrassResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };

      window.addEventListener('pointermove', handleGrassPointerMove);
      renderer.domElement.addEventListener('pointerdown', handleGrassPointerDown);
      window.addEventListener('pointerup', handleGrassPointerUp);
      window.addEventListener('resize', handleGrassResize);

      const clock = new THREE.Clock();
      let elapsedTime = 0.0;

      function animateGrass() {
        if (isDisposed) return;
        animationFrameId = requestAnimationFrame(animateGrass);
        const dt = Math.min(clock.getDelta(), 0.033);
        elapsedTime += dt;
        controls.update();

        if (isPaintingStroke && isHoveringDirt) {
          stampBrushAtUV(
            currentBrushUV.x,
            currentBrushUV.y,
            state.brushRadius,
            state.brushStrength * dt * 2.4,
            state.brushSoftness,
            state.brushMode,
            0.15,
            0.08
          );
          growthTexture.needsUpdate = true;
        }

        sharedUniforms.uTime.value = elapsedTime;
        renderer.render(scene, camera);
      }

      animateGrass();

      return () => {
        isDisposed = true;
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        window.removeEventListener('pointermove', handleGrassPointerMove);
        renderer.domElement.removeEventListener(
          'pointerdown',
          handleGrassPointerDown
        );
        window.removeEventListener('pointerup', handleGrassPointerUp);
        window.removeEventListener('resize', handleGrassResize);
        controls.dispose();
        renderer.dispose();
      };
    }

    // -----------------------------------------------------------------------
    // MODE A: 100% ORIGINAL MOCHI-PUFF 3D GPU FUR SIMULATION (from index.html + main.js)
    // -----------------------------------------------------------------------
    if (hudHint) {
      hudHint.textContent =
        'Drag across Mochi-Puff to pet & comb fur · Click Mochi-Puff to boop & enter app · Drag background to orbit';
    }

    const urlSearchParams = new URLSearchParams(window.location.search);
    const forceWebGL =
      urlSearchParams.get('gpuFur') === '0' ||
      urlSearchParams.get('mode') === 'webgl';
    const initialGpuFur = !forceWebGL;

    const simState = {
      ...FUR_PRESETS[0],
      keyColor: '#fff7ed',
      lightAngle: -74,
      lightIntensity: 1.35,
      rimIntensity: 1.35,
      windStrength: 0.95,
      environment: 'studio',
      gpuFurEnabled: initialGpuFur,
    };

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      80
    );
    camera.position.set(0.0, 0.45, 6.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 15.0;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.target.set(0, 0.05, 0);

    const keyLight = new THREE.DirectionalLight(
      '#fff7ed',
      simState.lightIntensity * 1.4
    );
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 2.5;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.2;
    keyLight.shadow.camera.bottom = -2.2;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 10.0;
    keyLight.shadow.camera.updateProjectionMatrix();
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      '#c4b5fd',
      simState.rimIntensity * 1.2
    );
    rimLight.position.set(-2.4, 1.8, -3.2);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight('#f5d0fe', '#1e1b4b', 0.85);
    scene.add(hemiLight);

    const creature = createBlobCreature();
    scene.add(creature.root);

    const gpuPhysics = createGPUFurPhysics(renderer);
    if (simState.gpuFurEnabled && !gpuPhysics.isGPGPUActive) {
      simState.gpuFurEnabled = false;
    }

    const furSystem = createGPUFurSystem(creature.bodyGeometry, simState);
    creature.root.add(furSystem.shellMesh);
    creature.root.add(furSystem.strandMesh);

    let boopShockwave = 0.0;

    const envManager = createEnvironmentManager({
      scene,
      renderer,
      container,
      keyLight,
      rimLight,
      hemiLight,
      furSystem,
      camera,
    });

    function updateLightingFromState() {
      const rad = (simState.lightAngle * Math.PI) / 180.0;
      const lx = Math.sin(rad) * 2.8;
      const ly = 2.1;
      const lz = Math.cos(rad) * 2.8;

      keyLight.position.set(lx, ly, lz);
      keyLight.intensity = simState.lightIntensity * 1.35;
      rimLight.intensity = simState.rimIntensity * 1.15;

      if (simState.keyColor) {
        keyLight.color.set(simState.keyColor);
        furSystem.sharedUniforms.uKeyLightColor.value.set(simState.keyColor);
      }

      furSystem.sharedUniforms.uKeyLightDir.value.set(lx, ly, lz).normalize();
      furSystem.sharedUniforms.uKeyLightIntensity.value =
        simState.lightIntensity;
      furSystem.sharedUniforms.uRimIntensity.value = simState.rimIntensity;

      creature.skinMaterial.color
        .set(simState.baseColor)
        .multiplyScalar(0.55);
    }

    function applyCameraFramingForEnvironment(envId) {
      const isDesk = envId === 'highrise';
      const isAR = envId === 'ar';
      const s = isDesk || isAR ? 0.25 : 1.0;
      const deskX = isDesk ? -0.14 : 0.0;
      const deskZ = isDesk ? 0.42 : 0.0;
      creature.setEnvironmentScale(s, deskX, deskZ);

      const isMobile = window.matchMedia('(max-width: 768px)').matches;
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const mobileZoomOut = isMobile
        ? Math.max(1.45, Math.min(1.95, 0.82 / Math.max(0.42, aspect)))
        : 1.0;

      if (isAR) {
        const targetY = -0.94 * (1.0 - s) + 0.05 * s;
        controls.target.set(0.0, targetY, 0.0);
        camera.position.set(0.0, 0.35, 6.2 * mobileZoomOut);
        controls.minDistance = 1.4;
        controls.maxDistance = 14.0 * mobileZoomOut;
        controls.update();
      } else {
        const targetY = -0.94 * (1.0 - s) + 0.05 * s;
        controls.target.set(deskX, targetY, deskZ);
        camera.position.set(
          deskX,
          targetY + 0.4 * s,
          deskZ + 6.4 * s * mobileZoomOut
        );
        controls.minDistance = 2.6 * s;
        controls.maxDistance = 15.0 * s * mobileZoomOut;
        controls.update();
      }
    }

    function applyEnvironmentPreset(envId) {
      const prevEnv = simState.environment;
      simState.environment = envId;
      if (portalEl) {
        portalEl.setAttribute('data-env', envId);
      }

      if (typeof creature !== 'undefined' && creature.resetPlacement) {
        if (
          (prevEnv === 'ar' && envId !== 'ar') ||
          (envId !== 'ar' && creature.isPlaced && creature.isPlaced())
        ) {
          creature.resetPlacement(false);
        }
      }

      const envPreset = envManager.setEnvironment(envId);
      const u = furSystem.sharedUniforms;

      if (envPreset) {
        if (envPreset.keyColor !== undefined) {
          simState.keyColor = envPreset.keyColor;
        }
        simState.lightAngle = envPreset.lightAngle;
        simState.lightIntensity = envPreset.lightIntensity;
        simState.rimIntensity = envPreset.rimIntensity;
        simState.windStrength = envPreset.windStrength;
        u.uWindStrength.value = envPreset.windStrength;
      }

      applyCameraFramingForEnvironment(envId);
      updateLightingFromState();

      if (hudHint) {
        if (envId === 'ar') {
          hudHint.textContent =
            'AR Mode: Tap any real-world surface to place Mochi · Click Mochi to boop & enter app';
        } else {
          hudHint.textContent =
            'Drag across Mochi-Puff to pet & comb fur · Click Mochi-Puff to boop & enter app · Drag background to orbit';
        }
      }
    }

    applyEnvironmentPreset(simState.environment);

    let targetDPR = Math.min(window.devicePixelRatio || 1, 2);
    let currentDPR = targetDPR;
    let isRecordMode = false;
    let autoFPSGuard = false;
    let lowFpsFrames = 0;
    let highFpsFrames = 0;
    let tapToPlaceEnabled = true;

    const ui = createMinimalUI(uiContainer, simState, (key, value) => {
      const u = furSystem.sharedUniforms;
      switch (key) {
        case 'environment': {
          applyEnvironmentPreset(value);
          ui.syncUI();
          break;
        }
        case 'toggleGPUFur': {
          const enabled = Boolean(value);
          simState.gpuFurEnabled = enabled;
          furSystem.setGPUFurEnabled(enabled);
          ui.setGPUFurEnabled(enabled);
          break;
        }
        case 'arToggleMirror': {
          const mirrored = envManager.toggleMirror();
          ui.setMirrorLabel(mirrored);
          break;
        }
        case 'arFlipCamera':
          envManager.flipCamera();
          break;
        case 'furLength':
          u.uFurLength.value = value;
          break;
        case 'furDensity':
          furSystem.updateDensity(value);
          break;
        case 'clumping':
          u.uClumping.value = value;
          break;
        case 'curliness':
          u.uCurliness.value = value;
          break;
        case 'baseColor':
          u.uBaseColor.value.set(value);
          creature.skinMaterial.color.set(value).multiplyScalar(0.55);
          break;
        case 'tipColor':
          u.uTipColor.value.set(value);
          break;
        case 'roughness':
          u.uRoughness.value = value;
          break;
        case 'specular':
          u.uSpecular.value = value;
          break;
        case 'keyColor':
        case 'lightAngle':
        case 'lightIntensity':
        case 'rimIntensity':
          updateLightingFromState();
          break;
        case 'windStrength':
          u.uWindStrength.value = value;
          break;
        case 'toggleRecordMode': {
          isRecordMode = Boolean(value);
          if (isRecordMode) {
            currentDPR = 1.0;
            renderer.setPixelRatio(1.0);
            document.body.classList.add('record-mode');
            furSystem.updateDensity(0.48);
          } else {
            currentDPR = targetDPR;
            renderer.setPixelRatio(targetDPR);
            document.body.classList.remove('record-mode');
            furSystem.updateDensity(simState.furDensity || 0.75);
          }
          break;
        }
        case 'setDPR': {
          targetDPR =
            value === '1x'
              ? 1.0
              : value === '1.5x'
              ? 1.5
              : Math.min(window.devicePixelRatio || 1, 2);
          currentDPR = targetDPR;
          renderer.setPixelRatio(currentDPR);
          break;
        }
        case 'toggleAutoFPSGuard': {
          autoFPSGuard = Boolean(value);
          break;
        }
        case 'arToggleTapPlace':
          tapToPlaceEnabled = Boolean(value);
          break;
        case 'arToggleLightEst': {
          const enabled = Boolean(value);
          envManager.setLightEstimationEnabled(enabled);
          break;
        }
        case 'arResetPosition':
          creature.resetPlacement();
          envManager.resetARAnchor();
          break;
        default:
          break;
      }
    });

    envManager.onARStatusChange((statusText, isLive) => {
      ui.setARStatus(statusText, isLive);
    });

    envManager.onPlaneDetected((planeInfo) => {
      ui.setARPlaneStatus(
        planeInfo.surfaceType,
        planeInfo.planeY,
        planeInfo.confidence,
        planeInfo.featureCount
      );
    });

    envManager.onLightEstimated((lightInfo) => {
      if (simState.environment !== 'ar') return;
      if (!lightInfo.isManualReset && !envManager.isLightEstimationEnabled())
        return;
      simState.keyColor = lightInfo.keyColor;
      simState.lightAngle = lightInfo.lightAngle;
      simState.lightIntensity = lightInfo.lightIntensity;
      simState.rimIntensity = lightInfo.rimIntensity;
      updateLightingFromState();
      ui.setARLightStatus(lightInfo);
    });

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(0, 0);
    const pointerLocalPos = new THREE.Vector3(0, 0, 2);
    const prevPointerLocalPos = new THREE.Vector3(0, 0, 2);
    const pointerVelocity = new THREE.Vector3(0, 0, 0);
    let isPointerOverCreature = false;
    let pointerDownPos = { x: 0, y: 0 };

    function isEventOnUIOverlay(e) {
      return Boolean(
        e.target &&
          typeof e.target.closest === 'function' &&
          (e.target.closest('#ui-root') ||
            e.target.closest('#page-nav') ||
            e.target.closest('#scene-nav') ||
            e.target.closest('#mobile-controls-btn') ||
            e.target.closest('#mobile-sheet-backdrop'))
      );
    }

    const handlePointerMove = (e) => {
      if (isEventOnUIOverlay(e)) {
        isPointerOverCreature = false;
        return;
      }

      pointerNDC.x = (e.clientX / window.innerWidth) * 2.0 - 1.0;
      pointerNDC.y = -(e.clientY / window.innerHeight) * 2.0 + 1.0;

      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObject(creature.bodyMesh, false);

      if (hits.length > 0) {
        prevPointerLocalPos.copy(pointerLocalPos);
        pointerLocalPos.copy(hits[0].point);
        creature.root.worldToLocal(pointerLocalPos);

        if (isPointerOverCreature) {
          pointerVelocity
            .subVectors(pointerLocalPos, prevPointerLocalPos)
            .multiplyScalar(32.0);
        }
        isPointerOverCreature = true;
        container.style.cursor = 'pointer';
        if (simState.environment === 'ar') {
          envManager.updateARCursor(pointerNDC.x, pointerNDC.y, false);
        }
      } else {
        isPointerOverCreature = false;
        pointerVelocity.multiplyScalar(0.5);
        container.style.cursor = 'grab';
        if (simState.environment === 'ar' && tapToPlaceEnabled) {
          envManager.updateARCursor(pointerNDC.x, pointerNDC.y, true);
        }
      }
    };

    const handlePointerDown = (e) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
      if (isEventOnUIOverlay(e)) {
        return;
      }
      if (isPointerOverCreature) {
        controls.enabled = false;
      }
    };

    const handlePointerUp = (e) => {
      controls.enabled = true;
      const moveDist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (moveDist < 6) {
        if (isEventOnUIOverlay(e)) {
          return;
        }
        if (isPointerOverCreature) {
          creature.triggerBoop();
          boopShockwave = 1.0;
          setIsEntering(true);
          enterTimeoutId = setTimeout(() => {
            if (!isDisposed) {
              onEnterApp();
            }
          }, 360);
        } else if (simState.environment === 'ar' && tapToPlaceEnabled) {
          const planeHit = envManager.estimatePlaneAt(
            pointerNDC.x,
            pointerNDC.y
          );
          if (planeHit && planeHit.point) {
            pointerNDC.set(0, 0);
            creature.placeAt(
              planeHit.point,
              planeHit.normal,
              true,
              camera.position
            );
            envManager.triggerPlacementPulse(planeHit.point);
          }
        }
      }
    };

    let wasMobileViewport = window.matchMedia('(max-width: 768px)').matches;
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(currentDPR);
      renderer.setSize(window.innerWidth, window.innerHeight);

      const isMobileNow = window.matchMedia('(max-width: 768px)').matches;
      if (isMobileNow || isMobileNow !== wasMobileViewport) {
        wasMobileViewport = isMobileNow;
        applyCameraFramingForEnvironment(simState.environment);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let elapsedTime = 0.0;
    const webglInertiaDisp = new THREE.Vector3(0, 0, 0);
    const webglInertiaVel = new THREE.Vector3(0, 0, 0);
    const webglForceTmp = new THREE.Vector3(0, 0, 0);

    function animate() {
      if (isDisposed) return;
      animationFrameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.033);
      elapsedTime += dt;

      if (autoFPSGuard && !isRecordMode) {
        if (dt > 0.024) {
          lowFpsFrames++;
          highFpsFrames = 0;
          if (lowFpsFrames > 45 && currentDPR > 1.0) {
            currentDPR = 1.0;
            renderer.setPixelRatio(1.0);
            lowFpsFrames = 0;
          }
        } else if (dt < 0.018) {
          highFpsFrames++;
          if (highFpsFrames > 300 && currentDPR < targetDPR) {
            currentDPR = targetDPR;
            renderer.setPixelRatio(targetDPR);
            highFpsFrames = 0;
          }
        }
      }

      controls.update();

      if (boopShockwave > 0.001) {
        boopShockwave *= Math.exp(-dt * 2.8);
      } else {
        boopShockwave = 0.0;
      }

      pointerVelocity.multiplyScalar(Math.exp(-dt * 12.0));

      creature.update(
        dt,
        pointerNDC,
        camera.position,
        simState.environment === 'ar'
      );

      envManager.update(elapsedTime, simState.windStrength, creature.root);

      let physicsTexture = gpuPhysics.fallbackTexture;
      if (simState.gpuFurEnabled) {
        physicsTexture = gpuPhysics.step({
          time: elapsedTime,
          dt,
          windStrength: simState.windStrength,
          creatureVelocity: creature.animState.velocity,
          creatureAngularVel: creature.animState.angularVelocity,
          pointerLocalPos,
          pointerVelocity,
          pointerActive: isPointerOverCreature,
          boopShockwave,
        });
      } else {
        webglForceTmp.set(0, -0.32, 0);
        webglForceTmp.addScaledVector(creature.animState.velocity, -1.65);
        if (isPointerOverCreature) {
          webglForceTmp.addScaledVector(pointerVelocity, 0.85);
        }
        webglForceTmp.addScaledVector(webglInertiaDisp, -24.0);
        webglInertiaVel.addScaledVector(webglForceTmp, dt);
        webglInertiaVel.multiplyScalar(Math.exp(-5.5 * dt));
        webglInertiaDisp.addScaledVector(webglInertiaVel, dt);
        if (webglInertiaDisp.lengthSq() > 0.64) {
          webglInertiaDisp.normalize().multiplyScalar(0.8);
        }
      }

      const u = furSystem.sharedUniforms;
      u.uPhysicsTex.value = physicsTexture;
      u.uTime.value = elapsedTime;
      u.uPointerLocalPos.value.copy(pointerLocalPos);
      u.uPointerActive.value = isPointerOverCreature ? 1.0 : 0.0;
      u.uWebGLInertia.value.copy(webglInertiaDisp);
      u.uBoopShockwave.value = boopShockwave;

      renderer.render(scene, camera);
    }

    animate();

    return () => {
      isDisposed = true;
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (enterTimeoutId) clearTimeout(enterTimeoutId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      document.body.classList.remove('record-mode', 'mobile-sheet-active');

      if (envManager && typeof envManager.dispose === 'function') {
        envManager.dispose();
      }
      controls.dispose();
      renderer.dispose();

      const sceneNavEl = document.getElementById('scene-nav');
      if (sceneNavEl && sceneNavEl.parentNode === document.body) {
        sceneNavEl.parentNode.removeChild(sceneNavEl);
      }
      const mobileBackdropEl = document.getElementById('mobile-sheet-backdrop');
      if (mobileBackdropEl && mobileBackdropEl.parentNode) {
        mobileBackdropEl.parentNode.removeChild(mobileBackdropEl);
      }
      const mobileControlsBtnEl = document.getElementById(
        'mobile-controls-btn'
      );
      if (mobileControlsBtnEl && mobileControlsBtnEl.parentNode) {
        mobileControlsBtnEl.parentNode.removeChild(mobileControlsBtnEl);
      }
    };
  }, [activeMode, onEnterApp]);

  // =========================================================================
  // RENDER: MODE 1 — TILTED GRID HERO APP ENTRANCE PAGE ("สร้างหน้าทางเข้าแอพ")
  // =========================================================================
  if (activeMode === 'tilted-grid') {
    if (showAuthSignUp) {
      return (
        <div className="fixed inset-0 z-50 w-screen h-screen overflow-y-auto bg-background animate-in fade-in duration-300">
          <AuthComponent
            onSwitchBack={() => setShowAuthSignUp(false)}
            onSuccess={() => {
              setShowAuthSignUp(false);
              handleEnterMainApp();
            }}
          />
        </div>
      );
    }

    return (
      <div
        id="fursim-intro-portal"
        ref={portalRef}
        className={`bg-[#05031a] text-white ${
          isEntering ? 'natee-warp-active pointer-events-none' : 'opacity-100'
        }`}
      >
        {/* Luminous Warp Veil Bloom at Climax */}
        <div className="natee-warp-veil" aria-hidden="true" />

        {/* 3D Neon Tunnel Background (#05031a, Rotating Rays, Twinkling Stars, Center Pulse, Perspective Grid, 5 Expanding Rounded Frames) */}
        <div className="natee-tunnel-bg" aria-hidden="true">
          <div className="natee-tunnel-rays" />
          <div className="natee-tunnel-stars" />
          <div className="natee-tunnel-center-glow" />
          <div className="natee-tunnel-grid" />

          {/* 5 Glowing Rounded Rectangle Frames (scale 0.08 -> 2.8, 9s cycle, staggered by 1.8s) */}
          <div
            className="natee-tunnel-rect"
            style={{
              border: '2px solid #22e6ff',
              boxShadow: '0 0 24px rgba(34, 230, 255, 0.75), inset 0 0 18px rgba(34, 230, 255, 0.35)',
              animationDelay: '0s',
            }}
          />
          <div
            className="natee-tunnel-rect"
            style={{
              border: '2px solid #ff3fb4',
              boxShadow: '0 0 24px rgba(255, 63, 180, 0.75), inset 0 0 18px rgba(255, 63, 180, 0.35)',
              animationDelay: '-1.8s',
            }}
          />
          <div
            className="natee-tunnel-rect"
            style={{
              border: '2px solid #b78bff',
              boxShadow: '0 0 24px rgba(183, 139, 255, 0.75), inset 0 0 18px rgba(183, 139, 255, 0.35)',
              animationDelay: '-3.6s',
            }}
          />
          <div
            className="natee-tunnel-rect"
            style={{
              border: '2px solid #22e6ff',
              boxShadow: '0 0 24px rgba(34, 230, 255, 0.75), inset 0 0 18px rgba(34, 230, 255, 0.35)',
              animationDelay: '-5.4s',
            }}
          />
          <div
            className="natee-tunnel-rect"
            style={{
              border: '2px solid #ff3fb4',
              boxShadow: '0 0 24px rgba(255, 63, 180, 0.75), inset 0 0 18px rgba(255, 63, 180, 0.35)',
              animationDelay: '-7.2s',
            }}
          />

          {/* Hyperspace Warp Speed Streaks & Shockwave Ring (Activated on Enter) */}
          <div className="natee-warp-streaks" />
          <div className="natee-warp-shockwave" />
        </div>

        {/* Fullscreen 3D Curved Cylinder TiltedGridHero Entrance with ONLY WORK 1-9 Cartoon Workflow Images */}
        <div className="natee-warp-foreground relative z-10 h-screen w-screen">
          <TiltedGridHero
            images={ENTRANCE_HERO_IMAGES}
            speed={isEntering ? 22 : 4.5}
            tileHeight={30}
            aspectRatio={16 / 9}
            gap={16}
            axis={57}
            curve={54}
            fade={16}
            animatedImages={true}
            className="relative z-10 h-screen w-screen border-0 bg-transparent"
          >
            {/* Subtle top/bottom vignette leaving the center cartoon workflow row clear */}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,3,26,0.78)_0%,rgba(5,3,26,0.08)_30%,rgba(5,3,26,0.08)_74%,rgba(5,3,26,0.86)_100%)]" />

            <div className="relative z-10 flex h-full flex-col items-center justify-between px-4 sm:px-8 py-6 sm:py-9 text-center">
              {/* Top-Center Prominent Custom Neon SVG NATEE Logo */}
              <div className="flex flex-col items-center max-w-4xl mx-auto pt-1">
                <NateeLogo
                  to={null}
                  size="xl"
                  showSubtitle={true}
                  showSwitcher={false}
                  interactive={true}
                />
              </div>

              {/* Bottom Liquid Metal Entrance Button & CRD WEB Shortcut */}
              <div className="w-full flex flex-wrap items-center justify-center gap-3.5 pb-3">
                <LiquidMetalButton
                  label="Get Started"
                  onClick={() => handleEnterMainApp(null)}
                />
                <button
                  type="button"
                  onClick={() => handleEnterMainApp(null)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-cyan-500/90 via-blue-600/90 to-indigo-600/90 hover:from-cyan-400 hover:to-indigo-500 border border-cyan-300/50 shadow-[0_0_24px_rgba(34,230,255,0.45)] backdrop-blur-xl transition-all cursor-pointer active:scale-95"
                  title="สลับไปหน้าเว็บหลัก CRD WEB (ศูนย์กลางระบบ) ทันที"
                >
                  <Compass className="h-4 w-4 text-cyan-200" />
                  <span>CRD WEB (ศูนย์กลางระบบ)</span>
                </button>
                <LiquidMetalButton
                  viewMode="icon"
                  title="สลับไปหน้าสมัครสมาชิก / สลับกลับหน้าเดิม"
                  onClick={() => {
                    setShowAuthSignUp((prev) => !prev);
                  }}
                />
              </div>
            </div>
          </TiltedGridHero>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: MODE 2 & 3 — 100% ORIGINAL MOCHI-PUFF FUR & GPU GRASS PAINTER
  // (Strictly matches attached index.html & grass.html structure)
  // =========================================================================
  return (
    <div
      id="fursim-intro-portal"
      ref={portalRef}
      data-env="studio"
      className={`transition-opacity duration-350 ${
        activeMode === 'grass' ? 'grass-theme' : ''
      } ${isEntering ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      {/* Top-Left Simulation Switcher (Exact #page-nav from original index.html / grass.html) */}
      <nav id="page-nav" aria-label="Simulation Switcher">
        <button
          type="button"
          onClick={() => setIntroMode('mochi')}
          className={`nav-pill ${activeMode === 'mochi' ? 'active' : ''}`}
        >
          Mochi-Puff Fur
        </button>
        <button
          type="button"
          onClick={() => setIntroMode('grass')}
          className={`nav-pill ${activeMode === 'grass' ? 'active' : ''}`}
        >
          GPU Grass Painter
        </button>
        <button
          type="button"
          onClick={() => setIntroMode('tilted-grid')}
          className="nav-pill"
        >
          Tilted Grid Entrance
        </button>
        <button
          type="button"
          onClick={() => handleEnterMainApp(null)}
          className="nav-pill enter-app-pill"
        >
          CRD WEB (ศูนย์กลางระบบ) →
        </button>
      </nav>

      {/* Top-Center Scene Switcher Pill Bar (Populated by ui.js in Mochi mode) */}
      {activeMode === 'mochi' && (
        <nav
          id="scene-nav"
          className="scene-nav-bar"
          aria-label="Scene Selection"
        />
      )}

      {/* Interactive 3D WebGL2/GPGPU Canvas */}
      <div
        id="canvas-container"
        ref={canvasContainerRef}
        aria-label="Interactive 3D GPU Simulation"
      />

      {/* Right-Side Collapsible Controls Panel */}
      <aside
        id="ui-root"
        ref={uiContainerRef}
        aria-label="Simulation and Lighting Controls"
      />

      {/* Original Bottom HUD Hint Bar */}
      <div id="hud-hint" ref={hudHintRef} aria-live="polite" />
    </div>
  );
}
