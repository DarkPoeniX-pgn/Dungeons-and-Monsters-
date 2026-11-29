const mapEl = document.getElementById('map');
const VIEW_W = 11;
const VIEW_H = 7;

let player = { x: 10, y: 8, hp: 100, maxHp: 100, attack: 10, gold: 0, inventory: [] };
let map = [];
let monsters = [];
let items = [];

function log(text) {
  document.getElementById('log').textContent = text;
}

function updateUI() {
  const percent = Math.max(0, player.hp / player.maxHp * 100);
  document.getElementById('hpFill').style.width = percent + '%';
  document.getElementById('hpText').textContent = Math.max(0, player.hp) + ' / ' + player.maxHp;
  document.getElementById('attack').textContent = player.attack;
  document.getElementById('gold').textContent = player.gold;
}

function generateMap() {
  // Einfache Map: alles Boden, Rand ist Wand
  map = [];
  for (let y = 0; y < 20; y++) {
    map[y] = [];
    for (let x = 0; x < 30; x++) {
      map[y][x] = (x === 0 || y === 0 || x === 29 || y === 19) ? 1 : 0;
    }
  }

  // Ein paar Wände und Monster/Items
  monsters = [
    { x: 15, y: 10, hp: 20, attack: 5, emoji: '👺' },
    { x: 8, y: 12, hp: 15, attack: 4, emoji: '💀' }
  ];
  items = [
    { x: 12, y: 6, emoji: '🧪', type: 'potion' },
    { x: 18, y: 14, emoji: '💰', type: 'gold' },
    { x: 6, y: 8, emoji: '⚔️', type: 'sword' }
  ];

  player.x = 5;
  player.y = 5;
  player.hp = 100;
  player.gold = 0;
  player.inventory = [];
  player.attack = 10;

  log('Dungeon gestartet! Bewege dich mit den Buttons.');
  updateUI();
  render();
}

function render() {
  mapEl.innerHTML = '';
  const startX = player.x - 5;
  const startY = player.y - 3;

  for (let vy = 0; vy < VIEW_H; vy++) {
    for (let vx = 0; vx < VIEW_W; vx++) {
      const x = startX + vx;
      const y = startY + vy;
      const div = document.createElement('div');
      div.className = 'tile';

      if (x < 0 || y < 0 || x >= 30 || y >= 20 || map[y][x] === 1) {
        div.classList.add('wall');
      } else {
        div.classList.add('floor');
        if (x === player.x && y === player.y) {
          div.textContent = '🧙';
        } else {
          const mon = monsters.find(m => m.x === x && m.y === y && m.hp > 0);
          const it = items.find(i => i.x === x && i.y === y);
          if (mon) div.textContent = mon.emoji;
          else if (it) div.textContent = it.emoji;
        }
      }
      mapEl.appendChild(div);
    }
  }
}

function move(dx, dy) {
  if (player.hp <= 0) return;
  const nx = player.x + dx;
  const ny = player.y + dy;
  if (nx < 1 || ny < 1 || nx > 28 || ny > 18) return;

  const mon = monsters.find(m => m.x === nx && m.y === ny && m.hp > 0);
  if (mon) {
    const dmg = player.attack + Math.floor(Math.random() * 5);
    mon.hp -= dmg;
    log('Du triffst für ' + dmg + ' Schaden!');
    if (mon.hp <= 0) {
      log('Monster besiegt!');
      player.gold += 10;
    } else {
      player.hp -= mon.attack;
      log('Monster trifft zurück!');
      if (player.hp <= 0) log('Game Over');
    }
    updateUI();
    render();
    return;
  }

  const it = items.find(i => i.x === nx && i.y === ny);
  if (it) {
    if (it.type === 'potion') {
      player.inventory.push('Heiltrank');
      log('Heiltrank aufgenommen!');
    } else if (it.type === 'gold') {
      player.gold += 15;
      log('15 Gold gefunden!');
    } else if (it.type === 'sword') {
      player.attack += 5;
      log('Schwert! Angriff +5');
    }
    items = items.filter(i => i !== it);
    updateUI();
  }

  player.x = nx;
  player.y = ny;
  render();
}

function usePotion() {
  if (player.inventory.includes('Heiltrank') && player.hp < player.maxHp) {
    player.inventory.splice(player.inventory.indexOf('Heiltrank'), 1);
    player.hp = Math.min(100, player.hp + 40);
    log('Heiltrank benutzt!');
    updateUI();
    render();
  } else {
    log('Kein Heiltrank oder Leben schon voll.');
  }
}

// Buttons
document.getElementById('up').onclick = () => move(0, -1);
document.getElementById('down').onclick = () => move(0, 1);
document.getElementById('left').onclick = () => move(-1, 0);
document.getElementById('right').onclick = () => move(1, 0);
document.getElementById('potion').onclick = usePotion;
document.getElementById('new').onclick = generateMap;

// Tastatur
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' || e.key === 'w') move(0, -1);
  if (e.key === 'ArrowDown' || e.key === 's') move(0, 1);
  if (e.key === 'ArrowLeft' || e.key === 'a') move(-1, 0);
  if (e.key === 'ArrowRight' || e.key === 'd') move(1, 0);
});

// Start
generateMap();
