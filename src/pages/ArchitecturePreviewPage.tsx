import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './architecture-preview.css';

type NodeKind = 'center' | 'hub' | 'work' | 'cloud';
type ViewPreset = 'overview' | 'work4' | 'work9';

type MapNode = {
  id: string;
  label: string;
  detail: string;
  meta: string;
  kind: NodeKind;
  position: [number, number, number];
  status?: 'ready' | 'pending' | 'attention';
};

const centers: MapNode[] = Array.from({ length: 10 }, (_, index) => ({
  id: `ศปง-${String(index + 1).padStart(2, '0')}`,
  label: `ศปง. ${String(index + 1).padStart(2, '0')}`,
  detail: 'Coordination Center · SAMPLE DATA',
  meta: index % 4 === 0 ? 'ตรวจสอบคิว' : index % 3 === 0 ? 'รอ dispatch' : 'พร้อมส่ง',
  kind: 'center',
  position: [((index % 5) - 2) * 2.3, 2.7, (Math.floor(index / 5) - 0.5) * 1.6],
  status: index % 4 === 0 ? 'attention' : index % 3 === 0 ? 'pending' : 'ready',
}));

const executionNodes: MapNode[] = [
  { id: 'work-1', label: 'WORK 1', detail: 'Termination', meta: 'Input validation · SAMPLE DATA', kind: 'work', position: [-4.5, -2.4, 0.4] },
  { id: 'work-4', label: 'WORK 4', detail: 'Print & EMS', meta: 'A6 dispatch queue · SAMPLE DATA', kind: 'work', position: [-1.5, -2.4, -0.2] },
  { id: 'work-9', label: 'WORK 9', detail: 'Individual Letter', meta: 'One contract / letter · SAMPLE DATA', kind: 'work', position: [1.5, -2.4, -0.2] },
  { id: 'cloud', label: 'crd.nateework.cloud', detail: 'Operations surface', meta: 'Read-only preview · SAMPLE DATA', kind: 'cloud', position: [4.7, -2.4, 0.4] },
];

const allNodes: MapNode[] = [...centers, { id: 'queue-dispatch', label: 'Queue_Dispatch', detail: 'Google Sheet · center hub', meta: '07 ready · 02 pending · 01 review', kind: 'hub', position: [0, 0, 0] as [number, number, number], status: 'ready' as const }, ...executionNodes];

function makeLabelTexture(title: string, subtitle: string, color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = '700 34px "Plus Jakarta Sans", Sarabun, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(title, 18, 52);
  ctx.font = '500 22px "Plus Jakarta Sans", Sarabun, sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(subtitle, 18, 92);
  return new THREE.CanvasTexture(canvas);
}

