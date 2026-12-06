import {
  Engine, Scene, Color3, Color4, Vector3, FreeCamera, HemisphericLight,
  DirectionalLight, ShadowGenerator, DefaultRenderingPipeline, ImageProcessingConfiguration, SceneInstrumentation,
} from '@babylonjs/core';
import { GAME } from '../../config.mjs';
import { createMaterials } from './materials.mjs';
import { createWorld } from './world.mjs';
import { createEnemies, createWeapon } from './characters.mjs';
import { createEffects } from './effects.mjs';

function configureLighting(scene) {
  scene.clearColor = new Color4(0.07, 0.1, 0.13, 1);
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogColor = new Color3(0.09, 0.115, 0.125);
  scene.fogDensity = 0.018;
  const ambient = new HemisphericLight('night-sky', new Vector3(0, 1, 0), scene);
  ambient.diffuse = Color3.FromHexString('#a2bed3');
  ambient.groundColor = Color3.FromHexString('#393229');
  ambient.intensity = 0.38;
  const moon = new DirectionalLight('moon-through-ruins', new Vector3(0.32, -0.85, 0.42), scene);
  moon.position.set(-12, 20, -24);
  moon.diffuse = Color3.FromHexString('#b0c8e0');
  moon.intensity = 1.8;
  moon.shadowMinZ = 1; moon.shadowMaxZ = 65;
  const shadows = new ShadowGenerator(GAME.shadowResolution, moon);
  shadows.usePercentageCloserFiltering = true;
  shadows.filteringQuality = ShadowGenerator.QUALITY_LOW;
  shadows.bias = 0.001;
  shadows.normalBias = 0.035;
  shadows.setDarkness(0.25);
  return shadows;
}

function configurePipeline(scene, camera) {
  const pipeline = new DefaultRenderingPipeline('cinematic-color', true, scene, [camera]);
  pipeline.fxaaEnabled = true;
  pipeline.bloomEnabled = true;
  pipeline.bloomThreshold = 1.1;
  pipeline.bloomWeight = 0.18;
  pipeline.bloomKernel = 32;
  pipeline.imageProcessing.toneMappingEnabled = true;
  pipeline.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  pipeline.imageProcessing.exposure = 1.25;
  pipeline.imageProcessing.contrast = 1.08;
  pipeline.imageProcessing.vignetteEnabled = true;
  pipeline.imageProcessing.vignetteWeight = 1.3;
}

/** The only public graphics boundary: state in, rendered frames out.
 * Composition exceeds 40 lines to keep the owned GPU resources and their lifecycle together.
 */
export function createRenderer(canvas) {
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, powerPreference: 'high-performance' });
  engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio || 1, GAME.maxPixelRatio));
  const scene = new Scene(engine);
  const instrumentation = new SceneInstrumentation(scene);
  const camera = new FreeCamera('player-eye', new Vector3(0, 1.68, 11), scene);
  camera.minZ = 0.06; camera.maxZ = 90; camera.fov = 1.17;
  const materials = createMaterials(scene);
  const shadows = configureLighting(scene);
  const world = createWorld(scene, materials);
  for (const mesh of world.staticMeshes) shadows.addShadowCaster(mesh);
  const enemies = createEnemies(scene, materials, shadows);
  const effects = createEffects(scene, materials);
  const weapon = createWeapon(scene, materials, camera);
  configurePipeline(scene, camera);
  scene.setRenderingAutoClearDepthStencil(2, true, true, true);
  let previousTime = null;
  let frames = 0;
  function render(state, timestamp) {
    engine.beginFrame();
    const time = timestamp / 1000;
    const delta = previousTime === null ? 0 : Math.min(0.05, time - previousTime);
    previousTime = time;
    if (state.mode === 'intro') {
      camera.position.set(3.8 + Math.sin(time * 0.07) * 0.4, 2.4, 14);
      camera.setTarget(new Vector3(-1, 2.5, -11));
    } else {
      const bob = state.moving && state.mode === 'play' ? Math.sin(state.time * 10) * 0.025 : 0;
      camera.position.set(state.player.x, 1.68 + bob, state.player.z);
      camera.rotation.set(state.player.pitch + Math.sin(time * 80) * state.shake * 0.009,
        state.player.yaw, Math.cos(time * 70) * state.shake * 0.006);
    }
    world.update(time);
    enemies.update(state, state.time);
    weapon.update(state, state.time);
    weapon.sockets.forEach((socket, index) => { socket.material = effects.gemMaterials.find(material => material.name === state.slots[index]?.kind) ?? materials.gold; });
    effects.consume(state.events);
    effects.update(state, { time, delta: state.mode === 'play' ? delta : 0 });
    scene.render();
    engine.endFrame();
    frames++;
  }
  return {
    render,
    resize() { engine.resize(); },
    reset() { enemies.reset(); effects.reset(); previousTime = null; },
    diagnostics() {
      return {
        engine: 'Babylon.js', webgl: engine.webGLVersion, meshes: scene.meshes.length, fps: Math.round(engine.getFps()),
        drawCalls: instrumentation.drawCallsCounter.current, frames,
        surfaceTextureLevels: [materials.stone, materials.floor].map(material => ({
          name: material.name, albedo: material.albedoTexture.level, bump: material.bumpTexture.level,
        })),
      };
    },
    async ready() { await scene.whenReadyAsync(); },
  };
}
