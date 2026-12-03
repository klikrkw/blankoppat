const ANGKA = [
  "",
  "satu",
  "dua",
  "tiga",
  "empat",
  "lima",
  "enam",
  "tujuh",
  "delapan",
  "sembilan",
  "sepuluh",
  "sebelas",
];
const GROUP = ["", "ribu", "juta", "milyar", "triliun"];
export const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
export const HARI_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

function terbilangSatuan(n: number): string {
  if (n < 12) return ANGKA[n];
  if (n < 20) return `${ANGKA[n - 10]} belas`;
  const puluh = Math.floor(n / 10);
  const sisa = n % 10;
  return `${ANGKA[puluh]} puluh${sisa ? ` ${ANGKA[sisa]}` : ""}`;
}

function terbilangRatusan(n: number): string {
  const ratus = Math.floor(n / 100);
  const sisa = n % 100;
  let hasil = "";
  if (ratus === 1) hasil = "seratus";
  else if (ratus > 1) hasil = `${ANGKA[ratus]} ratus`;
  if (sisa) hasil += (hasil ? " " : "") + terbilangSatuan(sisa);
  return hasil;
}

export function terbilang(value: number | string, satuan?: string): string {
  const num = typeof value === "string" ? parseFloat(value.replace(/[.,\s]/g, "").replace(",", ".")) : value;
  if (num === null || num === undefined || Number.isNaN(num)) return "-";
  const negatif = num < 0;
  const abs = Math.abs(num);
  const bulat = Math.floor(abs);
  const desimal = abs - bulat;

  let hasil = "";
  if (bulat === 0) {
    hasil = "nol";
  } else {
    const parts: string[] = [];
    let rest = bulat;
    let i = 0;
    while (rest > 0) {
      const chunk = rest % 1000;
      if (chunk > 0) {
        let kata = terbilangRatusan(chunk);
        if (i === 1 && chunk === 1) kata = "seribu";
        else if (GROUP[i]) kata += ` ${GROUP[i]}`;
        parts.unshift(kata);
      }
      rest = Math.floor(rest / 1000);
      i++;
    }
    hasil = parts.join(" ");
  }

  if (desimal > 0.000001) {
    const d = Math.round(desimal * 100);
    hasil += ` koma ${terbilangRatusan(d)}`;
  }

  let out = hasil.charAt(0).toUpperCase() + hasil.slice(1);
  if (negatif) out = `Minus ${out.toLowerCase()}`;
  if (satuan) out += ` ${satuan}`;
  return out;
}

export function terbilangPihak(value: unknown): string {
  let num: number;
  if (typeof value === "number") {
    num = value;
  } else if (typeof value === "string") {
    const text = value.trim();
    if (!text) return "-";
    num = Number(text.replace(/\./g, "").replace(",", "."));
  } else {
    return "-";
  }
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) return "-";
  if (num === 1) return "Pertama";

  let words = terbilang(num).toLowerCase();
  // "satu juta" -> "sejuta" agar menjadi "Kesejuta".
  if (words.startsWith("satu ")) words = `se${words.slice("satu ".length)}`;
  const hasil = `ke${words}`;
  return hasil.charAt(0).toUpperCase() + hasil.slice(1);
}

