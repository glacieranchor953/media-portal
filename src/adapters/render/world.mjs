import { Mesh, MeshBuilder, PointLight, Vector3, Color3, TransformNode } from '@babylonjs/core';
import { ARENA } from '../../config.mjs';
import { createBuilder, buildArch } from './geometry.mjs';

function buildHall(builder) {
  builder.box({ size: [26, 0.35, 42], at: [0, -0.2, 0], material: 'floor' });
  for (const side of [-1, 1]) {
    builder.box({ size: [0.6, 9, 42], at: [side * 13, 4.5, 0] });
    builder.box({ size: [0.25, 0.3, 42], at: [side * 12.62, 0.4, 0], material: 'trim' });
    builder.box({ size: [0.4, 0.28, 42], at: [side * 12.6, 5.2, 0], material: 'trim' });
  }
  builder.box({ size: [26, 13, 0.6], at: [0, 6.5, -21] });
  builder.box({ size: [26, 13, 0.6], at: [0, 6.5, 21] });
  for (const { x, z } of ARENA.pillars) {
    builder.box({ size: [1.45, 0.3, 1.45], at: [x, 0.15, z], material: 'trim' });
    builder.box({ size: [1.1, 0.3, 1.1], at: [x, 0.43, z], material: 'trim' });
    builder.cylinder({ diameter: 0.85, height: 5, at: [x, 2.9, z], material: 'stone', sides: 12 });
    for (const offset of [-0.36, 0.36]) builder.cylinder({
      diameter: 0.19, height: 4.8, at: [x + offset, 2.9, z - 0.25], material: 'trim',
    });
    builder.box({ size: [1.2, 0.35, 1.2], at: [x, 5.3, z], material: 'trim' });
  }
  for (const z of [-14, -6, 2, 10, 18]) {
    buildArch(builder, { z, width: 13.6, spring: 5.2, depth: 0.5 });
    for (const x of [-9.8, 9.8]) buildArch(builder, { x, z, width: 6, spring: 3.7 });
  }
  for (const side of [-1, 1]) for (const z of [-10, -2, 6, 14]) {
    buildArch(builder, { x: side * 6.8, z, width: 8, spring: 4.5, rotation: Math.PI / 2 });
  }
}

function buildVault(builder) {
  for (const z of [-17, -9, -1, 7, 15]) {
    for (let segment = 0; segment < 18; segment++) {
      if (z === 7 && segment > 4 && segment < 12) continue;
      const angle = (segment + 0.5) / 18 * Math.PI;
      builder.box({
        size: [1.24, 0.22, 7.95],
        at: [Math.cos(angle) * 7.03, 5.2 + Math.sin(angle) * 7.55, z],
        rotation: [0, 0, angle - Math.PI / 2], material: 'darkStone',
      });
    }
    for (const x of [-10, 10]) builder.box({ size: [6.3, 0.25, 7.95], at: [x, 7.2, z], material: 'darkStone' });
  }
}

function buildAltar(builder) {
  builder.box({ size: [9, 0.15, 6], at: [0, 0, -17], material: 'trim' });
  builder.box({ size: [5, 1.3, 2.2], at: [0, 0.65, -17], material: 'darkStone' });
  builder.box({ size: [5.3, 0.2, 2.5], at: [0, 1.4, -17], material: 'trim' });
  builder.box({ size: [1.8, 0.03, 2.52], at: [0, 1.52, -17], material: 'cloth' });
  builder.box({ size: [1.8, 1.2, 0.025], at: [0, 0.9, -15.73], material: 'cloth' });
  builder.box({ size: [0.08, 0.6, 0.04], at: [0, 0.94, -15.69], material: 'gold' });
  builder.box({ size: [0.45, 0.07, 0.04], at: [0, 1.05, -15.69], material: 'gold' });
  for (const x of [-2, -1.5, 1.5, 2]) {
    builder.cylinder({ diameter: 0.11, height: 0.45, at: [x, 1.8, -17], material: 'gold' });
    builder.sphere({ size: [0.08, 0.18, 0.08], at: [x, 2.1, -17], material: 'flameCore' });
  }
  builder.box({ size: [3.3, 5.8, 0.1], at: [0, 5.4, -20.64], material: 'moon' });
  buildArch(builder, { x: 0, z: -20.5, width: 3.7, spring: 6.5 });
  for (const x of [-1.65, -0.55, 0.55, 1.65]) builder.box({
    size: [0.12, 6.3, 0.25], at: [x, 5.3, -20.48], material: 'darkStone',
  });
  for (const y of [3.2, 5.3, 7.4]) builder.box({
    size: [3.6, 0.1, 0.25], at: [0, y, -20.45], material: 'darkStone',
  });
  builder.box({ size: [0.22, 2.2, 0.24], at: [0, 3, -19.7], material: 'gold' });
  builder.box({ size: [1.5, 0.2, 0.24], at: [0, 3.55, -19.7], material: 'gold' });
}

