/** Encode height differences as tangent-space RGB normals, rather than treating color as direction. */
export function encodeNormalMap(image) {
  const { width, height, pixels } = image;
  const normals = new Uint8ClampedArray(pixels.length);
  const readHeight = (x, y) => pixels[((y + height) % height * width + (x + width) % width) * 4] / 255;
  // PERF: Generated once during scene creation; wrapping preserves seamless texture edges.
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const nx = (readHeight(x - 1, y) - readHeight(x + 1, y)) * 2;
    const ny = (readHeight(x, y - 1) - readHeight(x, y + 1)) * 2;
    const magnitude = Math.hypot(nx, ny, 1);
    const offset = (y * width + x) * 4;
    normals[offset] = (nx / magnitude * 0.5 + 0.5) * 255;
    normals[offset + 1] = (ny / magnitude * 0.5 + 0.5) * 255;
    normals[offset + 2] = (1 / magnitude * 0.5 + 0.5) * 255;
    normals[offset + 3] = 255;
  }
  return normals;
}
