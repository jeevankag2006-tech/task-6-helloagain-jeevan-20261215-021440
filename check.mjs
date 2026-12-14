// check.mjs: checks your app's code the way a reviewer would.
//
// Run it in your Expo project folder (the one with App.js and package.json):
//
//     node check.mjs
//
// Each line says PASS or FAIL, and a FAIL line says what came back instead. It reads your files fresh
// every time, so just run it again after a change. The checks call the functions in src/logic with values of
// their own, and read your screens as text, so they run without a phone. Trying the app on a phone is still
// your part: the test plan in the guide says what to try. You do not need to change this file.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { register } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inspect, isDeepStrictEqual } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const SECONDS = 5;                                // the most time one check may take
const HERE = path.dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------- what the checks use
const CHECKS = [];

function check(name, fn) {
  CHECKS.push({ name, fn });
}

class Failed extends Error {}

function fail(message) {
  throw new Failed(message);
}

function show(value) {
  const text = inspect(value, { depth: 5, breakLength: Infinity, maxArrayLength: 40, maxStringLength: 200 });
  return text.length > 400 ? `${text.slice(0, 400)} (and more)` : text;
}

// expect(actual, wanted): the same value, compared all the way down (arrays and objects too).
function expect(actual, wanted, what = '') {
  if (!isDeepStrictEqual(actual, wanted)) {
    fail(`${what ? `${what}: ` : ''}got ${show(actual)}, expected ${show(wanted)}`);
  }
}

// ok(test, message): fail with the message when the test is false.
function ok(test, message) {
  if (!test) fail(message);
}

// throws(fn, what): the call must throw an Error; gives back its message.
function throws(fn, what) {
  try {
    fn();
  } catch (err) {
    if (err instanceof Failed || isTodo(err)) throw err;
    return String(err && err.message);
  }
  return fail(`${what}: expected an error, but it gave an answer instead`);
}

// fakeAsyncStorage(): a stand-in for AsyncStorage. Like the real one, every call returns a Promise and every
// value is kept as text. storage.calls lists what your code asked it to do.
function fakeAsyncStorage(start = {}) {
  const data = new Map(Object.entries(start).map(([k, v]) => [k, String(v)]));
  const calls = [];
  const later = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 1));
  return {
    data,
    calls,
    getItem: (k) => { calls.push(['getItem', k]); return later(data.has(k) ? data.get(k) : null); },
    setItem: (k, v) => { calls.push(['setItem', k]); data.set(k, String(v)); return later(undefined); },
    removeItem: (k) => { calls.push(['removeItem', k]); data.delete(k); return later(undefined); },
    clear: () => { calls.push(['clear']); data.clear(); return later(undefined); },
    getAllKeys: () => { calls.push(['getAllKeys']); return later([...data.keys()]); },
    multiRemove: (keys) => { calls.push(['multiRemove', keys]); for (const k of keys) data.delete(k); return later(undefined); },
  };
}

// load('./src/logic/split.js'): your module, loaded fresh, or a message that says why it would not load.
async function load(file) {
  try {
    return await import(`${pathToFileURL(path.join(HERE, file)).href}?fresh=${Date.now()}`);
  } catch (err) {
    parentPort.postMessage({ type: 'fatal', text: `${file} could not be loaded, so no check ran.\n${describe(err)}` });
    setInterval(() => {}, 60000);              // wait here until the supervisor stops this thread
    return new Promise(() => {});
  }
}

function isTodo(err) {
  return err instanceof Error && /^TODO \d+/.test(err.message);
}

// Where an error happened in your files: "split.js line 42".
function whereIn(err) {
  for (const line of String(err && err.stack).split('\n')) {
    const m = line.match(/file:\/\/\/?(.+?):(\d+):\d+\)?$/);
    if (!m) continue;
    const name = path.basename(decodeURIComponent(m[1]).replace(/\?fresh=\d+$/, ''));
    if (name !== 'check.mjs') return `${name} line ${m[2]}`;
  }
  return '';
}

function describe(err) {
  if (err instanceof Failed) return err.message;
  if (isTodo(err)) return `not written yet: ${err.message}`;
  if (!(err instanceof Error)) return `your code threw ${show(err)}, not an Error`;
  const where = whereIn(err);
  let text = `${err.name}: ${err.message}${where ? ` (${where})` : ''}`;
  if (/react-native|expo|@react-navigation|async-storage/.test(err.message) || /react-native/.test(String(err.stack))) {
    text += '\nThe checks run without a phone, so the files in src/logic must not import react-native or an '
      + 'Expo package: keep those imports in the screens, and pass values to your functions instead';
  } else if (err.name === 'SyntaxError' && !where) {
    const at = String(err.stack).split('\n')[0];
    if (at.includes('file:')) text += `\nat ${at.replace(/^file:\/\/\/?/, '')}`;
  }
  return text;
}