function buildDetails(builder) {
  for (const block of ARENA.blocks.slice(1)) {
    builder.box({ size: [2.6, 0.18, 0.76], at: [block.x, 0.65, block.z], material: 'wood' });
    builder.box({ size: [2.6, 0.6, 0.12], at: [block.x, 1.02, block.z + 0.32], material: 'wood' });
    for (const dx of [-1, 1]) builder.box({ size: [0.15, 0.65, 0.55], at: [block.x + dx, 0.3, block.z], material: 'wood' });
  }
  for (const x of [-12.5, 12.5]) for (const z of [-16, -8, 0, 8, 16]) {
    builder.box({ size: [0.04, 2.7, 1.05], at: [x, 3.8, z], material: 'cloth' });
    builder.box({ size: [0.08, 2, 0.065], at: [x - Math.sign(x) * 0.05, 3.8, z], material: 'gold' });
    builder.box({ size: [0.08, 0.065, 0.65], at: [x - Math.sign(x) * 0.05, 4.2, z], material: 'gold' });
  }
  for (let index = 0; index < 80; index++) {
    const x = (index % 2 ? -1 : 1) * (10.5 + Math.sin(index * 7.2) * 1.8);
    const z = Math.sin(index * 14.3) * 19;
    const size = 0.12 + (index % 5) * 0.075;
    builder.box({ size: [size * 1.8, size, size], at: [x, size / 2, z], rotation: [0.1, index, 0.1], material: 'trim' });
  }
  // Decorative nave inlays remain flush and do not create invisible collision steps.
  for (const x of [-4.5, 4.5]) builder.box({ size: [0.09, 0.012, 40], at: [x, -0.015, 0], material: 'gold' });
}

function buildBrazier(scene, builder, position) {
  const [x, z] = position;
  builder.cylinder({ diameter: 0.65, top: 0.4, height: 0.2, at: [x, 0.1, z], material: 'iron' });
  builder.cylinder({ diameter: 0.16, height: 1.5, at: [x, 0.9, z], material: 'iron' });
  builder.cylinder({ diameter: 0.35, top: 0.8, height: 0.3, at: [x, 1.65, z], material: 'iron' });
  builder.cylinder({ diameter: 0.78, height: 0.07, at: [x, 1.8, z], material: 'gold' });
  const flameRoot = new TransformNode('living-flame', scene);
  flameRoot.position.set(x, 2.14, z);
  return flameRoot;
}

function createFireLights(scene) {
  const lights = [];
  // PERF: Four local lights illuminate eight braziers; the moon owns the single shadow map.
  for (const [index, z] of [-13, -4, 5, 14].entries()) {
    const light = new PointLight('warm-firelight', new Vector3(index % 2 ? 4.5 : -4.5, 2.8, z), scene);
    light.diffuse = Color3.FromHexString('#ff9b44');
    light.intensity = 90;
    light.range = 15;
    lights.push(light);
  }
  return lights;
}

export function createWorld(scene, materials) {
  const builder = createBuilder(scene, materials);
  buildHall(builder);
  buildVault(builder);
  buildAltar(builder);
  buildDetails(builder);
  const flames = [];
  for (const z of [-14, -6, 2, 10]) for (const x of [-5.9, 5.9]) flames.push(buildBrazier(scene, builder, [x, z]));
  for (const root of flames) {
    const flame = MeshBuilder.CreatePlane('flame', { width: 0.75, height: 1.15 }, scene);
    flame.material = materials.flameSurface;
    flame.parent = root;
    flame.billboardMode = Mesh.BILLBOARDMODE_Y;
  }
  const lights = createFireLights(scene);
  const staticMeshes = builder.finish();
  const dust = MeshBuilder.CreateSphere('dust-prototype', { diameter: 0.018, segments: 4 }, scene);
  dust.material = materials.gold;
  dust.isVisible = false;
  const motes = Array.from({ length: 42 }, (_, index) => {
    const mesh = dust.createInstance(`dust-${index}`);
    mesh.position.set(Math.sin(index * 13) * 7, 0.3 + index % 7, Math.cos(index * 9) * 19);
    return mesh;
  });
  return {
    staticMeshes,
    update(seconds) {
      flames.forEach((flame, index) => {
        flame.scaling.y = 1 + Math.sin(seconds * 8 + index) * 0.13;
        flame.rotation.z = Math.sin(seconds * 6 + index) * 0.08;
      });
      lights.forEach((light, index) => { light.intensity = 90 + Math.sin(seconds * 5.6 + index) * 3; });
      motes.forEach((mote, index) => { mote.position.y = 0.6 + ((seconds * 0.08 + index * 0.71) % 6); });
    },
  };
}
