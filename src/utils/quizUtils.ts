/**
 * クイズ生成で使う純粋関数群。
 * React Native / AsyncStorage に依存しないため単体テストしやすい。
 */

export function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** text 中の name をすべて placeholder に置き換える（答えの伏せ字用）。 */
export function maskAnswer(
  text: string,
  masks: { name: string; placeholder: string }[]
): string {
  let result = text;
  for (const { name, placeholder } of masks) {
    if (!name) continue;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(new RegExp(escaped, 'g'), placeholder);
  }
  return result;
}

/** 数値を伏せる（hard 難易度用）。例: "100/150" -> "?/?"、"1.5秒" -> "?秒" */
export function maskNumbers(text: string): string {
  return text.replace(/\d+(?:\.\d+)?/g, '?');
}

/**
 * pool から exclude を除いた誤答候補を count 個選ぶ。
 * pool 内の重複は除去し、選択肢同士が被らないようにする。
 */
export function pickDistractors(pool: string[], exclude: string, count = 3): string[] {
  const candidates = [...new Set(pool)].filter((s) => s !== exclude);
  return shuffle(candidates).slice(0, count);
}
