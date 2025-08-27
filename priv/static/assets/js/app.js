const API_BASE = "api/v1/users";

const qs = (s, el=document) => el.querySelector(s);
const qsa = (s, el=document) => Array.from(el.querySelectorAll(s));
const h = (tag, attrs={}, ...children) => {
  const el = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs||{})) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined) el.setAttribute(k, v);
  }
  for (const ch of children) el.append(ch?.nodeType ? ch : document.createTextNode(ch));
  return el;
};
const fmtDate = iso => {
  if (!iso) return '—';
  const d = new Date(iso); if (isNaN(d)) return iso;
  return d.toLocaleString();
};
const toast = (msg)=>{ const t=qs('#toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'), 2200); };

async function http(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { 'Accept':'application/json', ...(body ? {'Content-Type':'application/json'} : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    const text = await res.text().catch(()=> '');
    const err = new Error(`HTTP ${res.status} ${res.statusText} – ${text || 'Request failed'}`);
    err.status = res.status; throw err;
  }

  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return null;
}

const api = {
  list:     () => http('GET',  `/${API_BASE}`),
  get:      (id) => http('GET',  `/${API_BASE}/${encodeURIComponent(id)}`),
  create:   (payload) => http('POST', `/${API_BASE}`, payload),
  update:   (id, payload) => http('PATCH', `/${API_BASE}/${encodeURIComponent(id)}`, payload),
  remove:   (id) => http('DELETE', `/${API_BASE}/${encodeURIComponent(id)}`)
};


const routes = [
  { path: /^#\/?$/,                      view: viewHome },
  { path: /^#\/users\/?$/,               view: viewUsers },
  { path: /^#\/users\/new\/?$/,          view: viewCreate },
  { path: /^#\/users\/([^/]+)\/?$/,      view: (m)=> viewUser(m[1]) },
  { path: /.*/,                          view: viewNotFound }
];

function router(){
  const hash = location.hash || '#/';
  for (const r of routes) {
    const m = hash.match(r.path);
    if (m) return r.view(m);
  }
}

addEventListener('hashchange', router);
addEventListener('DOMContentLoaded', router);

function viewHome(){
  const app = qs('#app'); app.innerHTML = '';
  app.append(
    sectionCard('Reference',
      h('div', {class:'row'}),
      h('p', {class:'note'}, `
This repository demonstrates a simple REST API built with Erlang and Cowboy.
It provides endpoints for managing users, including listing all users, viewing details, creating, updating, and deleting records.
The frontend is built with vanilla HTML, CSS, and JavaScript to showcase the API functionality in a clean and modern interface.
`)
    )
  );
}

async function viewUsers(){
  const app = qs('#app'); app.innerHTML = '';
  const card = sectionCard('Users');
  app.append(card);
  const tools = h('div', {class:'toolbar'},
    h('div', {class:'left'},
      h('input', {class:'search', type:'search', placeholder:'Search by name/email...', oninput: e => filterTable(e.target.value)})
    ),
  );

  const tableWrap = h('div', {class:'table-wrap'});
  const table = h('table', null,
    h('thead', null, h('tr', null,
      h('th', null, 'Name'),
      h('th', null, 'Email'),
      h('th', null, 'Comment'),
      h('th', null, 'Created'),
      h('th', null, 'Updated'),
      h('th', null, 'Actions')
    )),
    h('tbody')
  );
  tableWrap.append(table);
  card.append(tools, tableWrap);

  let data;
  try {

    data = await api.list();
  } catch (e) {
    card.append(errorBlock(e));
    return;

  }
  const users = (data && data.users) || [];

  if (!users.length){
    card.append(h('div', {class:'empty'}, 'No users yet. Click “New User”.'));
    return;
  }

  const tbody = table.querySelector('tbody');
  for (const u of users) {
    const tr = h('tr', {'data-name': (u.name||'').toLowerCase(), 'data-email': (u.email||'').toLowerCase()});
    tr.append(
      h('td', null, u.name || '—'),
      h('td', null, u.email || '—'),
      h('td', null, u.comment || '—'),
      h('td', null, fmtDate(u.created_at)),
      h('td', null, fmtDate(u.updated_at)),
      h('td', {class:'table-buttons'},
        btnLink(`#/users/${encodeURIComponent(u.id)}`, 'Edit', 'centred'),
        ' ',
        h('button', {class:'btn danger', onclick: ()=> onDelete(u.id, tr)}, 'Delete')
      )
    );
    tbody.append(tr);
  }

  function filterTable(q){
    q = (q||'').toLowerCase().trim();
    qsa('tbody tr', table).forEach(tr=>{
      const name = tr.getAttribute('data-name') || '';
      const email = tr.getAttribute('data-email') || '';
      tr.style.display = (name.includes(q) || email.includes(q)) ? '' : 'none';
    });
  }

  async function onDelete(id, row){
    if (!confirm('Delete this user?')) return;
    try {
      await api.remove(id);
      row.remove();
      toast('User deleted');
      if (!table.querySelector('tbody tr')) {
        card.append(h('div', {class:'empty'}, 'List is empty.'));
      }
    } catch(e){
      card.append(errorBlock(e));
    }
  }
}

async function viewUser(id){
  const app = qs('#app'); app.innerHTML = '';
  const left = h('div', {class:'card'});
  const right = h('div', {class:'card'});

  const wrap = h('div', {class:'split'}, left, right);
  app.append(wrap);


  left.append(h('h2', null, 'User'));
  const form = h('div', {class:'grid'});
  left.append(form);

  let user;
  try{
    user = await api.get(id);
    if (!user || !user.id) throw new Error('Not found');
  }catch(e){
    location.hash = '#/404';
    return;
  }

  const orig = { name: user.name||'', email: user.email||'', comment: user.comment||'' };

  const fName    = inputField('Name',    'text', orig.name);
  const fEmail   = inputField('Email',   'email', orig.email);
  const fComment = textAreaField('Comment', orig.comment);

  form.append(fName.el, fEmail.el, fComment.el);

  const actions = h('div', {class:'row'},
    h('button', {class:'btn', onclick: ()=> { location.hash = '#/users'; }}, 'Back'),
    h('button', {class:'btn primary', id:'saveBtn', disabled:true, onclick: onSave}, 'Save changes'),
    h('button', {class:'btn danger', onclick: onDelete}, 'Delete')
  );
  left.append(actions);

  right.append(
    h('h3', null, 'Meta'),
    kv('ID', user.id),

    kv('Created', fmtDate(user.created_at)),
    kv('Updated', fmtDate(user.updated_at)),
    h('p', {class:'note'}, 'Edits send PATCH with only changed fields (name, email, comment).')
  );

  [fName.input, fEmail.input, fComment.input].forEach(inp => inp.addEventListener('input', watchDiff));
  function watchDiff(){
    const patch = collectPatch();
    qs('#saveBtn').disabled = !Object.keys(patch).length;
  }

  function collectPatch(){
    const next = {
      name:    fName.input.value.trim(),
      email:   fEmail.input.value.trim(),
      comment: fComment.input.value.trim()
    };
    const diff = {};
    for (const k of ['name','email','comment']) {
      if ((orig[k]||'') !== (next[k]||'')) diff[k] = next[k];
    }
    return diff;
  }


  async function onSave(){
    const patch = collectPatch();
    if (!Object.keys(patch).length) return;
    try {
      await api.update(id, patch);
      toast('Saved');
      const fresh = await api.get(id).catch(()=>null);
      if (fresh && fresh.updated_at) {
        right.replaceChildren(
          h('h3', null, 'Meta'),
          kv('ID', fresh.id),
          kv('Created', fmtDate(fresh.created_at)),
          kv('Updated', fmtDate(fresh.updated_at)),
          h('p', {class:'note'}, 'Edits send PATCH with only changed fields (name, email, comment).')
        );

        orig.name = fName.input.value.trim();
        orig.email = fEmail.input.value.trim();
        orig.comment = fComment.input.value.trim();
        watchDiff();
      }
    } catch(e){
      left.append(errorBlock(e));
    }
  }


  async function onDelete(){
    if (!confirm('Delete this user?')) return;
    try {
      await api.remove(id);
      toast('User deleted');
      location.hash = '#/users';
    } catch(e){
      left.append(errorBlock(e));
    }
  }
}

function viewCreate(){
  const app = qs('#app'); app.innerHTML = '';
  const card = sectionCard('Create user');
  app.append(card);

  const fName    = inputField('Name', 'text', '');
  const fEmail   = inputField('Email', 'email', '');
  const fComment = textAreaField('Comment', '');

  const form = h('div', {class:'grid'}, fName.el, fEmail.el, fComment.el);
  const actions = h('div', {class:'row'},
    btnLink('#/users', 'Cancel'),
    h('button', {class:'btn primary', onclick: onCreate}, 'Create')
  );

  card.append(form, actions, h('p', {class:'note'}, 'POST expects JSON: {name, email, comment}.'));

  async function onCreate(){
    const payload = {
      name: fName.input.value.trim(),
      email: fEmail.input.value.trim(),
      comment: fComment.input.value.trim()
    };
    if (!payload.name || !payload.email) {
      card.append(errorBlock('Name and Email are required.'));
      return;
    }

    try{
      await api.create(payload);
      toast('User created');
      location.hash = '#/users';
    } catch(e){
      card.append(errorBlock(e));
    }
  }
}

function viewNotFound(){
  const app = qs('#app'); app.innerHTML = '';

  const card = sectionCard('Page not found',
    h('p', {class:'note'}, 'The page you are looking for does not exist.'),
    //h('div', {class:'row'}, btnLink('#/', 'Go Home'), btnLink('#/users', 'Open Users'))
  );
  app.append(card);
}

function sectionCard(title, ...children){
  const el = h('section', {class:'card'});
  el.append(h('h2', null, title), ...children);
  return el;
}
function btnLink(href, label, variant){
  const a = h('a', {href, class: 'btn' + (variant ? ' ' + variant : '')}, label);
  return a;
}
function errorBlock(e){
  const msg = typeof e === 'string' ? e : (e?.message || 'Something went wrong');
  return h('div', {class:'card', style:'border-color:#fecaca; background:#fff7f7'},
    h('div', {class:'row', style:'justify-content:space-between; align-items:center'},
      h('strong', null, 'Error'),
      h('span', {class:'note'}, new Date().toLocaleTimeString())
    ),
    h('div', null, msg)
  );
}
function kv(k,v){
  const row = h('div', {class:'row', style:'justify-content:space-between'});

  row.append(h('div', {class:'muted'}, k), h('div', null, v));
  return row;
}
function inputField(labelText, type, value){
  const input = h('input', {type, value});
  const el = h('div', {class:'field'}, h('label', null, labelText), input);
  return {el, input};

}
function textAreaField(labelText, value){
  const input = h('textarea', null, value||'');
  const el = h('div', {class:'field'}, h('label', null, labelText), input);
  return {el, input};
}
