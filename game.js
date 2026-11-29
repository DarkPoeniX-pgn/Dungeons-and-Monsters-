const VIEW_W = 13;
const VIEW_H = 9;
const MAP_W = 35;
const MAP_H = 25;

let map = [];
let player = { x: 5, y: 5, hp: 100, maxHp: 100, attack: 10, gold: 0, inventory: [] };
let monsters = [];
let items = [];
let messages = [];

const mapEl = document.getElementById('map');

function log(msg) {
  messages.unshift(msg);
  if (messages.length > 5) messages.pop();
  document.getElementById('log').innerHTML = messages.map(m => `<div>${m}</div>`).join('');
}

function updateUI() {
  const pct = Math.max(0, (player.hp / player.maxHp) * 100);
  document.getElementById('hpFill').style.width = pct + '%';
  document.getElementById('hpText').textContent = `${Math.max(0, player.hp)} / ${player.maxHp}`;
  document.getElementById('attack').textContent = player.attack;
  document.getElementById('gold').textContent = player.gold;
}

function generate() {
  map = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(1)); // 1 = wall

  const rooms = [];
  for (let i = 0; i < 10; i++) {
    const w = 4 + Math.floor(Math.random() * 5);
    const h = 3 + Math.floor(Math.random() * 4);
    const x = 1 + Math.floor(Math.random() * (MAP_W - w - 2));
    const y = 1 + Math.floor(Math.random() * (MAP_H - h - 2));
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (yy < MAP_H && xx < MAP_W) map[yy][xx] = 0;
      }
    }
    rooms.push({ x, y, w, h });
  }

  // Gänge
  for (let i = 1; i < rooms.length; i++) {
    let x = rooms[i - 1].x + Math.floor(rooms[i - 1].w / 2);
    let y = rooms[i - 1].y + Math.floor(rooms[i - 1].h / 2);
    const tx = rooms[i].x + Math.floor(rooms[i].w / 2);
    const ty = rooms[i].y + Math.floor(rooms[i].h / 2);
    while (x !== tx) {
      if (y >= 0 && y < MAP_H && x >= 0 && x < MAP_W) map[y][x] = 0;
      x += Math.sign(tx - x);
    }
    while (y !== ty) {
      if (y >= 0 && y < MAP_H && x >= 0 && x < MAP_W) map[y][x] = 0;
      y += Math.sign(ty - y);
    }
  }

  const start = rooms[0];
  player.x = start.x + 1;
  player.y = start.y + 1;
  player.hp = player.maxHp;
  player.gold = 0;
  player.inventory = [];

  monsters = [];
  items = [];
  rooms.slice(1).forEach(r => {
    if (Math.random() < 0.6) {
      monsters.push({
        x: r.x + 1,
        y: r.y + 1,
        hp: 15 + Math.floor(Math.random() * 15),
        attack: 4 + Math.floor(Math.random() * 4),
        type: Math.random() < 0.5 ? 'goblin' : 'skeleton'
      });
    }
    if (Math.random() < 0.5) {
      items.push({
        x: r.x + r.w - 2,
        y: r.y + r.h - 2,
        type: ['potion', 'gold', 'sword'][Math.floor(Math.random() * 3)]
      });
    }
  });

  messages = [];
  log('Du betrittst den Dungeon...');
  updateUI();
  render();
}

function isFloor(x, y) {
  return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && map[y][x] === 0;
}

function getMonster(x, y) {
  return monsters.find(m => m.x === x && m.y === y && m.hp > 0);
}

function getItem(x, y) {
  return items.find(it => it.x === x && it.y === y);
}

function attackMonster(m) {
  const dmg = player.attack + Math.floor(Math.random() * 4);
  m.hp -= dmg;
  log(`Treffer! ${dmg} Schaden`);
  if (m.hp <= 0) {
    log('Monster besiegt!');
    player.gold += 5 + Math.floor(Math.random() * 10);
    monsters = monsters.filter(mon => mon !== m);
  } else {
    const md = m.attack + Math.floor(Math.random() * 3);
    player.hp -= md;
    log(`Du erhältst ${md} Schaden`);
    if (player.hp <= 0) {
      player.hp = 0;
      log('Game Over');
    }
  }
  updateUI();
}

