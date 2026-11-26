import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-900-italic.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import './style.css';
import { Game } from './game';
import { venues, fighters, upgrades, nextRooms, roomPositions, refusals } from './data';
import { setAudio } from './audio';
import { asset } from './assets';

const $=selector=>document.querySelector(selector);
const art=(group,i)=>asset(`${group}-${i}.webp`);
const controls=[
  ['W A S D','Bewegen'],['J','Jab'],['K','Schwerer Schlag'],['L','Ausweichen'],['LEER','Blocken'],
];
const keyCaps=combo=>combo.split(' ').map(key=>`<kbd>${key}</kbd>`).join('');
const bumper=(word,short=false)=>`<span class="brand-mark ${short?'brand-mini':''}" aria-label="${word}">LAST<span>CALL</span><i></i></span>`;

$('#app').innerHTML=`
  <header class="topbar">
    <div class="top-inner">
      <a href="#spiel" class="brand" aria-label="Last Call — Spiel">${bumper('Last Call',true)}<span class="brand-divider"></span><span class="brand-caption">NEON ARCADE<br><b>VOL. 01</b></span></a>
      <nav aria-label="Hauptnavigation">
        <button class="nav-button selected" data-view="spiel"><span class="nav-icon">▸</span> SPIEL</button>
        <button class="nav-button" data-view="kodex"><span class="nav-icon">▤</span> KODEX</button>
      </nav>
      <button class="audio-button" id="audio" aria-pressed="false"><span class="speaker" aria-hidden="true">◖</span><span>TON AUS</span></button>
    </div>
  </header>
  <main class="shell">
    <section id="play-view" aria-label="Last Call">
      <div class="stage-title">
        <div>
          <div class="eyebrow"><span class="signal"></span> NACHTLAUF <span class="separator">/</span> <span id="district">DOWNTOWN</span></div>
          <h1 id="venue-title">The Neon Dive</h1>
        </div>
        <div class="score-block"><span>BESTWERT</span><strong id="record">000000</strong></div>
      </div>

      <div class="game-grid">
        <div class="cabinet">
          <div class="frame-head"><span><b class="frame-led"></b> <span id="screen-label">ARCADE STANDBY</span></span><span id="room-label">KAPITEL 01 / 04</span></div>
          <div class="arena" id="arena" data-state="title" aria-label="Kampfarena">
            <div class="screen-overlay" id="screen-overlay"></div>
            <div class="in-game" id="in-game" hidden>
              <div class="fight-tag"><span id="fight-label">EINGANG</span><b id="enemy-counter">02 GEGNER</b></div>
              <button class="pause-button" aria-label="Pause" data-action="pause"><i></i><i></i></button>
              <div id="combo" class="combo" hidden><span></span><small>TREFFERKOMBO</small></div>
              <div class="mobile-vitals" aria-hidden="true"><i></i><i></i></div>
              <div id="dialogue" class="dialogue" hidden><b>BARKEEPERIN</b><span></span></div>
            </div>
            <div id="fx" class="effects" aria-hidden="true"></div>
            <div class="hit-flash" aria-hidden="true"></div>
            <div class="scanlines" aria-hidden="true"></div>
          </div>
          <div class="frame-foot"><span><i></i> LIVE AUS DER NACHT</span><span id="run-score">SCORE 000000</span></div>
          <div class="touch-controls" id="touch-controls" hidden aria-label="Touch-Steuerung">
            <div class="d-pad">${[['KeyW','↑','Hoch'],['KeyA','←','Links'],['KeyS','↓','Runter'],['KeyD','→','Rechts']].map(([k,label,name])=>`<button data-key="${k}" aria-label="${name}">${label}</button>`).join('')}</div>
            <div class="touch-actions">${[['KeyJ','JAB'],['KeyK','POWER'],['KeyL','DODGE'],['Space','BLOCK']].map(([k,label])=>`<button data-key="${k}">${label}</button>`).join('')}</div>
          </div>
        </div>
        <aside class="sidebar">
          <section class="panel route-panel">
            <div class="panel-head"><h2><span class="panel-icon" aria-hidden="true">⌘</span> NACHTROUTE</h2><span class="panel-index" id="chapter-number">01 / 04</span></div>
            <div class="room-map" id="room-map"></div>
            <div class="panel-tail"><span class="current-dot"></span><span id="room-name">Eingang</span><span id="venue-progress" class="faint">0 / 5</span></div>
          </section>
          <section class="panel stat-panel">
            <div class="panel-head"><h2><span class="panel-icon" aria-hidden="true">✦</span> KÄMPFER</h2><span class="panel-index">P1</span></div>
            <div class="profile"><img width="49" height="49" src="${art('fighters',0)}" alt=""><div><b>Der Stammgast</b><span>AUF EINEN LETZTEN.</span></div></div>
            <div class="meters">
              <div class="meter-info"><span>LEBEN</span><b id="hp-count">120 / 120</b></div><div class="meter hp" role="meter" aria-label="Leben" id="hp-meter"><i></i></div>
              <div class="meter-info"><span>AUSDAUER</span><b id="stamina-count">100 / 100</b></div><div class="meter stamina" role="meter" aria-label="Ausdauer" id="stamina-meter"><i></i></div>
            </div>
          </section>
          <section class="panel deck-panel">
            <div class="panel-head"><h2><span class="panel-icon cards-icon" aria-hidden="true"></span> DEIN DECK</h2><span class="panel-index" id="deck-count">00</span></div>
            <div id="deck-list" class="deck-list" tabindex="0" aria-label="Karten und Drinks im Deck"></div>
          </section>
        </aside>
      </div>

      <div class="controls">
        <span class="controls-title"><span aria-hidden="true">⌨</span> STEUERUNG</span>
        <div class="key-list">${controls.map(([combo,label])=>`<span class="key-group"><span class="caps">${keyCaps(combo)}</span><span>${label}</span></span>`).join('')}</div>
        <button class="help-button" data-action="help">KAMPFTIPPS <span>↗</span></button>
      </div>
    </section>
    <section id="codex-view" hidden></section>
    <footer class="footer"><span>LAST CALL <i>◆</i> EIN NEON BAR BRAWLER</span><span>EST. 1987 <i>◆</i> BUILD 1.0</span></footer>
  </main>
  <dialog id="help"><div class="help-content">
    <div class="modal-kicker">// TRAININGSMODUS</div>
    <h2>Kampftipps</h2>
    <p>Die Leuchtringe unter Gegnern kündigen einen Angriff an. Ein schneller Jab unterbricht das Ausholen. Warte mit einem schweren Schlag auf eine Öffnung.</p>
    <ul>
      <li><b>Perfekter Block.</b> Drücke Leertaste kurz vor dem Treffer. Der Gegner taumelt und du kannst kontern.</li>
      <li><b>Ausweichen.</b> Halte eine Richtung und drücke L. Ohne Richtung springst du zurück.</li>
      <li><b>Ausdauer.</b> Harte Schläge und Rollen kosten Kraft. Lass die Deckung fallen, um sie schneller zu regenerieren.</li>
      <li><b>Maus.</b> Mit Linksklick schlägst du leicht, mit Rechtsklick schwer. Der Klick zielt in Richtung des Zeigers.</li>
    </ul>
    <button class="cta" data-action="close-help">ALLES KLAR <span>→</span></button>
  </div></dialog>
`;

