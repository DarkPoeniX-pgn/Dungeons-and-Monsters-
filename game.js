const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 32;
const MAP_WIDTH = 25;
const MAP_HEIGHT = 18;

let map = [];
let player = { x: 0, y: 0, hp: 100, maxHp: 100, attack: 10, gold: 0, inventory: [] };
let monsters = [];
let items = [];
let messages = [];

const TILES = {
  WALL: 0,
  FLOOR: 1,
  DOOR: 2
};

function log(msg) {
  messages.unshift(msg);
  if (messages.length > 8) messages.pop();
  updateLog();
}

function updateLog() {
  const logEl = document.getElementById('log');
  logEl.innerHTML = messages.map(m => `<div>${m}</div>`).join('');
}

function updateUI() {
  const hpPercent = (player.hp / player.maxHp) * 100;
  document.getElementById('hpFill').style.width = hpPercent + '%';
  document.getElementById('hpText').textContent = `${player.hp} / ${player.maxHp}`;
  document.getElementById('attack').textContent = player.attack;
  document.getElementById('gold').textContent = player.gold;

  const invEl = document.getElementById('inventory');
  if (player.inventory.length === 0) {
    invEl.innerHTML = '<li>Leer</li>';
  } else {
    invEl.innerHTML = player.inventory.map(item => `<li>${item}</li>`).join('');
  }
}

function generateDungeon() {
  // Alles mit Wänden füllen
  map = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill(TILES.WALL));

  const rooms = [];
  const numRooms = 6 + Math.floor(Math.random() * 4);

  for (let i = 0; i < numRooms; i++) {
    const w = 4 + Math.floor(Math.random() * 5);
    const h = 4 + Math.floor(Math.random() * 4);
    const x = 1 + Math.floor(Math.random() * (MAP_WIDTH - w - 2));
    const y = 1 + Math.floor(Math.random() * (MAP_HEIGHT - h - 2));

    // Raum freimachen
    for (let ry = y; ry < y + h; ry++) {
      for (let rx = x; rx < x + w; rx++) {
        map[ry][rx] = TILES.FLOOR;
      }
    }
    rooms.push({ x, y, w, h });
  }

  // Räume verbinden
  for (let i = 1; i < rooms.length; i++) {
    const prev = rooms[i - 1];
    const curr = rooms[i];
    const x1 = prev.x + Math.floor(prev.w / 2);
    const y1 = prev.y + Math.floor(prev.h / 2);
    const x2 = curr.x + Math.floor(curr.w / 2);
    const y2 = curr.y + Math.floor(curr.h / 2);

    // Horizontal
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
      if (map[y1][x] === TILES.WALL) map[y1][x] = TILES.FLOOR;
    }
    // Vertikal
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
      if (map[y][x2] === TILES.WALL) map[y][x2] = TILES.FLOOR;
    }
  }

  // Spieler in ersten Raum setzen
  const start = rooms[0];
  player.x = start.x + Math.floor(start.w / 2);
  player.y = start.y + Math.floor(start.h / 2);

  // Monster und Items platzieren
  monsters = [];
  items = [];

  for (let i = 1; i < rooms.length; i++) {
    const room = rooms[i];
    // Monster
    if (Math.random() < 0.7) {
      const mx = room.x + 1 + Math.floor(Math.random() * (room.w - 2));
      const my = room.y + 1 + Math.floor(Math.random() * (room.h - 2));
      monsters.push({
        x: mx, y: my,
        hp: 20 + Math.floor(Math.random() * 20),
        attack: 5 + Math.floor(Math.random() * 6),
        type: Math.random() < 0.5 ? 'goblin' : 'skeleton'
      });
    }
    // Item
    if (Math.random() < 0.6) {
      const ix = room.x + 1 + Math.floor(Math.random() * (room.w - 2));
      const iy = room.y + 1 + Math.floor(Math.random() * (room.h - 2));
      const types = ['potion', 'gold', 'sword'];
      items.push({
        x: ix, y: iy,
        type: types[Math.floor(Math.random() * types.length)]
      });
    }
  }

  player.hp = player.maxHp;
  player.gold = 0;
  player.inventory = [];
  messages = [];
  log('Du betrittst den dunklen Dungeon...');
  log('Finde den Schatz und überlebe!');
  updateUI();
}

function isWalkable(x, y) {
  if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return false;
  return map[y][x] !== TILES.WALL;
}

function getMonsterAt(x, y) {
  return monsters.find(m => m.x === x && m.y === y && m.hp > 0);
}

function getItemAt(x, y) {
  return items.find(it => it.x === x && it.y === y);
}

function attackMonster(monster) {
  const damage = player.attack + Math.floor(Math.random() * 5);
  monster.hp -= damage;
  log(`Du triffst das Monster für ${damage} Schaden!`);

  if (monster.hp <= 0) {
    log('Das Monster wurde besiegt!');
    player.gold += 5 + Math.floor(Math.random() * 10);
    // Monster entfernen
    monsters = monsters.filter(m => m !== monster);
  } else {
    // Monster schlägt zurück
    const mdmg = monster.attack + Math.floor(Math.random() * 3);
    player.hp -= mdmg;
    log(`Das Monster trifft dich für ${mdmg} Schaden!`);
    if (player.hp <= 0) {
      player.hp = 0;
      log('Du wurdest besiegt... Spiel vorbei.');
    }
  }
  updateUI();
}

