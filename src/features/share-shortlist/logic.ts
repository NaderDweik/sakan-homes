// Share shortlist: links that carry a list of flats or a ranked vote, and the tally of votes. Pure, no DOM.
// Links hold only listing ids and a short first name. No phone number, address or other contact detail goes in a link.

export const MAX_FLATS = 10;
export const MAX_VOTES = 20;
export const NAME_MAX = 20;
/** Longest encoded payload we accept in a link, in characters (about 2 KB). */
export const SHARE_MAX = 2048;

export interface ListShare { v: 1; k: 'l'; ids: string[] }
export interface VoteShare { v: 1; k: 'v'; n: string; o: string[] }
export type Share = ListShare | VoteShare;

/** UTF-8 text to base64url, without padding. */
export function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url back to UTF-8 text. Null when the input is not valid base64url or not valid UTF-8. */
export function fromBase64Url(s: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) return null;
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(s.length + ((4 - (s.length % 4)) % 4), '='));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Compact JSON, encoded for a link. Null when the result would be longer than SHARE_MAX. */
export function encodeShare(p: Share): string | null {
  const out = toBase64Url(JSON.stringify(p));
  return out.length <= SHARE_MAX ? out : null;
}

/** Checks one unique, known id list. */
function validIds(x: unknown, known: string[], max: number): x is string[] {
  if (!Array.isArray(x) || x.length < 1 || x.length > max) return false;
  const seen = new Set<string>();
  for (const id of x) {
    if (typeof id !== 'string' || !known.includes(id) || seen.has(id)) return false;
    seen.add(id);
  }
  return true;
}

/** Trims a first name to NAME_MAX characters. Empty is allowed: the vote then has no name. */
export function cleanName(raw: unknown): string {
  return typeof raw === 'string' ? Array.from(raw.trim()).slice(0, NAME_MAX).join('') : '';
}

/** Checks a decoded payload field by field. Anything unexpected gives null. */
export function checkShare(x: unknown, known: string[]): Share | null {
  if (!x || typeof x !== 'object') return null;
  const p = x as Record<string, unknown>;
  if (p.v !== 1) return null;
  if (p.k === 'l' && validIds(p.ids, known, MAX_FLATS)) return { v: 1, k: 'l', ids: [...p.ids] };
  if (p.k === 'v' && typeof p.n === 'string' && p.n.length <= NAME_MAX * 4 && validIds(p.o, known, MAX_FLATS)) {
    return { v: 1, k: 'v', n: cleanName(p.n), o: [...p.o] };
  }
  return null;
}

/** Reads a link value (the d= part). Null when it is missing, broken, too long or not ours. */
export function decodeShare(raw: string | null | undefined, known: string[]): Share | null {
  if (!raw || raw.length > SHARE_MAX) return null;
  const text = fromBase64Url(raw);
  if (text === null) return null;
  try {
    return checkShare(JSON.parse(text), known);
  } catch {
    return null;
  }
}

/** Takes the payload out of a pasted link, or a bare payload. Null when nothing usable is there. */
export function payloadFrom(pasted: string): string | null {
  const text = pasted.trim();
  const m = text.match(/[?&#]d=([A-Za-z0-9_-]+)/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]+$/.test(text) ? text : null;
}

/** Ranked points: first place gets as many points as there are flats, and so on down to one. */
export function tally(votes: VoteShare[], ids: string[]): { id: string; points: number; firsts: number }[] {
  const rows = ids.map((id) => ({ id, points: 0, firsts: 0 }));
  for (const v of votes) {
    v.o.forEach((id, i) => {
      const row = rows.find((r) => r.id === id);
      if (!row) return;
      row.points += v.o.length - i;
      if (i === 0) row.firsts += 1;
    });
  }
  return rows.sort((a, b) => b.points - a.points || b.firsts - a.firsts || ids.indexOf(a.id) - ids.indexOf(b.id));
}

/** Adds a vote. A new vote from the same name replaces the old one. The list keeps at most MAX_VOTES. */
export function addVote(votes: VoteShare[], vote: VoteShare): VoteShare[] {
  const rest = votes.filter((v) => v.n !== vote.n);
  return [...rest, vote].slice(-MAX_VOTES);
}

/** Moves one flat up (-1) or down (+1) in a ranking. Out of range moves change nothing. */
export function moveItem(ids: string[], i: number, dir: -1 | 1): string[] {
  const j = i + dir;
  if (i < 0 || i >= ids.length || j < 0 || j >= ids.length) return ids;
  const out = [...ids];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Stored votes that still pass the checks. Anything else in storage is dropped. */
export function cleanVotes(x: unknown, known: string[]): VoteShare[] {
  if (!Array.isArray(x)) return [];
  return x.map((v) => checkShare(v, known)).filter((v): v is VoteShare => !!v && v.k === 'v').slice(-MAX_VOTES);
}
