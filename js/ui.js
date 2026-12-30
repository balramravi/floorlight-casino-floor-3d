const $ = s => document.querySelector(s), E = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const usd = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US'), signed = n => (n > 0 ? '+' : '') + usd(n);
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0), hm = m => `${Math.floor(m / 60)}h ${m % 60}m`, at = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const phone = () => innerWidth <= 820;

const AREAS = { overview: ['Overview', 0, 0, 1], slots: ['Slots', -13, -1, 1.75], tables: ['Tables', 18, 3, 2.3], cash: ['Tickets and cash', 18, -14, 2.7], players: ['Guests', -4, -1, 1.12] };
let area = 'overview', tab = 'alerts', sel = null, now = D.start, tkStep = 4, mode = 'occupancy';
const open = a => a.step < a.steps.length - 1, alertsIn = k => D.alerts.filter(a => open(a) && (k === 'overview' || a.area === k));

/* ---- top bar and key figures ---- */
const drawNav = () => $('#areas').innerHTML = Object.entries(AREAS).map(([k, a]) => { const n = k === 'overview' ? 0 : alertsIn(k).length; return `<button data-a="${k}" ${k === area ? 'aria-current="page"' : ''}>${a[0]}${n ? `<i>${n}</i>` : ''}</button>`; }).join('');
const showTab = () => { const n = $('#areas'), c = n.querySelector('[aria-current]'); if (c) n.scrollLeft = c.offsetLeft - n.offsetLeft - 60; };
const kpis = () => {
  const s = D.slots, busy = s.filter(x => x.status === 'busy').length, down = s.filter(x => x.status === 'down').length, coin = sum(s, x => x.coin), win = sum(s, x => x.win), t = D.tables, al = alertsIn(area), P = D.player;
  const seats = sum(t, x => x.seats), pl = sum(t, x => x.players), drop = sum(t, x => x.drop), tw = sum(t, x => x.win);
  const A = ['Open alerts', al.length, al[0] ? al[0].title : 'All clear', al.length ? 'warn' : '', 'alerts'];
  return { overview: [A, ['Slots in play', Math.round(busy / s.length * 100) + '%', `${busy} of ${s.length}`], ['Table seats taken', Math.round(pl / seats * 100) + '%', `${pl} of ${seats}`], ['Casino win today', usd(win + tw), 'Slots and tables'], ['Tickets paid', sum(D.kiosks, k => k.tickets) + D.cage.tickets, 'Kiosks and cage']],
    slots: [A, ['In play', `${busy}/${s.length}`, `${down} out of service`], ['Coin-in today', usd(coin), 'All machines'], ['Slot win', usd(win), 'After payouts'], ['Hold', (win / coin * 100).toFixed(1) + '%', `Expected ${(sum(s, x => x.coin * x.theo) / coin).toFixed(1)}%`]],
    tables: [A, ['Seats taken', `${pl}/${seats}`, `${t.length} tables open`], ['Drop today', usd(drop), 'Cash and chips bought'], ['Table win', usd(tw), 'After payouts'], ['Hold', (tw / drop * 100).toFixed(1) + '%', 'Win as share of drop']],
    cash: [A, ['Paid at kiosks', usd(sum(D.kiosks, k => k.paid)), `${sum(D.kiosks, k => k.tickets)} tickets`], ['Paid at cage', usd(D.cage.paid), `${D.cage.tickets} tickets`], ['Self-served', Math.round(sum(D.kiosks, k => k.tickets) / (sum(D.kiosks, k => k.tickets) + D.cage.tickets) * 100) + '%', 'Tickets paid at a kiosk']],
    players: [A, ['Wagered', usd(P.wager), P.name], ['Net for guest', signed(P.net), `Limit she set: ${usd(P.limit)}`], ['Time in play', hm(P.mins), `${P.stops.length} stops`]] }[area];
};
const drawKpis = () => $('#kpis').innerHTML = kpis().map(([l, v, s, c, t]) => `<${t ? 'button data-tab="alerts"' : 'div'} class="k ${c || ''}"><span>${l}</span><b>${v}</b><small>${E(s)}</small></${t ? 'button' : 'div'}>`).join('');