const screen=$('#screen-overlay');
const arena=$('#arena');
arena.style.setProperty('--cover', `url("${asset('cover.webp')}")`);
const digits=n=>String(n).padStart(6,'0');
let screenKey='';
let routeKey='';
let deckKey=null;
let audioOn=false;
let currentView='spiel';
let helpPaused=false;

function title() {
  return `<div class="title-screen">
    <div class="hero-meta"><span class="live-mark"></span> THE NEON DIVE <i></i> 1987</div>
    <div class="hero-content">
      <div class="hero-kicker"><i></i> EIN NEON BAR BRAWLER <i></i></div>
      <div class="hero-logo" aria-label="Last Call"><span>LAST</span> <span>CALL</span></div>
      <p>Kein Drink. Nur Ärger.</p>
      <button class="cta" data-action="start"><span class="play-triangle">▶</span> RUN STARTEN <span class="cta-arrow">→</span></button>
      <div class="start-hint"><kbd>ENTER</kbd> ZUM STARTEN</div>
    </div>
    <div class="hero-corner" aria-hidden="true">01.04</div>
  </div>`;
}

function modal(kicker,heading,body,action='') {
  return `<div class="game-modal"><div class="modal-kicker">${kicker}</div><h2>${heading}</h2>${body}${action}</div>`;
}

