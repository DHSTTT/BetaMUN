const c = Store.load();
if (!c) location.replace('index.html');
header('gsl');
const $ = id => document.getElementById(id);
let elapsed = 0, running = false, last = 0;
const byId = id => c.delegates.find(d => d.id === id);
const limit = () => c.speakingTime;

function render() {
  const cur = c.current ? byId(c.current) : null;
  $('cur').textContent = cur ? cur.name : 'No speaker';
  const rem = Math.max(0, limit() - elapsed);
  const t = $('timer'); t.textContent = fmt(Math.ceil(rem));
  t.className = 'timer' + (rem === 0 ? ' zero' : rem <= 15 ? ' low' : '');
  $('toggle').textContent = running ? 'Pause' : 'Start';
  $('toggle').disabled = !cur || rem === 0;
  $('end').disabled = $('cancel').disabled = !cur;
  $('next').disabled = !c.queue.length;
  $('st').value = c.speakingTime;
  $('qempty').style.display = c.queue.length ? 'none' : '';
  $('queue').innerHTML = c.queue.map((id, i) =>
    `<li><span>${esc(byId(id).name)}</span><button class="ghost" data-rm="${i}" aria-label="Remove ${esc(byId(id).name)}">Remove</button></li>`).join('');
  renderChips();
}
function renderChips() {
  const f = $('filter').value.toLowerCase();
  let list = c.delegates.filter(d => d.name.toLowerCase().includes(f));
  list.sort($('fewest').checked ? (a, b) => a.count - b.count || a.name.localeCompare(b.name) : (a, b) => a.name.localeCompare(b.name));
  $('chips').innerHTML = list.map(d =>
    `<button class="chip ${c.queue.includes(d.id) ? 'q' : ''}" data-id="${d.id}">${esc(d.name)}<b>${d.count}</b></button>`).join('');
}
setInterval(() => {
  if (!running) return;
  const now = Date.now(); elapsed += (now - last) / 1000; last = now;
  if (elapsed >= limit()) { elapsed = limit(); running = false; }
  render();
}, 100);

function finish(count) {
  const cur = c.current ? byId(c.current) : null;
  if (cur && count) { cur.count++; cur.seconds += Math.round(elapsed); }
  c.current = null; running = false; elapsed = 0; Store.save(c); render();
}
$('next').onclick = () => {
  if (c.current) finish(true);
  if (!c.queue.length) return;
  c.current = c.queue.shift(); elapsed = 0; running = false; Store.save(c); render();
};
$('toggle').onclick = () => { running = !running; last = Date.now(); render(); };
$('end').onclick = () => finish(true);
$('cancel').onclick = () => finish(false);
$('setst').onclick = () => { const v = parseInt($('st').value, 10); if (v >= 10) { c.speakingTime = v; Store.save(c); render(); } };
$('queue').onclick = e => { const i = e.target.dataset.rm; if (i !== undefined) { c.queue.splice(+i, 1); Store.save(c); render(); } };
$('chips').onclick = e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  const id = +b.dataset.id;
  if (id === c.current) return;
  const i = c.queue.indexOf(id);
  i >= 0 ? c.queue.splice(i, 1) : c.queue.push(id);
  Store.save(c); render();
};
$('filter').oninput = renderChips; $('fewest').onchange = renderChips;
render();