/* ---- right panel ---- */
const TABS = { overview: ['alerts', 'team'], slots: ['machines', 'alerts'], tables: ['tables', 'alerts'], cash: ['kiosks', 'alerts'], players: ['journey', 'alerts'] };
const LABEL = { alerts: 'Alerts', team: 'Team', machines: 'Machines', tables: 'Tables', kiosks: 'Kiosks and cage', journey: 'Journey' };
const row = (it, a, b, c, d = '') => `<button class="row" data-id="${E(it)}"><span><b>${E(a)}</b><small>${E(b)}</small></span><em class="${d}">${c}</em></button>`;
const hhmm = s => at(Math.floor(s / 60) % 1440), took = a => Math.max(1, Math.floor(a.times[a.end.wait[2]] / 60) - Math.floor(a.times[a.end.wait[1]] / 60)) + ' min';
const nextUp = () => D.alerts.find(x => x.step === 0);
/* what is kept once a job is finished */
const record = a => { const n = nextUp(); return `<section class="rec"><div class="rh"><i>✓</i><div><b>${a.end.title}</b><small>${a.at}, closed at ${hhmm(a.times.at(-1))}</small></div></div>${spec([[a.end.wait[0], took(a)], ...a.end.facts])}<h3>What happened</h3><ol>${a.log.map((l, i) => `<li><time>${hhmm(a.times[i])}</time>${E(l)}</li>`).join('')}</ol><div class="btns">${n ? `<button class="btn p ph" data-show="${n.id}">Next: ${E(n.short)}</button>` : ''}<button class="btn" data-again="${a.id}">Play it again</button></div></section>`; };
const doneRow = a => `<button class="row" data-show="${a.id}"><span><b>${a.end.title}</b><small>${a.at}, closed at ${hhmm(a.times.at(-1))}</small></span><em class="good">${took(a)}</em></button>`;
const alertCard = a => `<div class="al ${open(a) ? '' : 'done'}"><b class="${a.level === 'high' && open(a) ? 'bad' : ''}">${E(a.title)}</b><p>${E(a.sub)}</p>${a.step || sel ? `<p class="now" aria-live="polite">${E(a.doing[a.step] || '')}</p>` : ''}<div class="btns">${a.step === 0 ? `<button class="btn p" data-send="${a.id}">${E(a.act)}</button>` : `<span class="tag" style="margin:0">${a.steps[a.step]}</span>`}<button class="btn" data-show="${a.id}">Show on floor</button></div></div>`;
const jobOf = id => D.alerts.find(x => (x.staff === id || x.helper === id) && x.step > 0 && open(x));
const sName = s => s.status === 'busy' ? 'In play' : s.status === 'down' ? 'Out of service' : 'Available';
const lists = {
  alerts: () => { const l = D.alerts.filter(a => area === 'overview' || a.area === area), o = l.filter(open), d = l.filter(a => !open(a)); return (o.map(alertCard).join('') || '<p class="note">Nothing needs attention here.</p>') + (d.length ? '<h3>Done tonight</h3>' + d.map(doneRow).join('') : ''); },
  team: () => D.staff.map(s => { const a = jobOf(s.id); return row('staff:' + s.id, s.name, s.role, a ? s.id === a.helper && a.step < 3 ? 'Bringing cash' : a.steps[a.step] : s.back ? 'Walking back' : 'Available', a ? 'w' : ''); }).join(''),
  machines: () => [...D.slots].sort((a, b) => (b.status === 'down') - (a.status === 'down') || b.coin - a.coin).slice(0, 40).map(s => row(s.id, s.id, s.game, s.status === 'down' ? 'Out of service' : usd(s.coin) + ' coin-in', s.status === 'down' ? 'bad' : '')).join('') + '<p class="note">Out of service first, then the 40 busiest. Search to find any machine.</p>',
  tables: () => D.tables.map(t => row(t.id, t.id, `${t.type}, ${usd(t.min)} minimum`, `${t.players}/${t.seats} seats`, '')).join(''),
  kiosks: () => D.kiosks.map(k => row(k.id, k.id, `${k.tickets} tickets, ${usd(k.paid)} paid`, k.cash + '% cash', k.cash < 20 ? 'w' : '')).join('') + row('cage', 'Main cage', `${D.cage.tickets} tickets, ${usd(D.cage.paid)} paid`, '4 windows'),
  journey: () => journey()
};
const grid = a => `<div class="grid">${a.map(([l, v, c]) => `<div><span>${l}</span><b class="${c || ''}">${v}</b></div>`).join('')}</div>`;
const journey = () => { const P = D.player, used = Math.round(-P.net / P.limit * 100), mx = Math.max(...P.hours.map(h => h.w)), nm = Math.max(...P.hours.map(h => Math.abs(h.n)));
  return grid([['Wagered', usd(P.wager)], ['Net for guest', signed(P.net), P.net < 0 ? 'bad' : 'good'], ['Time in play', hm(P.mins)], ['Ticket balance', usd(P.buyIn + P.net)]]) +
    `<h3>Loss limit she set: ${usd(-P.net)} of ${usd(P.limit)}</h3><div class="meter low"><i style="width:${used}%"></i></div><p class="note">${used}% used. Hosts check in, and offers are paused.</p>
    <h3>By hour</h3><div class="bars">${P.hours.map(h => `<div title="${h.h}:00, wagered ${usd(h.w)}, net ${signed(h.n)}"><u><i style="height:${h.w / mx * 100}%"></i><i class="${h.n >= 0 ? 'g' : ''}" style="height:${Math.abs(h.n) / nm * 60}%"></i></u>${h.h}:00</div>`).join('')}</div>
    <div class="key"><span style="--c:var(--route)">Wagered</span><span style="--c:var(--good)">Won</span><span style="--c:var(--bad)">Lost</span></div><p class="note">Won and lost bars use a larger scale so they can be read.</p>
    <h3>Stops</h3>` + P.stops.map((s, i) => { const it = D.byId(s.at); return `<button class="stop" data-id="${s.at}"><i>${i + 1}</i><span><b>${it.kind === 'slot' ? it.game : it.type}</b><small>${s.at}, ${at(s.start)}, ${s.mins} min</small><small>Wagered ${usd(s.wager)}, left with ${usd(s.ticket)}</small></span><b class="${s.net < 0 ? 'bad' : 'good'}">${signed(s.net)}</b></button>`; }).join(''); };