// ---------------------------------------------------------------- reading your files as text
// The checks read your screens the way a reviewer reads the source: what each one draws and which props it
// passes. They never run the screens, so how the app looks and feels is for you to test on a phone.

// fileText('App.js'): the text of a file in this folder, or a FAIL that says it is missing.
function fileText(file) {
  const full = path.join(HERE, file);
  if (!existsSync(full)) fail(`${file} is missing: it should be in this folder, next to check.mjs`);
  return readFileSync(full, 'utf8');
}

function fileExists(file) {
  return existsSync(path.join(HERE, file));
}

function fileSize(file) {
  return statSync(path.join(HERE, file)).size;
}

// insideString(line, i): true when position i on this line is inside a string.
function insideString(line, i) {
  let open = null;
  for (let j = 0; j < i; j += 1) {
    const c = line[j];
    if (c === '\\') {
      j += 1;
    } else if (open) {
      if (c === open) open = null;
    } else if (c === '"' || c === "'" || c === '`') {
      if (line.indexOf(c, j + 1) !== -1) open = c;
    }
  }
  return open !== null;
}

// code('App.js'): the file's text with its comments blanked out (line numbers stay the same), so a comment
// that mentions a name does not count as using it.
function code(file) {
  const text = fileText(file).replace(/\r\n/g, '\n');
  const blanked = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  return blanked.split('\n').map((line) => {
    for (let i = line.indexOf('//'); i !== -1; i = line.indexOf('//', i + 2)) {
      const before = i === 0 ? ' ' : line[i - 1];
      if (/[\s;,{}()]/.test(before) && !insideString(line, i)) return line.slice(0, i);
    }
    return line;
  }).join('\n');
}

// The end of the {...} that starts at text[i]: strings are skipped, but only within one line, so an
// apostrophe in words on the screen does not throw the count off.
function braceEnd(text, i) {
  let depth = 0;
  for (let j = i; j < text.length; j += 1) {
    const c = text[j];
    if (c === '"' || c === "'" || c === '`') {
      const lineEnd = c === '`' ? text.length : (text.indexOf('\n', j) === -1 ? text.length : text.indexOf('\n', j));
      let k = j + 1;
      while (k < lineEnd && text[k] !== c) k += text[k] === '\\' ? 2 : 1;
      if (k < lineEnd) j = k;
    } else if (c === '{') {
      depth += 1;
    } else if (c === '}') {
      depth -= 1;
      if (depth === 0) return j;
    }
  }
  return text.length - 1;
}

function lineAt(text, index) {
  return text.slice(0, index).split('\n').length;
}

