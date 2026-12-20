(() => {
  const APP = () => window.SONGBOOK_APP;
  const C = () => window.SONGBOOK_CLOUD;
  const T = () => APP().tools;
  const VOWELS = "aeiouyäöüAEIOUYÄÖÜáéíóúàèìòùâêîôûÁÉÍÓÚ";
  const LABELS = "Intro|Outro|Vorspiel|Nachspiel|Verse|Strophe|Pre-?chorus|Prechorus|Vorrefrain|Post-?chorus|Chorus|Refrain|Bridge|Brücke|Interlude|Zwischenspiel|Solo|Instrumental|Coda|Ende|Hook|Break";
  const LABEL_RE = new RegExp(`^(\\s*)(\\d+x\\s+)?((?:${LABELS})\\s?\\d*'*)(:?)(.*)$`, "i");
  const TAB_RE = /^\s*[eEhHbBgGdDaA]?\s*[:|]?\s*\|?[-0-9hpbrx/\\~|. ]{6,}\|?\s*$/;
  const detab = (t) => {
    let o = "";
    for (const c of t) o += c === "	" ? " ".repeat(8 - o.length % 8) : c;
    return o.replace(/\u00a0/g, " ").replace(/\s+$/, "");
  };
  const FLAT = { Cb: "H", Db: "C#", Eb: "D#", Fb: "E", Gb: "F#", Ab: "G#", Bb: "A#", "E#": "F", "B#": "C", "H#": "C" };
  function normNote(n) {
    n = n[0].toUpperCase() + n.slice(1);
    if (FLAT[n]) return FLAT[n];
    return n === "B" ? "H" : n;
  }
  function normChordPart(p) {
    const m = /^([A-Ga-gHh])(#|b)?(.*)$/.exec(p);
    if (!m) return null;
    if (m[1] === m[1].toLowerCase() || /^[Hh]/.test(m[1])) return T().CHORD_OK.test(p) ? p : null;
    let root = normNote(m[1] + (m[2] || "")), suf = m[3], bass = "";
    const sl = suf.indexOf("/");
    if (sl >= 0) {
      bass = suf.slice(sl + 1);
      suf = suf.slice(0, sl);
    }
    let minor = false;
    if (/^maj/i.test(suf)) suf = "M" + suf.slice(3);
    else if (/^min/.test(suf)) {
      minor = true;
      suf = suf.slice(3);
    } else if (/^m(?!aj)/.test(suf)) {
      minor = true;
      suf = suf.slice(1);
    } else if (/^-/.test(suf) && /^-\d/.test(suf)) {
      minor = true;
      suf = suf.slice(1);
    }
    suf = suf.replace(/^\(?(\d+)\)?$/, "$1").replace(/sus(?=\d)/, "sus").replace(/^Δ/, "M");
    if (bass) {
      const b = /^([A-Ga-g])(#|b)?$/.exec(bass);
      bass = b ? "/" + normNote(b[1] + (b[2] || "")) : "/" + bass;
    }
    const out = (minor ? root.toLowerCase() : root) + suf + bass;
    return T().CHORD_OK.test(out) ? out : null;
  }
  function normToken(tok) {
    if (/^[|:x\d*%.\-–/]+$/.test(tok) || /^x\d+$/i.test(tok) || /^\(?x?\d+x?\)?$/i.test(tok) || /^N\.?C\.?$/i.test(tok)) return tok;
    const parts = tok.split(/([|()\-–*,~]+)/);
    let any = false;
    const out = parts.map((p) => {
      if (!p || /^[|()\-–*,~]+$/.test(p)) return p;
      const n = normChordPart(p);
      if (n) any = true;
      return n;
    });
    if (!any || out.some((x) => x === null)) return null;
    return out.join("");
  }
  const tokensOf = (line) => {
    const out = [];
    const re = /\S+/g;
    let m;
    while (m = re.exec(line)) out.push({ t: m[0], i: m.index });
    return out;
  };
  function isChordLine(line) {
    const toks = tokensOf(line);
    if (!toks.length) return false;
    let chords = 0;
    for (const { t } of toks) {
      const n = normToken(t);
      if (n === null) return false;
      if (/[A-Ha-h]/.test(n)) chords++;
    }
    return chords > 0;
  }
  function placeTokens(toks) {
    let out = "";
    for (const { t, i } of toks) {
      const at = Math.max(i, out.length ? out.length + 1 : 0);
      out = out.padEnd(at) + t;
    }
    return out;
  }
  function normChordLine(line) {
    return placeTokens(tokensOf(line).map((x) => ({ t: normToken(x.t) || x.t, i: x.i })));
  }
  function alignToVowels(chord, lyric) {
    const toks = tokensOf(chord);
    if (!toks.length || !lyric.trim()) return chord;
    for (let k = 0; k < toks.length; k++) {
      const x = toks[k], c = x.i, ch = lyric[c];
      if (!ch || !/[A-Za-zÄÖÜäöüß]/.test(ch) || VOWELS.includes(ch)) continue;
      let j = c;
      while (j < lyric.length && j < c + 4 && /[A-Za-zÄÖÜäöüß]/.test(lyric[j]) && !VOWELS.includes(lyric[j])) j++;
      if (j === c || !VOWELS.includes(lyric[j] || "")) continue;
      const prevEnd = k ? toks[k - 1].i + toks[k - 1].t.length : -1, next = toks[k + 1];
      if (j <= prevEnd + 1) continue;
      if (next && j + x.t.length >= next.i) continue;
      x.i = j;
    }
    return placeTokens(toks);
  }
  function splitChordPro(line) {
    let text = "", chord = "";
    const re = /\[([^\]]+)\]/g;
    let last = 0, m;
    while (m = re.exec(line)) {
      text += line.slice(last, m.index);
      last = m.index + m[0].length;
      const n = normToken(m[1].trim()) || m[1].trim();
      const at = Math.max(text.length, chord.length ? chord.length + 1 : 0);
      chord = chord.padEnd(at) + n;
    }
    text += line.slice(last);
    return [chord, text];
  }
  const STOP = {
    de: "ich du der die das und nicht ist ein eine mit mir dich sich auf für wir es zu den dem im was wie noch auch nur so wenn mein dein",
    en: "the you and i to a me my it is in that of your on be all love for we can don't no so what when this with",
    es: "que de la el y en no me te tu yo mi es lo los por un una amor se",
    it: "che di la il e non mi ti tu io è un una per con ma sei come"
  };
  function detectLang(text) {
    const w = text.toLowerCase().match(/[a-zäöüßñèéìòù']+/g) || [];
    let best = "?", bs = 0;
    for (const [l, list] of Object.entries(STOP)) {
      const set = new Set(list.split(" "));
      const sc = w.filter((x) => set.has(x)).length;
      if (sc > bs) {
        bs = sc;
        best = l;
      }
    }
    return { lang: w.length && bs / w.length > 0.08 ? best : "?", score: w.length ? Math.min(1, bs / w.length * 4) : 0 };
  }
  function convertWeb(text) {
    const src = text.replace(/\r/g, "").split("\n").map(detab);
    const out = [];
    const lang = detectLang(src.filter((l) => !isChordLine(l) && !/\[[A-G]/.test(l)).join(" ")).lang;
    const de = lang === "de";
    const secName = (raw) => {
      let s = raw.trim().replace(/[:\]\[]/g, "").trim();
      const num = (s.match(/\d+/) || [""])[0];
      const k = s.toLowerCase().replace(/\s*\d+.*$/, "").replace(/[^a-zü-]/g, "");
      const map = {
        verse: de ? "Strophe" : "Verse",
        strophe: "Strophe",
        chorus: de ? "Refrain" : "Chorus",
        refrain: "Refrain",
        "pre-chorus": de ? "Vorrefrain" : "Prechorus",
        prechorus: de ? "Vorrefrain" : "Prechorus",
        vorrefrain: "Vorrefrain",
        "post-chorus": "Postchorus",
        postchorus: "Postchorus",
        intro: de ? "Vorspiel" : "Intro",
        outro: de ? "Nachspiel" : "Outro",
        vorspiel: "Vorspiel",
        nachspiel: "Nachspiel",
        bridge: de ? "Brücke" : "Bridge",
        "brücke": "Brücke",
        interlude: de ? "Zwischenspiel" : "Interlude",
        instrumental: de ? "Zwischenspiel" : "Interlude",
        solo: "Solo",
        hook: de ? "Refrain" : "Chorus",
        break: de ? "Zwischenspiel" : "Interlude",
        zwischenspiel: de ? "Zwischenspiel" : "Interlude"
      };
      return map[k] ? map[k] + num : null;
    };
    for (let i = 0; i < src.length; i++) {
      let l = src[i];
      let m;
      if (/^\s*(tuning|stimmung|key|tonart|difficulty|author|transcribed|tabbed)\b.*:/i.test(l)) continue;
      if ((m = /^\s*capo\s*:?\s*(\d+)/i.exec(l)) || (m = /^\s*capo\s*(?:on\s*)?(\d+)(st|nd|rd|th)?\s*(fret|bund)?/i.exec(l))) {
        out.push(`(Capo ${m[1]})`);
        continue;
      }
      if ((m = /^\s*\[([^\]]+)\]\s*(.*)$/.exec(l)) && !normToken(m[1].trim())) {
        const n = secName(m[1]);
        if (n) {
          const rest = m[2].trim();
          out.push(n + ":" + (rest ? " " + (isChordLine(rest) ? normChordLine(rest) : rest) : ""));
          continue;
        }
      }
      if (m = /^\s*(verse|strophe|chorus|refrain|pre-?chorus|vorrefrain|intro|outro|vorspiel|nachspiel|bridge|brücke|interlude|zwischenspiel|instrumental|solo)\s*(\d*)\s*:?\s*$/i.exec(l)) {
        const n = secName(m[1] + m[2]);
        if (n) {
          out.push(n + ":");
          continue;
        }
      }
      if (/\[[^\]]+\]/.test(l) && /[A-Za-zÄÖÜäöü]{2,}/.test(l.replace(/\[[^\]]+\]/g, ""))) {
        const [c, t] = splitChordPro(l);
        out.push(alignToVowels(c, t), t);
        continue;
      }
      if (isChordLine(l)) {
        const c = normChordLine(l), nxt = src[i + 1];
        out.push(nxt !== void 0 && nxt.trim() && !isChordLine(nxt) && !/^\s*\[/.test(nxt) ? alignToVowels(c, nxt) : c);
        continue;
      }
      out.push(l);
    }
    for (let i = 0; i < out.length - 1; i++) {
      if (/^(Intro|Outro|Vorspiel|Nachspiel|Interlude|Zwischenspiel|Solo)\d*:$/.test(out[i]) && isChordLine(out[i + 1]) && (i + 2 >= out.length || !out[i + 2].trim() || LABEL_RE.test(out[i + 2]))) {
        out[i] += " |" + tokensOf(out[i + 1]).map((x) => x.t).join(" ") + "|";
        out.splice(i + 1, 1);
      }
    }
    while (out.length && !out[0].trim()) out.shift();
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }
  function labelRuns(text) {
    const m = LABEL_RE.exec(text);
    if (!m) return null;
    const runs = [];
    if (m[1]) runs.push([m[1], {}]);
    if (m[2]) runs.push([m[2], { b: 1 }]);
    if (m[2] && !m[4]) {
      runs.push([m[3], { b: 1, u: 1 }]);
    } else runs.push([m[3] + m[4], { b: 1, u: 1 }]);
    pushRest(runs, m[5]);
    return runs;
  }
  function pushRest(runs, rest) {
    if (!rest) return;
    const parts = rest.split(/(\([^()]*\))/);
    for (const p of parts) {
      if (!p) continue;
      if (/^\([^()]*\)$/.test(p) && !normToken(p)) {
        runs.push([p, { i: 1 }]);
        continue;
      }
      for (const seg of p.split(/(\s+)/)) {
        if (!seg) continue;
        runs.push([seg, /\S/.test(seg) && normToken(seg) && /[A-Ha-h]/.test(seg) ? { b: 1 } : {}]);
      }
    }
  }
  function mergeRuns(runs) {
    const out = [];
    for (const [t, f] of runs) {
      const key = JSON.stringify(f), last = out[out.length - 1];
      if (last && (JSON.stringify(last[1]) === key || !t.trim() && !last[1].u && !last[1].i)) last[0] += t;
      else out.push([t, f]);
    }
    return out;
  }
  function classifyNew(text) {
    if (!text.trim()) return { t: "empty", r: [] };
    if (isChordLine(text)) return { t: "chord", r: [[text, { b: 1 }]] };
    const lr = labelRuns(text);
    if (lr) return { t: "label", r: mergeRuns(lr) };
    if (/^\s*\(.*\)\s*$/.test(text)) return { t: "note", r: [[text, { i: 1 }]] };
    if (TAB_RE.test(text)) return { t: "tab", r: [[text, {}]] };
    if (/^\s*(Chords:|[A-Ha-h][^\s:]*:\s+[x0-9]{6})/.test(text)) {
      const m = /^(\s*[^:]+:\s*)(.*)$/.exec(text);
      return { t: "diagram", r: [[m[1], { b: 1 }], [m[2], {}]] };
    }
    const runs = [];
    pushRestLyric(runs, text);
    return { t: "lyric", r: mergeRuns(runs) };
  }
  function pushRestLyric(runs, text) {
    for (const p of text.split(/(\([^()]*\))/)) if (p) runs.push([p, /^\([^()]*\)$/.test(p) ? { i: 1 } : {}]);
  }
  const lineText = (L) => L.r.map((r) => r[0]).join("");
  function textToLines(text, old) {
    const rows = text.replace(/\r/g, "").split("\n").map(detab);
    while (rows.length && !rows[rows.length - 1].trim()) rows.pop();
    const A = old.map((l) => lineText(l).replace(/\u00a0/g, " ").replace(/\s+$/, "")), n = A.length, m = rows.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === rows[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const keep = /* @__PURE__ */ new Map();
    for (let i = 0, j = 0; i < n && j < m; ) {
      if (A[i] === rows[j]) {
        keep.set(j, old[i]);
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    return rows.map((t, j) => keep.has(j) ? JSON.parse(JSON.stringify(keep.get(j))) : classifyNew(t));
  }
  function chordsOf(lines) {
    const chs = [];
    for (const L of lines) if (L.t === "chord" || L.t === "label") {
      for (const [t, f] of L.r) if (f.b && !f.u) for (const tok of t.split(/\s+/)) for (const part of tok.split(/[|()\-–*,]+/)) {
        const c = T().parseChord(part);
        if (c && T().CHORD_OK.test(part.replace(/^[()~|*]+|[()~|*]+$/g, ""))) chs.push(c);
      }
    }
    return chs;
  }
  function keyOf(lines, capo) {
    const chs = chordsOf(lines);
    if (!chs.length) return {};
    const cnt = /* @__PURE__ */ new Map();
    const key = (r, mi) => r + (mi ? "m" : "");
    for (const [r, mi] of chs) cnt.set(key(r, mi), (cnt.get(key(r, mi)) || 0) + 1);
    const g = (r, mi) => cnt.get(key(r, mi)) || 0;
    const first = chs[0], last = chs[chs.length - 1];
    let best = null;
    for (let k2 = 0; k2 < 12; k2++) {
      const dia = [[k2, false, 1], [(k2 + 5) % 12, false, 1], [(k2 + 7) % 12, false, 1], [(k2 + 2) % 12, true, 0.8], [(k2 + 4) % 12, true, 0.6], [(k2 + 9) % 12, true, 0.9], [(k2 + 10) % 12, false, 0.3], [(k2 + 2) % 12, false, 0.2], [(k2 + 4) % 12, false, 0.3]];
      const inDia = new Set(dia.map(([r, mi]) => key(r, mi)));
      let sc = dia.reduce((a, [r, mi, w]) => a + g(r, mi) * w, 0) - 0.6 * [...cnt].filter(([c]) => !inDia.has(c)).reduce((a, [, v]) => a + v, 0);
      for (const [c, bonus] of [[first, 3], [last, 3]]) {
        if (c[0] === k2 && !c[1]) sc += bonus;
        if (c[0] === (k2 + 9) % 12 && c[1]) sc += bonus * 0.9;
      }
      if (!best || sc > best[0]) best = [sc, k2];
    }
    const k = best[1], rel = (k + 9) % 12;
    const minor = g(rel, true) > g(k, false) && (first[0] === rel && first[1] || last[0] === rel && last[1]);
    const tonic = minor ? rel : k, res = { key: T().keyName(tonic, minor) };
    if (capo) res.sounds = T().keyName((tonic + capo) % 12, minor);
    return res;
  }
  function capoOf(lines) {
    for (const L of lines) {
      if (L.t !== "note" && L.t !== "label") continue;
      const m = /capo\D{0,12}(\d{1,2})/i.exec(lineText(L));
      if (m) return +m[1];
    }
    for (const L of lines) {
      const m = /\bcapo\s*(?:on\s*)?(\d{1,2})/i.exec(lineText(L));
      if (m) return +m[1];
    }
    return null;
  }
  function baseOf(lines) {
    const L = Math.max(...lines.map((l) => lineText(l).length), 1), H = lines.length;
    for (let b = 12; b > 8; b -= 0.5) if (0.6 * b * L <= 523 && 1.14 * b * H <= 771) return b;
    return 8;
  }
  function buildSong(prev, f, body) {
    const titleText = `${f.artist} – ${f.song}`;
    let lines = textToLines(body, prev ? prev.lines.filter((L) => L.t !== "title") : []);
    const keepTitle = prev && prev.artist === f.artist && prev.song === f.song && prev.lines.some((L) => L.t === "title");
    while (lines.length && lines[0].t === "empty") lines.shift();
    const ti = prev ? prev.lines.findIndex((L) => L.t === "title") : -1;
    let gapN = 1;
    if (ti >= 0) {
      gapN = 0;
      while (prev.lines[ti + 1 + gapN] && prev.lines[ti + 1 + gapN].t === "empty") gapN++;
    }
    const pre = ti > 0 ? prev.lines.slice(0, ti) : [];
    lines = pre.concat([keepTitle ? prev.lines[ti] : { t: "title", r: [[titleText, { b: 1, u: 1 }]] }], ti >= 0 ? prev.lines.slice(ti + 1, ti + 1 + gapN) : Array.from({ length: gapN }, () => ({ t: "empty", r: [] })), lines);
    const capo = f.capo !== "" ? +f.capo || null : capoOf(lines);
    const dd = T().diffOf(lines);
    const lyr = lines.filter((L) => L.t === "lyric").map(lineText).join(" ");
    const lg = detectLang(lyr);
    const s = Object.assign(
      {},
      prev ? cleanSong(prev) : { issues: [], mood: [], occ: [], genre: "pop", trad: false, yv: false, x: false, labelMismatch: false },
      {
        title: keepTitle ? prev.title : titleText,
        artist: f.artist,
        song: f.song,
        lines,
        base: prev && prev.base ? Math.min(prev.base, baseOf(lines)) : baseOf(lines),
        capo,
        barre: dd.barre,
        special: dd.special,
        year: f.year ? +f.year : null
      }
    );
    if (!prev || !prev.diffManual) s.diff = dd.diff;
    if (!prev || f.langAuto) {
      s.lang = lg.lang;
      s.langScore = lg.score;
    }
    const sig = (ls) => JSON.stringify(chordsOf(ls));
    if (prev && prev.key && sig(prev.lines) === sig(lines) && (prev.capo || null) === capo) {
      s.key = prev.key;
      if (prev.sounds) s.sounds = prev.sounds;
    } else {
      const k = keyOf(lines, capo);
      s.key = k.key || null;
      if (k.sounds) s.sounds = k.sounds;
      else delete s.sounds;
    }
    s.issues = (prev ? prev.issues || [] : []).filter((i) => !["tabs", "titel", "struktur", "akkord"].includes(i.k));
    const unk = /* @__PURE__ */ new Set();
    for (const L of lines) if (L.t === "chord") {
      for (const tok of tokensOf(lineText(L))) if (normToken(tok.t) === null) unk.add(tok.t);
    }
    if (unk.size) s.issues.push({ k: "akkord", m: `Akkord-Schreibweise: unbekannt (${[...unk].slice(0, 3).join(", ")})` });
    return s;
  }
  const cleanSong = (s) => {
    const o = {};
    for (const k in s) if (k[0] !== "_") o[k] = s[k];
    return o;
  };
  const songToText = (s) => {
    const ti = s.lines.findIndex((L) => L.t === "title");
    return s.lines.slice(ti + 1).map(lineText).join("\n").replace(/^\n+/, "");
  };
  const idOf = (a, t) => `${a} - ${t}`.replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim();
  let D;
  function css() {
    document.head.append(C().el("style", { textContent: `
#eddlg .sheet{max-width:900px;max-height:96vh;border-radius:16px 16px 0 0}
#eddlg textarea{width:100%;min-height:44vh;font:14px/1.25 "Courier New","Courier Prime",monospace;white-space:pre;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--btn);color:var(--ink);tab-size:8}
#eddlg .meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
#eddlg .meta label{display:flex;flex-direction:column;font-size:13px;color:var(--mute);gap:2px}
#eddlg .meta input{flex:none;width:100%}
#eddlg .prev{border:1px solid var(--line);border-radius:10px;padding:10px;overflow:auto;max-height:50vh;background:#fff}
#eddlg .prev .orig{font-size:11px}
#eddlg .warn{color:var(--accent)}
#eddlg ul.hints{margin:0;padding-left:18px;font-size:13px}
#newsong{white-space:nowrap}
` }));
  }
  function open(song) {
    const { el, dialog } = C();
    if (!D) {
      css();
      D = dialog("eddlg", "Lied bearbeiten");
    }
    D.d.querySelector("h2").textContent = song ? "Lied bearbeiten" : "Neues Lied";
    const x = D.body;
    x.replaceChildren();
    const inp = (label, v, attrs = {}) => {
      const i = el("input", Object.assign({ value: v == null ? "" : String(v) }, attrs));
      return [el("label", {}, label, i), i];
    };
    const [la, iA] = inp("Interpret", song ? song.artist : "", { placeholder: "z. B. Oasis" });
    const [lt, iT] = inp("Titel", song ? song.song : "", { placeholder: "z. B. Wonderwall" });
    const [ly, iY] = inp("Erscheinungsjahr", song ? song.year : "", { inputMode: "numeric", placeholder: "z. B. 1995" });
    const [lc, iC] = inp("Capo (leer = aus dem Text)", song && song.capo ? song.capo : "", { inputMode: "numeric" });
    const ta = el("textarea", {
      spellcheck: false,
      autocapitalize: "off",
      autocomplete: "off",
      wrap: "off",
      ariaLabel: "Liedtext mit Akkorden",
      placeholder: "Text mit Akkorden hier einfügen – z. B. von Ultimate Guitar kopiert – und dann „Von Webseite umwandeln“ tippen.\nAkkorde stehen in einer eigenen Zeile über dem Text, Abschnitte als „Chorus:“, „Strophe1:“ …"
    });
    ta.value = song ? songToText(song) : "";
    const conv = el("button", { textContent: "Von Webseite umwandeln" });
    const hints = el("ul", { className: "hints" });
    const prev = el("div", { className: "prev", ariaLabel: "Vorschau" });
    const msg = el("p", { className: "hint", role: "status" });
    const saveB = el("button", { className: "main", textContent: "Speichern" });
    const cancel = el("button", { textContent: "Abbrechen" });
    const del = song ? el("button", { textContent: "Lied löschen", style: "margin-left:auto" }) : null;
    let dirty = false, armedCancel = false, armedDel = false, built = null;
    const fields = () => ({ artist: iA.value.trim(), song: iT.value.trim(), year: iY.value.trim(), capo: iC.value.trim(), langAuto: !song });
    const refresh = () => {
      const f = fields();
      try {
        built = buildSong(song, Object.assign({}, f, { artist: f.artist || "?", song: f.song || "?" }), ta.value);
      } catch (e) {
        built = null;
      }
      hints.replaceChildren();
      const warn = (t) => hints.append(el("li", { className: "warn", textContent: t }));
      if (!f.artist || !f.song) warn("Interpret und Titel ausfüllen.");
      if (built) {
        const unk = /* @__PURE__ */ new Set();
        built.lines.forEach((L) => {
          if (L.t === "lyric") {
            const toks = tokensOf(lineText(L));
            if (toks.length && toks.length <= 6 && toks.filter((t) => /^[A-H][#b]?(m|maj|sus|dim|add|\d)/.test(t.t)).length >= toks.length / 2) unk.add(lineText(L).trim());
          }
        });
        unk.forEach((t) => warn(`Sieht nach Akkorden aus, wurde aber als Text erkannt: „${t.slice(0, 40)}“ – evtl. „Von Webseite umwandeln“ tippen oder Schreibweise prüfen.`));
        if (built.base < 12 && (!song || built.base !== song.base)) hints.append(el("li", { textContent: `Schrift wird ${String(built.base).replace(".", ",")} pt, damit alles auf eine Seite passt.` }));
        hints.append(el("li", { textContent: `Tonart ${built.key || "–"} · ${APP().labels.DIFF[built.diffManual || built.diff] || ""}${built.capo ? ` · Capo ${built.capo}` : ""}${!song ? ` · Sprache ${built.lang}` : ""}` }));
        prev.innerHTML = T().renderOrig(built);
      }
    };
    const mark = () => {
      dirty = true;
      armedCancel = false;
      cancel.textContent = "Abbrechen";
      clearTimeout(mark.t);
      mark.t = setTimeout(refresh, 250);
    };
    [iA, iT, iY, iC, ta].forEach((e) => e.addEventListener("input", mark));
    conv.onclick = () => {
      ta.value = convertWeb(ta.value);
      mark();
      refresh();
      C().note("Umgewandelt – bitte in der Vorschau prüfen.");
    };
    cancel.onclick = () => {
      if (dirty && !armedCancel) {
        armedCancel = true;
        cancel.textContent = "Wirklich verwerfen?";
        return;
      }
      D.hide();
    };
    if (del) del.onclick = async () => {
      if (!armedDel) {
        armedDel = true;
        del.textContent = "Wirklich löschen?";
        return;
      }
      const { error } = await C().sb.from("sb_songs").update({ deleted: true }).eq("id", song.id);
      if (error) {
        msg.textContent = "Löschen hat nicht geklappt.";
        return;
      }
      const list = APP().songs.filter((s) => s.id !== song.id).map(cleanSong);
      APP().replaceSongs(list);
      C().idb.set("songs", list);
      D.hide();
      C().note("Lied gelöscht (bleibt in der Historie erhalten).");
    };
    saveB.onclick = async () => {
      const f = fields();
      if (!f.artist || !f.song) {
        msg.textContent = "Bitte Interpret und Titel ausfüllen.";
        return;
      }
      if (!ta.value.trim()) {
        msg.textContent = "Der Liedtext ist leer.";
        return;
      }
      if (!navigator.onLine) {
        msg.textContent = "Zum Speichern wird Internet gebraucht.";
        return;
      }
      const data = buildSong(song, f, ta.value);
      saveB.disabled = true;
      msg.textContent = "Wird gespeichert …";
      try {
        let id = song ? song.id : idOf(f.artist, f.song);
        if (song) {
          data.id = id;
          const { error } = await C().sb.from("sb_songs").update({ data }).eq("id", id);
          if (error) throw error;
        } else {
          const { data: ex } = await C().sb.from("sb_songs").select("id,deleted").eq("id", id).maybeSingle();
          if (ex && !ex.deleted) {
            msg.textContent = "Ein Lied mit diesem Interpreten und Titel gibt es schon.";
            return;
          }
          data.id = id;
          const { error } = ex ? await C().sb.from("sb_songs").update({ data, deleted: false }).eq("id", id) : await C().sb.from("sb_songs").insert({ id, data });
          if (error) throw error;
        }
        const list = APP().songs.map(cleanSong).filter((s) => s.id !== id).concat([data]).sort((a, b) => a.id.localeCompare(b.id, "de", { sensitivity: "base" }));
        APP().replaceSongs(list, id);
        APP().goTo(id);
        C().idb.set("songs", list);
        dirty = false;
        D.hide();
        C().note(song ? "Gespeichert" : "Lied angelegt – jetzt noch Kategorien wählen");
        if (!song) setTimeout(() => window.SONGBOOK_HOOKS.editTags && window.SONGBOOK_HOOKS.editTags(APP().current), 600);
      } catch (e) {
        msg.textContent = "Speichern hat nicht geklappt. Bitte nochmal versuchen.";
      } finally {
        saveB.disabled = false;
      }
    };
    x.append(
      el("div", { className: "meta" }, la, lt, ly, lc),
      el("div", { className: "row" }, conv, el("span", { className: "hint", textContent: "Wandelt Am→a, Bb→A#, B→H, Cmaj7→CM7, [Chorus]→Chorus: und rückt Akkorde auf den Vokal." })),
      ta,
      hints,
      el("details", { open: true }, el("summary", { textContent: "Vorschau wie im Songbook" }), prev),
      el("div", { className: "row" }, saveB, cancel, ...del ? [del] : []),
      msg
    );
    refresh();
    D.show();
    (song ? ta : iA).focus();
  }
  window.SONGBOOK_EDITOR = {
    init() {
      window.SONGBOOK_HOOKS.editSong = (s) => open(s);
      const b = C().el("button", { id: "newsong", textContent: "+ Neues Lied" });
      b.onclick = () => {
        const c = document.getElementById("close");
        c && c.click();
        open(null);
      };
      const rnd = document.getElementById("rand");
      rnd && rnd.after(b);
      APP().render();
    },
    _test: { convertWeb, textToLines, buildSong, normToken, alignToVowels, detectLang, keyOf }
  };
})();
