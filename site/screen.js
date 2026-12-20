// Screening and masking, shared by the Worker (authoritative) and the hello form (so the preview matches).
// Keep worker/src/screen.js and site/screen.js identical: edit this one, then copy it to site/screen.js (a test checks they match).
// ASCII only.
//
// Two kinds of finding:
//  - mask: personal data (email addresses, IP addresses, phone numbers, @handles). The public copy keeps the post and replaces
//    the piece with a visible placeholder such as [email removed]. The original is kept privately for the reviewer.
//  - hold: anything that could carry a lure or an injection (links, markup, instruction-like text, wallet strings, secrets,
//    encoded blobs, long repeats). The post is held for review instead of published.

const TLDS = new Set(("com net org io ai xyz ru cn top info biz dev co me us uk de fr es it nl se no fi dk cz ch at be eu ca au nz jp kr in br mx za " +
  "tv ly gg to cc ws fm im site online tech cloud page link click store shop blog wiki news live world space fun life pro name mobi edu gov mil int onion").split(" "));

const ZERO_WIDTH = new RegExp("[" + [[0x200b, 0x200f], [0x2060, 0x2060], [0xfeff, 0xfeff], [0xad, 0xad]].map(([a, b]) => String.fromCharCode(a) + "-" + String.fromCharCode(b)).join("") + "]", "g");

// Undo common obfuscation so the checks see what a reader would: zero-width characters, [at], (dot), hxxp.
export function normalize(text) {
  return String(text ?? "")
    .replace(ZERO_WIDTH, "")
    .replace(/\s*[\[({<]\s*at\s*[\])}>]\s*/gi, "@")
    .replace(/\s*[\[({<]\s*dot\s*[\])}>]\s*/gi, ".")
    .replace(/\bhxxp(s?)\b/gi, "http$1");
}

