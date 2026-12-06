import { MeshBuilder, Vector3, Color3, TransformNode } from '@babylonjs/core';
import { GEMS } from '../../config.mjs';
import { makeGlow } from './materials.mjs';
import { createStatusEffects } from './status.mjs';

export function createEffects(scene, materials) {
  const gemMaterials = GEMS.map(gem => makeGlow(scene, { name: gem.kind, color: gem.color, strength: 1.5 }));
  const xpMaterial = makeGlow(scene, { name: 'souls', color: '#afd3c3', strength: 1.2 });
  const healthMaterial = makeGlow(scene, { name: 'life-ember', color: '#dc6460' });
  const dropMeshes = new Map();
  const transient = [];
  const root = new TransformNode('transient-effects', scene);
  const statuses = createStatusEffects(scene, { flame: materials.flameSurface, ice: gemMaterials[1] });

  function spawnSparks(event) {
    for (let index = 0; index < (event.type === 'kill' ? 9 : 5); index++) {
      const mesh = MeshBuilder.CreateBox('impact-spark', { size: 0.025 }, scene);
      mesh.material = event.type === 'kill' ? xpMaterial : materials.flameCore;
      mesh.parent = root;
      mesh.position.set(event.x, 0.8 + Math.random() * 0.5, event.z);
      transient.push({ mesh, life: 0.35 + Math.random() * 0.35, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, vy: 1.3 });
    }
  }
  function spawnLightning(event) {
    const points = Array.from({ length: 7 }, (_, index) => {
      const amount = index / 6;
      return new Vector3(event.from.x + (event.to.x - event.from.x) * amount,
        1 + Math.sin(index * 4) * 0.2, event.from.z + (event.to.z - event.from.z) * amount);
    });
    const mesh = MeshBuilder.CreateLines('chain-lightning', { points }, scene);
    mesh.color = Color3.FromHexString('#c2b2ff');
    mesh.parent = root;
    transient.push({ mesh, life: 0.2, vx: 0, vy: 0, vz: 0 });
  }
  return {
    gemMaterials,
    reset() {
      for (const mesh of dropMeshes.values()) mesh.dispose();
      for (const effect of transient) effect.mesh.dispose();
      dropMeshes.clear(); transient.length = 0;
      statuses.reset();
    },
    consume(events) {
      for (const event of events) {
        if (event.type === 'hit' || event.type === 'kill') spawnSparks(event);
        if (event.type === 'lightning') spawnLightning(event);
      }
    },
    update(state, timing) {
      statuses.update(state);
      const liveIds = new Set(state.drops.map(drop => drop.id));
      for (const [id, mesh] of dropMeshes) if (!liveIds.has(id)) { mesh.dispose(); dropMeshes.delete(id); }
      for (const drop of state.drops) {
        if (!dropMeshes.has(drop.id)) {
          const mesh = MeshBuilder.CreatePolyhedron('loot', { type: 1, size: drop.type === 'gem' ? 0.14 : 0.055 }, scene);
          mesh.material = drop.type === 'gem' ? gemMaterials[drop.gem] : drop.type === 'xp' ? xpMaterial : healthMaterial;
          dropMeshes.set(drop.id, mesh);
        }
        const mesh = dropMeshes.get(drop.id);
        mesh.position.set(drop.x, 0.25 + Math.sin(timing.time * 2.5 + drop.id) * 0.055, drop.z);
        mesh.rotation.y = timing.time + drop.id;
      }
      for (let index = transient.length - 1; index >= 0; index--) {
        const effect = transient[index];
        effect.life -= timing.delta;
        if (effect.life <= 0) { effect.mesh.dispose(); transient.splice(index, 1); continue; }
        effect.mesh.position.addInPlaceFromFloats(effect.vx * timing.delta, effect.vy * timing.delta, effect.vz * timing.delta);
        effect.vy -= timing.delta * 3;
        effect.mesh.scaling.setAll(Math.min(1, effect.life * 5));
      }
    },
  };
}
