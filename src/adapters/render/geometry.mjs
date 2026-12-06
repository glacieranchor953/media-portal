import { Mesh, MeshBuilder, Vector3 } from '@babylonjs/core';

/** Collect static geometry by material so the hall renders in a small number of batches. */
export function createBuilder(scene, materials) {
  const groups = new Map();
  function register(mesh, options) {
    mesh.position.copyFromFloats(...(options.at ?? [0, 0, 0]));
    if (options.rotation) mesh.rotation.copyFromFloats(...options.rotation);
    mesh.material = typeof options.material === 'string' ? materials[options.material] : options.material ?? materials.stone;
    mesh.receiveShadows = true;
    if (options.parent) mesh.parent = options.parent;
    if (!options.dynamic) {
      if (!groups.has(mesh.material)) groups.set(mesh.material, []);
      groups.get(mesh.material).push(mesh);
    }
    return mesh;
  }
  return {
    box(options) {
      const [width, height, depth] = options.size;
      return register(MeshBuilder.CreateBox(options.name ?? 'masonry', { width, height, depth }, scene), options);
    },
    cylinder(options) {
      return register(MeshBuilder.CreateCylinder(options.name ?? 'column', {
        height: options.height, diameterTop: options.top ?? options.diameter, diameterBottom: options.diameter,
        tessellation: options.sides ?? 12,
      }, scene), options);
    },
    sphere(options) {
      const mesh = MeshBuilder.CreateSphere(options.name ?? 'detail', { diameter: 1, segments: options.segments ?? 8 }, scene);
      mesh.scaling.copyFromFloats(...options.size);
      return register(mesh, options);
    },
    beam(options) {
      const start = Vector3.FromArray(options.start);
      const end = Vector3.FromArray(options.end);
      const mesh = MeshBuilder.CreateCylinder('rib', { height: Vector3.Distance(start, end), diameter: options.width, tessellation: 8 }, scene);
      mesh.position = Vector3.Center(start, end);
      mesh.rotationQuaternion = null;
      mesh.lookAt(end);
      mesh.rotate(Vector3.Right(), Math.PI / 2);
      const position = mesh.position.asArray();
      return register(mesh, { ...options, at: position });
    },
    finish() {
      const merged = [];
      // PERF: Hundreds of decorative blocks become one mesh per material.
      for (const [material, meshes] of groups) {
        const mesh = Mesh.MergeMeshes(meshes, true, true);
        if (mesh) {
          mesh.name = `hall-${material.name}`;
          mesh.receiveShadows = true;
          mesh.freezeWorldMatrix();
          merged.push(mesh);
        }
      }
      groups.clear();
      return merged;
    },
  };
}

export function buildArch(builder, options) {
  const { x = 0, z = 0, width = 6, spring = 4.3, depth = 0.55, rotation = 0 } = options;
  const count = 18;
  const radius = width / 2;
  for (let index = 0; index < count; index++) {
    const angle = (index + 0.5) / count * Math.PI;
    const horizontal = Math.cos(angle) * radius;
    builder.box({
      size: [Math.PI * radius / count * 1.04, 0.4, depth],
      at: [x + horizontal * Math.cos(rotation), spring + Math.sin(angle) * radius * 1.08, z + horizontal * Math.sin(rotation)],
      rotation: [0, -rotation, angle - Math.PI / 2], material: index % 3 ? 'trim' : 'stone',
    });
  }
}
