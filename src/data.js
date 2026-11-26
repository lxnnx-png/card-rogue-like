export const venues = [
  { name: 'The Neon Dive', part: '01', district: 'DOWNTOWN', color: '#ff583f', neon: '#ff3176', fill: '#8438ff', rooms: ['Eingang', 'Billardraum', 'Hinterzimmer', 'Spielhalle', 'Küche', 'Lager', 'Tresen'], boss: 4, roster: [1,2,3,5,8] },
  { name: 'Electric Palm', part: '02', district: 'WEST END', color: '#53ffc7', neon: '#25f3c3', fill: '#da26ff', rooms: ['Foyer', 'Palmen-Lounge', 'Privatloge', 'Tanzfläche', 'Kühlhaus', 'Sonnendeck', 'Cocktailbar'], boss: 7, roster: [1,2,5,6,7,8] },
  { name: 'Velvet Static', part: '03', district: 'WAREHOUSE ROW', color: '#ee68ff', neon: '#e934fb', fill: '#3454ff', rooms: ['Garderobe', 'Spiegelkabinett', 'Raucherlounge', 'Disco', 'VIP-Flur', 'Keller', 'DJ-Pult'], boss: 10, roster: [3,4,5,6,7,9,10] },
  { name: 'Saint Midnight', part: '04', district: 'UPTOWN', color: '#ffc669', neon: '#ff8d20', fill: '#f42a70', rooms: ['Vorhalle', 'Gold Lounge', 'Roter Salon', 'Boxring', 'Gewölbe', 'Dachbar', 'Die letzte Runde'], boss: 11, roster: [2,3,4,6,7,9,10] },
];

export const fighters = [
  { name: 'Der Stammgast', title: 'Jacke an. Fäuste hoch.', color: '#af243a', trim: '#ffca7a', skin: '#eab08c', hair: '#221824' },
  { name: 'Razor', title: 'Schneller Punk mit kurzem, heftigem Antritt.', color: '#2a6683', trim: '#52f3e6', hair: '#35d5ca', hp: 31, speed: 3.9, damage: 8, wind: .44, reach: 1.23 },
  { name: 'Viper', title: 'Setzt schnelle Tritte aus größerer Distanz.', color: '#7442ad', trim: '#ed76ec', hair: '#d54d28', hp: 34, speed: 3.3, damage: 11, wind: .55, reach: 1.66 },
  { name: 'Grizzly', title: 'Langsame Schwinger mit viel Wucht.', color: '#4a3d44', trim: '#f1a150', hair: '#5a3f35', hp: 61, speed: 1.95, damage: 19, wind: .88, reach: 1.46, size: 1.18 },
  { name: 'Türsteher', title: 'Blockt schnelle Schläge, bis du seine Deckung brichst.', color: '#35264a', trim: '#f04657', hp: 78, speed: 2.3, damage: 18, wind: .68, reach: 1.45, size: 1.18, guard: true },
  { name: 'Switchblade', title: 'Zieht sich nach ihrem Sprungangriff zurück.', color: '#3c4240', trim: '#9ef85f', hair: '#88b534', hp: 37, speed: 3.75, damage: 11, wind: .48, reach: 1.48, dash: true },
  { name: 'Old Guard', title: 'Lässt dich kommen und kontert aus der Deckung.', color: '#9b273b', trim: '#f3ca89', hair: '#b8a29f', hp: 51, speed: 2.7, damage: 14, wind: .6, reach: 1.35, guard: true },
  { name: 'Goldrush', title: 'Verfolgt dich mit langen, schnellen Ausfallschritten.', color: '#b97723', trim: '#ffe182', hair: '#723a27', hp: 63, speed: 3.3, damage: 15, wind: .52, reach: 1.65, dash: true },
  { name: 'Blue Collar', title: 'Zäher Arbeiter mit langem Haken.', color: '#365376', trim: '#78afff', hair: '#afb2b1', hp: 49, speed: 2.5, damage: 12, wind: .76, reach: 1.78 },
  { name: 'Knockout Queen', title: 'Verkettet Schläge, wenn du in Reichweite bleibst.', color: '#b82c49', trim: '#ff7776', skin: '#975748', hp: 66, speed: 3.25, damage: 16, wind: .47, reach: 1.48, combo: true },
  { name: 'The Mask', title: 'Ein Riese, der geradewegs in dich hineinprescht.', color: '#563970', trim: '#ba6cff', skin: '#ad7965', hp: 82, speed: 2.5, damage: 22, wind: .77, reach: 1.7, size: 1.23, dash: true },
  { name: 'Saint Midnight', title: 'Champion der Sperrstunde. Deckung, Tempo und lange Kombos.', color: '#b14d22', trim: '#ffbe4e', hair: '#f1dacb', hp: 110, speed: 3.1, damage: 23, wind: .55, reach: 1.72, size: 1.22, guard: true, combo: true },
];

