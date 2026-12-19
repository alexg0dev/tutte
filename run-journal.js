// run-journal.js — a running task is written to disk as it goes, encrypted like the chats.
// A task used to reach its chat only when it ended, so a PC restart (or a crash, or closing Tutte) mid-task lost every
// step and reply of it. Now each run keeps a small encrypted file beside the chats, rewritten every few seconds and
// removed when the run ends. One that is still there when Tutte starts belongs to a run that was cut off: recover()
// hands it back, and serve.js puts it into its chat.
const fs = require("fs");
const path = require("path");

const KEEP = ["think", "say", "tool", "tool_done", "plan", "agent", "agent_step", "agent_done", "review", "compacted"];   // what the window redraws a turn from
const MAX_BYTES = 1.5e6;
const cut = (v, n) => typeof v === "string" && v.length > n ? v.slice(0, n) + "\n…" : v;

// one streamed event as it is kept: long outputs shortened, big pictures left out
function slim(p) {
  const out = {};
  for (const k of KEEP) if (p[k]) out[k] = p[k];
  if (!Object.keys(out).length) return null;
  const e = JSON.parse(JSON.stringify(out, (k, v) => k.charAt(0) === "_" ? undefined : v)), d = e.tool_done;
  if (d && d.peek && typeof d.peek === "object") { if (String(d.peek.img || "").length > 60000) delete d.peek.img; d.peek.text = cut(d.peek.text, 6000); d.peek.html = cut(d.peek.html, 60000); }
  if (d && d.diff && typeof d.diff === "object") d.diff.text = cut(d.diff.text, 20000);
  if (e.think && typeof e.think === "object") e.think.text = cut(e.think.text, 4000);
  if (e.agent_done) e.agent_done.report = cut(e.agent_done.report, 8000);
  return e;
}

// written beside the file first, then swapped in, so a power cut mid-write can't leave half a file
function writeSafe(file, text) { const tmp = file + "." + process.pid + ".tmp"; fs.writeFileSync(tmp, text); fs.renameSync(tmp, file); }

function create({ dir, crypt, every = 3000 }) {
  const fileOf = id => path.join(dir, String(id).replace(/[^\w-]/g, "") + ".run");
  const open = new Map();   // chat id -> journal

  function start(chat, meta = {}) {
    const j = { chat: String(chat), run: meta.run || "", model: meta.model || "", pid: process.pid, started: Date.now(), at: Date.now(), ev: [], partial: "" };
    const sizes = []; let bytes = 0, timer = null, last = 0, writing = false, again = false, closed = false;
    const text = () => { j.at = Date.now(); try { j.work = meta.work ? meta.work() : ""; } catch {} return crypt.encrypt(j); };
    const save = () => {
      timer = null; if (closed) return;
      if (writing) { again = true; return; }
      writing = true; last = Date.now();
      const f = fileOf(chat), tmp = f + "." + process.pid + ".tmp";
      let body; try { body = text(); } catch { writing = false; return; }
      // off the main path: this server shares its thread with the app's window
      fs.mkdir(dir, { recursive: true }, () => fs.writeFile(tmp, body, err => {
        const end = () => { writing = false; if (closed) { if (open.get(j.chat) === api || !open.has(j.chat)) fs.unlink(f, () => {}); } else if (again) { again = false; later(); } };
        if (err || closed) return fs.unlink(tmp, end);
        fs.rename(tmp, f, end);
      }));
    };
    const later = () => { if (!timer && !closed) { timer = setTimeout(save, Math.max(250, every - (Date.now() - last))); if (timer.unref) timer.unref(); } };
    const api = {
      data: j,
      note(p) {
        if (closed || !p) return;
        if (p.ping) return later();   // a heartbeat: the file's time shows the run is alive
        if (p.reset_live) { j.partial = ""; return later(); }
        if (typeof p.delta === "string") { j.partial = (j.partial + p.delta).slice(-60000); return later(); }
        const e = slim(p); if (!e) return;
        if (e.say || e.tool) j.partial = "";
        const n = JSON.stringify(e).length; j.ev.push([Date.now() - j.started, e]); sizes.push(n); bytes += n;
        while (bytes > MAX_BYTES && j.ev.length > 1) { bytes -= sizes.shift(); j.ev.shift(); }
        later();
      },
      flush() { if (closed) return; if (timer) { clearTimeout(timer); timer = null; } try { fs.mkdirSync(dir, { recursive: true }); writeSafe(fileOf(chat), text()); } catch {} },
      close() { if (closed) return; closed = true; if (timer) clearTimeout(timer); if (open.get(j.chat) === api) open.delete(j.chat); if (!open.has(j.chat)) try { fs.unlinkSync(fileOf(chat)); } catch {} },
    };
    open.set(j.chat, api); later();
    return api;
  }

  // runs left behind by a Tutte that went away. `put(journal)` returns true once it is safely in its chat.
  function recover(put) {
    let names = []; try { names = fs.readdirSync(dir); } catch { return 0; }
    let n = 0;
    for (const name of names) {
      const f = path.join(dir, name);
      if (name.endsWith(".tmp")) { try { if (Date.now() - fs.statSync(f).mtimeMs > 60000) fs.unlinkSync(f); } catch {} continue; }
      if (!name.endsWith(".run")) continue;
      let j; try { j = crypt.decrypt(fs.readFileSync(f, "utf8")); } catch { continue; }
      if (!j || !j.chat) continue;
      // another Tutte is still running this one (it writes at least every ten seconds or so)
      if (j.pid !== process.pid && Date.now() - (j.at || 0) < 45000) { let alive = false; try { process.kill(j.pid, 0); alive = true; } catch (e) { alive = e && e.code === "EPERM"; } if (alive) continue; }
      if (open.has(j.chat)) continue;
      try { if (put(j)) { fs.unlinkSync(f); n++; } } catch (e) { console.error("couldn't restore a cut-off task:", e && e.message); }
    }
    return n;
  }

  return { start, recover, flushAll: () => { for (const a of open.values()) a.flush(); }, drop: id => { const a = open.get(String(id)); if (a) a.close(); else try { fs.unlinkSync(fileOf(id)); } catch {} }, runOf: id => { const a = open.get(String(id)); return a ? a.data.run : ""; } };
}

module.exports = { create, writeSafe, slim };