function renderScreen(game){
  const p=game.player;
  const venue=venues[game.chapter];
  const state=game.state;
  const left=game.enemies.filter(e=>!e.dead).length;
  const key=`${state}:${game.chapter}:${game.room}`;
  arena.dataset.state=state;
  $('#in-game').hidden=state!=='fight';
  $('#touch-controls').hidden=state!=='fight';
  $('#fight-label').textContent=game.room===6?'BOSS · '+fighters[venue.boss].name.toUpperCase():venue.rooms[game.room].toUpperCase();
  $('#enemy-counter').textContent=left===0?'RAUM GESICHERT':`${String(left).padStart(2,'0')} GEGNER`;
  $('#combo').hidden=p.combo<2;
  $('#combo span').textContent=`×${p.combo}`;
  $('#dialogue').hidden=state!=='fight' || !game.dialogue;
  $('#dialogue span').textContent=refusals[game.chapter];
  if(key===screenKey) return;
  screenKey=key;
  if (state==='title') screen.innerHTML=title();
  else if(state==='fight') screen.innerHTML='';
  else if(state==='route') {
    const rooms=nextRooms[game.room];
    screen.innerHTML=modal('// RAUM GESICHERT',rooms.length>1?'Wähle deinen Weg':'Weiter durch die Bar',
      `<p>${venue.rooms[game.room]} ist frei. +8 LP</p><div class="route-picks">${rooms.map((room,i)=>`
        <button class="route-option" data-room="${room}"><span class="route-num">0${i+1}</span><span><small>${room===6?'BOSSRAUM':'NÄCHSTER RAUM'}</small><b>${venue.rooms[room]}</b></span><span class="route-arr">→</span></button>`).join('')}</div>`);
  } else if(state==='reward') {
    const atBar=game.room===6;
    const heading=atBar
      ? (game.chapter===venues.length-1?'Die letzte Runde geht aufs Haus.':'Heute geht einer aufs Haus.')
      : 'Du findest Nachschub.';
    screen.innerHTML=modal(atBar?'// BARKEEPERIN':'// RAUM GESICHERT',heading,
      `<p>Wähle einen Drink oder eine Karte für den Rest des Runs.</p><div class="reward-grid">${game.offers.map(offer=>`
        <button class="reward" data-upgrade="${offer.id}" style="--item:${offer.tone}"><img src="${art('items',offer.art)}" alt=""><span class="reward-kind">${offer.kind}</span><b>${offer.title}</b><span class="reward-desc">${offer.desc}</span></button>`).join('')}</div>`);
  } else if (state==='paused') {
    screen.innerHTML=modal('// PAUSE','Kurze Verschnaufpause','<p>Die Nacht wartet auf dich.</p>','<button class="cta" data-action="pause">WEITERKÄMPFEN <span>→</span></button><button class="text-button" data-action="home">ZUM TITELBILD</button>');
  } else if(state==='dead' || state==='won') {
    screen.innerHTML=modal(state==='won'?'// RUN ABGESCHLOSSEN':'// GAME OVER',state==='won'?'Die Bar ist leer.':'Feierabend.',
      `<p>${game.kos} K.O. <span class="separator">/</span> ${digits(game.score)} PUNKTE</p>`,
      '<button class="cta" data-action="start">NEUER RUN <span>→</span></button><button class="text-button" data-action="home">ZUM TITELBILD</button>');
  } else {
    screen.innerHTML=modal('// SIGNAL UNTERBROCHEN','WebGL fehlt','<p>Aktiviere Hardwarebeschleunigung oder versuche es in einem anderen Browser. Der Kodex ist weiterhin verfügbar.</p>','<button class="cta" data-action="home">ZUM TITELBILD <span>→</span></button>');
  }
}