function parseDate(value: string | Date): Date | null {
  if (value instanceof Date) return value;
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(
  value: string | Date,
  fmt = "DD MMMM YYYY"
): string {
  const d = parseDate(value);
  if (!d) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return fmt
    .replace(/dddd/g, HARI_ID[d.getDay()])
    .replace(/MMMM/g, BULAN_ID[d.getMonth()])
    .replace(/MMM/g, BULAN_ID[d.getMonth()].slice(0, 3))
    .replace(/DD/g, dd)
    .replace(/D(?![a-zA-Z])/g, String(d.getDate()))
    .replace(/MM/g, mm)
    .replace(/YYYY/g, String(yyyy))
    .replace(/YY/g, String(yyyy).slice(2));
}

export function terbilangTanggal(value: string | Date): string {
  const d = parseDate(value);
  if (!d) return "-";
  const hari = terbilang(d.getDate()).toLowerCase();
  const bulan = BULAN_ID[d.getMonth()];
  const tahun = terbilang(d.getFullYear()).toLowerCase();
  return `${hari} ${bulan} ${tahun}`;
}

export function tanggalHuruf(value: string | Date): string {
  const d = parseDate(value);
  if (!d) return "-";
  return `${d.getDate()} ${BULAN_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "-";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (Number.isNaN(num)) return "-";
  const [int, dec] = String(num).split(".");
  const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return dec ? `${withSep},${dec}` : withSep;
}

export function currency(
  value: number | string,
  code: string = "IDR"
): string {
  const formatted = formatNumber(value);
  if (formatted === "-") return "-";
  return code.toUpperCase() === "IDR" ? `Rp${formatted}` : `${code} ${formatted}`;
}

function resolvePath(ctx: Record<string, unknown>, path: string): unknown {
  if (!path) return undefined;
  const clean = path.trim();
  if (/^-?\d+(\.\d+)?$/.test(clean)) return Number(clean);
  const parts = clean.replace(/\[(\d+)\]/g, ".$1").split(".");
  let cur: unknown = ctx;
  for (const p of parts) {
    if (cur === null || cur === undefined) return undefined;
    if (Array.isArray(cur)) {
      cur = cur[Number(p)];
    } else if (typeof cur === "object") {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return undefined;
    }
  }
  return cur;
}

function tokenizeArgs(raw: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let cur = "";
  let inString: string | null = null;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inString) {
      cur += ch;
      if (ch === inString) inString = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      cur += ch;
      continue;
    }
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      args.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

function evalArg(
  arg: string,
  ctx: Record<string, unknown>
): unknown {
  const a = arg.trim();
  const quotePairs: Record<string, string> = {
    '"': '"',
    "'": "'",
    "\u201c": "\u201d", // "
    "\u2018": "\u2019", // '
  };
  if (a.length >= 2) {
    const closer = quotePairs[a[0]];
    if (closer && a.endsWith(closer)) return a.slice(1, -1);
  }
  if (a.startsWith("{{")) {
    return evalExpr(a.slice(2, -2).trim(), ctx);
  }
  // Dukung pemanggilan function bersarang, mis. alamat_pihak(pejabat('kepala_desa')).
  return evalExpr(a, ctx);
}

function lookupSection(
  ctx: Record<string, unknown>,
  itemName: unknown,
  party: unknown,
  shortMode: boolean
): unknown {
  const key = String(itemName ?? "").trim();
  if (!key) return undefined;
  let role = "";
  let partyId = "";
  if (party && typeof party === "object") {
    const obj = party as Record<string, unknown>;
    role = String(obj.role ?? obj.nama_pihak ?? "").trim();
    partyId = String(obj.party_id ?? obj.pihak_id ?? "");
  } else if (party !== undefined && party !== null) {
    role = String(party).trim();
  }
  const rows = Array.isArray(ctx.sections)
    ? (ctx.sections as Record<string, unknown>[])
    : [];
  const applyParty = (value: unknown): unknown => {
    if (
      party &&
      typeof party === "object" &&
      typeof value === "string" &&
      value &&
      !value.includes("section(")
    ) {
      return renderBlocks(value, {
        ...ctx,
        ...(party as Record<string, unknown>),
        p: party,
      });
    }
    return value;
  };

  if (partyId) {
    const row = rows.find(
      (r) =>
        String(r.pihak_id ?? r.party_id ?? "") === partyId &&
        String(r.nama_item ?? "").trim().toLowerCase() === key.toLowerCase()
    );
    if (row) {
      return applyParty(shortMode ? row.short_text || row.detail || "" : row.detail || "");
    }
  }

  const partyMap = (
    shortMode ? ctx.sections_by_party_short : ctx.sections_by_party
  ) as Record<string, Record<string, string>> | undefined;
  if (role && partyMap) {
    const slug = role.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    const bucket = partyMap[role] ?? partyMap[slug];
    if (bucket) {
      if (bucket[key] !== undefined) return applyParty(bucket[key]);
      const hit = Object.entries(bucket).find(
        ([k]) => k.trim().toLowerCase() === key.toLowerCase()
      );
      if (hit) return applyParty(hit[1]);
    }
  }

  const general = (
    shortMode ? ctx.sections_by_name_short : ctx.sections_by_name
  ) as Record<string, string> | undefined;
  if (general) {
    const hit = Object.entries(general).find(
      ([k]) => k.trim().toLowerCase() === key.toLowerCase()
    );
    if (hit) return applyParty(hit[1]);
  }

  const matches = rows.filter(
    (r) => String(r.nama_item ?? "").trim().toLowerCase() === key.toLowerCase()
  );
  if (matches.length) {
    const row = matches[0];
    return applyParty(shortMode ? row.short_text || row.detail || "" : row.detail || "");
  }
  return undefined;
}

type CalcToken = {
  type:
    | "num"
    | "str"
    | "id"
    | "op"
    | "lparen"
    | "rparen"
    | "comma"
    | "dot"
    | "lbracket"
    | "rbracket";
  value: string;
};

function tokenizeCalc(expr: string): CalcToken[] {
  const tokens: CalcToken[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "(" || ch === ")" || ch === ",") {
      tokens.push({
        type: ch === "(" ? "lparen" : ch === ")" ? "rparen" : "comma",
        value: ch,
      });
      i++;
      continue;
    }
    if (ch === "." || ch === "[" || ch === "]") {
      tokens.push({
        type: ch === "." ? "dot" : ch === "[" ? "lbracket" : "rbracket",
        value: ch,
      });
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "\u201c" || ch === "\u2018") {
      const closer =
        ch === "\u201c" ? "\u201d" : ch === "\u2018" ? "\u2019" : ch;
      let j = i + 1;
      let text = "";
      while (j < expr.length && expr[j] !== closer) {
        if (expr[j] === "\\" && j + 1 < expr.length) {
          text += expr[j + 1];
          j += 2;
          continue;
        }
        text += expr[j];
        j++;
      }
      if (j >= expr.length) throw new Error("kutip tidak lengkap");
      tokens.push({ type: "str", value: text });
      i = j + 1;
      continue;
    }
    if ("+-*/%".includes(ch)) {
      if (ch === "*" && expr[i + 1] === "*") {
        tokens.push({ type: "op", value: "**" });
        i += 2;
      } else {
        tokens.push({ type: "op", value: ch });
        i++;
      }
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < expr.length && /[0-9.]/.test(expr[j])) j++;
      const raw = expr.slice(i, j);
      if (!/^\d+(?:\.\d+)?$/.test(raw)) throw new Error("angka tidak valid");
      tokens.push({ type: "num", value: raw });
      i = j;
      continue;
    }
    if (/[A-Za-z_@$]/.test(ch)) {
      let j = i + 1;
      while (j < expr.length && /[\w.\[\]@$]/.test(expr[j])) j++;
      tokens.push({ type: "id", value: expr.slice(i, j) });
      i = j;
      continue;
    }
    throw new Error("karakter tidak didukung");
  }
  return tokens;
}

function calcToNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    let text = value.trim();
    if (!text) throw new Error("bukan angka");
    if (text.includes(",")) {
      text = text.replace(/\./g, "").replace(",", ".");
    } else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(text)) {
      // "1.000" / "1.234.567" -> pemisah ribuan Indonesia.
      text = text.replace(/\./g, "");
    }
    const num = Number(text);
    if (Number.isFinite(num)) return num;
  }
  throw new Error("bukan angka");
}

function evaluateCalc(expr: string, ctx: Record<string, unknown>): unknown {
  const tokens = tokenizeCalc(expr);
  let pos = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];

  // Akses field dari hasil function: `find(...).nama`, `pejabat(...).nik`.
  function calcField(value: unknown, name: string): unknown {
    if (isRecord(value)) {
      if (name in value) return value[name];
      const key = Object.keys(value).find(
        (k) => k.toLowerCase() === name.toLowerCase()
      );
      return key ? value[key] : undefined;
    }
    if (Array.isArray(value)) {
      const byRole = value.filter(
        (item) =>
          isRecord(item) &&
          String(item.role ?? "").toUpperCase() === name.toUpperCase()
      );
      if (byRole.length) return byRole;
      const values = value
        .filter(isRecord)
        .map((item) => item[name])
        .filter((v) => v !== undefined && v !== null && v !== "");
      return values.length ? values : undefined;
    }
    return undefined;
  }

  function callFunction(name: string, args: unknown[]): unknown {
    if (name === "min" || name === "max" || name === "abs" || name === "round") {
      const numbers = args.map((v) => calcToNumber(v));
      if (name === "min") return Math.min(...numbers);
      if (name === "max") return Math.max(...numbers);
      if (name === "abs") {
        if (numbers.length !== 1) throw new Error("abs butuh 1 argumen");
        return Math.abs(numbers[0]);
      }
      if (numbers.length === 1) return Math.round(numbers[0]);
      if (numbers.length === 2) {
        const factor = Math.pow(10, Math.trunc(numbers[1]));
        return Math.round(numbers[0] * factor) / factor;
      }
      throw new Error("round butuh 1 atau 2 argumen");
    }
    if (name === "eval") return evalCalculation(String(args[0] ?? ""), ctx);
    if (name === "find") return findObject(args[0], args[1], args[2]);
    if (name === "section_contains") return sectionExists(ctx, args[0], args[1]);
    if (name === "gelar_panjang") return expandGelar(args[0], ctx.gelar);
    if (name === "section" || name === "section_short")
      return lookupSection(ctx, args[0], args[1], name === "section_short");
    if (name === "pejabat") return findPejabat(ctx, args[0], args[1]);
    if (name === "pejabat_list") return pejabatByRoleList(ctx, args[0]);
    const fn = (FUNCTIONS as Record<string, (...a: unknown[]) => unknown>)[name];
    if (!fn) throw new Error("fungsi tidak didukung");
    return fn(...args);
  }

  function postfix(start: unknown): unknown {
    let value = start;
    for (;;) {
      if (peek()?.type === "dot") {
        take();
        const nameToken = take();
        if (!nameToken || nameToken.type !== "id") {
          throw new Error("akses field tidak valid");
        }
        value = calcField(value, nameToken.value);
        continue;
      }
      if (peek()?.type === "lbracket") {
        take();
        const key = expression();
        if (take()?.type !== "rbracket") {
          throw new Error("kurung siku tidak lengkap");
        }
        if (Array.isArray(value) && typeof key === "number") {
          value = value[Math.trunc(key)];
        } else if (isRecord(value)) {
          value = (value as Record<string, unknown>)[String(key)];
        } else {
          value = undefined;
        }
        continue;
      }
      break;
    }
    return value;
  }

  function primary(): unknown {
    const token = take();
    if (!token) throw new Error("ekspresi kosong");
    if (token.type === "num") return Number(token.value);
    if (token.type === "str") return token.value;
    if (token.type === "lparen") {
      const value = expression();
      if (take()?.type !== "rparen") throw new Error("kurung tidak lengkap");
      return postfix(value);
    }
    if (token.type === "id") {
      if (peek()?.type === "lparen") {
        take();
        const args: unknown[] = [];
        if (peek()?.type !== "rparen") {
          args.push(expression());
          while (peek()?.type === "comma") {
            take();
            args.push(expression());
          }
        }
        if (take()?.type !== "rparen") throw new Error("argumen tidak lengkap");
        return postfix(callFunction(token.value, args));
      }
      return postfix(resolvePath(ctx, token.value));
    }
    throw new Error("token tidak didukung");
  }

  function power(): unknown {
    const base = primary();
    if (peek()?.type === "op" && peek()?.value === "**") {
      take();
      const exponent = calcToNumber(unary());
      if (Math.abs(exponent) > 1000) throw new Error("eksponen terlalu besar");
      return Math.pow(calcToNumber(base), exponent);
    }
    return base;
  }

  function unary(): unknown {
    const token = peek();
    if (token?.type === "op" && (token.value === "+" || token.value === "-")) {
      take();
      const value = calcToNumber(unary());
      return token.value === "-" ? -value : value;
    }
    return power();
  }

  function term(): unknown {
    let value = unary();
    while (peek()?.type === "op" && ["*", "/", "%"].includes(peek()!.value)) {
      const op = take()!.value;
      const right = calcToNumber(unary());
      const left = calcToNumber(value);
      if (op === "*") value = left * right;
      else if (op === "/") value = left / right;
      else value = left % right;
    }
    return value;
  }

  function optionalNumber(value: unknown): number | null {
    try {
      return calcToNumber(value);
    } catch {
      return null;
    }
  }

  function expression(): unknown {
    let value = term();
    while (peek()?.type === "op" && ["+", "-"].includes(peek()!.value)) {
      const op = take()!.value;
      const right = term();
      if (op === "-") {
        value = calcToNumber(value) - calcToNumber(right);
        continue;
      }
      if (typeof value === "string" || typeof right === "string") {
        const a = optionalNumber(value);
        const b = optionalNumber(right);
        value =
          a !== null && b !== null ? a + b : `${value ?? ""}${right ?? ""}`;
        continue;
      }
      value = calcToNumber(value) + calcToNumber(right);
    }
    return value;
  }

  const result = expression();
  if (pos !== tokens.length) throw new Error("ekspresi tidak lengkap");
  if (typeof result === "number") {
    if (!Number.isFinite(result)) throw new Error("hasil tidak valid");
    const rounded = Math.round(result);
    if (Math.abs(result - rounded) < 1e-9) return rounded;
    return Number(result.toFixed(10));
  }
  return result;
}

function evalCalculation(raw: string, ctx: Record<string, unknown>): string | number {
  let expr = raw.trim();
  const quotePairs: Record<string, string> = {
    "'": "'",
    '"': '"',
    "\u2018": "\u2019",
    "\u201c": "\u201d",
  };
  if (expr.length >= 2 && quotePairs[expr[0]] === expr[expr.length - 1]) {
    const closer = quotePairs[expr[0]];
    const inner = expr.slice(1, -1);
    // Kutip luar hanya dilepas untuk satu literal utuh (eval('a + b')).
    // Ekspresi seperti "Rp" + x bukan literal tunggal.
    if (!inner.includes(closer)) expr = inner.trim();
  }
  if (!expr) return "-";
  try {
    const value = evaluateCalc(expr, ctx);
    if (value === undefined || value === null) return "-";
    return typeof value === "number" ? value : String(value);
  } catch {
    return "-";
  }
}

function sectionExists(
  ctx: Record<string, unknown>,
  itemName: unknown,
  party?: unknown
): boolean {  const key = String(itemName ?? "").trim().toLowerCase();
  if (!key) return false;
  const rows = Array.isArray(ctx.sections)
    ? (ctx.sections as Record<string, unknown>[])
    : [];
  const matches = rows.filter(
    (r) => String(r.nama_item ?? "").trim().toLowerCase() === key
  );
  const hasParty = party !== undefined && party !== null && party !== "";

  if (hasParty) {
    let role = "";
    let partyId = "";
    if (typeof party === "object") {
      const obj = party as Record<string, unknown>;
      role = String(obj.role ?? obj.nama_pihak ?? "").trim();
      partyId = String(obj.party_id ?? obj.pihak_id ?? "");
    } else {
      role = String(party).trim();
    }
    if (
      matches.some((r) => {
        if (partyId) return String(r.pihak_id ?? r.party_id ?? "") === partyId;
        if (role) {
          return (
            String(r.nama_pihak ?? r.role ?? "").trim().toLowerCase() ===
            role.toLowerCase()
          );
        }
        return true;
      })
    ) {
      return true;
    }
    if (role) {
      const partyMap =
        (ctx.sections_by_party as
          | Record<string, Record<string, string>>
          | undefined) ?? {};
      const slug = role
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
      const bucket = partyMap[role] ?? partyMap[slug];
      if (
        bucket &&
        Object.keys(bucket).some((k) => k.trim().toLowerCase() === key)
      ) {
        return true;
      }
    }
    // Fallback terakhir: section umum, selaras dengan section('X', p).
    const general = ctx.sections_by_name as Record<string, string> | undefined;
    return Boolean(
      general &&
        Object.keys(general).some((k) => k.trim().toLowerCase() === key)
    );
  }

  if (matches.length > 0) return true;
  const general = ctx.sections_by_name as Record<string, string> | undefined;
  return Boolean(
    general &&
      Object.keys(general).some((k) => k.trim().toLowerCase() === key)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function calcMatchValue(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return false;
  if (a === b) return true;
  if (typeof a === "string" && typeof b === "string") {
    return a.trim().toLowerCase() === b.trim().toLowerCase();
  }
  return String(a) === String(b);
}

function findIdentity(
  needle: Record<string, unknown>,
  item: Record<string, unknown>
): boolean {
  const firstValue = (obj: Record<string, unknown>, keys: string[]) => {
    for (const key of keys) {
      const value = obj[key];
      if (value !== null && value !== undefined && value !== "") return value;
    }
    return undefined;
  };

  const needleId = firstValue(needle, ["id", "ektp_id"]);
  const itemId = firstValue(item, ["id", "ektp_id"]);
  if (needleId !== undefined && itemId !== undefined) {
    return calcMatchValue(needleId, itemId);
  }

  const needleParty = firstValue(needle, ["party_id", "pihak_id"]);
  const itemParty = firstValue(item, ["party_id", "pihak_id"]);
  if (needleParty !== undefined && itemParty !== undefined) {
    return calcMatchValue(needleParty, itemParty);
  }
  return false;
}

function findObject(first: unknown, second: unknown, third?: unknown): unknown {
  if (Array.isArray(first) && typeof second === "string" && third !== undefined && third !== "") {
    return first
      .filter(isRecord)
      .find((item) => calcMatchValue(third, item[second]));
  }

  let needle = first;
  let haystack = second;
  if (Array.isArray(needle) && isRecord(haystack)) {
    [needle, haystack] = [haystack, needle];
  }
  if (isRecord(haystack)) haystack = Object.values(haystack);
  if (!Array.isArray(haystack)) return undefined;
  const items = haystack.filter(isRecord);

  if (isRecord(needle)) {
    const byIdentity = items.find((item) => findIdentity(needle, item));
    if (byIdentity) return byIdentity;
    const criteria = Object.entries(needle).filter(
      ([, value]) =>
        value !== null &&
        value !== undefined &&
        value !== "" &&
        !(Array.isArray(value) && value.length === 0) &&
        !(isRecord(value) && Object.keys(value).length === 0)
    );
    if (criteria.length > 0) {
      const match = items.find((item) =>
        criteria.every(([key, value]) => calcMatchValue(value, item[key]))
      );
      if (match) return match;
    }
    return items.find((item) => item === needle);
  }

  if (needle === null || needle === undefined || needle === "") return undefined;
  for (const key of ["id", "ektp_id", "party_id", "pihak_id", "nama", "name", "email"]) {
    const match = items.find((item) => calcMatchValue(needle, item[key]));
    if (match) return match;
  }
  return items.find((item) =>
    Object.entries(item).some(
      ([key, value]) => key !== "nik" && calcMatchValue(needle, value)
    )
  );
}

function penerimaPhb(
  items: unknown,
  filters: unknown,
  field: unknown = "nama"
): string {  if (!Array.isArray(items)) return "";
  const filterList = isRecord(filters) ? [filters] : filters;
  const key = String(field ?? "nama").trim() || "nama";
  const parts: string[] = [];

  items.forEach((item, index) => {
    if (!isRecord(item)) return;
    if (findObject(item, filterList) === undefined) return;
    let label = `Pihak ${terbilangPihak(index + 1)}`;
    const name = item[key];
    if (name !== null && name !== undefined && String(name) !== "") {
      label += ` (${name})`;
    }
    parts.push(label);
  });

  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} dan ${parts[parts.length - 1]}`;
}

function gelarKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function gelarPattern(singkatan: string): string {
  const letters = Array.from(singkatan).filter((ch) => /[A-Za-z0-9]/.test(ch));
  if (letters.length === 0) return "";
  return (
    letters
      .map((ch, index) => {
        const escaped = ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return escaped + (index < letters.length - 1 ? "\\.?\\s*" : "");
      })
      .join("") + "\\.?"
  );
}

function expandGelar(value: unknown, mapping: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (!text.trim()) return "-";
  if (!isRecord(mapping)) return text;

  const entries = Object.entries(mapping).flatMap(([singkatan, kepanjangan]) => {
    const pattern = gelarPattern(singkatan);
    if (!pattern || kepanjangan === null || kepanjangan === undefined || kepanjangan === "") {
      return [];
    }
    return [{ pattern, singkatan, kepanjangan: String(kepanjangan) }];
  });
  if (entries.length === 0) return text;

  entries.sort((a, b) => b.pattern.length - a.pattern.length);
  const combined = entries.map((entry) => `(?:${entry.pattern})`).join("|");
  const exact = new Map<string, string>();
  const normalized = new Map<string, string>();
  for (const entry of entries) {
    exact.set(entry.singkatan, entry.kepanjangan);
    if (entry.singkatan.endsWith(".")) {
      exact.set(entry.singkatan.slice(0, -1), entry.kepanjangan);
    }
    if (!normalized.has(gelarKey(entry.singkatan))) {
      normalized.set(gelarKey(entry.singkatan), entry.kepanjangan);
    }
  }

  const boundaries = `(^|[^A-Za-z0-9])(?:${combined})(?![A-Za-z0-9])`;
  // Pass 1: case-sensitive agar Dr. (Doktor) dan dr. (Dokter) tetap berbeda.
  text = text.replace(new RegExp(boundaries, "g"), (match, prefix: string) => {
    const token = match.slice(prefix.length);
    return prefix + (exact.get(token) ?? token);
  });
  // Pass 2: fallback case-insensitive untuk variasi penulisan lain.
  return text.replace(new RegExp(boundaries, "gi"), (match, prefix: string) => {
    const token = match.slice(prefix.length);
    return (
      prefix +
      (exact.get(token) ?? normalized.get(gelarKey(token)) ?? token)
    );
  });
}

function pejabatRoleKey(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function findPejabat(
  ctx: Record<string, unknown>,
  role: unknown,
  field?: unknown
): unknown {
  const target = pejabatRoleKey(role);
  if (!target) return undefined;
  const rows = Array.isArray(ctx.pejabat)
    ? (ctx.pejabat as Record<string, unknown>[])
    : [];
  const row = rows.find(
    (item) => pejabatRoleKey(item.role_name) === target
  );
  if (!row) return undefined;
  if (field) return resolvePath(row, String(field));
  return row;
}

function pejabatByRoleList(
  ctx: Record<string, unknown>,
  role: unknown
): Record<string, unknown>[] {
  const target = pejabatRoleKey(role);
  if (!target) return [];
  const rows = Array.isArray(ctx.pejabat)
    ? (ctx.pejabat as Record<string, unknown>[])
    : [];
  return rows.filter((item) => pejabatRoleKey(item.role_name) === target);
}

export function evalExpr(
  expr: string,
  ctx: Record<string, unknown>
): unknown {
  const trimmed = expr.trim();
  const trailing = trimmed.match(
    /^([a-zA-Z_]\w*)\s*\(([\s\S]*)\)\s*((?:\.[A-Za-z_]\w*(?:\[\d+\])?)+)$/
  );
  if (trailing) {
    const [, name, rawArgs, suffix] = trailing;
    const value = evalExpr(`${name}(${rawArgs})`, ctx);
    const path = suffix
      .replace(/\[(\d+)\]/g, ".$1")
      .replace(/^\.+|\.+$/g, "");
    return resolvePath((value ?? {}) as Record<string, unknown>, path);
  }
  const fnMatch = trimmed.match(/^([a-zA-Z_][\w]*)\s*\(([\s\S]*)\)$/);
  if (fnMatch) {
    const [, name, rawArgs] = fnMatch;
    const args = tokenizeArgs(rawArgs).map((a) => evalArg(a, ctx));
    if (name === "pejabat") {
      return findPejabat(ctx, args[0], args[1]);
    }
    if (name === "pejabat_list") {
      return pejabatByRoleList(ctx, args[0]);
    }
    if (name === "eval") {
      return evalCalculation(rawArgs, ctx);
    }
    if (name === "find") {
      return findObject(args[0], args[1], args[2]);
    }
    if (name === "gelar_panjang") {
      return expandGelar(args[0], ctx.gelar);
    }
    if (name === "section_contains") {
      return sectionExists(ctx, args[0], args[1]);
    }
    if (name === "section" || name === "section_short") {
      return lookupSection(ctx, args[0], args[1], name === "section_short");
    }
    const fn = (FUNCTIONS as Record<string, (value: unknown, ...rest: unknown[]) => unknown>)[name];
    if (!fn) return undefined;
    return fn(...(args as [unknown, ...unknown[]]));
  }
  return resolvePath(ctx, trimmed);
}

const FUNCTIONS = {
  terbilang: (v: unknown, satuan?: unknown) =>
    terbilang(v as number | string, satuan ? String(satuan) : undefined),
  terbilang_pihak: (v: unknown) => terbilangPihak(v),
  terbilang_tanggal: (v: unknown) => terbilangTanggal(v as string),
  tanggal_huruf: (v: unknown) => tanggalHuruf(v as string),
  format_date: (v: unknown, fmt?: unknown) =>
    formatDate(v as string, fmt ? String(fmt) : undefined),
  format_datetime: (v: unknown, fmt?: unknown) =>
    formatDate(v as string, fmt ? String(fmt) : "DD MMMM YYYY, HH:mm"),
  format_number: (v: unknown) => formatNumber(v as number | string),
  currency: (v: unknown, code?: unknown) =>
    currency(v as number, code ? String(code) : "IDR"),
  upper: (v: unknown) => String(v ?? "").toUpperCase(),
  lower: (v: unknown) => String(v ?? "").toLowerCase(),
  capitalize: (v: unknown) => {
    const s = String(v ?? "").toLowerCase();
    return s.replace(/(^|\s)\S/g, (m) => m.toUpperCase());
  },
  trim: (v: unknown) => String(v ?? "").trim(),
  replace: (v: unknown, a: unknown, b: unknown) =>
    String(v ?? "").split(String(a)).join(String(b)),
  default: (v: unknown, fallback: unknown) =>
    v === undefined || v === null || v === "" ? fallback : v,
  concat: (v: unknown, ...rest: unknown[]) =>
    String(v ?? "") + rest.map(String).join(""),
  substring: (v: unknown, start: unknown, end?: unknown) =>
    String(v ?? "").slice(Number(start), end === undefined ? undefined : Number(end)),
  count: (v: unknown) =>
    Array.isArray(v) ? v.length : typeof v === "object" && v !== null ? Object.keys(v as object).length : 0,
  has_children: (v: unknown) => {
    if (Array.isArray(v)) return v.length > 0;
    if (isRecord(v)) {
      const children = v.children;
      if (Array.isArray(children)) return children.length > 0;
      if (isRecord(children)) return Object.keys(children).length > 0;
      return Boolean(v.has_children);
    }
    return false;
  },
  has_parent: (v: unknown) => {
    if (!isRecord(v)) return false;
    const parent = v.parent;
    if (isRecord(parent)) return Object.keys(parent).length > 0;
    if (Array.isArray(parent)) return parent.length > 0;
    if (parent !== null && parent !== undefined && parent !== "") return true;
    return Boolean(v.has_parent);
  },
  odd: (v: unknown) => {
    try {
      return Math.trunc(calcToNumber(v)) % 2 !== 0;
    } catch {
      return false;
    }
  },
  even: (v: unknown) => {
    try {
      return Math.trunc(calcToNumber(v)) % 2 === 0;
    } catch {
      return false;
    }
  },
  penerima_phb: (items: unknown, filters: unknown, field?: unknown) =>
    penerimaPhb(items, filters, field),
  umur: (v: unknown) => {
    if (!v) return "";
    const d = new Date(String(v));
    if (Number.isNaN(d.getTime())) return "";
    const now = new Date();
    let years = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) years -= 1;
    return Math.max(years, 0);
  },
  alamat_pihak: (v: unknown) => {
    const get = (key: string) => {
      if (v && typeof v === "object") return (v as Record<string, unknown>)[key];
      return undefined;
    };
    const wilayah =
      v && typeof v === "object" && isRecord((v as Record<string, unknown>).wilayah)
        ? ((v as Record<string, unknown>).wilayah as Record<string, unknown>)
        : {};
    const parts: string[] = [];
    const alamat = String(get("alamat") ?? "").trim();
    if (alamat) parts.push(alamat);
    const rt = String(get("rt") ?? "").trim();
    const rw = String(get("rw") ?? "").trim();
    if (rt || rw) parts.push(`RT ${rt}/RW ${rw}`);
    const kelurahan = String(
      get("kelurahan") ?? wilayah.kelurahan ?? ""
    ).trim();
    const desa = String(get("desa") ?? wilayah.desa ?? "").trim();
    if (kelurahan) {
      parts.push(`Kel. ${kelurahan}`);
    } else if (desa) {
      const tipe = String(get("tipe_desa") ?? wilayah.tipe_desa ?? "").trim();
      parts.push(`${tipe.toLowerCase().startsWith("kel") ? "Kel." : "Desa"} ${desa}`);
    }
    const kecamatan = String(get("kecamatan") ?? wilayah.kecamatan ?? "").trim();
    if (kecamatan) parts.push(`Kec. ${kecamatan}`);
    return parts.join(", ");
  },
  sebutan: (jk: unknown, status?: unknown) => {
    const j = String(jk ?? "").toUpperCase();
    if (j === "LAKI-LAKI") return "Tuan";
    if (String(status ?? "").toUpperCase() === "BELUM KAWIN") return "Nona";
    return "Nyonya";
  },
  ektp_paragraph: (v: unknown) => {
    const template =
      "{{sebutan($1.jenis_kelamin, $1.status_perkawinan)}} {{$1.nama}}, " +
      "lahir di {{$1.tempat_lahir}}, pada tanggal {{format_date($1.tanggal_lahir, \"DD-MM-YYYY\")}}, " +
      "Warga Negara Indonesia, {{$1.pekerjaan}}, bertempat tinggal di " +
      "{{alamat_pihak($1)}}, pemegang Kartu Tanda Penduduk Nomor : {{$1.nik}}";
    return renderTemplate(template, { $1: v as Record<string, unknown> });
  },
  today: () => formatDate(new Date(), "YYYY-MM-DD"),
  now: () => formatDate(new Date(), "DD MMMM YYYY, HH:mm"),
  year: () => new Date().getFullYear(),
  month: () => BULAN_ID[new Date().getMonth()],
};

function stripParens(expr: string): string {
  let e = expr.trim();
  while (e.startsWith("(") && e.endsWith(")")) {
    let depth = 0;
    let valid = true;
    for (let i = 0; i < e.length; i++) {
      if (e[i] === "(") depth++;
      else if (e[i] === ")") {
        depth--;
        if (depth === 0 && i < e.length - 1) {
          valid = false;
          break;
        }
      }
    }
    if (!valid) break;
    e = e.slice(1, -1).trim();
  }
  return e;
}

function splitTop(expr: string, word: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  let i = 0;
  const lower = expr.toLowerCase();
  while (i < expr.length) {
    const ch = expr[i];
    if (quote) {
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "\u201c" || ch === "\u2018") {
      quote = ch === "\u201c" ? "\u201d" : ch === "\u2018" ? "\u2019" : ch;
      i++;
      continue;
    }
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (depth === 0 && lower.slice(i, i + word.length) === word) {
      const before = i === 0 ? "" : expr[i - 1];
      const after = i + word.length >= expr.length ? "" : expr[i + word.length];
      const beforeOk = !before || !/[\w.]/.test(before);
      const afterOk = !after || !/[\w.]/.test(after);
      if (beforeOk && afterOk) {
        parts.push(expr.slice(start, i));
        start = i + word.length;
        i = start;
        continue;
      }
    }
    i++;
  }
  parts.push(expr.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

function conditionSubject(expr: string): string {
  const e = expr.trim();
  const containment = e.match(/^(.+?)\s+(not\s+contains|contains|in)\s+(.+)$/i);
  if (containment) return containment[1].trim();
  const comparison = e.match(/^(.+?)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
  if (comparison) return comparison[1].trim();
  return e;
}

function fillImplicitLeft(
  part: string,
  previous?: string
): [string, string] {
  const p = part.trim();
  const m = p.match(/^(not\s+contains|contains|in)\s+(.+)$/i);
  if (m && previous) return [`${previous} ${m[1]} ${m[2]}`, previous];
  return [p, conditionSubject(p)];
}

function evalCondition(expr: string, ctx: Record<string, unknown>): boolean {
  const e = stripParens(expr);

  const orParts = splitTop(e, "or");
  if (orParts.length > 1) {
    let previous: string | undefined;
    const expanded = orParts.map((part) => {
      const [next, subject] = fillImplicitLeft(part, previous);
      previous = subject;
      return next;
    });
    return expanded.some((p) => evalCondition(p, ctx));
  }

  const andParts = splitTop(e, "and");
  if (andParts.length > 1) {
    let previous: string | undefined;
    const expanded = andParts.map((part) => {
      const [next, subject] = fillImplicitLeft(part, previous);
      previous = subject;
      return next;
    });
    return expanded.every((p) => evalCondition(p, ctx));
  }

  if (/^not\b/i.test(e)) {
    return !evalCondition(e.replace(/^not\b/i, ""), ctx);
  }

  // Operator contains / not contains / in
  const containment = e.match(/^(.+?)\s+(not\s+contains|contains|in)\s+(.+)$/i);
  if (containment) {
    let left = evalArg(containment[1].trim(), ctx);
    const op = containment[2].toLowerCase().replace(/\s+/g, " ");
    let right = evalArg(containment[3].trim(), ctx);
    if (op === "in") [left, right] = [right, left];
    const needle = String(right ?? "").trim().toLowerCase();
    let found: boolean;
    if (Array.isArray(left)) {
      found = left.some((item) => String(item).trim().toLowerCase() === needle);
    } else if (left === null || left === undefined) {
      found = false;
    } else {
      found = String(left).toLowerCase().includes(needle);
    }
    return op === "not contains" ? !found : found;
  }

  const m = e.match(/^(.+?)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
  if (m) {
    let left = evalExpr(m[1].trim(), ctx);
    const rightRaw = evalArg(m[3].trim(), ctx);
    const op = m[2];
    const needle = String(rightRaw ?? "").trim().toLowerCase();
    if (Array.isArray(left)) {
      // Multi select: == berarti opsi ada di dalam daftar.
      if (op === "==") {
        return left.some((item) => String(item).trim().toLowerCase() === needle);
      }
      if (op === "!=") {
        return left.every((item) => String(item).trim().toLowerCase() !== needle);
      }
      left = left.length;
    }
    const right = Array.isArray(rightRaw) ? rightRaw.length : rightRaw;
    if (op === "==") return String(left ?? "") === String(right ?? "");
    if (op === "!=") return String(left ?? "") !== String(right ?? "");
    const lf = Number(left);
    const rf = Number(right);
    if (Number.isNaN(lf) || Number.isNaN(rf)) return false;
    switch (op) {
      case ">":
        return lf > rf;
      case "<":
        return lf < rf;
      case ">=":
        return lf >= rf;
      case "<=":
        return lf <= rf;
    }
  }

  const value = evalExpr(e, ctx);
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>).length > 0;
  }
  return Boolean(value);
}

const PLACEHOLDER = /\{\{\s*([#/]?(?:[\w@$.[\](),\s"'=<>-]|\([^}]*\))+)\s*\}\}/g;

function matchingBlock(
  text: string,
  bodyStart: number
): { body: string; end: number } | null {
  const tagRe = /\{\{\s*(#?if\b|#?each\b|#?with\b|\/if\b|\/each\b|\/with\b|endif\b|endeach\b|endwith\b|else\b)/gi;
  let depth = 1;
  tagRe.lastIndex = bodyStart;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(text)) !== null) {
    const tag = m[1].toLowerCase();
    if (tag.startsWith("#") || tag === "if" || tag === "each" || tag === "with") {
      depth += 1;
    } else if (tag.startsWith("/") || tag.startsWith("end")) {
      depth -= 1;
      if (depth === 0) {
        // Regex hanya mencocokkan nama tag; majukan melewati penutup "}}".
        const rest = text.slice(tagRe.lastIndex, tagRe.lastIndex + 20);
        const closer = /\}\}/.exec(rest);
        const end = tagRe.lastIndex + (closer ? closer.index + 2 : 0);
        return { body: text.slice(bodyStart, m.index), end };
      }
    }
  }
  return null;
}

function splitElse(body: string): [string, string | null] {
  // Pecah body pada {{else}} di kedalaman 0 (abaikan else dari blok bersarang).
  const openRe = /\{\{\s*(#?if\b|#?each\b|#?with\b)/g;
  const closeRe = /\{\{\s*(\/if\b|endif\b|\/each\b|endeach\b|\/with\b|endwith\b)/g;
  const elseRe = /\{\{\s*else\s*\}\}/g;
  const events: { at: number; len: number; delta: number; isElse: boolean }[] = [];
  let m: RegExpExecArray | null;
  openRe.lastIndex = 0;
  while ((m = openRe.exec(body)) !== null) events.push({ at: m.index, len: m[0].length, delta: 1, isElse: false });
  closeRe.lastIndex = 0;
  while ((m = closeRe.exec(body)) !== null) events.push({ at: m.index, len: m[0].length, delta: -1, isElse: false });
  elseRe.lastIndex = 0;
  while ((m = elseRe.exec(body)) !== null) events.push({ at: m.index, len: m[0].length, delta: 0, isElse: true });
  events.sort((a, b) => a.at - b.at);
  let depth = 0;
  for (const ev of events) {
    if (ev.isElse) {
      if (depth === 0) {
        return [body.slice(0, ev.at), body.slice(ev.at + ev.len)];
      }
    } else {
      depth += ev.delta;
    }
  }
  return [body, null];
}

const BLOCK_TAG_NAME_RE =
  /^(?:#?if\b|\/if\b|endif\b|#?each\b|\/each\b|endeach\b|#?with\b|\/with\b|endwith\b|else\b)/i;
const TAG_TOKEN_RE = /\{\{(?:(?!\}\})[\s\S])*?\}\}/g;

/** Samakan penulisan tag blok: `{{# if}}` -> `{{#if}}`, `{{/ if}}` -> `{{/if}}`. */
function normalizeBlockTags(text: string): string {
  return text
    .replace(/\{\{\s*([#/])\s+(if|each|with)\b/gi, "{{$1$2")
    .replace(/\{\{\s*else\s+if\b/gi, "{{else if");
}

/** Hilangkan baris kosong yang isinya hanya tag blok (#if, /if, else, dll.). */
function compactBlockLines(text: string): string {
  const lines = text.split("\n");
  let out = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const stripped = line.trim();
    if (stripped) {
      const tags = stripped.match(TAG_TOKEN_RE) ?? [];
      const remainder = stripped.replace(TAG_TOKEN_RE, "").trim();
      if (
        tags.length > 0 &&
        !remainder &&
        tags.some((tag) => BLOCK_TAG_NAME_RE.test(tag.slice(2, -2).trim()))
      ) {
        out += tags.join("");
        continue;
      }
    }
    out += line + (i < lines.length - 1 ? "\n" : "");
  }
  return out;
}

function renderBlocks(text: string, ctx: Record<string, unknown>): string {
  let out = compactBlockLines(normalizeBlockTags(text));
  for (let i = 0; i < 200; i++) {
    const mIf = /\{\{\s*#?if\s+(.+?)\s*\}\}/.exec(out);
    const mEach = /\{\{\s*#?each\s+([\w.[\]]+)(?:\s+as\s+(\w+))?(?:\s+where\s+(.+?))?\s*\}\}/.exec(out);
    const mWith = /\{\{\s*#?with\s+([\w.[\]]+)(?:\s+as\s+(\w+))?\s*\}\}/.exec(out);
    const candidates: { m: RegExpExecArray; kind: "if" | "each" | "with" }[] = [];
    if (mIf) candidates.push({ m: mIf, kind: "if" });
    if (mEach) candidates.push({ m: mEach, kind: "each" });
    if (mWith) candidates.push({ m: mWith, kind: "with" });
    if (candidates.length === 0) break;
    candidates.sort((a, b) => a.m.index - b.m.index);
    const first = candidates[0];
    const start = first.m.index;
    const bodyStart = start + first.m[0].length;
    const block = matchingBlock(out, bodyStart);
    if (!block) break;

    let rendered = "";
    if (first.kind === "if") {
      const expr = first.m[1].trim();
      const [ifBody, elseBody] = splitElse(block.body);
      rendered = evalCondition(expr, ctx) ? ifBody : (elseBody ?? "");
    } else if (first.kind === "each") {
      const path = first.m[1].trim();
      const alias = first.m[2];
      const whereExpr = first.m[3]?.trim();
      const arr = resolvePath(ctx, path) as unknown[];
      if (Array.isArray(arr)) {
        let prepared = arr.map((item, index) => {
          const merged: Record<string, unknown> = {
            ...ctx,
            index: index + 1,
            "@index": index,
            "@number": index + 1,
            "@original_number": index + 1,
            this: item,
          };
          if (alias) merged[alias] = item;
          if (item && typeof item === "object") Object.assign(merged, item);
          return { index, item, merged };
        });
        if (whereExpr) {
          prepared = prepared.filter((entry) => evalCondition(whereExpr, entry.merged));
        }
        const total = prepared.length;
        rendered = prepared
          .map((entry, position) =>
            renderBlocks(block.body, {
              ...entry.merged,
              index: entry.index + 1,
              "@number": position + 1,
              "@index": entry.index,
              "@original_number": entry.index + 1,
              "@first": position === 0,
              "@last": position === total - 1,
              "@count": total,
            })
          )
          .join("");
      }
    } else {
      const path = first.m[1].trim();
      const alias = first.m[2];
      const target = resolvePath(ctx, path);
      if (Array.isArray(target)) {
        // Target list: iterasi otomatis seperti #each.
        const total = target.length;
        rendered = target
          .map((item, index) => {
            const merged: Record<string, unknown> = {
              ...ctx,
              index: index + 1,
              "@index": index,
              "@number": index + 1,
              "@first": index === 0,
              "@last": index === total - 1,
              "@count": total,
              this: item,
            };
            if (alias) merged[alias] = item;
            if (item && typeof item === "object") Object.assign(merged, item);
            return renderBlocks(block.body, merged);
          })
          .join("");
      } else if (target === undefined || target === null) {
        // Target tidak ada: blok #with dilewati sepenuhnya.
        rendered = "";
      } else {
        let merged: Record<string, unknown>;
        if (alias) {
          merged = { ...ctx, [alias]: target, this: target };
        } else if (typeof target === "object") {
          merged = { ...ctx, ...(target as Record<string, unknown>) };
        } else {
          merged = { ...ctx, this: target };
        }
        rendered = renderBlocks(block.body, merged);
      }
    }

    out = out.slice(0, start) + rendered + out.slice(block.end);
  }

  // Regex baru per pemanggilan: renderBlocks bisa reentrant (mis. detail
  // section berisi placeholder yang dirender dengan data pihak), sehingga
  // regex global bersama tidak boleh dipakai saat replace bersarang.
  const placeholderRe = new RegExp(PLACEHOLDER.source, PLACEHOLDER.flags);
  return out.replace(placeholderRe, (match) => {
    const expr = match.slice(2, -2).trim();
    if (expr.startsWith("#") || expr.startsWith("/")) return "";
    if (expr === "\\t") return "\t";
    if (expr === "\\n") return "\n";
    const value = evalExpr(expr, ctx);
    if (value === undefined || value === null || value === "") return "";
    return String(value);
  });
}

function decodeTemplateSymbols(text: string): string {
  return text
    .replace(/\{\{\s*\\n\s*\}\}/gi, "\n")
    .replace(/\{\{\s*\\t\s*\}\}/gi, "\t")
    .split("\\n")
    .join("\n")
    .split("\\t")
    .join("\t");
}

export function renderTemplate(
  template: string,
  ctx: Record<string, unknown>
): string {
  return renderBlocks(decodeTemplateSymbols(template), ctx);
}

export function extractVariables(template: string): string[] {
  const vars = new Set<string>();
  for (const m of template.matchAll(PLACEHOLDER)) {
    const expr = m[1].trim();
    if (expr.startsWith("#") || expr.startsWith("/")) continue;
    const pathMatch = expr.match(/^[\w.[\]]+$/);
    if (pathMatch && !(FUNCTIONS as Record<string, unknown>)[pathMatch[0]]) vars.add(pathMatch[0]);
  }
  return Array.from(vars);
}
