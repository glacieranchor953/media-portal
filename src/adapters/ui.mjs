import { GAME } from '../config.mjs';

function gemCard(gem, action) {
  return `<button class="gem-card" data-action="${action}" data-value="${gem.id}" style="--gem:${gem.color}">
    <span class="gem-shape">◆</span><span><b>${gem.name}</b><small>${gem.description}</small></span><span class="card-action">镶嵌</span></button>`;
}

function inventoryContent(state) {
  const slots = state.slots.map((gem, index) => `<button class="slot-card" data-action="remove" data-value="${index}" style="--gem:${gem?.color ?? '#958771'}">
    <span class="slot-number">0${index + 1}</span><span class="gem-shape">${gem ? '◆' : '◇'}</span>
    <b>${gem?.name ?? '空的符文槽'}</b><small>${gem ? '点击取下' : '等待一枚宝石'}</small></button>`).join('');
  const available = state.gems.filter(gem => !state.slots.includes(gem));
  return `<div class="panel-kicker">THE RUNEFORGE</div><h2>为钢铁赋予灵魂</h2>
    <p>同类宝石可以叠加。已经点燃的敌人，会继续燃烧至效果结束。</p>
    <div class="slot-grid">${slots}</div><div class="inventory-label">行囊 <span>${available.length} 枚宝石</span></div>
    <div class="gem-list">${available.map(gem => gemCard(gem, 'equip')).join('') || '<div class="empty">击败亡者，拾取散落的宝石。</div>'}</div>
    <button class="primary" data-action="resume">返回战斗 <span>→</span></button>`;
}

function getPanelContent(state) {
  if (state.mode === 'inventory') return inventoryContent(state);
  if (state.mode === 'upgrade') return `<div class="panel-kicker">A SOUL REKINDLED · LEVEL ${state.player.level}</div>
    <h2>余烬重燃</h2><p>选择一项恩赐，走向更深的长夜。</p><div class="upgrade-grid">
    ${state.choices.map((choice, index) => `<button class="upgrade-card" data-action="upgrade" data-value="${index}">
    <span>${choice.symbol}</span><b>${choice.name}</b><small>${choice.description}</small><i>接受恩赐 →</i></button>`).join('')}</div>`;
  if (state.mode === 'end') return `<div class="panel-kicker">${state.won ? 'DAWN BREAKS' : 'THE FLAME FADES'}</div>
    <h2>${state.won ? '黎明终至' : '火光将熄'}</h2><p>${state.won ? '你守住了最后的余烬。' : '石壁记得每一次挥剑。让余烬重燃。'}</p>
    <div class="end-stats"><span><b>${formatTime(state.time)}</b>存活时间</span><span><b>${state.kills}</b>亡者斩杀</span><span><b>${state.player.level}</b>守望者等级</span></div>
    <button class="primary" data-action="start">再次踏入长夜 <span>→</span></button>`;
  return `<div class="panel-kicker">THE NIGHT WAITS</div><h2>长夜暂歇</h2><p>整理呼吸，火光仍在。</p>
    <div class="pause-actions"><button class="primary" data-action="resume">继续守望 <span>→</span></button>
    <button class="secondary" data-action="inventory">镶嵌宝石</button></div>
    <div class="pause-help">WASD 移动 · 鼠标转向 · 左键挥剑<br>Shift 奔跑 · E 镶嵌 · Esc 暂停<br>也可用方向键转向，空格挥剑</div>`;
}

function formatTime(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

export function createUi(actions) {
  const get = id => document.getElementById(id);
  const intro = get('intro');
  const hud = get('hud');
  const modal = get('modal');
  const panel = get('panel');
  let previousMode;
  let previousUiTime = -1;
  let toastTimer;
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    if (Object.hasOwn(actions, action)) actions[action](Number(button.dataset.value));
  });
  function notify(message) {
    clearTimeout(toastTimer);
    get('toast').textContent = message;
    get('toast').classList.add('visible');
    toastTimer = setTimeout(() => get('toast').classList.remove('visible'), 3200);
  }
  return {
    notify,
    ready() { get('start-button').disabled = false; get('start-label').textContent = '踏入长夜'; get('loading-status').textContent = '第一章 · 废弃修道院'; },
    refreshPanel(state) { panel.innerHTML = getPanelContent(state); },
    update(state, timestamp) {
      if (previousMode !== state.mode) {
        previousMode = state.mode;
        intro.hidden = state.mode !== 'intro';
        hud.hidden = state.mode === 'intro';
        modal.hidden = ['intro', 'play'].includes(state.mode);
        if (!modal.hidden) panel.innerHTML = getPanelContent(state);
      }
      for (const event of state.events) if (event.type === 'pickup' && event.kind === 'gem') notify(`获得 ${event.name} · 按 E 镶嵌武器`);
      get('damage-veil').style.opacity = state.hurt * 0.65;
      get('hit-marker').style.opacity = state.shake > 0.35 ? 1 : 0;
      if (timestamp - previousUiTime < GAME.uiInterval * 1000) return;
      previousUiTime = timestamp;
      get('hp-number').textContent = `${Math.ceil(state.player.hp)} / ${state.player.max}`;
      get('hp-fill').style.width = `${state.player.hp / state.player.max * 100}%`;
      get('xp-fill').style.width = `${state.player.xp / state.player.need * 100}%`;
      get('level-number').textContent = `LV. ${state.player.level}`;
      get('kills').textContent = state.kills;
      get('timer').textContent = formatTime(state.time);
      get('wave-number').textContent = `第 ${state.wave} 波 · ${state.wave < 3 ? '亡者苏醒' : state.wave < 5 ? '暗潮涌动' : '长夜将尽'}`;
      get('hud-slots').innerHTML = state.slots.map(gem => `<span style="--gem:${gem?.color ?? '#8d806a'}">${gem ? '◆' : '◇'}</span>`).join('');
    },
  };
}