function drawMap(game) {
  const visited=game.visited;
  const key=`${game.chapter}:${game.room}:${game.state}:${visited.join(',')}`;
  if(routeKey===key) return;
  routeKey=key;
  const available=game.state==='route'?nextRooms[game.room]:[];
  const venue=venues[game.chapter];
  $('#room-map').innerHTML=`
    <canvas width="545" height="144" aria-hidden="true"></canvas>
    ${roomPositions.map(([x,y],i)=>`
      <span class="map-node ${game.room===i?'current':''} ${visited.includes(i)?'visited':''} ${available.includes(i)?'available':''} ${i===6?'boss-node':''}" style="--x:${x}%;--y:${y}%" title="${venue.rooms[i]}">
        ${i===6?'◆':i===0?'•':i===3?'✦':'·'}
      </span>`).join('')}`;
  const canvas=$('#room-map canvas');
  const ctx=canvas.getContext('2d');
  ctx.lineWidth=2;
  nextRooms.forEach((edges,start)=>edges.forEach(end=>{
    const [x,y]=roomPositions[start];
    const [nx,ny]=roomPositions[end];
    ctx.strokeStyle=visited.includes(start)&&visited.includes(end)?venue.color:available.includes(end)?'#a66e67':'#484050';
    ctx.setLineDash(visited.includes(start)&&visited.includes(end)?[]:[5,5]);
    ctx.beginPath();
    ctx.moveTo(x/100*canvas.width,y/100*canvas.height);
    ctx.lineTo(nx/100*canvas.width,ny/100*canvas.height);
    ctx.stroke();
  }));
}

function meter(id,value,max) {
  const meter=$(`#${id}-meter`);
  const rounded=Math.ceil(Math.max(0,value));
  $(`#${id}-count`).textContent=`${rounded} / ${max}`;
  meter.setAttribute('aria-valuemin','0');
  meter.setAttribute('aria-valuemax',String(max));
  meter.setAttribute('aria-valuenow',String(rounded));
  meter.firstElementChild.style.width=`${Math.max(0,value/max)*100}%`;
}

function render(game) {
  const p=game.player;
  const venue=venues[game.chapter];
  renderScreen(game);
  drawMap(game);
  $('#play-view').style.setProperty('--venue',venue.color);
  $('#district').textContent=venue.district;
  $('#venue-title').textContent=venue.name;
  $('#record').textContent=digits(game.best);
  $('#run-score').textContent='SCORE '+digits(game.score);
  $('#screen-label').textContent=game.state==='title'?'ARCADE STANDBY':game.state==='fight'?'ARCADE AKTIV':'ARCADE';
  $('#room-label').textContent=`KAPITEL ${venue.part} / 04`;
  $('#chapter-number').textContent=`${venue.part} / 04`;
  $('#room-name').textContent=venue.rooms[game.room];
  const done=Math.max(0,game.visited.length-(game.state==='fight'||game.state==='paused'||game.state==='dead'?1:0));
  $('#venue-progress').textContent=`${done} / 5`;
  meter('hp',p.hp,p.maxHp);
  meter('stamina',p.stamina,p.maxStamina);
  arena.style.setProperty('--health',`${p.hp/p.maxHp*100}%`);
  arena.style.setProperty('--energy',`${p.stamina/p.maxStamina*100}%`);
  const id=game.deck.join(',');
  if(deckKey!==id){
    deckKey=id;
    $('#deck-count').textContent=String(game.deck.length).padStart(2,'0');
    $('#deck-list').innerHTML=game.deck.length?game.deck.map(key=>{
      const item=upgrades.find(u=>u.id===key);
      return `<div class="deck-entry" title="${item.desc}"><img src="${art('items',item.art)}" alt=""><span>${item.title}</span></div>`;
    }).join(''):'<div class="empty-deck"><i>◇</i><span>Dein Deck ist leer.<small>Nachschub gibt’s ab dem ersten Raum.</small></span></div>';
  }
}

