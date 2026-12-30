/* Floorlight: all data here is invented. Totals shown in the UI are computed from it. */
const D = (() => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const between = (a, b) => a + rnd() * (b - a);

  const GAMES = ['Copper Canyon', 'Moon Garden', 'Pearl Diver', 'Wild Meridian', 'Lucky Lantern', 'Dragon Tide'];
  const slots = [];
  const slot = (x, z, r) => {
    const n = slots.length + 1, g = Math.floor(rnd() * 6), denom = pick([0.01, 0.01, 0.05, 0.25, 1]);
    const coin = Math.round(between(1800, 14800)), theo = +between(6.5, 11).toFixed(1);
    slots.push({ kind: 'slot', id: 'S-' + String(n).padStart(3, '0'), x, z, r, game: GAMES[g], g, denom, coin, theo,
      win: Math.round(coin * (theo + between(-7, 6)) / 100), status: rnd() < 0.6 ? 'busy' : 'free', tickets: Math.round(between(4, 31)) });
  };
  const bank = (cx, cz, n, r) => { for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 1.05, b = 0.42 * s, c = Math.cos(r), d = Math.sin(r);
    slot(cx + a * c + b * d, cz - a * d + b * c, s > 0 ? r : r + Math.PI); } };
  const pod = (cx, cz, n, rad) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; slot(cx + Math.sin(a) * rad, cz + Math.cos(a) * rad, a); } };
  for (let i = 0; i < 16; i++) if (i % 6 !== 5) slot(-29, -15 + i * 1.8, Math.PI / 2);
  bank(-20.5, -14, 6, 0); bank(-11, -14, 6, 0); bank(-1.5, -14, 6, 0);
  pod(-21.5, -6.5, 6, 1.25); pod(-14, -6.5, 6, 1.25); pod(-6.5, -6.5, 6, 1.25); pod(1, -6.5, 6, 1.25);
  bank(-20.5, 2, 5, Math.PI / 4); bank(-12, 2, 5, Math.PI / 4); bank(-3.5, 2, 5, Math.PI / 4);
  pod(-22, 11, 7, 1.4); pod(-14.5, 11.5, 7, 1.4); bank(-7, 11.5, 5, Math.PI / 2);
  slots.forEach((s, i) => { if (i % 41 === 17) s.status = 'down'; });

  const DEALERS = ['Ines', 'Kofi', 'Mei', 'Sam', 'Lucia', 'Arjun', 'Hana', 'Theo', 'Ruth', 'Diego', 'Nadia', 'Owen'];
  const tables = [];
  const table = (id, type, x, z, seats, min) => {
    const players = Math.max(1, Math.round(between(1, seats))), drop = Math.round(between(60, 320)) * 100;
    tables.push({ kind: 'table', id, type, x, z, r: 0, seats, players, min, drop, win: Math.round(drop * between(0.08, 0.27)),
      dealer: DEALERS[tables.length], pace: Math.round(type === 'Roulette' ? between(32, 40) : between(58, 76)), float: Math.round(between(55, 95)) });
  };
  [10, 15.2, 20.4, 25.6].forEach((x, i) => table('BJ-0' + (i + 1), 'Blackjack', x, -4.5, 6, [15, 25, 25, 50][i]));
  table('RO-01', 'Roulette', 10.6, 2.2, 7, 10); table('RO-02', 'Roulette', 16.4, 2.2, 7, 25);
  table('BA-01', 'Baccarat', 21.8, 2.2, 7, 50); table('BA-02', 'Baccarat', 26.6, 2.2, 7, 100);
  [10, 15.2, 20.4, 25.6].forEach((x, i) => table('BJ-0' + (i + 5), 'Blackjack', x, 9.4, 6, [15, 15, 25, 100][i]));
  tables.find(t => t.id === 'BJ-06').float = 22;

  const kiosks = [12, 15, 18, 21].map((x, i) => ({ kind: 'kiosk', id: 'K-0' + (i + 1), x, z: -11.6, r: 0,
    cash: [71, 58, 9, 64][i], paid: [18420, 22165, 31780, 14905][i], tickets: [96, 121, 174, 83][i] }));
  const cage = { kind: 'cage', id: 'Main cage', x: 16.5, z: -16.2, r: 0, paid: 64310, tickets: 58 };

  const byId = id => slots.find(s => s.id === id) || tables.find(t => t.id === id) || kiosks.find(k => k.id === id);

  /* last 12 hours, used by the small charts */
  slots.forEach(s => { s.shape = Array.from({ length: 12 }, () => between(.65, 1.35)); });
  tables.forEach(t => { t.shape = Array.from({ length: 12 }, () => Math.round(t.pace * between(.86, 1.12))); t.shape[11] = t.pace; });
  kiosks.forEach(k => { let c = 97; k.shape = Array.from({ length: 12 }, (_, i) => Math.round(97 - (97 - k.cash) * Math.pow(i / 11, 1.15))); });

  /* One guest's evening. `net` is from the guest's side. `ticket` is the TITO balance on leaving. */
  const stops = [
    { at: 'S-020', start: 965, mins: 33, wager: 490, net: -120 }, { at: 'S-046', start: 1012, mins: 28, wager: 600, net: 320 },
    { at: 'S-066', start: 1055, mins: 42, wager: 1282, net: -210 }, { at: 'BJ-06', start: 1120, mins: 64, wager: 1200, net: 180 },
    { at: 'S-098', start: 1202, mins: 24, wager: 800, net: -260 }, { at: 'S-112', start: 1240, mins: 58, wager: 843, net: -190 }];
  let bal = 500; stops.forEach(s => { bal += s.net; s.ticket = bal; });
  byId('S-058').win -= 4820; /* the jackpot counts against today's win */
  const player = { kind: 'player', id: 'P-20418', name: 'Nora Whitfield', tier: 'Gold', buyIn: 500, limit: 300, stops };
  player.wager = stops.reduce((a, s) => a + s.wager, 0);
  player.net = stops.reduce((a, s) => a + s.net, 0);
  player.mins = stops.reduce((a, s) => a + s.mins, 0);
  player.hours = [16, 17, 18, 19, 20, 21].map(h => {
    let w = 0, n = 0;
    stops.forEach(s => { const o = Math.max(0, Math.min(s.start + s.mins, h * 60 + 60) - Math.max(s.start, h * 60)) / s.mins; w += s.wager * o; n += s.net * o; });
    return { h, w: Math.round(w), n: Math.round(n) };
  });
  [stops[5].at].forEach(id => byId(id).status = 'busy');

  const staff = [
    { id: 'megan', name: 'Megan', role: 'Slot attendant', x: -9, z: -3, color: 0xe08a1e },
    { id: 'marcus', name: 'Marcus', role: 'Cash technician', x: 24, z: -12.5, color: 0xe08a1e },
    { id: 'tomas', name: 'Tomás', role: 'Chip runner', x: 9, z: -13.5, color: 0xe08a1e },
    { id: 'daniel', name: 'Daniel', role: 'Cage cashier', x: 7.4, z: -17, color: 0xe08a1e },
    { id: 'amelia', name: 'Amelia', role: 'Player host', x: 5, z: 6, color: 0xe08a1e }];

  const alerts = [
    { id: 'a1', at: 'S-058', area: 'slots', level: 'high', title: 'Hand-paid jackpot at S-058', sub: '$4,820, above what the machine can pay itself', staff: 'megan', act: 'Send Megan',
      steps: ['Jackpot', 'Attendant sent', 'At machine', 'Verified and paid', 'Back in play'] },
    { id: 'a2', at: 'K-03', area: 'cash', level: 'mid', title: 'Kiosk K-03 is low on cash', sub: '9% left. At this rate it runs out in 25 min', staff: 'marcus', act: 'Send Marcus',
      steps: ['Low cash', 'Technician sent', 'At kiosk', 'Refilled', 'Back to normal'] },
    { id: 'a3', at: 'BJ-06', area: 'tables', level: 'mid', title: 'BJ-06 needs a chip fill', sub: 'Tray at 22%. Requested by Diego', staff: 'tomas', act: 'Approve fill',
      steps: ['Requested', 'Runner sent', 'At table', 'Dealer counts in', 'Tray full'] },
    { id: 'a4', at: 'S-112', area: 'players', level: 'mid', title: 'Nora is close to her own limit', sub: '$280 of the $300 loss limit she set', staff: 'amelia', act: 'Send Amelia',
      steps: ['Near limit', 'Host sent', 'With guest', 'Checked in', 'Logged'] }];
  /* how each job plays out: what is happening at each step, what goes in the log, and what is kept at the end */
  const play = {
    a1: { short: 'Jackpot at S-058', helper: 'daniel', hitAt: -60,
      doing: ['The machine has locked itself. The guest is waiting.', 'Megan is walking over. Daniel is bringing $4,820 from the cage.', 'Megan checks the guest’s ID and the win. Daniel is on his way with the cash.', 'The guest signs the tax form. Megan counts out $4,820 and Daniel witnesses it.'],
      log: ['$4,820 win. Machine locks', 'Megan and Daniel sent', 'Megan arrives, checks ID and win', '$4,820 paid, Daniel witnesses', 'Machine unlocked, guest plays on'],
      end: { title: 'Jackpot paid', wait: ['Guest waited', 0, 3], facts: [['Paid in cash', '$4,820'], ['Paid by', 'Megan'], ['Witness', 'Daniel'], ['Tax form W-2G', 'Signed']] } },
    a2: { short: 'K-03 low on cash', hitAt: -240,
      doing: ['Guests can still use it, but it will run out soon.', 'Marcus is walking over with the cash.', 'Marcus opens the kiosk and checks what is left.', 'Marcus loads the cash and the kiosk counts it.'],
      log: ['Kiosk drops to 9%', 'Marcus sent', 'Marcus opens the kiosk', '$26,100 loaded and counted', 'Kiosk back in service'],
      end: { title: 'Kiosk refilled', wait: ['Time to fix', 1, 4], facts: [['Cash added', '$26,100'], ['Cash level', '9% to 96%'], ['Refilled by', 'Marcus'], ['Count', 'Matched']] } },
    a3: { short: 'BJ-06 needs chips', hitAt: -120,
      doing: ['Play continues while the table waits.', 'Tomás is walking over with the chips.', 'Tomás hands the chips to Diego.', 'Diego counts the chips in on the table, in view of the guests.'],
      log: ['Diego asks for chips', 'Fill approved, Tomás sent', 'Tomás reaches the table', '$26,400 counted in', 'Both sign, play continues'],
      end: { title: 'Chips delivered', wait: ['Time to deliver', 1, 4], facts: [['Chips added', '$26,400'], ['Chip tray', '22% to 88%'], ['Delivered by', 'Tomás'], ['Counted by', 'Diego']] } },
    a4: { short: 'Check in with Nora', hitAt: -180,
      doing: ['Nora has $20 left before the limit she set.', 'Amelia is walking over.', 'Amelia says hello and mentions the limit, away from other guests.', 'Nora decides what to do next. Amelia does not offer anything to keep her playing.'],
      log: ['Nora reaches $280 of $300', 'Amelia sent', 'Amelia is with Nora', 'Nora keeps her limit', 'Check-in logged'],
      end: { title: 'Guest checked in', wait: ['Time to check in', 1, 2], facts: [['Nora’s choice', 'Keep the $300 limit'], ['Offers', 'Still paused'], ['Checked in by', 'Amelia']] } } };
  alerts.forEach(a => Object.assign(a, play[a.id], { step: 0, times: [] }));

  const ticket = { id: 'TK-88213', amount: 1284.6, from: 'S-031', steps: [
    { t: 'Printed', s: 'S-031, 21:12' }, { t: 'Carried', s: '6 min' }, { t: 'Kiosk K-02', s: 'Over $1,000 limit' }, { t: 'Cage', s: 'Paid 21:24' }, { t: 'Matched', s: 'Books balance' }] };
  return { rnd, pick, between, slots, tables, kiosks, cage, byId, player, staff, alerts, ticket, start: 21 * 3600 + 38 * 60 };
})();