const tone = it => it.kind === 'slot' ? D.alerts.some(a => a.at === it.id && open(a) && it.id === 'S-058') ? [['Locked', 'Locked', 'Checking win', 'Paying guest'][D.alerts[0].step], D.alerts[0].step > 1 ? '#ffb347' : '#ff6a4d'] : [sName(it), it.status === 'busy' ? '#2fd08a' : it.status === 'down' ? '#ff6a4d' : '#cfc4b8'] : it.kind === 'table' ? [`${it.players}/${it.seats} seats`, it.float < 30 ? '#ffb347' : '#2fd08a'] : it.kind === 'kiosk' ? [it.cash < 20 ? 'Low cash' : 'Ready', it.cash < 20 ? '#ffb347' : '#2fd08a'] : ['Open', '#2fd08a'];
const subOf = it => it.kind === 'slot' ? it.game : it.kind === 'table' ? `${it.type}, ${usd(it.min)} minimum` : it.kind === 'kiosk' ? `Ticket kiosk, ${it.cash}% cash` : 'Cash and tickets';
const tipHTML = it => { const [t, c] = tone(it); return `<b>${E(it.id)}</b><i style="--c:${c}">${t}</i><small>${E(subOf(it))}</small>`; };
const spec = a => `<dl>${a.map(([l, v, c]) => `<div><dt>${l}</dt><dd class="${c || ''}">${v}</dd></div>`).join('')}</dl>`;
/* line chart: 12 hourly values with a dashed reference line */
const spark = (title, vals, ref, refLabel, fmt) => { const W = 316, H = 92, hi = Math.max(...vals, ref) * 1.12, lo = Math.min(...vals, ref) * .8, x = i => 6 + i * (W - 16) / 11, y = v => H - 8 - (v - lo) / (hi - lo) * (H - 18), p = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<h3>${title}</h3><figure><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}. Latest ${fmt(vals[11])}, ${refLabel} ${fmt(ref)}"><polygon points="${x(0)},${H} ${p} ${x(11)},${H}"/><line x1="6" x2="${W - 6}" y1="${y(ref)}" y2="${y(ref)}"/><polyline points="${p}"/><circle cx="${x(11)}" cy="${y(vals[11])}" r="4"/></svg><figcaption><span>Latest ${fmt(vals[11])}</span><span class="dash">${refLabel} ${fmt(ref)}</span></figcaption></figure>`; };
const bar = (l, v) => `<div class="bl"><span>${l}</span><b>${v}%</b></div><div class="meter ${v < 30 ? 'low' : ''}"><i style="width:${v}%"></i></div>`;
const detail = it => {
  const a = D.alerts.find(x => x.at === it.id), [st, c] = tone(it);
  const wrap = body => `<div class="head"><div><h2>${E(it.id)}</h2><p>${E(subOf(it))}</p></div><span class="tag dot" style="--c:${c}">${st}</span><button class="back" data-back aria-label="Close details">✕</button></div><div class="body"><div class="pvbox"></div>${a ? open(a) ? alertCard(a) : record(a) : ''}${body}</div>`;
  if (it.kind === 'slot') { const h = it.win / it.coin * 100, here = D.player.stops[5].at === it.id, n = it.shape.reduce((x, y) => x + y, 0), v = it.shape.map(q => q / n * it.coin);
    return wrap(spark('Coin-in by hour, last 12 hours', v, it.coin / 12, 'average', usd) + spec([['Coin-in today', usd(it.coin)], ['Win today', usd(it.win), it.win < 0 ? 'bad' : ''], ['Hold', h.toFixed(1).replace('-', '−') + '%'], ['Expected hold', it.theo + '%'], ['Denomination', it.denom < 1 ? it.denom * 100 + '¢' : '$1'], ['Tickets printed', it.tickets]]) + `<p class="note">${it.id === 'S-058' ? 'Win and hold are negative because they include tonight’s $4,820 jackpot.' : Math.abs(h - it.theo) > 4 ? 'Hold is well away from expected. That is normal over one day and worth a look only if it lasts.' : 'Hold is close to what this game should return.'}</p>${here ? '<h3>Playing now</h3>' + row('player', D.player.name, D.player.tier + ' member', 'Open') : ''}`); }
  if (it.kind === 'table') { const u = it.type === 'Roulette' ? 'Spins' : 'Hands'; return wrap(bar('Chip tray', it.float) + spark(`${u} per hour, last 12 hours`, it.shape, it.type === 'Roulette' ? 36 : 66, 'target', v => Math.round(v)) + spec([['Dealer', it.dealer], ['Seats taken', `${it.players} of ${it.seats}`], ['Minimum bet', usd(it.min)], ['Drop today', usd(it.drop)], ['Win today', usd(it.win)], ['Hold', (it.win / it.drop * 100).toFixed(1) + '%']])); }
  if (it.kind === 'kiosk') return wrap(bar('Cash left', it.cash) + spark('Cash level, last 12 hours', it.shape, 20, 'refill at', v => Math.round(v) + '%') + spec([['Tickets paid', it.tickets], ['Cash paid', usd(it.paid)], ['Average ticket', usd(it.paid / it.tickets)], ['Limit per ticket', '$1,000']]));
  return wrap(spec([['Tickets paid', it.tickets], ['Cash paid', usd(it.paid)], ['Average ticket', usd(it.paid / it.tickets)], ['Windows open', 4]]) + '<p class="note">Tickets over the $1,000 kiosk limit are paid here.</p>');
};
const drawPanel = () => { const p = $('#panel'), y = p.querySelector('.body')?.scrollTop, key = area + tab + (sel?.id || '');
  if (sel) p.innerHTML = detail(sel); else p.innerHTML = (area === 'players' ? `<div class="head"><div><h2>${D.player.name}</h2><p>${D.player.id}, last 6 hours</p></div><span class="tag">${D.player.tier}</span></div>` : '') + `<div class="tabs" role="tablist">${TABS[area].map(t => `<button role="tab" data-tab="${t}" aria-selected="${t === tab}">${LABEL[t]}${t === 'alerts' && alertsIn(area).length ? `<i>${alertsIn(area).length}</i>` : ''}</button>`).join('')}</div><div class="body">${lists[tab]()}</div>`;
  if (p.dataset.key === key && y) p.querySelector('.body').scrollTop = y; p.dataset.key = key; const box = p.querySelector('.pvbox'); S.preview.show(sel); if (box) box.append(S.preview.canvas); };

