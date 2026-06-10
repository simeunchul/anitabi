/** 가타카나 → 히라가나 변환 (kuromoji 읽기는 가타카나로 나오므로 후리가나 표시용으로 변환) */
export function kataToHira(s: string): string {
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c !== undefined && c >= 0x30a1 && c <= 0x30f6) {
      out += String.fromCodePoint(c - 0x60);
    } else {
      out += ch;
    }
  }
  return out;
}
