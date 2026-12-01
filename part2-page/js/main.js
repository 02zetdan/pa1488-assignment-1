// Browser client: plain fetch against the same origin, no socket.io and no external scripts.
const $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function listTexts() {
    const res = await fetch('/api/texts');
    const body = await res.json();
    $('TextList').innerHTML = res.ok ? body.texts.map(t => `<li>${esc(t.title)}</li>`).join('') : `<li>${esc(body.error)}</li>`;
}

async function search(q) {
    $('SearchStatus').textContent = 'Searching...';
    $('Results').innerHTML = '';
    const res = await fetch('/api/search?q=' + encodeURIComponent(q));
    const body = await res.json();
    if (!res.ok) { $('SearchStatus').textContent = body.error; return; }
    $('SearchStatus').textContent = `${body.matches.length} matches for "${body.query}"`;
    $('Results').innerHTML = '<ul>' + body.matches.map(m => `<li><b>${esc(m.title)}</b> ${esc(m.quote)}</li>`).join('') + '</ul>';
}

async function addText() {
    // Empty fields add War and Peace, as in the old design.
    const title = $('texttitle').value.trim() || 'War and Peace';
    const url = $('texturl').value.trim() || 'https://gutenberg.org/cache/epub/2600/pg2600.txt';
    $('Status').textContent = 'Adding...';
    const res = await fetch('/api/texts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, url }) });
    const body = await res.json();
    $('Status').textContent = res.ok ? `Added "${title}". It is listed when it is fully stored.` : `Could not add the text: ${body.error}`;
    setTimeout(listTexts, 3000);
}

$('search').addEventListener('keyup', e => { if (e.key === 'Enter' && e.target.value.trim()) search(e.target.value.trim()); });
$('addtextbutton').addEventListener('click', addText);
listTexts();