/* ---- bottom steps ---- */
const drawFlow = () => { let title, btn = '', steps, cur;
  if (area === 'cash' && !sel) { title = `Ticket ${D.ticket.id}, $1,284.60`; btn = '<button class="btn" data-replay>Replay on floor</button>'; steps = D.ticket.steps.map(s => [s.t, s.s]); cur = tkStep === 4 ? 5 : tkStep; }
  else if (area === 'players' && !sel) { title = `${D.player.name}'s evening`; steps = D.player.stops.map(s => [s.at, signed(s.net)]); cur = 5; }
  else { const a = (sel && D.alerts.find(x => x.at === sel.id)) || alertsIn(area)[0] || D.alerts.find(x => area === 'overview' || x.area === area); const n = nextUp(); title = open(a) ? a.title : `${a.end.title} in ${took(a)}`; steps = a.steps.map((s, i) => [s, a.times[i] ? hhmm(a.times[i]) : '']); cur = open(a) ? a.step : 9; if (a.step === 0) btn = `<button class="btn p" data-send="${a.id}">${a.act}</button>`; else if (!open(a)) btn = n ? `<button class="btn p" data-show="${n.id}">Next: ${E(n.short)}</button>` : '<span class="tag">All jobs done</span>'; }
  $('#flow').innerHTML = `<div class="fh"><b>${E(title)}</b>${btn}</div><ol>${steps.map(([t, s], i) => `<li class="${i < cur ? 'd' : i === cur ? 'n' : ''}"><i>${i < cur ? '✓' : i + 1}</i>${t}<small>${s}</small></li>`).join('')}</ol>`; };

