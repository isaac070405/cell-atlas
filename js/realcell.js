// Cutaway of one real cell: meshes built by scripts/build-real-cell.py from the OpenOrganelle
// jrc_jurkat-1 FIB-SEM segmentation. Positions and shapes are measured; colours are chosen for reading.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// mesh name → [colour, part id in data/tissues.json]
export const PARTS = {
  pm: ['#E3A93C', 'membrane'], nucleus: ['#C4AEE8', 'nucleoplasm'], ne: ['#6B3FA8', 'envelope'], np: ['#F2E8FF', 'pore'],
  chrom: ['#8A62C4', 'chromatin'], nucleolus: ['#4A1E7A', 'nucleolus'], er: ['#4A86D8', 'er'], golgi: ['#EC5C93', 'golgi'],
  mito: ['#F6C98A', 'mito'], mitomem: ['#EE7422', 'mito'], endo: ['#86B93A', 'endosome'], ld: ['#F1CF2F', 'lipid'],
  lyso: ['#C9E265', 'lysosome'], vesicle: ['#F7A8C4', 'vesicle'], mt: ['#8FBF9F', 'microtubule'], cent: ['#35B4DE', 'centriole'], ribo: ['#C23A55', 'ribosome'],
};

export async function createRealCell(host, { base = 'data/realcell/jurkat', label = k => k, onPick = () => {} } = {}) {
  const get = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
  const [meta, bin] = await Promise.all([get(`${base}.json`).then(r => r.json()), get(`${base}.bin`).then(r => r.arrayBuffer())]);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor('#0D141A');
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(-4, 6, 8); scene.add(sun);

  const unit = meta.half / 32767, meshes = [];
  const positions = ([offset, count]) => {
    const q = new Int16Array(bin, offset, count * 3), p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) p[i] = q[i] * unit;
    return new THREE.BufferAttribute(p, 3);
  };
  // The membrane shell is one mesh: gold on the cut rim and outside, dark cytosol on the faces that look into the cell
  function paintMembrane(mesh) {
    const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal;
    g.computeBoundingBox();
    const mid = g.boundingBox.getCenter(new THREE.Vector3()), top = g.boundingBox.max.z;
    const gold = new THREE.Color(PARTS.pm[0]), cytosol = new THREE.Color('#1D4B55'), colors = new Float32Array(p.count * 3);
    const v = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const inward = d.fromBufferAttribute(n, i).dot(v.sub(mid)) < 0 && p.getZ(i) < top - 0.08;
      (inward ? cytosol : gold).toArray(colors, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    mesh.material.vertexColors = true;
    mesh.material.color.set('#ffffff');
    mesh.userData.color = '#ffffff';
  }
  for (const [name, part] of Object.entries(meta.parts)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', positions(part.v));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, part.i[0], part.i[1]).slice(), 1));
    g.computeVertexNormals();
    const [color, key] = PARTS[name];
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.02, side: THREE.DoubleSide }));
    mesh.userData = { key, color };
    if (name === 'pm') paintMembrane(mesh);
    meshes.push(mesh); scene.add(mesh);
  }
  // Ribosomes: one sphere per detected particle, drawn larger than life (60 nm) so it can be seen
  const at = positions(meta.ribo.v);
  const ribo = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: PARTS.ribo[0] }), at.count);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < at.count; i++) ribo.setMatrixAt(i, m4.makeTranslation(at.getX(i), at.getY(i), at.getZ(i)));
  ribo.userData = { key: 'ribosome', color: PARTS.ribo[0] };
  meshes.push(ribo); scene.add(ribo);

  const controls = new OrbitControls(camera, renderer.domElement);
  const box = new THREE.Box3().setFromObject(meshes.find(m => m.userData.key === 'membrane'));
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const draw = () => renderer.render(scene, camera);
  controls.addEventListener('change', draw);
  function reset() {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(size.y / 2 / t, size.x / 2 / t / camera.aspect) * 1.12;
    controls.target.copy(mid);
    camera.position.set(mid.x, mid.y - d * 0.16, box.max.z + d);
    controls.update(); draw();
  }
  let framed = false;
  new ResizeObserver(() => {
    const w = host.clientWidth || 800, h = host.clientHeight || 600;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (!framed) { framed = true; reset(); } else draw();
  }).observe(host);

  const tip = document.createElement('div');
  tip.className = 'realcell-tip'; tip.hidden = true; host.appendChild(tip);
  const ray = new THREE.Raycaster();
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    return ray.intersectObjects(meshes.filter(m => m.visible), false)[0]?.object.userData.key ?? null;
  }
  let down = null, pending = false;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; tip.hidden = true; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) onPick(pick(e));
    down = null;
  });
  renderer.domElement.addEventListener('pointermove', e => {
    if (down || pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const key = pick(e), r = host.getBoundingClientRect();
      tip.hidden = !key;
      if (key) { tip.textContent = label(key); tip.style.left = `${e.clientX - r.left}px`; tip.style.top = `${e.clientY - r.top}px`; }
    });
  });
  renderer.domElement.addEventListener('pointerleave', () => { tip.hidden = true; });

  function select(key) {
    for (const m of meshes) {
      const off = key && m.userData.key !== key;
      m.material.color.set(m.userData.color);
      if (off) m.material.color.lerp(new THREE.Color('#0D141A'), 0.75);
    }
    draw();
  }
  return { meta, select, reset, draw };
}