// tags(text, 'TextInput'): every <TextInput ...> in the text, as { name, props, line, body }. props maps each
// prop to its value as written: "decimal-pad" for keyboardType="decimal-pad" or keyboardType={'decimal-pad'},
// the code inside the braces for anything else, and 'true' for a prop with no value. body is what sits
// between <TextInput> and </TextInput> (empty for <TextInput />).
function tags(text, name) {
  const found = [];
  const re = new RegExp(`<${name.replace(/\./g, '\\.')}(?=[\\s/>])`, 'g');
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const props = {};
    let i = m.index + m[0].length;
    let closed = false;
    while (i < text.length) {
      while (/\s/.test(text[i])) i += 1;
      if (text[i] === '/' && text[i + 1] === '>') {
        closed = true;
        i += 2;
        break;
      }
      if (text[i] === '>') {
        i += 1;
        break;
      }
      if (text[i] === '{') {
        const end = braceEnd(text, i);
        props['...'] = text.slice(i + 1, end).trim();
        i = end + 1;
        continue;
      }
      const key = /^[A-Za-z_$][\w$.:-]*/.exec(text.slice(i, i + 80));
      if (!key) {
        i += 1;
        continue;
      }
      i += key[0].length;
      while (/\s/.test(text[i])) i += 1;
      if (text[i] !== '=') {
        props[key[0]] = 'true';
        continue;
      }
      i += 1;
      while (/\s/.test(text[i])) i += 1;
      if (text[i] === '"' || text[i] === "'") {
        const end = text.indexOf(text[i], i + 1);
        props[key[0]] = text.slice(i + 1, end);
        i = end + 1;
      } else if (text[i] === '{') {
        const end = braceEnd(text, i);
        const inner = text.slice(i + 1, end).trim();
        const lone = /^(['"])([^'"]*)\1$/.exec(inner);
        props[key[0]] = lone ? lone[2] : inner;
        i = end + 1;
      }
    }
    let body = '';
    if (!closed) {
      const open = new RegExp(`<${name.replace(/\./g, '\\.')}(?=[\\s>])`, 'g');
      const shut = new RegExp(`</${name.replace(/\./g, '\\.')}\\s*>`, 'g');
      let depth = 1;
      let at = i;
      for (;;) {
        open.lastIndex = at;
        shut.lastIndex = at;
        const o = open.exec(text);
        const s = shut.exec(text);
        if (!s) {
          at = text.length;
          break;
        }
        if (o && o.index < s.index) {
          const selfClose = text.slice(o.index, text.indexOf('>', o.index) + 1).endsWith('/>');
          if (!selfClose) depth += 1;
          at = o.index + 1;
        } else {
          depth -= 1;
          at = s.index;
          if (depth === 0) break;
          at = s.index + 1;
        }
      }
      body = text.slice(i, at);
    }
    found.push({ name, props, line: lineAt(text, m.index), body });
  }
  return found;
}

// uses(text, 'useState'): true when the name is called, as in
// useState( or useState<...>(.
function uses(text, name) {
  return new RegExp(`\\b${name.replace(/\./g, '\\.')}\\s*\\(`).test(text);
}

// importsFrom(text, 'react-native'): the names a file imports from a package, as a list.
function importsFrom(text, from) {
  const names = [];
  const re = new RegExp(`import\\s+((?:(?!\\bimport\\b)[\\s\\S])*?)\\s+from\\s+['"]${from.replace(/[/.]/g, '\\$&')}['"]`, 'g');
  for (const m of text.matchAll(re)) {
    const part = m[1];
    const braces = /\{([\s\S]*?)\}/.exec(part);
    if (braces) names.push(...braces[1].split(',').map((n) => n.trim().split(/\s+as\s+/)[0]).filter(Boolean));
    const lead = part.replace(/\{[\s\S]*?\}/, '').replace(/,/g, ' ').trim();
    if (lead) names.push(lead.replace(/^\*\s+as\s+/, ''));
  }
  return names;
}

// appConfig(): the "expo" part of app.json. packageJson(): package.json, read as JSON.
function readJson(file) {
  const text = fileText(file);
  try {
    return JSON.parse(text);
  } catch (err) {
    return fail(`${file} is not valid JSON: ${err.message}. Look for a missing comma or quote near there`);
  }
}

function appConfig() {
  const json = readJson('app.json');
  ok(json && typeof json.expo === 'object', 'app.json has no "expo": { ... } part');
  return json.expo;
}

function packageJson() {
  return readJson('package.json');
}

// pngSize('assets/icon.png'): { width, height } from the picture's header, or a FAIL if it is not a PNG.
function pngSize(file) {
  const full = path.join(HERE, file);
  if (!existsSync(full)) fail(`${file} is missing`);
  const head = readFileSync(full).subarray(0, 24);
  ok(head.length === 24 && head.readUInt32BE(0) === 0x89504e47 && head.toString('latin1', 12, 16) === 'IHDR',
    `${file} is not a PNG picture (an app icon must be a .png file)`);
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

// ---------------------------------------------------------------- the supervisor (the first thread)
// The checks run in a second thread, so a loop that never ends can be stopped after SECONDS and the
// checks after it still run.
function runFrom(from) {
  return new Promise((resolve) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { from }, stdout: true, stderr: true });
    let total = 0;
    let passed = 0;
    let current = null;
    let logs = [];
    let timer = null;
    let settled = false;
    const finish = (stoppedAt) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve({ total, passed, stoppedAt });
    };
    const report = (good, name, detail) => {
      console.log(`  ${good ? 'PASS' : 'FAIL'}  ${name}`);
      if (detail) for (const line of detail.split('\n')) console.log(`        ${line}`);
      for (const line of logs.slice(0, 5)) console.log(`        console.log in your code: ${line}`);
      if (logs.length > 5) console.log(`        (and ${logs.length - 5} more console.log lines)`);
      logs = [];
    };
    worker.stdout.on('data', (d) => process.stdout.write(d));
    worker.stderr.on('data', (d) => process.stdout.write(d));
    worker.on('message', (m) => {
      if (m.type === 'total') total = m.n;
      if (m.type === 'log') logs.push(m.text);
      if (m.type === 'done') finish(null);
      if (m.type === 'fatal') {
        console.log(m.text);
        finish(null);
      }
      if (m.type === 'start') {
        current = m;
        clearTimeout(timer);
        timer = setTimeout(() => {
          report(false, m.name, `still running after ${SECONDS} seconds: look for a loop that never ends`);
          finish(m.i);
        }, SECONDS * 1000);
      }
      if (m.type === 'result') {
        clearTimeout(timer);
        current = null;
        if (m.ok) passed += 1;
        report(m.ok, m.name, m.detail);
      }
    });
    worker.on('error', (err) => {
      if (settled) return;
      if (current) {
        report(false, current.name, describe(err));
        finish(current.i);
      } else {
        console.log(describe(err));
        finish(null);
      }
    });
    worker.on('exit', () => {
      if (current && !settled) {
        report(false, current.name, 'it waited for something that never happened (a Promise that never settles?)');
        finish(current.i);
      } else {
        finish(null);
      }
    });
  });
}

