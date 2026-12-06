import { Mesh, MeshBuilder, TransformNode, Vector3, VertexData } from '@babylonjs/core';
import { createBuilder } from './geometry.mjs';

function buildEnemyParts(scene, materials, kind) {
  const builder = createBuilder(scene, materials);
  const bone = kind === 1 ? 'cloth' : kind === 2 ? 'iron' : 'bone';
  builder.sphere({ size: [0.32, 0.32, 0.3], at: [0, 1.6, 0], material: kind === 2 ? 'iron' : 'bone' });
  builder.box({ size: [0.25, 0.1, 0.22], at: [0, 1.41, 0.025], material: 'bone' });
  for (const x of [-0.085, 0.085]) {
    builder.sphere({ size: [0.11, 0.09, 0.04], at: [x, 1.6, 0.145], material: 'black' });
    builder.sphere({ size: [0.032, 0.025, 0.025], at: [x, 1.6, 0.17], material: 'ember' });
  }
  builder.box({ size: [0.055, 0.06, 0.03], at: [0, 1.52, 0.16], material: 'black' });
  for (let tooth = 0; tooth < 5; tooth++) builder.box({
    size: [0.025, 0.04, 0.04], at: [(tooth - 2) * 0.04, 1.45, 0.14], material: 'bone',
  });
  builder.cylinder({ diameter: 0.09, height: 0.42, at: [0, 1.15, -0.04], material: 'bone' });
  for (let index = 0; index < 4; index++) {
    builder.sphere({ size: [0.48 - index * 0.045, 0.055, 0.26], at: [0, 1.29 - index * 0.09, 0], material: bone });
  }
  if (kind !== 0) {
    builder.cylinder({ diameter: 0.52, top: 0.42, height: 0.58, at: [0, 1.07, 0], material: bone });
    builder.box({ size: [0.11, 0.55, 0.27], at: [0, 1.08, 0.03], material: 'gold' });
  }
  builder.box({ size: [0.38, 0.16, 0.25], at: [0, 0.83, 0], material: 'leather' });
  builder.box({ size: [0.1, 0.11, 0.04], at: [0, 0.83, 0.145], material: 'gold' });
  const meshes = builder.finish();
  for (const mesh of meshes) {
    mesh.unfreezeWorldMatrix();
    mesh.isVisible = false;
  }
  return meshes;
}

function createLimbPrototype(scene, materials, isArm) {
  const builder = createBuilder(scene, materials);
  builder.cylinder({ diameter: isArm ? 0.075 : 0.095, height: 0.32, at: [0, -0.16, 0], material: 'bone' });
  builder.sphere({ size: [0.1, 0.1, 0.1], at: [0, -0.33, 0], material: 'bone' });
  builder.cylinder({ diameter: 0.06, height: 0.3, at: [0, -0.5, 0.015], material: 'bone' });
  builder.box({ size: isArm ? [0.1, 0.13, 0.08] : [0.14, 0.13, 0.26], at: [0, -0.7, 0.045], material: isArm ? 'bone' : 'leather' });
  const meshes = builder.finish();
  for (const mesh of meshes) { mesh.unfreezeWorldMatrix(); mesh.isVisible = false; }
  return meshes;
}

function attachInstances(prototypes, parent) {
  return prototypes.map(prototype => {
    const instance = prototype.createInstance(`${parent.name}-${prototype.name}`);
    instance.parent = parent;
    return instance;
  });
}

function createEnemyRig(scene, prototypes, enemy) {
  const root = new TransformNode(`enemy-${enemy.id}`, scene);
  const meshes = attachInstances(prototypes.bodies[enemy.kind], root);
  const limbs = [];
  for (const side of [-1, 1]) {
    const arm = new TransformNode('arm-pivot', scene);
    arm.parent = root;
    arm.position.set(side * 0.31, 1.3, 0);
    arm.rotation.z = side * 0.16;
    meshes.push(...attachInstances(prototypes.arms, arm));
    const leg = new TransformNode('leg-pivot', scene);
    leg.parent = root;
    leg.position.set(side * 0.13, 0.78, 0);
    meshes.push(...attachInstances(prototypes.legs, leg));
    limbs.push({ arm, leg, side });
  }
  const scale = enemy.kind === 2 ? 1.32 : 1;
  root.scaling.setAll(scale);
  return { root, limbs, meshes, scale };
}