/* ---- labels over the map ---- */
let lbs = [], hov = null; const topOf = it => ({ slot: 2.95, table: 1.9, kiosk: 2.3, cage: 3.7 })[it.kind];
const drawLabels = () => { const L = [], push = (x, y, z, html) => L.push({ x, y, z, html });
  if (area === 'overview' && !sel) { push(-20, 3, 5.5, '<button data-a="slots">Slots</button>'); push(21, 3, 5.5, '<button data-a="tables">Tables</button>'); push(16.5, 5, -16, '<button data-a="cash">Tickets and cash</button>'); }
  if (area === 'players' && !sel) D.player.stops.forEach((s, i) => { const it = D.byId(s.at); push(it.x, 2.6, it.z, `<button class="st" data-id="${s.at}"><small><i>${i + 1}</i>${s.mins} min</small>${usd(s.wager)}</button>`); });
  else D.alerts.filter(a => open(a) && a.at !== sel?.id && (area === 'overview' || a.area === area)).forEach(a => { const it = D.byId(a.at); push(it.x, 2.6, it.z, `<button class="pin ${a.level}" data-show="${a.id}" aria-label="${E(a.title)}"><span>!</span></button>`); });
  if (sel) push(sel.x, topOf(sel), sel.z, `<div class="tip">${tipHTML(sel)}</div>`);
  D.staff.forEach(s => { if (area === 'overview' || jobOf(s.id) || s.back) L.push({ staff: S.staffM.find(q => q.s === s).g.position, y: 1.9, html: `<span class="who">${s.name}</span>` }); });
  $('#labels').innerHTML = L.map(l => `<div class="lb">${l.html}</div>`).join(''); lbs = L.map((l, i) => ({ ...l, el: $('#labels').children[i] })); };
