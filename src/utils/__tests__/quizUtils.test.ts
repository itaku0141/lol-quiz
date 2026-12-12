import { describe, expect, it} from 'vitest';
import { maskAnswer, maskNumbers, pickDistractors, shuffle} from '../quizUtils';

describe('shuffle', () => {
it('元の配列を変更せず、要素を保持する', () => {
const input = [1, 2, 3, 4, 5];
const result = shuffle(input);
expect(input).toEqual([1, 2, 3, 4, 5]);
expect([...result].sort()).toEqual([1, 2, 3, 4, 5]);
});
});

describe('maskAnswer', () => {
it('名前の全出現箇所を伏せる', () => {
const text = 'アーリはアーリのスキルを使う';
const result = maskAnswer(text, [{ name: 'アーリ', placeholder: ''}]);
expect(result).toBe('はのスキルを使う');
});

it('複数のマスクを順に適用する', () => {
const result = maskAnswer('アーリのオーブ', [
{ name: 'アーリ', placeholder: ''},
{ name: 'オーブ', placeholder: ''},
]);
expect(result).toBe('の');
});

it('正規表現の特殊文字を含む名前でも壊れない', () => {
const result = maskAnswer('a+b (test) a+b', [
{ name: 'a+b (test)', placeholder: 'X'},
]);
expect(result).toBe('X a+b');
});

it('空の名前は無視する', () => {
expect(maskAnswer('abc', [{ name: '', placeholder: 'X'}])).toBe('abc');
});
});

describe('maskNumbers', () => {
it('整数・小数・スラッシュ区切りの数値を伏せる', () => {
expect(maskNumbers('100/150/200のダメージ')).toBe('?/?/?のダメージ');
expect(maskNumbers('1.5秒間スタン')).toBe('?秒間スタン');
expect(maskNumbers('数値なし')).toBe('数値なし');
});
});

describe('pickDistractors', () => {
it('正解を除外して指定個数返す', () => {
const result = pickDistractors(['a', 'b', 'c', 'd', 'e'], 'a', 3);
expect(result).toHaveLength(3);
expect(result).not.toContain('a');
});

it('pool 内の重複で選択肢が被らない', () => {
const result = pickDistractors(['a', 'b', 'b', 'b', 'c'], 'a', 3);
expect(new Set(result).size).toBe(result.length);
expect(result.sort()).toEqual(['b', 'c']);
});

it('候補が足りなければある分だけ返す', () => {
expect(pickDistractors(['a', 'b'], 'a', 3)).toEqual(['b']);
expect(pickDistractors(['a'], 'a', 3)).toEqual([]);
});
});