function ArchitectureScene({ onSelect, preset, selectedId }: { onSelect: (node: MapNode) => void; preset: ViewPreset; selectedId: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  const presetRef = useRef(preset);
  presetRef.current = preset;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f4f7fb');
    scene.fog = new THREE.Fog('#f4f7fb', 16, 30);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(10, 8.5, 12);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 7;
    controls.maxDistance = 24;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.HemisphereLight('#ffffff', '#dbeafe', 1.4));
    const key = new THREE.PointLight('#0ea5e9', 3, 22);
    key.position.set(0, 4, 4);
    scene.add(key);
    const fill = new THREE.PointLight('#10b981', 1.5, 18);
    fill.position.set(-6, -2, -4);
    scene.add(fill);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(11, 64), new THREE.MeshBasicMaterial({ color: '#eef3fa', transparent: true, opacity: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.2;
    scene.add(floor);
    const grid = new THREE.GridHelper(22, 22, '#94a3b8', '#cbd5e1');
    grid.position.y = -3.16;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.35;
    scene.add(grid);

    const objectById = new Map<string, THREE.Object3D>();
    const clickable: THREE.Object3D[] = [];
    const hub = allNodes.find((node) => node.kind === 'hub')!;
    const hubVector = new THREE.Vector3(...hub.position);
    const cyan = '#0284c7';
    const emerald = '#047857';

    const addEdge = (from: THREE.Vector3, to: THREE.Vector3, color: string) => {
      const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
      const material = new THREE.LineDashedMaterial({ color, transparent: true, opacity: 0.52, dashSize: 0.22, gapSize: 0.14 });
      const line = new THREE.Line(geometry, material);
      line.computeLineDistances();
      scene.add(line);
    };

    for (const node of allNodes) {
      const isHub = node.kind === 'hub';
      const isCloud = node.kind === 'cloud';
      const color = node.kind === 'center' ? cyan : node.kind === 'hub' ? emerald : isCloud ? '#4338ca' : '#047857';
      const geometry = isHub ? new THREE.IcosahedronGeometry(1.1, 1) : isCloud ? new THREE.OctahedronGeometry(0.9, 1) : node.kind === 'work' ? new THREE.BoxGeometry(1.18, 0.82, 1.18) : new THREE.SphereGeometry(0.34, 24, 24);
      const material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: isHub ? 0.12 : 0.06, metalness: 0.2, roughness: 0.38, transparent: true, opacity: 0.96 });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...node.position);
      mesh.userData.nodeId = node.id;
      objectById.set(node.id, mesh);
      clickable.push(mesh);
      scene.add(mesh);
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLabelTexture(node.label, isHub ? 'Google Sheet · SAMPLE DATA' : node.detail, color), transparent: true, depthWrite: false }));
      label.scale.set(isHub ? 4.2 : node.kind === 'center' ? 2.05 : 3.1, isHub ? 1.05 : node.kind === 'center' ? 0.52 : 0.78, 1);
      label.position.set(node.position[0], node.position[1] + (isHub ? 1.45 : 0.78), node.position[2]);
      scene.add(label);
      if (node.kind === 'center') addEdge(new THREE.Vector3(...node.position), hubVector, cyan);
      if (node.kind === 'work' || node.kind === 'cloud') addEdge(hubVector, new THREE.Vector3(...node.position), emerald);
    }

    const particleGeometry = new THREE.SphereGeometry(0.075, 10, 10);
    const particles = Array.from({ length: 18 }, (_, index) => {
      const particle = new THREE.Mesh(particleGeometry, new THREE.MeshBasicMaterial({ color: index % 2 ? '#047857' : '#0284c7' }));
      particle.userData.offset = index / 18;
      scene.add(particle);
      return particle;
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const currentIndex = allNodes.findIndex((node) => node.id === selectedRef.current);
      const offset = event.key === 'ArrowRight' ? 1 : -1;
      const nextIndex = (currentIndex + offset + allNodes.length) % allNodes.length;
      const node = allNodes[nextIndex];
      selectedRef.current = node.id;
      onSelect(node);
    };
    const handleClick = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(clickable)[0];
      if (hit?.object.userData.nodeId) {
        const node = allNodes.find((item) => item.id === hit.object.userData.nodeId);
        if (node) { selectedRef.current = node.id; onSelect(node); }
      }
    };
    renderer.domElement.addEventListener('pointerup', handleClick);
    renderer.domElement.addEventListener('keydown', handleKeyDown);
    renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute('role', 'group');
    renderer.domElement.setAttribute('aria-label', 'แผนที่ 3D กดลูกศรซ้ายหรือขวาเพื่อเลือก node');

    const resize = () => { camera.aspect = mount.clientWidth / Math.max(mount.clientHeight, 1); camera.updateProjectionMatrix(); renderer.setSize(mount.clientWidth, mount.clientHeight); };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const animate = (time: number) => {
      frame = requestAnimationFrame(animate);
      const currentPreset = presetRef.current;
      const target = currentPreset === 'work4' ? new THREE.Vector3(-1.5, -0.8, 4.5) : currentPreset === 'work9' ? new THREE.Vector3(1.5, -0.8, 4.5) : new THREE.Vector3(0, 0, 0);
      if (prefersReducedMotion) controls.target.copy(target);
      else controls.target.lerp(target, 0.035);
      const wanted = currentPreset === 'work4' ? new THREE.Vector3(4.8, 2.2, 7.2) : currentPreset === 'work9' ? new THREE.Vector3(-3.5, 2.4, 7.4) : new THREE.Vector3(10, 8.5, 12);
      if (prefersReducedMotion) camera.position.copy(wanted);
      else {
        camera.position.lerp(wanted, 0.025);
        particles.forEach((particle, index) => {
          const cycle = ((time * 0.00012) + particle.userData.offset + index * 0.011) % 1;
          const from = index % 2 === 0 ? centers[index % centers.length].position : hub.position;
          const to = index % 2 === 0 ? hub.position : executionNodes[index % executionNodes.length].position;
          particle.position.lerpVectors(new THREE.Vector3(...from), new THREE.Vector3(...to), cycle);
        });
      }
      objectById.forEach((object, id) => { object.scale.setScalar(id === selectedRef.current ? 1.22 : 1); });
      controls.update();
      renderer.render(scene, camera);
    };
    animate(0);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); renderer.domElement.removeEventListener('pointerup', handleClick); renderer.domElement.removeEventListener('keydown', handleKeyDown); controls.dispose(); renderer.dispose(); mount.removeChild(renderer.domElement); };
  }, [onSelect]);

  return <div ref={mountRef} className="architecture-canvas" aria-label="Interactive 3D CRD architecture map" />;
}

