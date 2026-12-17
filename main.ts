// Top-10 word frequency, adaptively: a flat typed-array trie counts
// short-word text (each distinct prefix is one node, a word's count sits
// on its terminal node, no per-word string is allocated and collisions
// are impossible because the path is the word), while long-word text —
// families sharing prefixes hundreds of letters long — goes to a native
// Map, whose C++ string hashing beats walking every byte in JavaScript.
// A sample of the first bytes picks the path by average word length.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

let buf: Buffer;
let outPath: string | null = null;
try {
  const names = readdirSync(inputDir).filter((name) => name.endsWith(".in"));
  if (names.length === 0) throw new Error("no input file");
  buf = readFileSync(join(inputDir, names[0]));
  outPath = join(outputDir, names[0].slice(0, -3) + ".out");
} catch {
  buf = readFileSync(0);
}
const n = buf.length;

// Sample: average word length over the first chunk of the input.
let sampleLetters = 0;
let sampleWords = 0;
let inWord = false;
const sampleEnd = Math.min(n, 65536);
for (let i = 0; i < sampleEnd; i++) {
  const b = buf[i];
  if (b >= 97 && b <= 122) {
    sampleLetters++;
    if (!inWord) {
      sampleWords++;
      inWord = true;
    }
  } else {
    inWord = false;
  }
}
const longWords = sampleWords > 0 && sampleLetters > sampleWords * 14;

let out = "";
if (longWords) {
  const counts = new Map<string, number>();
  const words = buf.toString("latin1").match(/[a-z]+/g);
  if (words !== null) {
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  }
  const bestWords: string[] = [];
  const bestCounts: number[] = [];
  for (const [word, count] of counts) {
    if (bestWords.length === 10) {
      if (count < bestCounts[9]) continue;
      if (count === bestCounts[9] && word > bestWords[9]) continue;
    }
    let pos = bestWords.length;
    while (pos > 0) {
      if (bestCounts[pos - 1] > count) break;
      if (bestCounts[pos - 1] === count && bestWords[pos - 1] < word) break;
      pos--;
    }
    bestWords.splice(pos, 0, word);
    bestCounts.splice(pos, 0, count);
    if (bestWords.length > 10) {
      bestWords.length = 10;
      bestCounts.length = 10;
    }
  }
  for (let i = 0; i < bestWords.length; i++) {
    out += bestWords[i] + " " + bestCounts[i] + "\n";
  }
} else {
  // Trie nodes in flat typed arrays, grown on demand. Node 0 is the root.
  let cap = Math.min(n + 1, 262144);
  let childHead = new Int32Array(cap).fill(-1);
  let nextSibling = new Int32Array(cap).fill(-1);
  let nodeByte = new Uint8Array(cap);
  let nodeCount = new Int32Array(cap);
  let nodeStart = new Int32Array(cap);
  let nodeLen = new Int32Array(cap);
  let nodeTotal = 1;
  const grow = () => {
    const next = Math.min(n + 1, cap * 2);
    const extend = (old: any, make: (size: number) => any) => {
      const fresh = make(next);
      fresh.set(old);
      return fresh;
    };
    childHead = extend(childHead, (s: number) => new Int32Array(s).fill(-1));
    nextSibling = extend(nextSibling, (s: number) => new Int32Array(s).fill(-1));
    nodeByte = extend(nodeByte, (s: number) => new Uint8Array(s));
    nodeCount = extend(nodeCount, (s: number) => new Int32Array(s));
    nodeStart = extend(nodeStart, (s: number) => new Int32Array(s));
    nodeLen = extend(nodeLen, (s: number) => new Int32Array(s));
    cap = next;
  };
  const newNode = (parent: number, b: number): number => {
    if (nodeTotal === cap) grow();
    const v = nodeTotal++;
    nodeByte[v] = b;
    nextSibling[v] = childHead[parent];
    childHead[parent] = v;
    return v;
  };
  // Direct tables keyed by the first one, two and three letters, where
  // the branching is widest; deeper levels scan a short sibling list.
  const direct = [
    new Int32Array(26).fill(-1),
    new Int32Array(676).fill(-1),
    new Int32Array(17576).fill(-1),
  ];
  let node = 0;
  let depth = 0;
  let wordStart = 0;
  let code = 0;
  for (let i = 0; i <= n; i++) {
    const b = i < n ? buf[i] : 32;
    if (b >= 97 && b <= 122) {
      if (depth === 0) wordStart = i;
      if (depth < 3) {
        code = depth === 0 ? b - 97 : code * 26 + (b - 97);
        const table = direct[depth];
        let next = table[code];
        if (next === -1) {
          next = newNode(node, b);
          table[code] = next;
        }
        node = next;
      } else {
        let child = childHead[node];
        while (child !== -1 && nodeByte[child] !== b) child = nextSibling[child];
        node = child === -1 ? newNode(node, b) : child;
      }
      depth++;
    } else if (depth > 0) {
      if (nodeCount[node] === 0) {
        nodeStart[node] = wordStart;
        nodeLen[node] = depth;
      }
      nodeCount[node]++;
      node = 0;
      depth = 0;
    }
  }
  // Best ten terminal nodes by count descending, then word ascending,
  // comparing tied words byte by byte in the input buffer.
  const wordLess = (a: number, bNode: number): boolean => {
    const aStart = nodeStart[a];
    const bStart = nodeStart[bNode];
    const shared = Math.min(nodeLen[a], nodeLen[bNode]);
    for (let k = 0; k < shared; k++) {
      const x = buf[aStart + k];
      const y = buf[bStart + k];
      if (x !== y) return x < y;
    }
    return nodeLen[a] < nodeLen[bNode];
  };
  const best: number[] = [];
  for (let v = 1; v < nodeTotal; v++) {
    const count = nodeCount[v];
    if (count === 0) continue;
    if (best.length === 10) {
      const worst = best[9];
      if (count < nodeCount[worst]) continue;
      if (count === nodeCount[worst] && !wordLess(v, worst)) continue;
    }
    let pos = best.length;
    while (pos > 0) {
      const prev = best[pos - 1];
      if (nodeCount[prev] > count) break;
      if (nodeCount[prev] === count && wordLess(prev, v)) break;
      pos--;
    }
    best.splice(pos, 0, v);
    if (best.length > 10) best.length = 10;
  }
  for (const v of best) {
    out += buf.toString("latin1", nodeStart[v], nodeStart[v] + nodeLen[v]) +
      " " + nodeCount[v] + "\n";
  }
}

if (outPath !== null) writeFileSync(outPath, out);
else process.stdout.write(out);