if (isMainThread) {
  console.log('Checking your app\n');
  let from = 0;
  let total = 0;
  let passed = 0;
  for (;;) {
    const r = await runFrom(from);
    total = Math.max(total, r.total);
    passed += r.passed;
    if (r.stoppedAt === null) break;
    from = r.stoppedAt + 1;
  }
  if (total > 0) console.log(`\n${passed} of ${total} checks passed.`);
  process.exit(total > 0 && passed === total ? 0 : 1);
}

// ---------------------------------------------------------------- the checks (the second thread)
// Your app's .js files use import and export, as Expo reads them, and leave out ".js" in their imports:
// these two small rules let Node.js load them the same way.
const HOOKS = `
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (err) {
    if (!/^[.][.]?[/]/.test(specifier)) throw err;
    const [bare, query] = specifier.split('?');
    for (const ending of ['.js', '/index.js']) {
      try {
        return await nextResolve(bare + ending + (query ? '?' + query : ''), context);
      } catch {}
    }
    throw err;
  }
}
export async function load(url, context, nextLoad) {
  if (url.startsWith('file:') && /[.]js([?]|$)/.test(url) && !url.includes('/node_modules/')) {
    return nextLoad(url, { ...context, format: 'module' });
  }
  return nextLoad(url, context);
}`;
register(`data:text/javascript,${encodeURIComponent(HOOKS)}`);

for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
  console[level] = (...args) => parentPort.postMessage({
    type: 'log', text: args.map((a) => (typeof a === 'string' ? a : show(a))).join(' ').slice(0, 300),
  });
}

import { createHash } from 'node:crypto';

const PACKAGES = ['expo-crypto', 'expo-secure-store', '@react-navigation/native', '@react-navigation/native-stack',
  'react-native-screens', 'react-native-safe-area-context'];
const EMAIL = 'meera@example.com';
const PASSWORD = 'mangoes in june';
const NOW = new Date('2026-12-08T04:30:00.000Z');
const EMAIL_MSG = 'Enter an email address like name@example.com.';
const COMMON_MSG = 'This password is too common. Choose one that is harder to guess.';
const NAME_MSG = 'Do not put your email name in your password.';

// SHA-256 as hex, as expo-crypto's digestStringAsync gives it. sha256 gives back a Promise, as the phone's
// does, so code that forgets await gets a Promise instead of the hash. shaNow is for the checks' own use.
const shaNow = (text) => createHash('sha256').update(text).digest('hex');
const sha256 = async (text) => shaNow(text);
const hexOf = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

// randomBytes(n) that is not random at all, so the checks know which salt to expect. calls lists each n.
function fakeRandom(start = 1) {
  const calls = [];
  const fn = (n) => {
    calls.push(n);
    return Uint8Array.from({ length: n }, (_, i) => (start + i * 37) % 256);
  };
  fn.calls = calls;
  return fn;
}

// A stand-in for expo-secure-store: every call gives back a Promise, and values are kept as text.
function fakeSecureStore(start = {}) {
  const data = new Map(Object.entries(start));
  const later = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 1));
  return {
    data,
    getItemAsync: (k) => later(data.has(k) ? data.get(k) : null),
    setItemAsync: (k, v) => { data.set(k, String(v)); return later(undefined); },
    deleteItemAsync: (k) => { data.delete(k); return later(undefined); },
  };
}