function pickupItem(item) {
  if (item.type === 'potion') {
    player.inventory.push('Heiltrank');
    log('Du findest einen Heiltrank.');
  } else if (item.type === 'gold') {
    const amount = 10 + Math.floor(Math.random() * 20);
    player.gold += amount;
    log(`Du findest ${amount} Gold!`);
  } else if (item.type === 'sword') {
    player.attack += 5;
    player.inventory.push('Schwert +5');
    log('Du findest ein besseres Schwert! Angriff +5');
  }
  items = items.filter(it => it !== item);
  updateUI();
}

function usePotion() {
  const idx = player.inventory.indexOf('Heiltrank');
  if (idx !== -1 && player.hp < player.maxHp) {
    player.inventory.splice(idx, 1);
    player.hp = Math.min(player.maxHp, player.hp + 40);
    log('Du trinkst einen Heiltrank und heilst dich.');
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

  const monster = getMonsterAt(nx, ny);
  if (monster) {
    attackMonster(monster);
    return;
  }

  const item = getItemAt(nx, ny);
  if (item) {
    pickupItem(item);
  }

  player.x = nx;
  player.y = ny;

  // Monster bewegen (einfach)
  monsters.forEach(m => {
    if (m.hp <= 0) return;
    const dirs = [[0,1],[0,-1],[1,0],[-1,0]];
    // Manchmal zum Spieler bewegen
    if (Math.random() < 0.4) {
      const dxm = Math.sign(player.x - m.x);
      const dym = Math.sign(player.y - m.y);
      if (dxm !== 0 && isWalkable(m.x + dxm, m.y) && !getMonsterAt(m.x + dxm, m.y)) {
        m.x += dxm;
      } else if (dym !== 0 && isWalkable(m.x, m.y + dym) && !getMonsterAt(m.x, m.y + dym)) {
        m.y += dym;
      }
    } else {
      const [ddx, ddy] = dirs[Math.floor(Math.random() * dirs.length)];
      if (isWalkable(m.x + ddx, m.y + ddy) && !getMonsterAt(m.x + ddx, m.y + ddy)) {
        m.x += ddx;
        m.y += ddy;
      }
    }

    // Angreifen wenn neben Spieler
    if (Math.abs(m.x - player.x) + Math.abs(m.y - player.y) === 1) {
      const mdmg = m.attack + Math.floor(Math.random() * 3);
      player.hp -= mdmg;
      log(`Ein Monster greift dich an! (${mdmg} Schaden)`);
      if (player.hp <= 0) {
        player.hp = 0;
        log('Du wurdest besiegt...');
      }
    }
  });

  updateUI();
  draw();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Kamera zentrieren auf Spieler
  const camX = Math.max(0, Math.min(player.x * TILE_SIZE - canvas.width / 2 + TILE_SIZE / 2, MAP_WIDTH * TILE_SIZE - canvas.width));
  const camY = Math.max(0, Math.min(player.y * TILE_SIZE - canvas.height / 2 + TILE_SIZE / 2, MAP_HEIGHT * TILE_SIZE - canvas.height));

  // Kacheln zeichnen
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const sx = x * TILE_SIZE - camX;
      const sy = y * TILE_SIZE - camY;
      if (sx < -TILE_SIZE || sy < -TILE_SIZE || sx > canvas.width || sy > canvas.height) continue;

      if (map[y][x] === TILES.WALL) {
        ctx.fillStyle = '#2c2c44';
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = '#1a1a2e';
        ctx.strokeRect(sx, sy, TILE_SIZE, TILE_SIZE);
      } else {
        ctx.fillStyle = '#3a3a55';
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        // Leichter Boden-Effekt
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.fillRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
    }
  }

  // Items
  items.forEach(item => {
    const sx = item.x * TILE_SIZE - camX + 4;
    const sy = item.y * TILE_SIZE - camY + 4;
    ctx.font = '24px Arial';
    if (item.type === 'potion') ctx.fillText('🧪', sx, sy + 20);
    else if (item.type === 'gold') ctx.fillText('💰', sx, sy + 20);
    else if (item.type === 'sword') ctx.fillText('⚔️', sx, sy + 20);
  });

  // Monster
  monsters.forEach(m => {
    if (m.hp <= 0) return;
    const sx = m.x * TILE_SIZE - camX + 4;
    const sy = m.y * TILE_SIZE - camY + 4;
    ctx.font = '24px Arial';
    ctx.fillText(m.type === 'goblin' ? '👺' : '💀', sx, sy + 20);
  });

  // Spieler
  const psx = player.x * TILE_SIZE - camX + 4;
  const psy = player.y * TILE_SIZE - camY + 4;
  ctx.font = '26px Arial';
  ctx.fillText('🧙', psx, psy + 22);

  // Spieler-Leben über Kopf (optional klein)
  if (player.hp < player.maxHp) {
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(psx, psy - 6, 24 * (player.hp / player.maxHp), 4);
  }
}

// Steuerung
document.addEventListener('keydown', (e) => {
  if (player.hp <= 0) return;

  switch (e.key) {
    case 'ArrowUp': case 'w': case 'W': movePlayer(0, -1); break;
    case 'ArrowDown': case 's': case 'S': movePlayer(0, 1); break;
    case 'ArrowLeft': case 'a': case 'A': movePlayer(-1, 0); break;
    case 'ArrowRight': case 'd': case 'D': movePlayer(1, 0); break;
    case ' ': // Warten
      movePlayer(0, 0);
      break;
    case 'h': case 'H': // Heiltrank benutzen
      if (usePotion()) draw();
      break;
  }
});

document.getElementById('newGame').addEventListener('click', () => {
  generateDungeon();
  draw();
});

// Start
generateDungeon();
draw();
updateUI();