export function createEnemies(scene, materials, shadows) {
  const prototypes = {
    bodies: [0, 1, 2].map(kind => buildEnemyParts(scene, materials, kind)),
    arms: createLimbPrototype(scene, materials, true),
    legs: createLimbPrototype(scene, materials, false),
  };
  const rigs = new Map();
  const falling = [];
  let previousTime = null;
  return {
    reset() {
      for (const rig of rigs.values()) rig.root.dispose();
      for (const corpse of falling) corpse.root.dispose();
      rigs.clear(); falling.length = 0; previousTime = null;
    },
    update(state, seconds) {
      const elapsed = previousTime === null ? 0 : Math.max(0, Math.min(0.1, seconds - previousTime));
      previousTime = seconds;
      const liveIds = new Set(state.enemies.map(enemy => enemy.id));
      for (const [id, rig] of rigs) if (!liveIds.has(id)) { falling.push({ root: rig.root, life: 0.65 }); rigs.delete(id); }
      for (let index = falling.length - 1; index >= 0; index--) {
        const corpse = falling[index];
        corpse.life -= elapsed;
        corpse.root.rotation.x = (1 - corpse.life / 0.65) * 1.5;
        corpse.root.position.y = -(1 - corpse.life / 0.65) * 0.2;
        if (corpse.life <= 0) { corpse.root.dispose(); falling.splice(index, 1); }
      }
      // PERF: Shared prototype geometry/materials enable hardware instancing across the horde.
      for (const enemy of state.enemies) {
        if (!rigs.has(enemy.id)) {
          const rig = createEnemyRig(scene, prototypes, enemy);
          for (const mesh of rig.meshes) shadows.addShadowCaster(mesh);
          rigs.set(enemy.id, rig);
        }
        const rig = rigs.get(enemy.id);
        const gait = Math.sin(seconds * (enemy.ice > 0 ? 3 : 6) + enemy.id);
        rig.root.position.set(enemy.x, Math.abs(gait) * 0.025, enemy.z);
        rig.root.rotation.set(enemy.hit > 0 ? -0.16 : 0, enemy.yaw, enemy.hit > 0 ? 0.08 : 0);
        const attacking = Math.hypot(enemy.x - state.player.x, enemy.z - state.player.z) < 1.5;
        for (const { arm, leg, side } of rig.limbs) {
          leg.rotation.x = gait * 0.38 * side;
          arm.rotation.x = attacking ? -1.1 + Math.sin(enemy.atk * 6) * 0.6 : -gait * 0.3 * side - 0.15;
        }
      }
    },
  };
}

function createBlade(scene, material) {
  const mesh = new Mesh('diamond-section-blade', scene);
  const positions = [];
  for (const [y, width] of [[0.2, 0.058], [1.15, 0.043], [1.45, 0]]) {
    positions.push(-width, y, 0, 0, y, 0.018, width, y, 0, 0, y, -0.018);
  }
  const indices = [];
  for (let row = 0; row < 2; row++) for (let side = 0; side < 4; side++) {
    const a = row * 4 + side;
    const b = row * 4 + (side + 1) % 4;
    indices.push(a, b, a + 4, b, b + 4, a + 4);
  }
  const normals = [];
  VertexData.ComputeNormals(positions, indices, normals);
  const vertices = new VertexData();
  vertices.positions = positions; vertices.indices = indices; vertices.normals = normals;
  vertices.applyToMesh(mesh);
  mesh.material = material;
  return mesh;
}

// Single authored prop assembly; the explicit parts keep proportions reviewable.
export function createWeapon(scene, materials, camera) {
  const root = new TransformNode('first-person-sword', scene);
  root.parent = camera;
  root.scaling.setAll(0.78);
  const builder = createBuilder(scene, materials);
  const blade = createBlade(scene, materials.steel);
  blade.parent = root;
  builder.box({ size: [0.48, 0.06, 0.095], at: [0, 0.17, 0], material: 'gold', parent: root, dynamic: true });
  for (const side of [-1, 1]) builder.sphere({
    size: [0.09, 0.07, 0.11], at: [side * 0.23, 0.18, 0], material: 'gold', parent: root, dynamic: true,
  });
  builder.cylinder({ diameter: 0.065, height: 0.28, at: [0, 0, 0], material: 'leather', parent: root, dynamic: true });
  for (let ring = 0; ring < 8; ring++) builder.cylinder({
    diameter: 0.071, height: 0.008, at: [0, -0.12 + ring * 0.034, 0], material: 'gold', parent: root, dynamic: true,
  });
  builder.sphere({ size: [0.11, 0.14, 0.085], at: [0, -0.22, 0], material: 'gold', parent: root, dynamic: true });
  builder.sphere({ size: [0.15, 0.17, 0.14], at: [0.025, -0.02, -0.08], material: 'leather', parent: root, dynamic: true });
  builder.cylinder({ diameter: 0.18, top: 0.14, height: 0.48, at: [0.08, -0.32, -0.13], rotation: [0, 0, 0.2], material: 'iron', parent: root, dynamic: true });
  for (let ring = 0; ring < 4; ring++) builder.box({
    size: [0.16, 0.035, 0.15], at: [0.05, -0.16 - ring * 0.08, -0.13], material: 'steel', parent: root, dynamic: true,
  });
  const sockets = [0, 1, 2].map(index => {
    const socket = MeshBuilder.CreatePolyhedron('weapon-socket', { type: 1, size: 0.025 }, scene);
    socket.parent = root; socket.position.set(0, 0.29 + index * 0.11, -0.026); socket.material = materials.gold;
    return socket;
  });
  for (const mesh of root.getChildMeshes()) { mesh.renderingGroupId = 2; mesh.isPickable = false; }
  return {
    sockets,
    update(state, seconds) {
      root.setEnabled(state.mode !== 'intro');
      const progress = state.attack > 0 ? 1 - state.attack / state.attackDuration : 0;
      const swing = Math.sin(progress * Math.PI);
      const bob = state.moving && state.mode === 'play' ? Math.sin(seconds * 10) * 0.018 : Math.sin(seconds * 1.8) * 0.006;
      root.position.set(0.44 - swing * 0.7, -0.48 + bob + swing * 0.07, 1.02 - swing * 0.13);
      root.rotation.set(-0.08 + swing * 0.35, -0.2 + swing * 0.3, -0.18 + swing * 1.6);
    },
  };
}
