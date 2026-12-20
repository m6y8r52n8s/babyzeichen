(() => {
  const URL_ = "https://btdrmpltszjgzrtaaxxo.supabase.co";
  const KEY = "sb_publishable_6dHil_Uee_NnfP_SDoYCGw_catbPv0_";
  const EMAIL = "songbook@familie.local";
  const sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "songbook-auth" } });
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    Object.assign(e, props);
    for (const k of kids) e.append(k);
    return e;
  };
  const ls = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {
      }
    }
  };
  const APP = () => window.SONGBOOK_APP;
  const sessionCode = new URLSearchParams(location.search).get("s");
  let MODE = "member";
  let PERSON = ls.get("songbook-person", "");
  let LASTJSON = "";
  document.head.append(el("style", { textContent: `
.sbdlg{position:fixed;top:0;right:0;bottom:0;left:0;z-index:20;background:#0005;display:flex;align-items:flex-end;justify-content:center}
.sbdlg[hidden]{display:none}
.sbdlg .sheet{background:var(--bg);color:var(--ink);width:100%;max-width:560px;border-radius:16px 16px 0 0;padding:14px 14px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;max-height:88vh;overflow-y:auto}
.sbdlg .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.sbdlg h2{font-size:20px;margin:0;flex:1}
.sbdlg input{font:inherit;font-size:16px;min-height:44px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--btn);color:var(--ink);flex:1 1 180px}
.sbdlg .hint{font-size:13px;color:var(--mute);margin:0}
.sbdlg .main{background:var(--on);color:var(--onink);border-color:var(--on);font-weight:700}
.sbdlg .code{font:700 44px/1 'Courier Prime',ui-monospace,monospace;letter-spacing:.12em}
.sbdlg ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.sbdlg li{display:flex;gap:8px;align-items:center;border-bottom:1px solid var(--line);padding:6px 0}
.sbdlg li span{flex:1}
.sbdlg li small{display:block;color:var(--mute);font-size:13px}
.sbdlg .pick{border:0;border-bottom:1px solid var(--line);border-radius:0;background:none;text-align:left;width:100%;min-height:48px;padding:6px 2px}
#gate{position:fixed;top:0;right:0;bottom:0;left:0;z-index:30;background:var(--bg);color:var(--ink);display:flex;align-items:center;justify-content:center;padding:20px}
#gate form{width:100%;max-width:380px;display:flex;flex-direction:column;gap:12px}
#gate h1{font-size:34px;line-height:1.05;margin:0 0 4px}
#gate input{font:inherit;font-size:16px;min-height:48px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--btn);color:var(--ink)}
#gate button{min-height:50px;font-weight:700;background:var(--on);color:var(--onink);border:0;border-radius:10px;font-size:17px}
#gate .err{color:var(--accent);min-height:1.4em;margin:0;font-weight:600}
#sess.live{border-color:var(--accent);color:var(--accent);font-weight:700}
#sbnote{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:25;background:var(--on);color:var(--onink);padding:10px 16px;border-radius:12px;font-weight:600;max-width:90vw;box-shadow:0 2px 10px #0004}
#sbnote[hidden]{display:none}
body.guest #prev,body.guest #next,body.guest #fav,body.guest #lists,body.guest #sess{display:none}
body.guest #pick{pointer-events:none}
#guestbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;width:100%}
#guestbar b{flex:1;font-size:14px;color:var(--mute)}
` }));
  const note = /* @__PURE__ */ (() => {
    let t;
    return (msg) => {
      let n = $("sbnote");
      if (!n) {
        n = el("div", { id: "sbnote", role: "status" });
        document.body.append(n);
      }
      n.textContent = msg;
      n.hidden = false;
      clearTimeout(t);
      t = setTimeout(() => n.hidden = true, 3500);
    };
  })();
  function dialog(id, title) {
    const close = el("button", { className: "sq", textContent: "✕", ariaLabel: "Schließen" });
    const body = el("div", { className: "body" });
    const d = el(
      "div",
      { id, className: "sbdlg", hidden: true, role: "dialog", ariaModal: "true", ariaLabel: title },
      el("div", { className: "sheet" }, el("div", { className: "row" }, el("h2", { textContent: title }), close), body)
    );
    const hide = () => {
      d.hidden = true;
    };
    close.onclick = hide;
    d.onclick = (e) => {
      if (e.target === d) hide();
    };
    d.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        hide();
      }
    });
    document.body.append(d);
    return { d, body, show() {
      d.hidden = false;
    }, hide };
  }
  const idb = /* @__PURE__ */ (() => {
    const open = () => new Promise((res, rej) => {
      const r = indexedDB.open("songbook", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return {
      async get(k) {
        try {
          const db = await open();
          return await new Promise((res) => {
            const q = db.transaction("kv").objectStore("kv").get(k);
            q.onsuccess = () => res(q.result);
            q.onerror = () => res(void 0);
          });
        } catch (e) {
          return void 0;
        }
      },
      async set(k, v) {
        try {
          const db = await open();
          await new Promise((res) => {
            const t = db.transaction("kv", "readwrite");
            t.objectStore("kv").put(v, k);
            t.oncomplete = res;
            t.onerror = res;
          });
        } catch (e) {
        }
      }
    };
  })();
  function gate() {
    return new Promise((resolve) => {
      const err = el("p", { className: "err", role: "alert" });
      const name = el("input", { id: "gname", autocomplete: "nickname", placeholder: "Dein Name, z. B. Johan", value: PERSON, required: true });
      const pw = el("input", { id: "gpw", type: "password", autocomplete: "current-password", placeholder: "Familien-Passwort", required: true });
      const btn = el("button", { type: "submit", textContent: "Anmelden" });
      const f = el(
        "form",
        {},
        el("h1", { textContent: "Songbook" }),
        el("p", { textContent: "Einmal pro Gerät anmelden. Dein Name sorgt dafür, dass deine Favoriten und Listen auf allen deinen Geräten gleich sind." }),
        el("label", { textContent: "Name" }),
        name,
        el("label", { textContent: "Passwort" }),
        pw,
        btn,
        err
      );
      const gc = el("input", { placeholder: "Session-Code", autocapitalize: "characters", maxLength: 6, ariaLabel: "Session-Code für Gäste", style: "flex:1" });
      const gb = el("button", { type: "button", textContent: "Mitsingen", style: "background:var(--btn);color:var(--ink);border:1px solid var(--line)" });
      gb.onclick = () => {
        const c = gc.value.trim().toUpperCase();
        if (c) location.search = "?s=" + encodeURIComponent(c);
      };
      f.append(el("p", { className: "hint", style: "margin:18px 0 0;color:var(--mute)", textContent: "Ohne Passwort bei einer laufenden Session mitsingen:" }), el("div", { style: "display:flex;gap:8px" }, gc, gb));
      const g = el("div", { id: "gate" }, f);
      document.body.append(g);
      (PERSON ? pw : name).focus();
      f.onsubmit = async (e) => {
        e.preventDefault();
        err.textContent = "";
        const n = name.value.trim();
        if (!n) {
          err.textContent = "Bitte einen Namen eingeben.";
          return;
        }
        btn.disabled = true;
        btn.textContent = "Anmelden …";
        const { error } = await sb.auth.signInWithPassword({ email: EMAIL, password: pw.value });
        btn.disabled = false;
        btn.textContent = "Anmelden";
        if (error) {
          err.textContent = navigator.onLine ? "Das Passwort stimmt nicht." : "Keine Internetverbindung – für die erste Anmeldung wird Netz gebraucht.";
          return;
        }
        PERSON = n;
        ls.set("songbook-person", n);
        g.remove();
        resolve();
      };
    });
  }
  const rowSong = (r) => Object.assign({}, r.data, { id: r.id });
  async function fetchSongs() {
    const out = [];
    for (let from = 0; ; from += 1e3) {
      const { data, error } = await sb.from("sb_songs").select("id,data").eq("deleted", false).order("id").range(from, from + 999);
      if (error) throw error;
      out.push(...data.map(rowSong));
      if (data.length < 1e3) break;
    }
    return out;
  }
  async function seed(prog) {
    let base;
    try {
      const r = await fetch("songs.json", { cache: "no-store" });
      if (!r.ok) return false;
      base = await r.json();
    } catch (e) {
      return false;
    }
    const rows = base.map((s) => {
      const d = {};
      for (const k in s) if (k[0] !== "_") d[k] = s[k];
      return { id: s.id, data: d };
    });
    for (let i = 0; i < rows.length; i += 40) {
      prog(`Ersteinrichtung: Lieder werden hochgeladen … ${Math.min(i + 40, rows.length)} von ${rows.length}`);
      const { error } = await sb.from("sb_songs").upsert(rows.slice(i, i + 40), { onConflict: "id", ignoreDuplicates: true });
      if (error) throw error;
    }
    return true;
  }
  async function loadMember(prog) {
    const { data: { session } } = await sb.auth.getSession();
    const cached = await idb.get("songs");
    if (!session || !PERSON) {
      if (!navigator.onLine && cached && PERSON) return cached;
      prog("");
      await gate();
    }
    prog("Lieder werden geladen …");
    try {
      let songs = await fetchSongs();
      if (!songs.length && await seed(prog)) songs = await fetchSongs();
      if (songs.length) {
        LASTJSON = JSON.stringify(songs);
        idb.set("songs", songs);
        return songs;
      }
    } catch (e) {
      if (e && /JWT|token|auth/i.test(e.message || "") && navigator.onLine) {
        await sb.auth.signOut();
        prog("");
        await gate();
        return loadMember(prog);
      }
    }
    if (cached && cached.length) {
      setTimeout(() => note("Offline – gespeicherte Lieder werden angezeigt."), 800);
      return cached;
    }
    const err = new Error("load");
    err.userMessage = navigator.onLine ? "Die Lieder konnten nicht geladen werden. Bitte Seite neu laden." : "Keine Internetverbindung und noch keine Lieder auf diesem Gerät gespeichert.";
    throw err;
  }
  const sync = {
    timer: null,
    dirty: ls.get("songbook-dirty", false),
    mark() {
      this.dirty = true;
      ls.set("songbook-dirty", true);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.push(), 800);
    },
    async pull() {
      if (MODE !== "member" || !PERSON) return;
      if (this.dirty) return this.push();
      const [{ data: L, error: e1 }, { data: P, error: e2 }] = await Promise.all([
        sb.from("sb_lists").select("name,pos,items").eq("person", PERSON).order("pos"),
        sb.from("sb_person").select("transpose").eq("person", PERSON).maybeSingle()
      ]);
      if (e1 || e2) return;
      if (!L.length && !P) return this.push();
      if (L.length) {
        const x = { order: L.map((r) => r.name), items: Object.fromEntries(L.map((r) => [r.name, r.items])) };
        APP().setLists(x);
      }
      if (P) APP().setTrAll(P.transpose);
    },
    async push() {
      if (MODE !== "member" || !PERSON || !navigator.onLine) return;
      const { lists, state } = APP();
      const rows = lists.order.map((n, i) => ({ person: PERSON, name: n, pos: i, items: lists.items[n] || [], updated_at: (/* @__PURE__ */ new Date()).toISOString() }));
      const r1 = await sb.from("sb_lists").upsert(rows, { onConflict: "person,name" });
      const keep = lists.order.map((n) => n.replace(/"/g, '""'));
      const r2 = await sb.from("sb_lists").delete().eq("person", PERSON).not("name", "in", `(${keep.map((n) => `"${n}"`).join(",")})`);
      const r3 = await sb.from("sb_person").upsert({ person: PERSON, transpose: state.tr || {}, updated_at: (/* @__PURE__ */ new Date()).toISOString() });
      if (!r1.error && !r2.error && !r3.error) {
        this.dirty = false;
        ls.set("songbook-dirty", false);
      }
    }
  };
  addEventListener("online", () => sync.dirty && sync.push());
  const S2 = { role: "", code: "", ch: null, lastKey: "", poll: null, queue: [] };
  window.addEventListener("unhandledrejection", (e) => {
    if (S2.role || sessionCode) note("Session-Fehler: " + (e.reason && e.reason.message || e.reason));
  });
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  const joinLink = (code) => `${location.origin}${location.pathname}?s=${code}`;
  function channel(code, handlers) {
    const ch = sb.channel(`songbook-${code}`, { config: { broadcast: { self: false } } });
    for (const [ev, fn] of Object.entries(handlers)) ch.on("broadcast", { event: ev }, ({ payload }) => fn(payload || {}));
    ch.subscribe();
    return ch;
  }
  async function hostStart() {
    const code = newCode(), cur = APP().current, t = cur ? (APP().state.tr[cur.id] || { n: 0 }).n : 0;
    const { error } = await sb.from("sb_sessions").insert({ code, host: PERSON, song_id: cur ? cur.id : null, transpose: t });
    if (error) {
      note("Session konnte nicht gestartet werden.");
      return;
    }
    Object.assign(S2, { role: "host", code, lastKey: "" });
    ls.set("songbook-session", { role: "host", code });
    try {
      S2.ch = channel(code, { suggest: () => loadQueue(), hello: () => hostPush(true) });
    } catch (e) {
      S2.ch = null;
    }
    S2.poll = setInterval(() => {
      loadQueue();
      hostPush(true);
    }, 15e3);
    hostPush(true);
    loadQueue();
    drawSess();
  }
  async function hostPush(force) {
    if (S2.role !== "host") return;
    const cur = APP().current;
    if (!cur) return;
    const tr = APP().state.tr[cur.id] || { n: 0, nc: false };
    const shift = tr.n + (tr.nc ? cur.capo || 0 : 0);
    const key = cur.id + "|" + shift;
    if (!force && key === S2.lastKey) return;
    S2.lastKey = key;
    await sb.from("sb_sessions").update({ song_id: cur.id, transpose: shift, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("code", S2.code);
    try {
      S2.ch && S2.ch.send({ type: "broadcast", event: "song", payload: { song_id: cur.id, transpose: shift } });
    } catch (e) {
    }
  }
  async function loadQueue() {
    if (S2.role !== "host") return;
    const { data } = await sb.from("sb_session_queue").select("id,song_id,suggested_by,created_at").eq("code", S2.code).eq("status", "offen").order("created_at");
    const before = S2.queue.length;
    S2.queue = data || [];
    if (S2.queue.length > before) note(`Neuer Liedvorschlag (${S2.queue.length} offen)`);
    drawSess();
  }
  async function queueSet(id, status) {
    await sb.from("sb_session_queue").update({ status }).eq("id", id);
    loadQueue();
  }
  async function sessEnd() {
    if (S2.role === "host") {
      await sb.from("sb_sessions").update({ active: false }).eq("code", S2.code);
      S2.ch && S2.ch.send({ type: "broadcast", event: "end", payload: {} });
    }
    S2.ch && sb.removeChannel(S2.ch);
    clearInterval(S2.poll);
    Object.assign(S2, { role: "", code: "", ch: null, queue: [] });
    ls.set("songbook-session", null);
    drawSess();
  }
  async function followStart(code) {
    code = code.trim().toUpperCase();
    if (!code) return;
    const { data } = await sb.from("sb_sessions").select("code,song_id,active").eq("code", code).maybeSingle();
    if (!data || !data.active) {
      note("Keine laufende Session mit diesem Code.");
      return;
    }
    Object.assign(S2, { role: "follow", code });
    ls.set("songbook-session", { role: "follow", code });
    let last = data.song_id;
    const follow = (id) => {
      if (id && id !== last) {
        last = id;
        APP().goTo(id);
      }
    };
    try {
      S2.ch = channel(code, { song: (p) => follow(p.song_id), end: () => {
        note("Die Session wurde beendet.");
        sessEnd();
      } });
    } catch (e) {
      S2.ch = null;
    }
    S2.poll = setInterval(async () => {
      if (S2.role !== "follow" || document.visibilityState === "hidden") return;
      const { data: d } = await sb.from("sb_sessions").select("song_id,active").eq("code", code).maybeSingle();
      if (!d || !d.active) {
        note("Die Session wurde beendet.");
        sessEnd();
        return;
      }
      follow(d.song_id);
    }, 5e3);
    if (data.song_id) APP().goTo(data.song_id);
    drawSess();
    sess.hide();
  }
  let sess;
  function drawSess() {
    const b = $("sess");
    if (!b) return;
    b.classList.toggle("live", !!S2.role);
    b.textContent = S2.role === "host" ? S2.queue.length ? `Session (${S2.queue.length})` : `Session ${S2.code}` : S2.role === "follow" ? `Folge ${S2.code}` : "Session";
    const x = sess.body;
    x.replaceChildren();
    if (!S2.role) {
      const inp = el("input", { placeholder: "Code, z. B. K7P2", autocapitalize: "characters", maxLength: 6, ariaLabel: "Session-Code" });
      const go = el("button", { textContent: "Beitreten" });
      go.onclick = () => followStart(inp.value);
      const start = el("button", { className: "main", textContent: "Session starten" });
      start.onclick = hostStart;
      x.append(
        el("p", { textContent: "Starte einen gemeinsamen Liederabend: Wer mitmacht, sieht auf seinem Handy automatisch das Lied, das du gerade aufmachst – auch ohne Passwort – und kann Lieder vorschlagen." }),
        el("div", { className: "row" }, start),
        el("p", { className: "hint", textContent: "Oder einer laufenden Session folgen:" }),
        el("div", { className: "row" }, inp, go)
      );
      return;
    }
    if (S2.role === "follow") {
      const end2 = el("button", { textContent: "Nicht mehr folgen" });
      end2.onclick = sessEnd;
      x.append(el("p", { textContent: `Du folgst der Session ${S2.code}. Wenn dort ein neues Lied aufgemacht wird, springt es hier mit.` }), el("div", { className: "row" }, end2));
      return;
    }
    const link = joinLink(S2.code);
    const copy = el("button", { textContent: "Link kopieren" });
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(link);
        note("Link kopiert");
      } catch (e) {
        note(link);
      }
    };
    const share = el("button", { textContent: "Teilen" });
    share.onclick = async () => {
      try {
        await navigator.share({ title: "Songbook – Mitsingen", text: `Sing mit! Code ${S2.code}`, url: link });
      } catch (e) {
      }
    };
    const qr = el("div", { ariaLabel: "QR-Code zum Beitreten", role: "img", style: "align-self:center;background:#fff;padding:10px;border-radius:10px" });
    try {
      const q = qrcode(0, "M");
      q.addData(link);
      q.make();
      qr.innerHTML = q.createSvgTag({ cellSize: 5, margin: 0, scalable: true });
      qr.firstElementChild.style.width = "200px";
      qr.firstElementChild.style.height = "200px";
    } catch (e) {
      qr.remove();
    }
    const ul = el("ul");
    for (const q of S2.queue) {
      const s = APP().songs.find((x2) => x2.id === q.song_id);
      const play = el("button", { textContent: "Spielen" });
      play.onclick = () => {
        APP().goTo(q.song_id);
        queueSet(q.id, "gespielt");
        sess.hide();
      };
      const no = el("button", { className: "sq", textContent: "✕", ariaLabel: "Vorschlag entfernen" });
      no.onclick = () => queueSet(q.id, "abgelehnt");
      ul.append(el("li", {}, el("span", {}, s ? s.title : q.song_id, el("small", { textContent: `von ${q.suggested_by || "Gast"}` })), play, no));
    }
    const end = el("button", { textContent: "Session beenden" });
    end.onclick = sessEnd;
    x.append(
      el("p", { className: "hint", textContent: "Zum Mitmachen QR-Code scannen oder auf songbook.de-lange.de den Code eingeben:" }),
      el("div", { className: "code", textContent: S2.code }),
      qr,
      el("div", { className: "row" }, copy, ...navigator.share ? [share] : []),
      el("h2", { textContent: S2.queue.length ? `Vorschläge (${S2.queue.length})` : "Noch keine Vorschläge", style: "font-size:17px" }),
      ul,
      el("div", { className: "row" }, end)
    );
  }
  function memberUI() {
    const b = el("button", { id: "sess", textContent: "Session", ariaHasPopup: "dialog" });
    $("lists").after(b);
    sess = dialog("sessdlg", "Session");
    b.onclick = () => {
      drawSess();
      sess.show();
    };
    drawSess();
    const old = ls.get("songbook-session", null);
    if (old && old.code) (async () => {
      const { data } = await sb.from("sb_sessions").select("active").eq("code", old.code).maybeSingle();
      if (!data || !data.active) {
        ls.set("songbook-session", null);
        return;
      }
      if (old.role === "host") {
        Object.assign(S2, { role: "host", code: old.code });
        S2.ch = channel(old.code, { suggest: () => loadQueue(), hello: () => hostPush(true) });
        S2.poll = setInterval(() => {
          loadQueue();
          hostPush(true);
        }, 2e4);
        hostPush(true);
        loadQueue();
        drawSess();
      } else followStart(old.code);
    })();
  }
  let GNAME = ls.get("songbook-guestname", "");
  async function guestView() {
    const { data, error } = await sb.rpc("sb_guest_view", { p_code: sessionCode });
    if (error || !data || !data.song) return null;
    const song = Object.assign({}, data.song, { id: data.song_id });
    return { song, tr: data.transpose || 0 };
  }
  function applyGuest(v) {
    if (!v) return;
    const st = APP().state;
    st.tr = {};
    if (v.tr) st.tr[v.song.id] = { n: v.tr, nc: false };
    APP().replaceSongs([v.song], v.song.id);
  }
  async function loadGuest(prog) {
    prog("Session wird geladen …");
    const v = await guestView();
    if (!v) {
      const e = new Error("guest");
      e.userMessage = "Diese Session gibt es nicht oder sie ist schon beendet.";
      throw e;
    }
    document.body.classList.add("guest");
    const st = APP().state;
    st.tr = {};
    if (v.tr) st.tr[v.song.id] = { n: v.tr, nc: false };
    return [v.song];
  }
  function guestUI() {
    const sug = el("button", { className: "main", textContent: "Lied vorschlagen", style: "background:var(--on);color:var(--onink);font-weight:700" });
    $("bar").append(el("div", { id: "guestbar" }, el("b", { textContent: `Session ${sessionCode.toUpperCase()} – das Lied wechselt automatisch` }), sug));
    const d = dialog("sugdlg", "Lied vorschlagen");
    let titles = null;
    const name = el("input", { placeholder: "Dein Name", value: GNAME, ariaLabel: "Dein Name", autocomplete: "nickname" });
    const q = el("input", { type: "search", placeholder: "Titel oder Interpret suchen …", ariaLabel: "Suche" });
    const ul = el("ul");
    const N = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const draw = () => {
      ul.replaceChildren();
      if (!titles) return;
      const w = N(q.value).split(/\s+/).filter(Boolean);
      for (const t of titles.filter((t2) => w.every((x) => N(t2.title || t2.id).includes(x))).slice(0, 80)) {
        const b = el("button", { className: "pick", textContent: t.title || t.id });
        b.onclick = async () => {
          GNAME = name.value.trim();
          ls.set("songbook-guestname", GNAME);
          const { data } = await sb.rpc("sb_guest_suggest", { p_code: sessionCode, p_song: t.id, p_name: GNAME || "Gast" });
          if (data) {
            ch.send({ type: "broadcast", event: "suggest", payload: {} });
            note(`„${t.title}“ vorgeschlagen`);
            d.hide();
          } else note("Vorschlag hat nicht geklappt – läuft die Session noch?");
        };
        ul.append(el("li", {}, b));
      }
    };
    q.oninput = draw;
    d.body.append(name, q, ul);
    sug.onclick = async () => {
      d.show();
      q.focus();
      if (!titles) {
        const { data } = await sb.rpc("sb_guest_titles", { p_code: sessionCode });
        titles = data || [];
        draw();
      }
    };
    const refresh = async (p = {}, tries = 0) => {
      const v = await guestView();
      if (v && p.song_id && v.song.id !== p.song_id && tries < 4) {
        setTimeout(() => refresh(p, tries + 1), 800);
        return;
      }
      if (v && (v.song.id !== (APP().current || {}).id || (APP().state.tr[v.song.id] || { n: 0 }).n !== v.tr)) applyGuest(v);
    };
    let ch = { send() {
    } };
    try {
      ch = channel(sessionCode.toUpperCase(), { song: refresh, end: () => note("Die Session wurde beendet. Danke fürs Mitsingen!") });
    } catch (e) {
    }
    setTimeout(() => {
      try {
        ch.send({ type: "broadcast", event: "hello", payload: {} });
      } catch (e) {
      }
    }, 1500);
    setInterval(() => document.visibilityState !== "hidden" && refresh(), 5e3);
    document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && refresh());
  }
  let tagDlg;
  function editTags(song) {
    if (!tagDlg) tagDlg = dialog("tagdlg", "Kategorien ändern");
    const L = APP().labels, x = tagDlg.body;
    x.replaceChildren();
    const sel = { mood: new Set(song.mood || []), occ: new Set(song.occ || []), genre: song.genre || "", diff: song.diffManual ? String(song.diffManual) : "" };
    const auto = APP().autoDiff(song.id);
    const group = (title, key, opts, multi) => {
      const fg = el("div", { className: "row" });
      const draw = () => fg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", multi ? sel[key].has(b.dataset.v) : sel[key] === b.dataset.v));
      for (const [v, l] of Object.entries(opts)) {
        const b = el("button", { className: "chip", textContent: l });
        b.dataset.v = v;
        b.onclick = () => {
          if (multi) sel[key].has(v) ? sel[key].delete(v) : sel[key].add(v);
          else sel[key] = v;
          draw();
        };
        fg.append(b);
      }
      draw();
      x.append(el("h2", { textContent: title, style: "font-size:16px;margin-top:6px" }), fg);
    };
    x.append(el("p", { className: "hint", textContent: song.title }));
    group("Stimmung", "mood", L.MOOD, true);
    group("Anlass", "occ", L.OCC, true);
    group("Genre", "genre", L.GENRE, false);
    group("Schwierigkeit", "diff", Object.assign({ "": `automatisch (${L.DIFF[auto]})` }, L.DIFF), false);
    const msg = el("p", { className: "hint", role: "status" });
    const saveB = el("button", { className: "main", textContent: "Speichern" });
    const cancel = el("button", { textContent: "Abbrechen" });
    cancel.onclick = tagDlg.hide;
    saveB.onclick = async () => {
      const order = (o) => Object.keys(o);
      const patch = {
        mood: order(L.MOOD).filter((k) => sel.mood.has(k)),
        occ: order(L.OCC).filter((k) => sel.occ.has(k)),
        genre: sel.genre || song.genre,
        diffManual: sel.diff ? +sel.diff : null,
        diff: sel.diff ? +sel.diff : auto
      };
      if (!navigator.onLine) {
        msg.textContent = "Zum Speichern wird Internet gebraucht.";
        return;
      }
      saveB.disabled = true;
      msg.textContent = "Wird gespeichert …";
      try {
        const { data: row, error: e1 } = await sb.from("sb_songs").select("data").eq("id", song.id).maybeSingle();
        if (e1 || !row) throw e1 || new Error("missing");
        const d = Object.assign({}, row.data, patch);
        if (patch.diffManual === null) delete d.diffManual;
        const { error: e2 } = await sb.from("sb_songs").update({ data: d }).eq("id", song.id);
        if (e2) throw e2;
        APP().updateSong(song.id, patch);
        idb.set("songs", APP().songs.map((s) => {
          const o = {};
          for (const k in s) if (k[0] !== "_") o[k] = s[k];
          return o;
        }));
        tagDlg.hide();
        note("Gespeichert");
      } catch (e) {
        msg.textContent = "Speichern hat nicht geklappt. Bitte nochmal versuchen.";
      } finally {
        saveB.disabled = false;
      }
    };
    x.append(el("div", { className: "row", style: "margin-top:8px" }, saveB, cancel), msg);
    tagDlg.show();
  }
  function logoutUI() {
    const box = $("ldlg") && $("ldlg").querySelector(".sheet");
    if (!box) return;
    const b = el("button", { textContent: "Abmelden" });
    b.onclick = async () => {
      await sync.push();
      await sb.auth.signOut();
      ls.set("songbook-session", null);
      location.reload();
    };
    box.append(el("div", { className: "row" }, el("span", { className: "hint", style: "flex:1", textContent: `Angemeldet als ${PERSON}. Listen und Favoriten werden auf all deinen Geräten abgeglichen.` }), b));
  }
  window.SONGBOOK_CLOUD = { sb, el, note, dialog, idb, isMember: () => MODE === "member", person: () => PERSON };
  window.SONGBOOK_SOURCE = {
    async load(prog) {
      if (sessionCode) {
        const { data: { session } } = await sb.auth.getSession();
        if (!session) {
          MODE = "guest";
          return loadGuest(prog);
        }
      }
      return loadMember(prog);
    }
  };
  window.SONGBOOK_HOOKS = {
    lists() {
      if (MODE === "member") sync.mark();
    },
    tr() {
      if (MODE === "member") sync.mark();
    },
    song() {
      if (S2.role === "host") setTimeout(() => hostPush(false), 0);
    },
    ready() {
      if (MODE === "guest") {
        guestUI();
        return;
      }
      window.SONGBOOK_HOOKS.editTags = editTags;
      APP().render();
      memberUI();
      logoutUI();
      sync.pull();
      window.SONGBOOK_EDITOR && window.SONGBOOK_EDITOR.init();
      if (sessionCode) followStart(sessionCode);
      document.addEventListener("visibilitychange", async () => {
        if (document.visibilityState !== "visible" || !navigator.onLine) return;
        try {
          const songs = await fetchSongs(), j = JSON.stringify(songs);
          if (songs.length && j !== LASTJSON) {
            LASTJSON = j;
            idb.set("songs", songs);
            APP().replaceSongs(songs);
          }
          sync.pull();
        } catch (e) {
        }
      });
    }
  };
})();