export const upgrades = [
  { id:'bourbon', title:'Burning Bourbon', kind:'DRINK', art:0, tone:'#ffad4a', desc:'+20 % Schlagschaden, +18 LP.', apply:p=>{p.power+=.2;p.hp+=18;} },
  { id:'vice', title:'Miami Vice', kind:'DRINK', art:1, tone:'#fa66c8', desc:'+26 maximale LP und +40 LP.', apply:p=>{p.maxHp+=26;p.hp+=40;} },
  { id:'tonic', title:'Ecto Tonic', kind:'DRINK', art:2, tone:'#67fcd3', desc:'+14 % Bewegungstempo. Rollen kosten 6 Ausdauer weniger.', apply:p=>{p.speed+=.14;p.dodgeCost=Math.max(8,p.dodgeCost-6);} },
  { id:'beer', title:'Blue Hour', kind:'DRINK', art:3, tone:'#76b5ff', desc:'+30 maximale Ausdauer, Regeneration beschleunigt.', apply:p=>{p.maxStamina+=30;p.regen+=6;} },
  { id:'redline', title:'Redline', kind:'KARTE', art:4, tone:'#ff664c', desc:'Harte Treffer verursachen 35 % mehr Schaden.', apply:p=>{p.heavy+=.35;} },
  { id:'surge', title:'Power Surge', kind:'KARTE', art:5, tone:'#ce82ff', desc:'Jeder dritte leichte Treffer entlädt sich im Umkreis.', apply:p=>{p.shock+=1;} },
  { id:'brass', title:'Messingfäuste', kind:'KARTE', art:6, tone:'#ffce78', desc:'Leichte Treffer verursachen +5 Schaden.', apply:p=>{p.jab+=5;} },
  { id:'ghost', title:'Ghost Step', kind:'KARTE', art:7, tone:'#73eeff', desc:'Ausweichen dauert länger und lädt den nächsten Schlag auf.', apply:p=>{p.ghost+=1;} },
  { id:'vamp', title:'After Hours', kind:'KARTE', art:8, tone:'#f766ad', desc:'Jeder Knockout bringt dir 7 LP zurück.', apply:p=>{p.leech+=7;} },
  { id:'heart', title:'Second Wind', kind:'KARTE', art:9, tone:'#ff8d62', desc:'Bei leerer Lebensleiste einmal auf 45 LP zurückkehren.', apply:p=>{p.revives+=1;} },
  { id:'ice', title:'Cold Read', kind:'KARTE', art:10, tone:'#8fc5ff', desc:'Konter lassen Gegner länger taumeln.', apply:p=>{p.stunBonus+=.32;} },
  { id:'disco', title:'Disco Inferno', kind:'KARTE', art:11, tone:'#ffd27a', desc:'Harte Treffer lösen eine Schockwelle aus.', apply:p=>{p.wave+=1;} },
  { id:'punch', title:'Haymaker', kind:'KARTE', art:4, tone:'#ffa180', desc:'Harte Treffer haben +0,5 m Reichweite.', apply:p=>{p.range+=.5;} },
  { id:'jack', title:'Black Jack', kind:'DRINK', art:0, tone:'#ffa458', desc:'Du erleidest 18 % weniger Schaden.', apply:p=>{p.armor*=.82;} },
  { id:'mirror', title:'Mirrorball', kind:'KARTE', art:11, tone:'#f6e8aa', desc:'Perfekte Blocks füllen 28 Ausdauer auf.', apply:p=>{p.parryRegen+=28;} },
  { id:'skull', title:'Dead Man’s Hand', kind:'KARTE', art:8, tone:'#ec8cd9', desc:'Unter 35 % LP verursachst du 40 % mehr Schaden.', apply:p=>{p.rage+=.4;} },
  { id:'runner', title:'Runaway', kind:'KARTE', art:7, tone:'#7ff2d7', desc:'+20 % Bewegungstempo und +12 maximale Ausdauer.', apply:p=>{p.speed+=.2;p.maxStamina+=12;} },
  { id:'cola', title:'Cherry Bomb', kind:'DRINK', art:1, tone:'#ff6995', desc:'+25 LP. Der erste Treffer jedes Raums verursacht doppelten Schaden.', apply:p=>{p.hp+=25;p.first+=1;} },
];

export const pickupNames = { health:'Erste Hilfe', energy:'Energy Drink', score:'Bar-Token' };
export const refusals = [
  '„Du bist schon voll. Für dich gibt’s heute nichts mehr.“',
  '„Ich hab vom Neon Dive gehört. Du kriegst hier keinen Drink.“',
  '„Ein Glas Wasser vielleicht. Alles andere kannst du vergessen.“',
  '„Sperrstunde. Und du hattest ohnehin schon genug.“',
];
export const nextRooms = [[1,2],[3],[3],[4,5],[6],[6],[]];
export const roomPositions = [[9,50],[27,21],[27,79],[49,50],[71,21],[71,79],[91,50]];
export const random = (min,max) => min + Math.random()*(max-min);
export function shuffle(items) {
  const copy = [...items];
  for (let i=copy.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