// An account made by the checks themselves, so that TODO 4 can be checked before TODO 3 is right.
function handMade() {
  const salt = 'a1b2c3d4'.repeat(4);
  return { email: EMAIL, salt, hash: shaNow(`${salt}:${PASSWORD}`), createdAt: NOW.toISOString() };
}

async function newAccount(start = 1, email = EMAIL, password = PASSWORD) {
  const { makeAccount } = await load('./src/logic/accounts.js');
  const randomBytes = fakeRandom(start);
  const account = await makeAccount(email, password, { randomBytes, hashFn: sha256, now: NOW });
  ok(account && typeof account === 'object', `makeAccount should give back an object, not ${show(account)}`);
  return { account, randomBytes };
}

// The body of function name() { ... } in a file, as text.
function functionBody(text, name, file) {
  const at = text.search(new RegExp(`function\\s+${name}\\s*\\(`));
  ok(at !== -1, `${file}: keep the function ${name}()`);
  const open = text.indexOf('{', text.indexOf(')', at));
  return text.slice(open, braceEnd(text, open) + 1);
}

// ---------------------------------------------------------------- your project
check('This is an Expo project, with expo-crypto, expo-secure-store and navigation installed', () => {
  const deps = { ...packageJson().dependencies };
  for (const name of ['expo', 'react', 'react-native']) {
    ok(deps[name], `package.json does not list ${name}: run node check.mjs in the folder that `
      + 'create-expo-app made, after copying the kit into it');
  }
  const missing = PACKAGES.filter((name) => !deps[name]);
  ok(!missing.length, `not installed yet: ${missing.join(', ')}. Run: npx expo install ${PACKAGES.join(' ')}`);
});