export default function ArchitecturePreviewPage() {
  const [selected, setSelected] = useState<MapNode>(allNodes.find((node) => node.kind === 'hub')!);
  const [preset, setPreset] = useState<ViewPreset>('overview');
  const [sceneKey, setSceneKey] = useState(0);

  return (
    <main className="architecture-page">
      <div className="architecture-noise" />
      <header className="architecture-header">
        <div>
          <div className="architecture-kicker"><span className="pulse-dot" /> SYSTEM ARCHITECTURE / PREVIEW</div>
          <h1>CRD <span>coordination map</span></h1>
          <p>ภาพรวมเส้นทางข้อมูลจากศูนย์ประสานงานสู่ execution layer · <strong>[SAMPLE DATA]</strong></p>
        </div>
        <div className="architecture-legend"><span><i className="legend-dot cyan" /> input layer</span><span><i className="legend-dot green" /> execution layer</span><span><i className="legend-dot violet" /> service surface</span></div>
      </header>

      <section className="architecture-toolbar" aria-label="Map controls">
        <div className="crd-waterdrop-track" role="group" aria-label="เลือกมุมมองแผนที่">
          {([['overview', 'Overview'], ['work4', 'WORK 4'], ['work9', 'WORK 9']] as const).map(([value, label]) => <button key={value} type="button" className="crd-waterdrop-pill" aria-pressed={preset === value} onClick={() => setPreset(value)}>{label}</button>)}
        </div>
        <button type="button" className="reset-button" onClick={() => { setPreset('overview'); setSceneKey((key) => key + 1); }}><RotateCcw size={16} aria-hidden="true" /> Reset camera</button>
      </section>

      <section className="architecture-stage">
        <ArchitectureScene key={sceneKey} preset={preset} onSelect={setSelected} selectedId={selected.id} />
        <div className="stage-label input-label"><span>01</span> INPUT LAYER</div>
        <div className="stage-label execution-label"><span>02</span> EXECUTION LAYER</div>
        <div className="interaction-hint">ลากเพื่อหมุน · scroll เพื่อซูม · คลิก node หรือใช้ปุ่มลูกศรเพื่อดูรายละเอียด</div>
        <aside className="node-card bento-card" aria-live="polite">
          <div className="node-card-top"><span className={`node-status ${selected.status ?? 'ready'}`} /> <span>{selected.kind.toUpperCase()} NODE</span><span className="sample-chip">SAMPLE</span></div>
          <h2>{selected.label}</h2>
          <p>{selected.detail}</p>
          <div className="node-meta">{selected.meta}</div>
          <div className="node-card-footer"><span>NODE ID</span><code>{selected.id}</code></div>
        </aside>
      </section>

      <footer className="architecture-footer"><span><b>CRD SYSTEM FLOW</b> · interactive topology preview</span><span>All entities shown are fictional sample records</span></footer>
    </main>
  );
}
