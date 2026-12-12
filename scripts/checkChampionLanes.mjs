#!/usr/bin/env node
/**
 * src/data/championLanes.ts の不足・余分を検出するスクリプト。
 *
 * Data Dragon の最新チャンピオン一覧と CHAMPION_LANES のキーを突き合わせ、
 * - レーン未登録のチャンピオン（新チャンピオン追加時の漏れ）
 * - 存在しないチャンピオンのキー（削除・リネーム漏れ）
 * を報告する。不足がある場合は終了コード 1。
 *
 * 使い方（Node.js 18 以上、追加依存なし）:
 *   npm run check:lanes
 *   # または
 *   node scripts/checkChampionLanes.mjs
 */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://ddragon.leagueoflegends.com';
const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
  return res.json();
}

async function main() {
  const source = await readFile(join(rootDir, 'src/data/championLanes.ts'), 'utf8');
  // "  Aatrox:        ['top']," のような行からキーを抽出する
  const registered = new Set(
    [...source.matchAll(/^\s{2}([A-Za-z0-9]+):\s*\[/gm)].map((m) => m[1])
  );
  if (registered.size === 0) {
    throw new Error('championLanes.ts からキーを抽出できませんでした');
  }

  const versions = await fetchJson(`${BASE}/api/versions.json`);
  const version = versions[0];
  const championJson = await fetchJson(
    `${BASE}/cdn/${version}/data/ja_JP/champion.json`
  );
  const champions = Object.values(championJson.data);

  const missing = champions.filter((c) => !registered.has(c.id));
  const extra = [...registered].filter(
    (id) => !champions.some((c) => c.id === id)
  );

  console.log(`Data Dragon version: ${version}`);
  console.log(`チャンピオン総数: ${champions.length} / 登録済み: ${registered.size}`);

  if (missing.length > 0) {
    console.log('\nレーン未登録のチャンピオン（championLanes.ts への追加が必要）:');
    for (const c of missing) {
      console.log(`  ${c.id}: [], // ${c.name}`);
    }
  }
  if (extra.length > 0) {
    console.log('\n存在しないチャンピオンのキー（削除を検討）:');
    for (const id of extra) {
      console.log(`  ${id}`);
    }
  }

  if (missing.length === 0 && extra.length === 0) {
    console.log('\n不足・余分はありません。');
  }

  process.exitCode = missing.length > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