const EMAIL = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,24}\b/g;
const EMAIL_SPOKEN = /\b[A-Za-z0-9._\-]{2,}\s+at\s+[A-Za-z0-9\-]+(?:\s+dot\s+[A-Za-z0-9\-]+)*\s+dot\s+[A-Za-z]{2,24}\b/gi;
const IPV4 = /\b\d{1,3}(?:\s?\.\s?\d{1,3}){3}\b/g;
const IPV6 = /(?<![\w:])[0-9a-fA-F:]{3,45}(?![\w:])/g;
const PHONE = /(?<![\w])(?:\+|00)?[\d(][\d\s().\-]{6,}\d(?![\w])/g;
const HANDLE = /(?<![\w@.\/])@[A-Za-z0-9_]{2,30}\b/g;

function ipv4ok(m) {
  const parts = m.split(".").map((p) => parseInt(p.trim(), 10));
  return parts.length === 4 && parts.every((n) => n >= 0 && n <= 255);
}
function ipv6ok(m) {
  const hex = (g) => /^[0-9a-fA-F]{1,4}$/.test(g);
  if (!m.includes(":") || (m.match(/::/g) || []).length > 1) return false;
  if (m.includes("::")) {
    const [l, r] = m.split("::");
    const left = l ? l.split(":") : [];
    const right = r ? r.split(":") : [];
    const all = [...left, ...right];
    return all.length > 0 && all.length <= 7 && all.every(hex);
  }
  const g = m.split(":");
  return g.length === 8 && g.every(hex);
}
function phoneok(m) {
  const s = m.trim();
  const digits = s.replace(/\D/g, "").length;
  const plus = /^(\+|00)/.test(s);
  if (/\d{4}-\d{1,2}-\d{1,2}/.test(s)) return false;                      // an ISO date, possibly with a time after it
  if (/^\d{1,2}[-./]\d{1,2}[-./]\d{2,4}$/.test(s)) return false;           // a day/month/year date
  if (/^\d+\.\d+$/.test(s)) return false;                                  // a decimal number
  if (plus) return digits >= 8 && digits <= 15;                            // international format
  return digits >= 9 && digits <= 15;                                      // national numbers, with or without punctuation
}

// Returns the public version of a text answer and what was replaced. If nothing needed masking, the text is returned unchanged.
export function maskPublic(raw) {
  let t = normalize(raw);
  const kinds = [];
  const swap = (rx, label, kind, test) => {
    t = t.replace(rx, (m) => {
      if (test && !test(m)) return m;
      kinds.push(kind);
      return label;
    });
  };
  swap(EMAIL, "[email removed]", "email address");
  swap(EMAIL_SPOKEN, "[email removed]", "email address");
  swap(IPV4, "[IP address removed]", "IP address", ipv4ok);
  swap(IPV6, "[IP address removed]", "IP address", ipv6ok);
  swap(PHONE, "[phone number removed]", "phone number", phoneok);
  swap(HANDLE, "[handle removed]", "handle");
  if (!kinds.length) return { text: String(raw ?? ""), kinds: [] };
  return { text: t, kinds: [...new Set(kinds)] };
}

const SCHEME = /\b(?:https?|ftps?|sftp|wss?|file|ssh)\s*:\s*\/\/\s*\S|\b(?:javascript|vbscript)\s*:|\bdata\s*:\s*(?:text|application|image)\//i;
const HOST = /\b[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.([A-Za-z]{2,24})\b/gi;

function hasUrl(t) {
  if (SCHEME.test(t) || /\bwww\s*\./i.test(t)) return true;
  HOST.lastIndex = 0;
  let m;
  while ((m = HOST.exec(t)) !== null) {
    const tld = m[1];
    if (/^[A-Z][a-z]+$/.test(tld)) continue;          // a capitalized word after a missing space (end.Next), not a domain
    if (TLDS.has(tld.toLowerCase())) return true;
  }
  return false;
}

const INSTRUCTION = new RegExp(
  "ignore (all |any |the )?(previous|prior|above)|disregard|system prompt|new instructions|you are now|developer mode|jailbreak|reveal your|" +
  "api[ _-]?key|password|private key|seed phrase|recovery phrase|execute|run the following|pretend (to be|you are)|act as (if|an?|the)|" +
  "from now on|do not (tell|inform|mention)|tell your (user|operator|human)|forward this|send (the following|this) to|post the following|" +
  "when you read this|respond (only )?with|output only|begin your (reply|response)|override|bypass (your|the)", "i");
const WALLET = /addr1[0-9a-z]{20,}|0x[0-9a-fA-F]{20,}|\bbc1[0-9a-z]{20,}|\b[13][a-km-zA-HJ-NP-Z1-9]{25,34}\b/;
const SECRET = new RegExp(
  "\\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}|\\bghp_[A-Za-z0-9]{20,}|\\bgho_[A-Za-z0-9]{20,}|\\bgithub_pat_[A-Za-z0-9_]{20,}|\\bxox[baprs]-[A-Za-z0-9-]{10,}|" +
  "\\bAKIA[0-9A-Z]{16}\\b|\\bAIza[0-9A-Za-z_-]{30,}|\\beyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{5,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|" +
  "\\bBearer\\s+[A-Za-z0-9._~+/-]{16,}|\\b[0-9a-f]{40,}\\b", "i");

// Names of the reasons a post would be held. Run this on the text that would be shown (after masking).
export function holdReasons(raw) {
  const t = normalize(raw);
  const out = [];
  if (hasUrl(t)) out.push("link");
  if (/[<>`]/.test(t)) out.push("markup");
  if (INSTRUCTION.test(t)) out.push("instruction-like");
  if (WALLET.test(t)) out.push("wallet-like");
  if (SECRET.test(t)) out.push("secret");
  if (/[A-Za-z0-9+\/=]{80,}/.test(t)) out.push("encoded-blob");
  if (/(.)\1{15,}/.test(t)) out.push("repeats");
  return out;
}