const game=new Game(arena,$('#fx'),render);
render(game);

const codex=$('#codex-view');
codex.innerHTML=`
  <div class="stage-title"><div><div class="eyebrow"><span class="signal"></span> NACHTSCHICHT <span class="separator">/</span> KODEX</div><h1>Die Nachtakte</h1></div><button class="help-button" data-view="spiel">ZUM SPIEL <span>↗</span></button></div>
  <div class="codex-tabs"><button class="selected" data-codex="fighters">KÄMPFER <span>11</span></button><button data-codex="items">DRINKS & KARTEN <span>${upgrades.length}</span></button></div>
  <div id="codex-grid" class="codex-grid"></div>`;

function renderCodex(tab) {
  for(const button of document.querySelectorAll('[data-codex]')) button.classList.toggle('selected',button.dataset.codex===tab);
  const items=tab==='items';
  const list=items?upgrades:fighters.slice(1);
  $('#codex-grid').innerHTML=list.map((item,i)=>`
    <article class="codex-card ${items?'item-card':''}" style="--item:${item.tone || item.trim}">
      <img src="${art(tab,items?item.art:i+1)}" alt="">
      <div><span>${item.kind || (venues.some(v=>v.boss===i+1)?'BOSS':'GEGNER')}</span><h2>${item.title&&items?item.title:item.name}</h2><p>${items?item.desc:item.title}</p></div>
    </article>`).join('');
}
renderCodex('fighters');

function view(id) {
  if(id===currentView) return;
  if(id==='kodex' && game.state==='fight') game.pause();
  currentView=id;
  $('#play-view').hidden=id!=='spiel';
  codex.hidden=id!=='kodex';
  for(const button of document.querySelectorAll('.nav-button')) {
    const active=button.dataset.view===id;
    button.classList.toggle('selected',active);
    button.setAttribute('aria-current',active?'page':'false');
  }
}

function focusArenaOnTouch() {
  if(matchMedia('(pointer: coarse)').matches) arena.scrollIntoView({block:'start',behavior:'smooth'});
}

document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button) return;
  const {action,view:id,room,upgrade,codex:tab}=button.dataset;
  if(id) view(id);
  if(tab) renderCodex(tab);
  if(room!==undefined) game.chooseRoom(Number(room));
  if(upgrade) game.chooseUpgrade(upgrade);
  if(action==='start') {
    game.start();
    focusArenaOnTouch();
  }
  if(action==='pause') game.pause();
  if(action==='home') game.home();
  if(action==='help'){
    helpPaused=game.state==='fight';
    if(helpPaused) game.pause();
    $('#help').showModal();
  }
  if(action==='close-help') $('#help').close();
});

$('#help').addEventListener('close',()=>{
  if(helpPaused && game.state==='paused') game.pause();
  helpPaused=false;
});

$('.brand').addEventListener('click',event=>{
  event.preventDefault();
  view('spiel');
});

$('#audio').addEventListener('click',()=>{
  audioOn=setAudio(!audioOn);
  $('#audio').setAttribute('aria-pressed',String(audioOn));
  $('#audio span:last-child').textContent=audioOn?'TON AN':'TON AUS';
});

window.addEventListener('keydown',event=>{
  if(event.repeat || event.key!=='Enter' || currentView!=='spiel' || $('#help').open || event.target.closest('button,a')) return;
  if(['title','dead','won'].includes(game.state)) game.start();
});

for(const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('pointerdown',event=>{
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    game.press(button.dataset.key);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(name,()=>game.release(button.dataset.key));
  }
  button.addEventListener('keydown',event=>{
    if(event.code==='Enter' || event.code==='Space') game.press(button.dataset.key,event.repeat);
  });
  button.addEventListener('keyup',()=>game.release(button.dataset.key));
}
