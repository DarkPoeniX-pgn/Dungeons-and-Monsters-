const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 24;
const MAP_WIDTH = 30;
const MAP_HEIGHT = 20;

let map = [];
let player = { x: 5, y: 5, hp: 100, maxHp: 100, attack: 10, gold: 0, inventory: [] };
let monsters = [];
let items = [];
let messages = [];

const TILES = { WALL: 0, FLOOR: 1 };

function resizeCanvas() {
  const wrapper = document.querySelector('.game-wrapper');
  if (!wrapper) return;
  const rect = wrapper.getBoundingClientRect();
  canvas.width = Math.floor(rect.width);
  canvas.height = Math.floor(rect.height);
  draw();
}

function log(msg) {
  messages.unshift(msg);
  if (messages.length > 5) messages.pop();
  const logEl = document.getElementById('log');
  if (logEl) logEl.innerHTML = messages.map(m => `<div>${m}</div>`).join('');
}

function updateUI() {
  const hpPercent = Math.max(0, (player.hp / player.maxHp) * 100);
  const hpFill = document.getElementById('hpFill');
  const hpText = document.getElementById('hpText');
  if (hpFill) hpFill.style.width = hpPercent + '%';
  if (hpText) hpText.textContent = `${Math.max(0, player.hp)} / ${player.maxHp}`;
  const attackEl = document.getElementById('attack');
  const goldEl = document.getElementById('gold');
  if (attackEl) attackEl.textContent = player.attack;
  if (goldEl) goldEl.textContent = player.gold;
}

function generateDungeon() {
  map = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill(TILES.WALL));
  const rooms = [];
  const numRooms = 8;

  for (let i = 0; i < numRooms; i++) {
    const w = 4 + Math.floor(Math.random() * 4);
    const h = 3 + Math.floor(Math.random() * 3);
    const x = 1 + Math.floor(Math.random() * (MAP_WIDTH - w - 2));
    const y = 1 + Math.floor(Math.random() * (MAP_HEIGHT - h - 2));

    for (let ry = y; ry < y + h && ry < MAP_HEIGHT; ry++) {
      for (let rx = x; rx < x + w && rx < MAP_WIDTH; rx++) {
        map[ry][rx] = TILES.FLOOR;
      }
    }
    rooms.push({ x, y, w, h });
  }

  // Einfache Verbindung
  for (let i = 1; i < rooms.length; i++) {
    let x = rooms[i-1].x + Math.floor(rooms[i-1].w / 2);
    let y = rooms[i-1].y + Math.floor(rooms[i-1].h / 2);
    const tx = rooms[i].x + Math.floor(rooms[i].w / 2);
    const ty = rooms[i].y + Math.floor(rooms[i].h / 2);

    while (x !== tx) {
      if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH) map[y][x] = TILES.FLOOR;
      x += Math.sign(tx - x);
    }
    while (y !== ty) {
      if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH) map[y][x] = TILES.FLOOR;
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

  rooms.slice(1).forEach(room => {
    if (Math.random() < 0.6) {
      monsters.push({
        x: room.x + 1,
        y: room.y + 1,
        hp: 15 + Math.floor(Math.random() * 15),
        attack: 4 + Math.floor(Math.random() * 4),
        type: Math.random() < 0.5 ? 'goblin' : 'skeleton'
      });
    }
    if (Math.random() < 0.5) {
      items.push({
        x: room.x + room.w - 2,
        y: room.y + room.h - 2,
        type: ['potion', 'gold', 'sword'][Math.floor(Math.random() * 3)]
      });
    }
  });

  messages = [];
  log('Dungeon betreten!');
  updateUI();
  resizeCanvas();
}

function isWalkable(x, y) {
  return x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT && map[y][x] !== TILES.WALL;
}

function getMonsterAt(x, y) {
  return monsters.find(m => m.x === x && m.y === y && m.hp > 0);
}

function getItemAt(x, y) {
  return items.find(it => it.x === x && it.y === y);
}

function attackMonster(monster) {
  const dmg = player.attack + Math.floor(Math.random() * 4);
  monster.hp -= dmg;
  log(`Treffer! ${dmg} Schaden`);
  if (monster.hp <= 0) {
    log('Monster besiegt!');
    player.gold += 5 + Math.floor(Math.random() * 10);
    monsters = monsters.filter(m => m !== monster);
  } else {
    const md = monster.attack + Math.floor(Math.random() * 3);
    player.hp -= md;
    log(`Du erhältst ${md} Schaden`);
    if (player.hp <= 0) {
      player.hp = 0;
      log('Game Over');
    }
  }
  updateUI();
}

function pickupItem(item) {
  if (item.type === 'potion') {
    player.inventory.push('Heiltrank');
    log('Heiltrank gefunden');
  } else if (item.type === 'gold') {
    const g = 10 + Math.floor(Math.random() * 15);
    player.gold += g;
    log(`${g} Gold`);
  } else if (item.type === 'sword') {
    player.attack += 5;
    log('Schwert +5 Angriff');
  }
  items = items.filter(it => it !== item);
  updateUI();
}