function pickup(it) {
  if (it.type === 'potion') {
    player.inventory.push('Heiltrank');
    log('Heiltrank gefunden!');
  } else if (it.type === 'gold') {
    const g = 10 + Math.floor(Math.random() * 15);
    player.gold += g;
    log(`${g} Gold gefunden!`);
  } else {
    player.attack += 5;
    log('Schwert gefunden! +5 Angriff');
  }
  items = items.filter(i => i !== it);
  updateUI();
}

function usePotion() {
  const idx = player.inventory.indexOf('Heiltrank');
  if (idx >= 0 && player.hp < player.maxHp) {
    player.inventory.splice(idx, 1);
    player.hp = Math.min(player.maxHp, player.hp + 40);
    log('Heiltrank benutzt!');
    updateUI();
    return true;
  }
  log('Kein Trank oder Leben voll.');
  return false;
}

function move(dx, dy) {
  if (player.hp <= 0) return;
  const nx = player.x + dx;
  const ny = player.y + dy;
  if (!isFloor(nx, ny)) return;

  const mon = getMonster(nx, ny);
  if (mon) {
    attackMonster(mon);
    render();
    return;
  }

  const it = getItem(nx, ny);
  if (it) pickup(it);

  player.x = nx;
  player.y = ny;

  // Monster bewegen
  monsters.forEach(m => {
    if (m.hp <= 0) return;
    if (Math.random() < 0.4) {
      const mx = Math.sign(player.x - m.x);
      const my = Math.sign(player.y - m.y);
      if (mx && isFloor(m.x + mx, m.y) && !getMonster(m.x + mx, m.y)) m.x += mx;
      else if (my && isFloor(m.x, m.y + my) && !getMonster(m.x, m.y + my)) m.y += my;
    }
    if (Math.abs(m.x - player.x) + Math.abs(m.y - player.y) === 1) {
      const md = m.attack + Math.floor(Math.random() * 2);
      player.hp -= md;
      log(`Monster greift an! (${md})`);
      if (player.hp <= 0) {
        player.hp = 0;
        log('Game Over');
      }
    }
  });

  updateUI();
  render();
}

function render() {
  mapEl.innerHTML = '';
  const startX = player.x - Math.floor(VIEW_W / 2);
  const startY = player.y - Math.floor(VIEW_H / 2);

  for (let vy = 0; vy < VIEW_H; vy++) {
    for (let vx = 0; vx < VIEW_W; vx++) {
      const x = startX + vx;
      const y = startY + vy;
      const tile = document.createElement('div');
      tile.className = 'tile';

      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H || map[y][x] === 1) {
        tile.classList.add('wall');
      } else {
        // Boden
        if (x === player.x && y === player.y) {
          tile.textContent = '🧙';
          tile.classList.add('player');
        } else {
          const mon = getMonster(x, y);
          const it = getItem(x, y);
          if (mon) {
            tile.textContent = mon.type === 'goblin' ? '👺' : '💀';
            tile.classList.add('monster');
          } else if (it) {
            tile.textContent = it.type === 'potion' ? '🧪' : it.type === 'gold' ? '💰' : '⚔️';
            tile.classList.add('item');
          }
        }
      }
      mapEl.appendChild(tile);
    }
  }
}

// Steuerung
document.getElementById('btnUp').onclick = () => move(0, -1);
document.getElementById('btnDown').onclick = () => move(0, 1);
document.getElementById('btnLeft').onclick = () => move(-1, 0);
document.getElementById('btnRight').onclick = () => move(1, 0);
document.getElementById('btnPotion').onclick = () => { if (usePotion()) render(); };
document.getElementById('newGame').onclick = generate;

document.addEventListener('keydown', e => {
  if (player.hp <= 0) return;
  if (e.key === 'ArrowUp' || e.key === 'w') move(0, -1);
  if (e.key === 'ArrowDown' || e.key === 's') move(0, 1);
  if (e.key === 'ArrowLeft' || e.key === 'a') move(-1, 0);
  if (e.key === 'ArrowRight' || e.key === 'd') move(1, 0);
  if (e.key === 'h') if (usePotion()) render();
});

// Start
generate();
