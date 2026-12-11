import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { buildModel, applyStudio, frameCamera, disposeObject } from './models.js';

let shared = null; // { renderer, scene, camera, studio } | false
const cache = new Map();

function init() {
  if (shared !== null) return shared;
  if (typeof document === 'undefined') return (shared = false);
  try {
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 1000);
    shared = { renderer, scene, camera, studio: applyStudio(scene, renderer) };
  } catch (e) { shared = false; }
  return shared;
}

export function renderThumb(id, opts = {}, size = 160) {
  const key = `${id}|${JSON.stringify(opts || {})}|${size}`;
  if (cache.has(key)) return cache.get(key);
  const s = init(); if (!s) return null;
  let url = null;
  try {
    const model = buildModel(id, opts || {});
    s.scene.add(model);
    s.renderer.setSize(size, size, false); s.camera.aspect = 1; s.camera.updateProjectionMatrix();
    const box = new THREE.Box3().setFromObject(model);
    frameCamera(s.camera, box, [1, 0.8, 1.15], 0.9); s.studio.fit(box);
    s.renderer.render(s.scene, s.camera);
    url = s.renderer.domElement.toDataURL('image/png');
    s.scene.remove(model); disposeObject(model);
  } catch (e) { url = null; }
  if (url) cache.set(key, url);
  return url;
}

export function useThumb(id, opts, size = 160) {
  const key = `${id}|${JSON.stringify(opts || {})}|${size}`;
  const [url, setUrl] = useState(() => cache.get(key) || null);
  useEffect(() => {
    if (cache.has(key)) { setUrl(cache.get(key)); return undefined; }
    setUrl(null);
    const t = setTimeout(() => setUrl(renderThumb(id, opts, size)), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return url;
}
