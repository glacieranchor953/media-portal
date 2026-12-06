export const GAME = Object.freeze({
  duration: 300, step: 1 / 60, maxDelta: 0.25, enemyLimit: 100,
  playerRadius: 0.3, moveSpeed: 3.3, attackRate: 0.68, attackDuration: 0.36,
  attackRange: 2.7, attackArc: 0.95, burnDuration: 3, burnInterval: 1,
  burnDamage: 8, pickupRadius: 0.65, magnetRadius: 3.2, epsilon: 0.000001,
  seed: 173, sensitivity: 0.0022, maxPitch: 1.15, maxPixelRatio: 1.5,
  shadowResolution: 1024, uiInterval: 0.1,
});

export const ARENA = Object.freeze({
  width: 26, depth: 42, height: 9,
  pillars: [-14, -6, 2, 10, 18].flatMap(z => [-6.8, 6.8].map(x => ({ x, z, radius: 0.72 }))),
  blocks: [
    { x: 0, z: -17, halfX: 2.5, halfZ: 1.1 },
    ...[-10, -2, 6, 14].flatMap(z => [-10, 10].map(x => ({ x, z, halfX: 1.3, halfZ: 0.38 }))),
  ],
});

export const GEMS = Object.freeze([
  { kind: 'fire', name: '余烬红玉', color: '#f3984c', description: '命中附加火焰，持续灼烧 3 秒' },
  { kind: 'ice', name: '霜心蓝晶', color: '#8ccce5', description: '使敌人减速，重复镶嵌延长持续时间' },
  { kind: 'lightning', name: '风暴紫晶', color: '#baa3fa', description: '电弧跳向附近的两名敌人' },
]);

export const UPGRADES = Object.freeze([
  { kind: 'damage', name: '淬火之刃', symbol: 'Ⅰ', description: '挥砍伤害提升 25%' },
  { kind: 'speed', name: '疾风剑术', symbol: 'Ⅱ', description: '挥砍间隔缩短 18%' },
  { kind: 'health', name: '骑士誓言', symbol: 'Ⅲ', description: '最大生命 +25，恢复 40 点生命' },
  { kind: 'range', name: '长锋', symbol: 'Ⅳ', description: '攻击距离增加 0.5 米' },
  { kind: 'regen', name: '不息余烬', symbol: 'Ⅴ', description: '每秒恢复 1 点生命' },
  { kind: 'move', name: '轻盈步履', symbol: 'Ⅵ', description: '移动速度提升 15%' },
]);
