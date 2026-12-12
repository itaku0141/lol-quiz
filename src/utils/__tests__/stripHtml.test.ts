import { describe, expect, it } from 'vitest';
import { stripHtml } from '../stripHtml';

describe('stripHtml', () => {
  it('タグを除去する', () => {
    expect(stripHtml('<b>太字</b>と<span>通常</span>')).toBe('太字と通常');
  });

  it('<br> を改行に変換する', () => {
    expect(stripHtml('1行目<br>2行目<br/>3行目')).toBe('1行目\n2行目\n3行目');
  });

  it('HTMLエンティティをデコードする', () => {
    expect(stripHtml('a&nbsp;b &lt;tag&gt; &amp; c')).toBe('a b <tag> & c');
  });

  it('前後の空白を trim する', () => {
    expect(stripHtml('  <p>本文</p>  ')).toBe('本文');
  });
});
