const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const GAME_PATH = path.resolve(__dirname, '../../outputs/ashen-vigil.html');
const RANDOM_SEED = 173;
const noop = () => {};

function createRandom() {
  let randomSeed = RANDOM_SEED;
  return () => {
    randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
    return randomSeed / 4294967296;
  };
}

function createDocument() {
  const elements = new Map();
  const gradient = { addColorStop: noop };
  const drawingContext = new Proxy({
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
  }, { get: (object, key) => object[key] ?? noop });
  function getElement(id) {
    if (!elements.has(id)) elements.set(id, {
      style: {},
      classList: { add: noop, remove: noop },
      getContext: () => drawingContext,
      addEventListener: noop,
      querySelector: () => ({}),
      requestPointerLock: noop,
    });
    return elements.get(id);
  }
  return {
    getElementById: getElement,
    createElement: () => getElement(Symbol()),
    addEventListener: noop,
    exitPointerLock: noop,
  };
}

function createGameHarness() {
  const gameMath = Object.create(Math);
  gameMath.random = createRandom();
  const sandbox = {
    Math: gameMath,
    Float32Array,
    innerWidth: 1280,
    innerHeight: 720,
    requestAnimationFrame: noop,
    addEventListener: noop,
    window: {},
    document: createDocument(),
  };
  vm.createContext(sandbox);
  const source = fs.readFileSync(GAME_PATH, 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInContext(source, sandbox, { filename: GAME_PATH });
  return expression => vm.runInContext(expression, sandbox);
}

function prepareArena(run) {
  run(`init(); mode='play'; spawnClock=999; enemies=[]; drops=[];
    function strike() {
      cooldown=0;
      swing();
      updateSword(attackDuration);
    }
    function createEnemy(overrides={}) {
      return {x:player.x,y:player.y-1,kind:0,hp:500,max:500,speed:0,
        hit:0,burn:0,ice:0,tick:0,atk:999,...overrides};
    }`);
}

module.exports = { createGameHarness, prepareArena };