function usePotion() {
  const i = player.inventory.indexOf('Heiltrank');
  if (i >= 0 && player.hp < player.maxHp) {
    player.inventory.splice(i, 1);
    player.hp = Math.min(player.maxHp, player.hp + 40);
    log('Heiltrank benutzt');
    updateUI();
    return true;
  }
  return false;
}

function movePlayer(dx, dy) {
  if (player.hp <= 0) return;
  const nx = player.x + dx;
  const ny = player.y + dy;
  if (!isWalkable(nx, ny)) return;

  const mon = getMonsterAt(nx, ny);
  if (mon) {
    attackMonster(mon);
    draw();
    return;
  }

  const item = getItemAt(nx, ny);
  if (item) pickupItem(item);

  player.x = nx;
  player.y = ny;

  // Einfache Monsterbewegung
  monsters.forEach(m => {
    if (m.hp <= 0) return;
    if (Math.random() < 0.4) {
      const mx = Math.sign(player.x - m.x);
      const my = Math.sign(player.y - m.y);
      if (mx && isWalkable(m.x + mx, m.y) && !getMonsterAt(m.x + mx, m.y)) m.x += mx;
      else if (my && isWalkable(m.x, m.y + my) && !getMonsterAt(m.x, m.y + my)) m.y += my;
    }
    if (Math.abs(m.x - player.x) + Math.abs(m.y - player.y) === 1) {
      const md = m.attack + Math.floor(Math.random() * 2);
      player.hp -= md;
      log(`Monster greift an (${md})`);
      if (player.hp <= 0) {
        player.hp = 0;
        log('Game Over');
      }
    }
  });

  updateUI();
  draw();
}

function draw() {
  if (!canvas.width || !canvas.height) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const camX = Math.max(0, Math.min(player.x * TILE_SIZE - canvas.width / 2, MAP_WIDTH * TILE_SIZE - canvas.width));
  const camY = Math.max(0, Math.min(player.y * TILE_SIZE - canvas.height / 2, MAP_HEIGHT * TILE_SIZE - canvas.height));

  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const sx = Math.floor(x * TILE_SIZE - camX);
      const sy = Math.floor(y * TILE_SIZE - camY);
      if (sx < -TILE_SIZE || sy < -TILE_SIZE || sx > canvas.width || sy > canvas.height) continue;

      ctx.fillStyle = map[y][x] === TILES.WALL ? '#2a2a40' : '#3d3d5c';
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      if (map[y][x] === TILES.WALL) {
        ctx.strokeStyle = '#1a1a2e';
        ctx.strokeRect(sx, sy, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  items.forEach(it => {
    const sx = it.x * TILE_SIZE - camX + 2;
    const sy = it.y * TILE_SIZE - camY + 4;
    ctx.font = '20px Arial';
    ctx.fillText(it.type === 'potion' ? '🧪' : it.type === 'gold' ? '💰' : '⚔️', sx, sy + 16);
  });

  monsters.forEach(m => {
    if (m.hp <= 0) return;
    const sx = m.x * TILE_SIZE - camX + 2;
    const sy = m.y * TILE_SIZE - camY + 4;
    ctx.font = '20px Arial';
    ctx.fillText(m.type === 'goblin' ? '👺' : '💀', sx, sy + 16);
  });

  const psx = player.x * TILE_SIZE - camX + 2;
  const psy = player.y * TILE_SIZE - camY + 4;
  ctx.font = '22px Arial';
  ctx.fillText('🧙', psx, psy + 18);
}

// Events
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 200));

document.addEventListener('keydown', e => {
  if (player.hp <= 0) return;
  if (['ArrowUp','w','W'].includes(e.key)) movePlayer(0,-1);
  if (['ArrowDown','s','S'].includes(e.key)) movePlayer(0,1);
  if (['ArrowLeft','a','A'].includes(e.key)) movePlayer(-1,0);
  if (['ArrowRight','d','D'].includes(e.key)) movePlayer(1,0);
  if (e.key === 'h' || e.key === 'H') if (usePotion()) draw();
});

['btnUp','btnDown','btnLeft','btnRight'].forEach(id => {
  const btn = document.getElementById(id);
  if (btn) btn.addEventListener('click', () => {
    if (id === 'btnUp') movePlayer(0,-1);
    if (id === 'btnDown') movePlayer(0,1);
    if (id === 'btnLeft') movePlayer(-1,0);
    if (id === 'btnRight') movePlayer(1,0);
  });
});

document.getElementById('btnPotion')?.addEventListener('click', () => { if (usePotion()) draw(); });
document.getElementById('newGame')?.addEventListener('click', () => {
  generateDungeon();
  draw();
});

// Start
setTimeout(() => {
  generateDungeon();
  resizeCanvas();
}, 100);
