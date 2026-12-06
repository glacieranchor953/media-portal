import { Mesh, MeshBuilder, TransformNode } from '@babylonjs/core';

function createStatusRig(scene, materials) {
  const root = new TransformNode('element-status', scene);
  const fire = [-0.22, 0.22].map(x => {
    const mesh = MeshBuilder.CreatePlane('burning-enemy', { width: 0.6, height: 1.35 }, scene);
    mesh.material = materials.flame;
    mesh.parent = root;
    mesh.position.set(x, 0.7, 0);
    mesh.billboardMode = Mesh.BILLBOARDMODE_Y;
    return mesh;
  });
  const frost = MeshBuilder.CreateTorus('frost-bind', { diameter: 0.9, thickness: 0.035, tessellation: 28 }, scene);
  frost.parent = root;
  frost.position.y = 0.35;
  frost.material = materials.ice;
  return { root, fire, frost };
}

export function createStatusEffects(scene, materials) {
  const rigs = new Map();
  return {
    reset() { for (const rig of rigs.values()) rig.root.dispose(); rigs.clear(); },
    update(state) {
      const active = new Set();
      for (const enemy of state.enemies) {
        if (enemy.burn <= 0 && enemy.ice <= 0) continue;
        active.add(enemy.id);
        if (!rigs.has(enemy.id)) rigs.set(enemy.id, createStatusRig(scene, materials));
        const rig = rigs.get(enemy.id);
        rig.root.position.set(enemy.x, 0, enemy.z);
        rig.fire.forEach((mesh, index) => {
          mesh.setEnabled(enemy.burn > 0);
          mesh.scaling.y = 0.9 + Math.sin(state.time * 10 + index) * 0.15;
        });
        rig.frost.setEnabled(enemy.ice > 0);
        rig.frost.rotation.x = Math.sin(state.time * 3) * 0.15;
      }
      for (const [id, rig] of rigs) if (!active.has(id)) { rig.root.dispose(); rigs.delete(id); }
    },
  };
}
