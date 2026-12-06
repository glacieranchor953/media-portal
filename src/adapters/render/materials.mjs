import { Color3, DynamicTexture, PBRMaterial, StandardMaterial, Texture, RawCubeTexture, Engine } from '@babylonjs/core';
import { encodeNormalMap } from '../../utils/normal-map.mjs';

function createSeededNoise(seed) {
  let cursor = seed;
  return () => { cursor = (cursor * 1664525 + 1013904223) >>> 0; return cursor / 4294967296; };
}

function paintStone(context, floor) {
  const random = createSeededNoise(floor ? 413 : 627);
  const size = 512;
  const columns = floor ? 4 : 5;
  const rows = floor ? 4 : 8;
  context.fillStyle = '#292b2a';
  context.fillRect(0, 0, size, size);
  for (let row = -1; row <= rows; row++) {
    for (let column = -1; column <= columns; column++) {
      const width = size / columns;
      const height = size / rows;
      const x = column * width + (row % 2 ? width / 2 : 0);
      const y = row * height;
      const shade = 83 + random() * 45;
      context.fillStyle = `rgb(${shade + 8},${shade + 6},${shade})`;
      context.beginPath();
      context.roundRect(x + 2, y + 2, width - 4, height - 4, 3 + random() * 3);
      context.fill();
      context.strokeStyle = '#c9c0a53a';
      context.lineWidth = 2;
      context.stroke();
      context.strokeStyle = '#171d2090';
      context.beginPath();
      context.moveTo(x + width * 0.65, y + 2);
      context.lineTo(x + width * 0.6, y + height * 0.3);
      context.lineTo(x + width * 0.8, y + height * 0.55);
      context.stroke();
    }
  }
  // PERF: Surface grain is baked once into an offline texture, never drawn per frame.
  for (let index = 0; index < 26000; index++) {
    context.fillStyle = random() > 0.5 ? '#e6d9bc14' : '#121d201c';
    context.fillRect(random() * size, random() * size, 1 + random() * 4, 1 + random() * 3);
  }
}

function createStoneTextures(scene, floor) {
  const albedo = new DynamicTexture(floor ? 'flagstone-color' : 'masonry-color', 512, scene, true);
  const relief = new DynamicTexture(floor ? 'flagstone-relief' : 'masonry-relief', 512, scene, true);
  paintStone(albedo.getContext(), floor);
  relief.getContext().filter = 'blur(2px) grayscale(1)';
  relief.getContext().drawImage(albedo.getContext().canvas, 0, 0);
  const heightImage = relief.getContext().getImageData(0, 0, 512, 512);
  heightImage.data.set(encodeNormalMap({ width: 512, height: 512, pixels: heightImage.data }));
  relief.getContext().putImageData(heightImage, 0, 0);
  relief.gammaSpace = false;
  for (const texture of [albedo, relief]) {
    texture.wrapU = texture.wrapV = Texture.WRAP_ADDRESSMODE;
    texture.uScale = floor ? 6.5 : 1.4;
    texture.vScale = floor ? 10.5 : 1.4;
    texture.update();
  }
  relief.level = 0.04;
  return { albedo, relief };
}

function createStoneMaterial(scene, floor) {
  const textures = createStoneTextures(scene, floor);
  const material = new PBRMaterial(floor ? 'aged-flagstone' : 'ash-limestone', scene);
  material.albedoTexture = textures.albedo;
  material.bumpTexture = textures.relief;
  material.metallic = 0;
  material.roughness = floor ? 0.72 : 0.9;
  material.maxSimultaneousLights = 6;
  return material;
}

function createFlameMaterial(scene) {
  const texture = new DynamicTexture('painted-flame', { width: 128, height: 256 }, scene, false);
  const context = texture.getContext();
  context.clearRect(0, 0, 128, 256);
  const gradient = context.createLinearGradient(0, 240, 0, 10);
  gradient.addColorStop(0, '#fff5c8');
  gradient.addColorStop(0.3, '#ffcc68');
  gradient.addColorStop(0.6, '#f87f20e0');
  gradient.addColorStop(1, '#f06a0800');
  context.fillStyle = gradient;
  context.shadowColor = '#ff8c28';
  context.shadowBlur = 12;
  context.beginPath();
  context.moveTo(64, 250);
  context.bezierCurveTo(5, 230, 16, 150, 37, 117);
  context.bezierCurveTo(21, 185, 63, 142, 57, 94);
  context.bezierCurveTo(50, 53, 88, 44, 77, 9);
  context.bezierCurveTo(108, 69, 65, 116, 87, 156);
  context.bezierCurveTo(108, 144, 103, 126, 108, 117);
  context.bezierCurveTo(130, 203, 110, 243, 64, 250);
  context.fill();
  texture.hasAlpha = true;
  texture.update();
  const material = new StandardMaterial('animated-flame-surface', scene);
  material.emissiveTexture = texture;
  material.opacityTexture = texture;
  material.disableLighting = true;
  material.backFaceCulling = false;
  return material;
}

