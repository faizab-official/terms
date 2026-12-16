/* FaiZab storefront: Firebase, login, products, cart popup. Config is in config.js */
firebase.initializeApp(FIREBASE_CONFIG);
const auth = firebase.auth(), db = firebase.firestore();
let P = [], user = null, sel = {};
let cart = JSON.parse(localStorage.getItem("fz_cart") || "[]");
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tk = n => "৳ " + Number(n).toLocaleString("en-US");
const stock = p => SIZES.reduce((a, s) => a + Number(p.sizes?.[s] || 0), 0);
const off = p => p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
const saveCart = () => { localStorage.setItem("fz_cart", JSON.stringify(cart)); $("#cc").textContent = cart.reduce((a, i) => a + i.qty, 0); };
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 2200); }

$("#fph").textContent = PHONE; $("#fem").textContent = EMAIL; $("#fig").href = IG; $("#ffb").href = FB;
saveCart();

/* ---- login (Google only) ---- */
const login = () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(() => toast("Login failed. Please try again."));
auth.onAuthStateChanged(u => {
  user = u;
  $("#auth").innerHTML = u
    ? `<div class="who"><img src="${esc(u.photoURL || "")}" alt=""><span>${esc(u.displayName || "")}</span><button class="btn alt" onclick="auth.signOut()">Log out</button></div>`
    : `<button class="btn" onclick="login()">Log in with Google</button>`;
});

/* ---- products ---- */
function card(p) {
  const o = off(p), n = stock(p);
  return `<div class="card"><div class="im" onclick="openP('${p.id}')"><img loading="lazy" src="${esc(p.images?.[0] || "")}" alt="${esc(p.name)}"></div>
  <div class="b"><div class="nm" onclick="openP('${p.id}')">${esc(p.name)}</div>
  <div class="pr">${tk(p.price)}${o ? `<s>${tk(p.oldPrice)}</s><span class="off">-${o}%</span>` : ""}</div>
  <div class="st ${n ? "in" : "out"}">${n ? "In stock" : "Out of stock"}</div>
  <button class="btn" ${n ? "" : "disabled"} onclick="openP('${p.id}')">${n ? "Add to Cart" : "Out of stock"}</button></div></div>`;
}

/* ---- Add to Cart popup: pick one color, then tap a size ---- */
function openP(id) {
  const p = P.find(x => x.id === id); if (!p) return;
  const cols = p.colors || [];
  sel = { id, color: cols[0] || "" };
  $("#modal").innerHTML = `<button class="x" onclick="closeM()" aria-label="Close">×</button>
  <div class="pic"><img src="${esc(p.images?.[0] || "")}" alt="${esc(p.name)}"></div>
  <div class="inf"><h3>${esc(p.name)}</h3>
  <div class="pr">${tk(p.price)}${off(p) ? `<s>${tk(p.oldPrice)}</s><span class="off">-${off(p)}%</span>` : ""}</div>
  <p style="font-size:14px;color:var(--mute)">${esc(p.desc || "")}</p>
  ${cols.length ? `<div class="lbl">Color</div><div class="opts" id="cols">${cols.map((c, i) => `<label class="opt ${i ? "" : "sel"}"><input type="checkbox" ${i ? "" : "checked"} onchange="pickC(this,'${esc(c)}')"> ${esc(c)}</label>`).join("")}</div>` : ""}
  <div class="lbl">Size (pieces left)</div>
  <div class="opts">${SIZES.map(s => { const n = Number(p.sizes?.[s] || 0); return `<button class="opt" ${n ? "" : "disabled"} onclick="pickS('${s}')">${s} (${n})</button>`; }).join("")}</div>
  <p class="note">Tap a size to add it to your cart.</p></div>`;
  $("#bd").classList.add("on");
}
const closeM = () => $("#bd").classList.remove("on");
$("#bd").onclick = e => { if (e.target.id === "bd") closeM(); };
function pickC(el, c) {
  document.querySelectorAll("#cols .opt").forEach(o => { o.classList.remove("sel"); o.querySelector("input").checked = false; });
  el.checked = true; el.parentElement.classList.add("sel"); sel.color = c;
}
async function pickS(size) {
  if (!user) { toast("Please log in to add items"); await login(); if (!auth.currentUser) return; }
  const p = P.find(x => x.id === sel.id), have = Number(p.sizes?.[size] || 0);
  const ex = cart.find(i => i.id === p.id && i.color === sel.color && i.size === size);
  if (ex) { if (ex.qty >= have) return toast("No more stock for this size"); ex.qty++; }
  else cart.push({ id: p.id, name: p.name, price: p.price, img: p.images?.[0] || "", color: sel.color, size, qty: 1 });
  saveCart(); closeM(); toast("Added to cart");
}



async function loadAll() {
  try { const s = await db.collection("products").orderBy("createdAt", "desc").get(); P = s.docs.map(d => ({ id: d.id, ...d.data() })); }
  catch (e) { P = []; toast("Could not load products"); }
}
