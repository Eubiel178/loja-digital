const $ = (id) => document.getElementById(id);
let user = null; // { id, email } ou null

// Cria elemento; filhos sempre como texto (sem innerHTML).
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el) el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.filter((k) => k != null));
  return el;
}

async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    credentials: 'same-origin',
    headers: opts.body ? { 'Content-Type': 'application/json' } : {},
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error((data && data.error) || 'Erro inesperado (' + res.status + ').');
    err.status = res.status;
    throw err;
  }
  return data;
}

const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const msg = (text, type = '') => h('p', { className: 'msg ' + type, role: type === 'error' ? 'alert' : 'status' }, text);
const go = (hash) => { location.hash = hash; };

function renderNav() {
  const nav = $('nav');
  nav.replaceChildren(h('a', { href: '#/' }, 'Catálogo'));
  if (user) {
    nav.append(
      h('a', { href: '#/pedidos' }, 'Meus pedidos'),
      h('span', {}, user.email),
      h('button', { className: 'btn link', type: 'button', onclick: logout }, 'Sair'),
    );
  } else {
    nav.append(h('a', { href: '#/login' }, 'Entrar'), h('a', { href: '#/cadastro' }, 'Cadastrar'));
  }
}

async function logout() {
  try { await api('/auth/logout', { method: 'POST' }); } catch {}
  user = null;
  renderNav();
  go('#/');
}

async function catalog(view) {
  view.append(h('h1', {}, 'Catálogo'), msg('Carregando...'));
  const status = view.lastChild;
  const feedback = h('div');
  try {
    const products = await api('/products');
    status.remove();
    if (!products.length) return view.append(msg('Nenhum produto disponível.'));
    const grid = h('div', { className: 'grid' });
    for (const p of products) {
      const btn = h('button', { className: 'btn', type: 'button' }, 'Comprar');
      btn.setAttribute('aria-label', 'Comprar ' + p.name);
      btn.onclick = async () => {
        if (!user) return go('#/login');
        btn.disabled = true;
        try {
          await api('/orders', { method: 'POST', body: { productId: p.id } });
          go('#/pedidos');
        } catch (e) {
          if (e.status === 401) { user = null; renderNav(); return go('#/login'); }
          feedback.replaceChildren(msg(e.message, 'error'));
          btn.disabled = false;
        }
      };
      grid.append(h('article', { className: 'card' },
        h('div', { className: 'art', 'aria-hidden': 'true' }),
        h('div', { className: 'body' },
          h('h2', {}, p.name), h('p', {}, p.description || ''),
          h('div', { className: 'price' }, brl(p.priceCents)), btn)));
    }
    view.append(feedback, grid);
  } catch (e) {
    status.replaceWith(msg(e.message, 'error'));
  }
}

function authForm(view, mode) {
  const login = mode === 'login';
  const err = h('div');
  const email = h('input', { id: 'email', type: 'email', required: true, autocomplete: 'email' });
  const pass = h('input', { id: 'password', type: 'password', required: true, minLength: login ? 1 : 8,
    autocomplete: login ? 'current-password' : 'new-password' });
  const submit = h('button', { className: 'btn', type: 'submit' }, login ? 'Entrar' : 'Criar conta');
  const form = h('form', {
    onsubmit: async (ev) => {
      ev.preventDefault();
      submit.disabled = true;
      err.replaceChildren();
      try {
        user = await api(login ? '/auth/login' : '/auth/register', { method: 'POST', body: { email: email.value, password: pass.value } });
        renderNav();
        go('#/');
      } catch (e) {
        err.replaceChildren(msg(e.message, 'error'));
        submit.disabled = false;
      }
    },
  },
  h('label', { htmlFor: 'email' }, 'E-mail', email),
  h('label', { htmlFor: 'password' }, login ? 'Senha' : 'Senha (mínimo 8 caracteres)', pass),
  err, submit);
  view.append(h('h1', {}, login ? 'Entrar' : 'Criar conta'), form,
    h('p', {}, login ? 'Não tem conta? ' : 'Já tem conta? ',
      h('a', { href: login ? '#/cadastro' : '#/login' }, login ? 'Cadastre-se' : 'Entrar')));
  email.focus();
}

async function orders(view) {
  if (!user) return go('#/login');
  view.append(h('h1', {}, 'Meus pedidos'), msg('Carregando...'));
  const status = view.lastChild;
  try {
    const list = await api('/orders');
    status.remove();
    if (!list.length) return view.append(msg('Você ainda não tem pedidos.'));
    const ul = h('ul', { className: 'orders' });
    const feedback = h('div');
    for (const o of list) {
      const paid = o.status === 'paid';
      const li = h('li', {},
        h('span', { className: 'name' }, o.productName,
          h('small', {}, new Date(o.createdAt).toLocaleString('pt-BR'))),
        h('span', {}, brl(o.priceCents)),
        h('span', { className: 'badge' + (paid ? ' paid' : '') }, paid ? 'Pago' : 'Pendente'));
      if (!paid) {
        const b = h('button', { className: 'btn', type: 'button' }, 'Simular pagamento');
        b.onclick = async () => {
          b.disabled = true;
          try {
            await api('/orders/' + encodeURIComponent(o.id) + '/simulate-payment', { method: 'POST' });
            route();
          } catch (e) {
            feedback.replaceChildren(msg(e.message, 'error'));
            b.disabled = false;
          }
        };
        li.append(b);
      }
      ul.append(li);
    }
    view.append(feedback, ul);
  } catch (e) {
    if (e.status === 401) { user = null; renderNav(); return go('#/login'); }
    status.replaceWith(msg(e.message, 'error'));
  }
}

const routes = {
  '#/': catalog,
  '#/login': (v) => authForm(v, 'login'),
  '#/cadastro': (v) => authForm(v, 'register'),
  '#/pedidos': orders,
};

function route() {
  const view = $('view');
  view.replaceChildren();
  (routes[location.hash || '#/'] || routes['#/'])(view);
}

addEventListener('hashchange', route);
try { user = await api('/auth/me'); } catch { user = null; }
renderNav();
route();
