import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildModel, applyStudio, disposeStudio, frameCamera, disposeObject } from './models.js';

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Viewer3D({ modelId, opts, height = 260, autoRotate = true, spinProps = true, className }) {
  const hostRef = useRef(null);
  const apiRef = useRef(null);
  const flags = useRef({ autoRotate, spinProps });
  const [failed, setFailed] = useState(false);
  const optsKey = JSON.stringify(opts || {});
  flags.current = { autoRotate, spinProps };

  // renderer / scene lifetime
  useEffect(() => {
    const host = hostRef.current; if (!host) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    } catch (e) { setFailed(true); return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement; canvas.style.display = 'block'; canvas.style.width = '100%'; canvas.style.height = '100%'; canvas.style.touchAction = 'none';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 1000);
    const studio = applyStudio(scene, renderer);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false; controls.autoRotateSpeed = 1.6;
    const st = { model: null, spinners: [], visible: true, tabVisible: !document.hidden, raf: 0, last: performance.now(), size: [0, 0], dirty: true };
    const reduced = reducedMotion();

    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      if (w === st.size[0] && h === st.size[1]) return; st.size = [w, h];
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (st.model) refit(false); renderer.render(scene, camera);
    };
    const refit = (resetView) => {
      const box = new THREE.Box3().setFromObject(st.model);
      const prevDir = resetView ? new THREE.Vector3(1, 0.75, 1.1) : camera.position.clone().sub(controls.target);
      const { center, dist } = frameCamera(camera, box, prevDir.toArray());
      controls.target.copy(center); controls.minDistance = dist * 0.35; controls.maxDistance = dist * 2.2; controls.update();
      studio.fit(box);
    };
    const loop = (now) => {
      st.raf = 0;
      if (!st.visible || !st.tabVisible) return;
      const dt = Math.min(0.1, (now - st.last) / 1000); st.last = now;
      const f = flags.current, anim = !reduced;
      controls.autoRotate = f.autoRotate && anim;
      if (anim && f.spinProps) st.spinners.forEach((o) => { o.rotation.y += o.userData.spin * dt * 28; });
      controls.update();
      renderer.render(scene, camera);
      st.raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!st.raf && st.visible && st.tabVisible) { st.last = performance.now(); st.raf = requestAnimationFrame(loop); } };
    controls.addEventListener('change', () => { st.dirty = true; if (!st.raf) renderer.render(scene, camera); });


    const setModel = (id, o) => {
      if (st.model) { scene.remove(st.model); disposeObject(st.model); }
      st.model = buildModel(id, o || {});
      scene.add(st.model);
      st.spinners = []; st.model.traverse((x) => { if (x.userData.spin) st.spinners.push(x); });
      st.size = [0, 0]; resize(); refit(true);
      renderer.render(scene, camera); kick();
    };
    const ro = new ResizeObserver(() => { resize(); if (!st.raf) renderer.render(scene, camera); }); ro.observe(host);
    const io = new IntersectionObserver((es) => { st.visible = es[0].isIntersecting; if (st.visible) kick(); });
    io.observe(host);
    const onVis = () => { st.tabVisible = !document.hidden; if (st.tabVisible) kick(); };
    document.addEventListener('visibilitychange', onVis);
    const onLost = (e) => { e.preventDefault(); setFailed(true); };
    canvas.addEventListener('webglcontextlost', onLost);

    apiRef.current = { setModel, kick };
    setModel(modelId, opts);
    resize();

    return () => {
      apiRef.current = null;
      cancelAnimationFrame(st.raf); st.visible = false;
      ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis); canvas.removeEventListener('webglcontextlost', onLost);
      controls.dispose();
      if (st.model) { scene.remove(st.model); disposeObject(st.model); }
      scene.traverse((o) => { if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      disposeStudio(renderer);
      renderer.dispose(); renderer.forceContextLoss();
      if (canvas.parentNode === host) host.removeChild(canvas);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // rebuild on model / option change
  useEffect(() => { if (apiRef.current) apiRef.current.setModel(modelId, opts); /* eslint-disable-next-line */ }, [modelId, optsKey]);

  return (
    <div ref={hostRef} className={className} style={{ position: 'relative', width: '100%', height, overflow: 'hidden' }}>
      {failed && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f4f4f5', border: '1px solid #e4e4e7', borderRadius: 12, color: '#71717a', fontSize: 13 }}>
          3D view not available
        </div>
      )}
    </div>
  );
}