S.onFrame.push(() => lbs.forEach(l => { const p = l.staff ? S.project(l.staff.x, l.y, l.staff.z) : S.project(l.x, l.y, l.z); l.el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; }));
const setHover = it => { if (it === sel) it = null; if (it === hov) return; hov = it; S.hover(it); const t = $('#tip'); t.hidden = !it; if (it) t.innerHTML = tipHTML(it); };
S.onFrame.push(() => { if (hov) { const p = S.project(hov.x, topOf(hov), hov.z); $('#tip').style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; } });

const LEG = { occupancy: ['In use', [['#1f9d6b', 'In play'], ['#e9e2d6', 'Available'], ['#d4472f', 'Out of service']]], coin: ['Coin-in', [['#f0e4cf', 'Low'], ['#b4540a', 'High']]], hold: ['Hold', [['#b3304f', 'Below expected'], ['#f0ebe2', 'As expected'], ['#1f7a8c', 'Above']]] };
const drawLegend = () => { $('#legend').hidden = !['overview', 'slots'].includes(area); $('#legend').innerHTML = `<div role="group" aria-label="Colour machines by">${Object.entries(LEG).map(([k, v]) => `<button data-mode="${k}" aria-pressed="${k === mode}">${v[0]}</button>`).join('')}</div><div class="sw">${LEG[mode][1].map(([c, t]) => `<span style="--c:${c}">${t}</span>`).join('')}</div>`; };
const setMode = m => { mode = m; S.setColour(m); drawLegend(); if (sel) S.preview.show(sel); };

/* ---- actions ---- */
const draw = () => { drawNav(); showTab(); drawKpis(); drawPanel(); drawFlow(); drawLabels(); drawLegend(); };
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };
const go = (k, quick) => { area = k; tab = TABS[k][0]; sel = null; S.select(null); S.stopTicket(); tkStep = 4; const a = AREAS[k]; S.flyTo(a[1], a[2], phone() ? a[3] * 1.25 : a[3], quick);
  S.drawRoute(k === 'players' ? S.chain(D.player.stops.map(s => S.front(D.byId(s.at), 1.4))) : null); draw(); };
const pickItem = it => { sel = it; setHover(null); S.stopTicket(); if (area !== 'players') S.drawRoute(null); S.select(it); const lift = phone() ? .2 : { slot: 1.1, table: .5, kiosk: .7, cage: 0 }[it.kind]; S.flyTo(it.x - lift, it.z - lift, { slot: 7.6, table: 6.2, kiosk: 7.6, cage: 3.2 }[it.kind]); draw(); };
const byKey = id => id === 'cage' ? D.cage : D.byId(id);
const light = () => { const a = D.alerts[0], it = D.byId(a.at); open(a) ? S.setLamp(it, a.step > 1 ? 0xffb347 : 0xff5a3c, a.step < 2) : S.setLamp(null); };
const goHome = s => { s.back = true; S.walkTo(s.id, [s.x, s.z], () => { s.back = false; draw(); }); };
const finish = (a, crew) => { const it = D.byId(a.at); if (it.kind === 'kiosk') { it.cash = 96; it.shape[11] = 96; } if (it.kind === 'table') it.float = 88; toast(`${a.end.title} in ${took(a)}`); setTimeout(() => { crew.forEach(s => { if (!jobOf(s.id)) goHome(s); }); drawLabels(); }, 2500); };
const send = a => { if (a.step) return; const it = D.byId(a.at), crew = [a.staff, a.helper].filter(Boolean).map(id => D.staff.find(s => s.id === id)), wait = ms => new Promise(r => setTimeout(r, ms));
  const step = n => { a.step = n; a.times[n] = now; light(); if (n === a.steps.length - 1) finish(a, crew); draw(); };
  crew.forEach(s => s.back = false); const there = crew.map((s, i) => new Promise(r => S.walkTo(s.id, S.beside(it, i ? -.75 : .75), r, it)));
  step(1); toast(`${crew.map(s => s.name).join(' and ')} on the way to ${a.at}`);
  there[0].then(() => { step(2); return Promise.all([wait(5000), ...there]); }).then(() => wait(1000)).then(() => { step(3); return wait(6000); }).then(() => step(4)); };
