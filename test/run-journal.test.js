// Checks run-journal.js: a task in progress is saved encrypted as it goes, and a cut-off one is handed back.
// node test/run-journal.test.js  (Node 20+; on Windows the key is wrapped with DPAPI, as in the app)
const fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert");
const home = fs.mkdtempSync(path.join(os.tmpdir(), "tutte-journal-"));
process.env.LOCALAPPDATA = home;                       // a throwaway key, never your real one
const crypt = require("../chat-crypto.js");
const journal = require("../run-journal.js");
const dir = path.join(home, "running");

(async () => {
  const J = journal.create({ dir, crypt, every: 50 });
  const run = J.start("chat1", { run: "r1", work: () => "Wrote parser.py" });
  run.note({ say: "Reading the save file header." });
  run.note({ tool: { name: "write_file", args: { path: "parser.py" } } });
  run.note({ delta: "The header is 16 bytes " });
  run.flush();

  // on disk it is ciphertext: none of what was said or done can be read from the file
  const file = path.join(dir, "chat1.run"), raw = fs.readFileSync(file, "utf8");
  assert.ok(crypt.isEncrypted(raw));
  for (const plain of ["Reading the save file", "parser.py", "16 bytes", "Wrote"]) assert.ok(!raw.includes(plain), plain + " is readable on disk");
  console.log("ok  a running task is saved encrypted");

  // the key opens it again, with everything needed to show the task
  const back = crypt.decrypt(raw);
  assert.equal(back.chat, "chat1");
  assert.equal(back.partial, "The header is 16 bytes ");
  assert.equal(back.work, "Wrote parser.py");
  assert.equal(back.ev.length, 2);
  console.log("ok  it decrypts to the steps, the words so far and the work log");

  // a run whose process has gone away is recovered once, then its file is removed
  fs.writeFileSync(file, crypt.encrypt(Object.assign(back, { pid: 999999, at: Date.now() - 60000 })));
  const fresh = journal.create({ dir, crypt });
  const got = [];
  assert.equal(fresh.recover(j => { got.push(j); return true; }), 1);
  assert.equal(got[0].chat, "chat1");
  assert.ok(!fs.existsSync(file));
  console.log("ok  a cut-off task is handed back once, then its file is deleted");

  // a finished run leaves nothing behind
  const r2 = J.start("chat2", {}); r2.note({ say: "hi" }); r2.flush(); r2.close();
  assert.ok(!fs.existsSync(path.join(dir, "chat2.run")));
  console.log("ok  a finished task leaves no file");
  fs.rmSync(home, { recursive: true, force: true });
})().catch(e => { console.error(e); process.exit(1); });
