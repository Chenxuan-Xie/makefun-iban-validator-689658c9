const fs = require('fs');

function processBuffer(buf) {
  const out = [];
  let start = 0;
  const n = buf.length;
  // iterate lines; a trailing LF does not create an extra line,
  // but interior empty lines are real lines.
  while (start < n) {
    let end = buf.indexOf(10, start); // \n
    if (end === -1) end = n;
    out.push(validateLine(buf, start, end));
    start = end + 1;
  }
  // Empty input: no lines, no output.
  return out.length ? out.join('\n') + '\n' : '';
}

const scratch = new Uint8Array(64);
function validateLine(buf, s, e) {
  // Single scan: remove spaces, uppercase, into a reused scratch buffer.
  // Only the first 34 cleaned chars matter; count the rest for length.
  let len = 0;
  for (let i = s; i < e; i++) {
    let c = buf[i];
    if (c === 32 || c === 13) continue; // space, CR
    if (c >= 97 && c <= 122) c -= 32; // to upper
    if (len < 34) scratch[len] = c;
    len++;
  }
  const codes = scratch;
  if (len < 2 || codes[0] < 65 || codes[0] > 90 || codes[1] < 65 || codes[1] > 90) {
    return 'XX INVALID';
  }
  const cc = String.fromCharCode(codes[0], codes[1]);
  if (len < 15 || len > 34) return cc + ' INVALID';
  // pattern: [A-Z]{2}[0-9]{2}[A-Z0-9]+
  if (codes[2] < 48 || codes[2] > 57 || codes[3] < 48 || codes[3] > 57) return cc + ' INVALID';
  for (let i = 4; i < len; i++) {
    const c = codes[i];
    if (!((c >= 48 && c <= 57) || (c >= 65 && c <= 90))) return cc + ' INVALID';
  }
  // mod97 of rearranged: codes[4..] + codes[0..4]
  let rem = 0;
  for (let k = 0; k < len; k++) {
    const c = codes[(k + 4) % len];
    if (c >= 48 && c <= 57) {
      rem = (rem * 10 + (c - 48)) % 97;
    } else {
      rem = (rem * 100 + (c - 55)) % 97; // A=10 .. Z=35, two digits at once
    }
  }
  return cc + (rem === 1 ? ' VALID' : ' INVALID');
}

function main() {
  let inp = null, outp = null;
  if (process.argv.length > 2) {
    inp = process.argv[2];
    if (process.argv.length > 3) outp = process.argv[3];
  } else if (fs.existsSync('/input')) {
    const names = fs.readdirSync('/input');
    if (names.length) {
      const name = names[0];
      inp = '/input/' + name;
      fs.mkdirSync('/output', { recursive: true });
      const base = name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : name;
      outp = '/output/' + base + '.out';
    }
  }
  const data = inp ? fs.readFileSync(inp) : fs.readFileSync(0);
  const result = processBuffer(data);
  if (outp) {
    fs.writeFileSync(outp, result);
    try { fs.chmodSync(outp, 0o644); } catch (e) {}
  } else {
    process.stdout.write(result);
  }
}

main();