/* put a finished job back to the start so it can be watched again */
const reset = a => { const it = D.byId(a.at); a.step = 0; a.times = [now - 60]; if (it.kind === 'kiosk') { it.cash = 9; it.shape[11] = 9; } if (it.kind === 'table') it.float = 22; light(); draw(); $('#panel .body').scrollTop = 0; };
const replay = () => { if (sel) { sel = null; S.select(null); } S.flyTo(2, -9, 1.35); S.playTicket(s => { tkStep = s; if (s === 2) toast('Over the kiosk limit, sent to the cage'); if (s === 4) toast('Ticket paid and matched'); drawFlow(); }); drawPanel(); drawLabels(); };

document.addEventListener('click', e => { const b = e.target.closest('button'); if (!e.target.closest('.find')) $('#found').hidden = true; if (!b) return; const d = b.dataset;
  if (d.a) go(d.a); else if (d.send) send(D.alerts.find(a => a.id === d.send)); else if (d.show) { const a = D.alerts.find(x => x.id === d.show); if (area !== 'overview' && area !== a.area) go(a.area); pickItem(D.byId(a.at)); } else if (d.again) reset(D.alerts.find(a => a.id === d.again));
  else if (d.tab) { tab = d.tab; sel = null; S.select(null); draw(); } else if ('back' in d) { sel = null; S.select(null); draw(); } else if (d.mode) setMode(d.mode); else if ('replay' in d) replay();
  else if (d.id) { $('#found').hidden = true; if (d.id === 'player') go('players'); else if (d.id === 'ticket') { go('cash'); replay(); } else if (d.id.startsWith('staff:')) { const q = S.staffM.find(s => 'staff:' + s.s.id === d.id).g.position; S.flyTo(q.x, q.z, 4); } else pickItem(byKey(d.id)); }
  else if (d.t === 'in') S.zoomBy(1.35); else if (d.t === 'out') S.zoomBy(1 / 1.35); else if (d.t === 'home') go(area); else if (d.t === 'night') { const n = document.body.classList.toggle('night'); b.setAttribute('aria-pressed', n); S.night(n); }
  else if (b.id === 'tourBtn') tour(0); else if (d.tour) tour(+d.tour); });
let dn = null; S.canvas.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]);
S.canvas.addEventListener('pointerup', e => { if (dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 5) { const it = S.itemAt(e.clientX, e.clientY); if (it) pickItem(it); } dn = null; });
S.canvas.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') return; const it = S.itemAt(e.clientX, e.clientY); S.canvas.classList.toggle('on', !!it); setHover(it); });
S.canvas.addEventListener('pointerleave', () => setHover(null));
const INDEX = [['player', D.player.name, 'Guest ' + D.player.id], ['ticket', D.ticket.id, 'Ticket, $1,284.60'], ['cage', 'Main cage', 'Cash'], ...D.kiosks.map(k => [k.id, k.id, 'Kiosk']), ...D.tables.map(t => [t.id, t.id, t.type]), ...D.slots.map(s => [s.id, s.id, s.game])];
$('#q').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(), f = $('#found'); f.hidden = !q; if (!q) return; const r = INDEX.filter(i => (i[1] + ' ' + i[2]).toLowerCase().includes(q)).slice(0, 8); f.innerHTML = r.map(i => row(i[0], i[1], i[2], '')).join('') || '<p class="note">No match. Try S-058, BJ-06 or Nora.</p>'; });
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') $('#found .row')?.click(); if (e.key === 'Escape') $('#found').hidden = true; });