check('The app\'s files are the kit\'s: the three screens, AuthContext and the logic', () => {
  ok(/from\s+['"]\.\/src\/AuthContext['"]/.test(code('App.js')),
    'App.js does not import ./src/AuthContext: copy App.js from the kit over the one create-expo-app made');
  for (const file of ['src/AuthContext.js', 'src/problem.js', 'src/logic/rules.js', 'src/logic/accounts.js',
    'src/logic/store.js', 'src/components/TextField.js', 'src/components/PasswordField.js',
    'src/screens/LoginScreen.js', 'src/screens/SignUpScreen.js', 'src/screens/WelcomeScreen.js',
    'src/screens/formStyles.js']) {
    ok(fileExists(file), `${file} is missing: copy the src folder from the kit`);
  }
});

check('The account is kept in secure storage under one key, and read back (done for you)', async () => {
  const { KEY, saveAccount, readAccount, deleteAccount } = await load('./src/logic/store.js');
  ok(/^[A-Za-z0-9._-]+$/.test(KEY), `${show(KEY)}: expo-secure-store keys may use only letters, digits, . - and _`);
  const store = fakeSecureStore();
  await saveAccount(store, handMade());
  expect(await readAccount(store), handMade(), 'readAccount after saveAccount');
  expect(await readAccount(fakeSecureStore({ [KEY]: '{"email": "meera@' })), null, 'readAccount for broken text');
  await deleteAccount(store);
  expect(await readAccount(store), null, 'readAccount after deleteAccount');
});

// ---------------------------------------------------------------- src/logic/rules.js
check('checkEmail: an empty box asks for the email address (TODO 1)', async () => {
  const { checkEmail } = await load('./src/logic/rules.js');
  expect(checkEmail(''), 'Enter your email address.', "checkEmail('')");
  expect(checkEmail('   '), 'Enter your email address.', "checkEmail('   '), only spaces");
});

check('checkEmail accepts an address that looks right, with spaces or capitals around it (TODO 1)', async () => {
  const { checkEmail } = await load('./src/logic/rules.js');
  for (const text of [EMAIL, ' Meera@Example.COM ', 'r.k.sharma@mail.example.co.in', 'asha+notes@example.org']) {
    expect(checkEmail(text), '', `checkEmail(${show(text)})`);
  }
});

check('checkEmail turns down text that is not an email address (TODO 1)', async () => {
  const { checkEmail } = await load('./src/logic/rules.js');
  for (const text of ['meera', 'meera@', '@example.com', 'meera@example', 'meera@example.', 'meera @example.com',
    'meera@exam ple.com', 'meera@@example.com']) {
    expect(checkEmail(text), EMAIL_MSG, `checkEmail(${show(text)})`);
  }
});

check('checkPassword: at least 8 characters, and spaces count (TODO 2)', async () => {
  const { checkPassword } = await load('./src/logic/rules.js');
  for (const text of ['', 'kite7', 'kite7!x']) {
    expect(checkPassword(text, EMAIL), 'Use at least 8 characters.', `checkPassword(${show(text)})`);
  }
  expect(checkPassword('kite7!xy', EMAIL), '', "checkPassword('kite7!xy'), 8 characters");
  expect(checkPassword('  cat 9 ', EMAIL), '',
    "checkPassword('  cat 9 '), 8 characters with spaces: do not trim the password, spaces are part of it");
});

check('checkPassword: at most 64 characters (TODO 2)', async () => {
  const { checkPassword } = await load('./src/logic/rules.js');
  const long = 'tea-'.repeat(16);
  expect(checkPassword(long, EMAIL), '', 'a password of 64 characters');
  expect(checkPassword(`${long}x`, EMAIL), 'Use 64 characters or fewer.', 'a password of 65 characters');
});

check('checkPassword turns down the most common passwords, in any capitals (TODO 2)', async () => {
  const { checkPassword } = await load('./src/logic/rules.js');
  for (const text of ['password', 'PassWord123', 'iloveyou', 'India@123']) {
    expect(checkPassword(text, EMAIL), COMMON_MSG, `checkPassword(${show(text)})`);
  }
  expect(checkPassword('password-and-more', EMAIL), '', "checkPassword('password-and-more'), not on the list");
});

check('checkPassword turns down a password with the email name in it (TODO 2)', async () => {
  const { checkPassword } = await load('./src/logic/rules.js');
  expect(checkPassword('meera2026!', EMAIL), NAME_MSG, `checkPassword('meera2026!', '${EMAIL}')`);
  expect(checkPassword('xx-MEERA-xx', ' Meera@Example.com'), NAME_MSG, 'the name in other capitals');
  expect(checkPassword('jo-jo-jo-jo', 'jo@example.com'), '', 'a name of 2 letters, which is not checked');
  expect(checkPassword('meera2026!'), '', 'no email given');
});

check('checkPassword gives one message, in order: length, then common, then the name (TODO 2)', async () => {
  const { checkPassword } = await load('./src/logic/rules.js');
  expect(checkPassword('pass', 'pass@example.com'), 'Use at least 8 characters.', 'short, and the name too');
  expect(checkPassword('password1', 'password@example.com'), COMMON_MSG, 'common, and the name too');
});

// ---------------------------------------------------------------- src/logic/accounts.js
check('makeAccount keeps the email, a salt, the hash and the time, and nothing else (TODO 3)', async () => {
  const { account } = await newAccount(1, ' Meera@Example.COM ');
  expect(Object.keys(account).sort(), ['createdAt', 'email', 'hash', 'salt'], 'the account\'s keys');
  expect(account.email, EMAIL, 'email, cleaned with cleanEmail');
  expect(account.createdAt, NOW.toISOString(), 'createdAt, from now.toISOString()');
});

check('The salt is 16 random bytes, written as 32 hex characters (TODO 3)', async () => {
  const { account, randomBytes } = await newAccount(1);
  expect(randomBytes.calls, [16], 'the calls to randomBytes');
  expect(account.salt, hexOf(fakeRandom(1)(16)), 'salt, from toHex(randomBytes(16))');
});

check('The hash is SHA-256 of the salt, a colon and the password (TODO 3)', async () => {
  const { account } = await newAccount(1);
  ok(!(account.hash instanceof Promise), 'hash is a Promise: hashing takes time, so await hashPassword(...)');
  expect(account.hash, shaNow(`${account.salt}:${PASSWORD}`), 'hash, from hashPassword(password, salt, hashFn)');
});

check('The password itself is kept nowhere, and never written to the log (TODO 3)', async () => {
  const { account } = await newAccount(1);
  ok(!JSON.stringify(account).includes(PASSWORD), 'the password is in the account: keep only its hash');
  for (const file of ['src/logic/accounts.js', 'src/AuthContext.js', 'src/screens/SignUpScreen.js',
    'src/screens/LoginScreen.js']) {
    ok(!/console\.\w+\([^)]*password/i.test(code(file)), `${file} logs a password: remove that console line`);
  }
});

check('The same password gives a different salt and hash on each account (TODO 3)', async () => {
  const one = (await newAccount(1)).account;
  const two = (await newAccount(2)).account;
  ok(one.salt !== two.salt, 'two accounts got the same salt: make it from randomBytes(16) each time');
  ok(one.hash !== two.hash, 'two accounts with the same password got the same hash: hash the salt with it');
});

check('checkLogin with no account on the phone says to sign up first (TODO 4)', async () => {
  const { checkLogin, NO_ACCOUNT } = await load('./src/logic/accounts.js');
  expect(await checkLogin(null, EMAIL, PASSWORD, sha256), { ok: false, error: NO_ACCOUNT }, 'no account');
});

check('checkLogin lets in the right email and password, in any capitals and spaces (TODO 4)', async () => {
  const { checkLogin } = await load('./src/logic/accounts.js');
  expect(await checkLogin(handMade(), EMAIL, PASSWORD, sha256), { ok: true }, 'the right email and password');
  expect(await checkLogin(handMade(), ' MEERA@example.com ', PASSWORD, sha256), { ok: true },
    'the email in other capitals, with spaces: clean it with cleanEmail first');
});

check('checkLogin turns down a wrong password, and never cleans the password (TODO 4)', async () => {
  const { checkLogin, WRONG } = await load('./src/logic/accounts.js');
  const no = { ok: false, error: WRONG };
  expect(await checkLogin(handMade(), EMAIL, 'mangoes in july', sha256), no, 'a wrong password');
  expect(await checkLogin(handMade(), EMAIL, PASSWORD.toUpperCase(), sha256), no, 'the password in capitals');
  expect(await checkLogin(handMade(), EMAIL, ` ${PASSWORD}`, sha256), no, 'the password with a space in front');
});

check('checkLogin says the same for a wrong email as for a wrong password (TODO 4)', async () => {
  const { checkLogin, WRONG } = await load('./src/logic/accounts.js');
  expect(await checkLogin(handMade(), 'ravi@example.com', PASSWORD, sha256), { ok: false, error: WRONG },
    'an email with no account');
});

// ---------------------------------------------------------------- src/components/PasswordField.js
check('The password box hides what is typed until Show is pressed (TODO 5)', () => {
  const field = code('src/components/PasswordField.js');
  ok(/\[\s*visible\s*,\s*setVisible\s*\]\s*=\s*useState\(\s*false\s*\)/.test(field),
    'expected const [visible, setVisible] = useState(false);');
  const input = tags(field, 'TextInput')[0];
  ok(input, 'keep the <TextInput ... /> in PasswordField');
  expect(input.props.secureTextEntry, '!visible', 'the TextInput\'s secureTextEntry');
  expect(input.props.autoCapitalize, 'none', 'the TextInput\'s autoCapitalize');
  expect(input.props.autoCorrect, 'false', 'the TextInput\'s autoCorrect');
});

check('The Show button turns it over, and tells screen readers what it does (TODO 5)', () => {
  const field = code('src/components/PasswordField.js');
  const button = tags(field, 'Pressable').find((p) => /setVisible/.test(p.props.onPress || ''));
  ok(button, 'give the Pressable onPress={() => setVisible((v) => !v)}');
  expect(button.props.accessibilityRole, 'button', 'the button\'s accessibilityRole');
  const label = button.props.accessibilityLabel || '';
  ok(/visible/.test(label) && /Hide password/.test(label) && /Show password/.test(label),
    "accessibilityLabel={visible ? 'Hide password' : 'Show password'}");
});

// ---------------------------------------------------------------- App.js
check('While the app reads the phone\'s storage, it shows a spinner (TODO 6)', () => {
  const app = code('App.js');
  const at = app.search(/if\s*\(\s*!\s*ready\s*\)/);
  ok(at !== -1, 'in Screens, add if (!ready) { return ( ... ); } before the stack');
  const block = app.slice(at, braceEnd(app, app.indexOf('{', at)));
  ok(tags(block, 'ActivityIndicator').length, 'show an <ActivityIndicator /> while ready is false');
});

check('Who is logged in decides which screens exist (TODO 6)', () => {
  const app = code('App.js');
  const navs = tags(app, 'Stack.Navigator');
  const nav = navs.find((n) => /Welcome/.test(n.body)) || navs[navs.length - 1];
  ok(nav, 'keep the <Stack.Navigator> in Screens');
  const body = nav.body;
  const at = (name) => body.search(new RegExp(`<Stack\\.Screen[^>]*name=["']${name}["']`));
  const [w, l, s] = [at('Welcome'), at('LogIn'), at('SignUp')];
  ok(w !== -1, 'add <Stack.Screen name="Welcome" component={WelcomeScreen} ... />');
  ok(l !== -1 && s !== -1, 'keep the LogIn and SignUp screens');
  const welcome = tags(body, 'Stack.Screen').find((t) => t.props.name === 'Welcome');
  expect(welcome.props.component, 'WelcomeScreen', 'the Welcome screen\'s component');
  const cond = /\{\s*(!\s*)?user\s*\?/.exec(body);
  ok(cond, 'choose the screens with user: {user ? (the Welcome screen) : (<>the LogIn and SignUp screens</>)}');
  const end = (i) => body.indexOf('/>', i) + 2;
  const [a, b] = cond[1] ? [[l, s], [w]] : [[w], [l, s]];
  ok(Math.min(...a) > cond.index && Math.max(...a) < Math.min(...b)
    && /:/.test(body.slice(end(Math.max(...a)), Math.min(...b))),
  'Welcome must be on one side of the ? and :, and LogIn and SignUp on the other');
});

check('No screen goes to Welcome by hand: React Navigation does it when user changes (TODO 6)', () => {
  for (const file of ['src/screens/LoginScreen.js', 'src/screens/SignUpScreen.js']) {
    ok(!/navigat\w*\(\s*['"]Welcome['"]/.test(code(file)),
      `${file} navigates to Welcome: remove that line, App.js shows Welcome as soon as user is set`);
  }
});

// ---------------------------------------------------------------- the screens
check('Sign up checks both boxes, and makes the account only when both are right (TODO 7)', () => {
  const screen = code('src/screens/SignUpScreen.js');
  const body = functionBody(screen, 'submit', 'SignUpScreen.js');
  const sign = body.search(/await\s+signUp\(\s*email\s*,\s*password\s*\)/);
  ok(sign !== -1, 'in submit, await signUp(email, password) when both boxes are right');
  const before = body.slice(0, sign);
  ok(/checkEmail\(\s*email\s*\)/.test(before), 'check the email with checkEmail(email) before signUp');
  ok(/checkPassword\(\s*password\s*,\s*email\s*\)/.test(before),
    'check the password with checkPassword(password, email) before signUp');
  ok(/setErrors\(/.test(before), 'show the messages under the boxes with setErrors(...)');
  ok(/return\b/.test(before), 'stop with return when either message is not empty');
  ok(/catch\s*\(\s*\w+\s*\)\s*\{[\s\S]*?problemText\(/.test(body), 'in catch, setProblem(problemText(err))');
  ok(/finally\s*\{[\s\S]*?setBusy\(\s*false\s*\)/.test(body), 'in finally, setBusy(false)');
});

check('The Sign up boxes ask for the right keyboard and the phone\'s password help (TODO 7)', () => {
  const screen = code('src/screens/SignUpScreen.js');
  const email = tags(screen, 'TextField')[0];
  ok(email, 'keep the email <TextField ... />');
  expect(email.props.keyboardType, 'email-address', 'the email box\'s keyboardType');
  expect(email.props.autoCapitalize, 'none', 'the email box\'s autoCapitalize');
  expect(email.props.autoComplete, 'email', 'the email box\'s autoComplete');
  const password = tags(screen, 'PasswordField')[0];
  ok(password, 'keep the <PasswordField ... />');
  expect(password.props.autoComplete, 'new-password', 'the password box\'s autoComplete on Sign up');
});

check('Log in asks logIn, and shows its message when the answer is no (TODO 8)', () => {
  const screen = code('src/screens/LoginScreen.js');
  const body = functionBody(screen, 'submit', 'LoginScreen.js');
  ok(/Enter your email address and your password\./.test(body),
    "when a box is empty, show 'Enter your email address and your password.'");
  const call = /(\w+)\s*=\s*await\s+logIn\(\s*email\s*,\s*password\s*\)/.exec(body);
  ok(call, 'const message = await logIn(email, password);');
  ok(new RegExp(`setProblem\\(\\s*${call[1]}\\s*\\)`).test(body), `show the answer: setProblem(${call[1]})`);
  ok(/catch\s*\(\s*\w+\s*\)\s*\{[\s\S]*?problemText\(/.test(body), 'in catch, setProblem(problemText(err))');
  ok(/finally\s*\{[\s\S]*?setBusy\(\s*false\s*\)/.test(body), 'in finally, setBusy(false)');
});

parentPort.postMessage({ type: 'total', n: CHECKS.length });
for (let i = workerData.from; i < CHECKS.length; i += 1) {
  const { name, fn } = CHECKS[i];
  parentPort.postMessage({ type: 'start', i, name });
  let detail = null;
  try {
    await fn();
  } catch (err) {
    detail = describe(err);
  }
  parentPort.postMessage({ type: 'result', i, name, ok: detail === null, detail });
}
parentPort.postMessage({ type: 'done' });