function makeMaterial(scene, options) {
  const material = new PBRMaterial(options.name, scene);
  material.albedoColor = Color3.FromHexString(options.color);
  material.metallic = options.metallic ?? 0;
  material.roughness = options.roughness ?? 0.85;
  material.maxSimultaneousLights = 6;
  return material;
}

export function makeGlow(scene, options) {
  const material = new StandardMaterial(options.name, scene);
  material.diffuseColor = Color3.FromHexString(options.color);
  material.emissiveColor = material.diffuseColor.scale(options.strength ?? 1);
  material.disableLighting = true;
  material.alpha = options.alpha ?? 1;
  return material;
}

function createEnvironment(scene) {
  const size = 32;
  const faces = Array.from({ length: 6 }, (_, face) => {
    const pixels = new Uint8Array(size * size * 3);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const height = face === 2 ? 1 : face === 3 ? 0.1 : 1 - y / size;
      const offset = (y * size + x) * 3;
      pixels[offset] = 48 + height * 65;
      pixels[offset + 1] = 53 + height * 70;
      pixels[offset + 2] = 58 + height * 83;
    }
    return pixels;
  });
  const environment = new RawCubeTexture(scene, faces, size, Engine.TEXTUREFORMAT_RGB, Engine.TEXTURETYPE_UNSIGNED_BYTE, true);
  environment.name = 'offline-studio-environment';
  scene.environmentTexture = environment;
  scene.environmentIntensity = 0.48;
}

export function createMaterials(scene) {
  createEnvironment(scene);
  const stone = createStoneMaterial(scene, false);
  const trim = makeMaterial(scene, { name: 'cut-limestone', color: '#c3b79f' });
  trim.albedoTexture = stone.albedoTexture;
  const darkStone = makeMaterial(scene, { name: 'shadowed-stone', color: '#777976' });
  darkStone.albedoTexture = stone.albedoTexture;
  return {
    stone, floor: createStoneMaterial(scene, true), trim, darkStone,
    iron: makeMaterial(scene, { name: 'blackened-iron', color: '#343d43', metallic: 0.75, roughness: 0.38 }),
    steel: makeMaterial(scene, { name: 'tempered-steel', color: '#a7b8c1', metallic: 0.88, roughness: 0.24 }),
    edge: makeMaterial(scene, { name: 'honed-edge', color: '#d3d9d5', metallic: 0.82, roughness: 0.18 }),
    gold: makeMaterial(scene, { name: 'aged-brass', color: '#a18650', metallic: 0.74, roughness: 0.36 }),
    wood: makeMaterial(scene, { name: 'old-oak', color: '#392b22', roughness: 0.86 }),
    leather: makeMaterial(scene, { name: 'worn-leather', color: '#352b24', roughness: 0.9 }),
    cloth: makeMaterial(scene, { name: 'oxblood-cloth', color: '#422b2c' }),
    bone: makeMaterial(scene, { name: 'weathered-bone', color: '#b0aa8f', roughness: 0.82 }),
    black: makeMaterial(scene, { name: 'eye-socket', color: '#0c1416' }),
    flame: makeGlow(scene, { name: 'amber-flame', color: '#ff9b37', strength: 2.1 }),
    flameSurface: createFlameMaterial(scene),
    flameCore: makeGlow(scene, { name: 'flame-heart', color: '#ffe4ac', strength: 2.4 }),
    moon: makeGlow(scene, { name: 'cold-window', color: '#7596ab', strength: 0.8 }),
    ember: makeGlow(scene, { name: 'ember-eye', color: '#e6a064', strength: 1.3 }),
  };
}