/* ---- tour ---- */
const TOUR = [
  ['The whole floor, one view', 'Slots, tables, tickets and guests share one live map. Green machines are in play and orange pins need someone.', () => { setMode('occupancy'); go('overview'); }],
  ['Start with what needs you', 'S-058 has hit a jackpot too big for the machine to pay. The guest is waiting, so it comes first.', () => { go('slots'); pickItem(D.byId('S-058')); }],
  ['Send the right person', 'Megan is dispatched from the alert. She walks over while Daniel brings the cash. Each step is tracked, and the record is kept when it is done.', () => { go('slots'); pickItem(D.byId('S-058')); send(D.alerts[0]); }],
  ['Recolour the floor', 'Switch from occupancy to hold. Machines keeping more or less than expected stand out where they sit.', () => { go('slots'); setMode('hold'); }],
  ['Tables have their own rhythm', 'BJ-06 is down to a fifth of its chips. The fill is approved here and followed until the dealer counts it in.', () => { setMode('occupancy'); go('tables'); pickItem(D.byId('BJ-06')); }],
  ['Follow one ticket', 'A $1,284.60 ticket is printed, turned away by a kiosk over its limit, then paid and matched at the cage.', () => { go('cash'); replay(); }],
  ['See an evening, with care', 'Six stops for one guest, joined along the aisles she walked. She is close to the limit she set, so a host checks in.', () => go('players')]];
const tour = i => { const T = $('#tour'); if (i < 0 || i >= TOUR.length) { T.hidden = true; if (i >= TOUR.length) go('overview'); return; } const [h, p, f] = TOUR[i]; f(); T.hidden = false;
  T.innerHTML = `<div><b>${h}</b><p>${p}</p></div>${i ? `<button data-tour="${i - 1}">Back</button>` : ''}<button class="p" data-tour="${i + 1}">${i === TOUR.length - 1 ? 'Finish' : 'Next'}</button><button data-tour="-1" aria-label="Close tour">✕</button>`; };
addEventListener('keydown', e => { if (e.key === 'Escape') $('#tour').hidden = true; });

/* ---- live simulation ---- */
const fixed = new Set([...D.player.stops.map(s => s.at), 'S-058']);
/* time runs faster while someone is on a job, so a five-minute payout takes seconds */
setInterval(() => { const fast = D.alerts.some(a => a.step > 0 && open(a)); now += fast ? 15 : 1; $('.sim').textContent = fast ? '15× speed' : 'Simulated'; $('#clock').textContent = [now / 3600 % 24, now / 60 % 60, now % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':'); }, 1000);
setInterval(() => { D.slots.forEach(s => { if (s.status === 'busy' && !(s.id === 'S-058' && open(D.alerts[0]))) { const b = Math.round(D.between(2, 14)); s.coin += b; s.win += Math.round(b * s.theo / 100); } });
  for (let i = 0; i < 2; i++) { const s = D.pick(D.slots); if (s.status !== 'down' && !fixed.has(s.id)) s.status = D.rnd() < .6 ? 'busy' : 'free'; } S.repaint(); drawKpis(); }, 4000);
const insets = () => { Object.assign(S.inset, phone() ? { l: 0, r: 0, t: 170, b: innerHeight * .44 } : { l: 0, r: innerWidth <= 1040 ? 336 : 388, t: 130, b: 100 }); S.resize(); };
addEventListener('resize', insets);
D.byId('S-058').status = 'busy'; D.alerts.forEach(a => a.times[0] = D.start + a.hitAt);
S.start(); light(); insets(); go(AREAS[location.hash.slice(1)] ? location.hash.slice(1) : 'overview', true);
if (new URLSearchParams(location.search).has('tour')) tour(0);
