import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHAMPION_LANES } from '../data/championLanes';
import { ChampionDetail, ChampionSummary } from '../types/champion';
import { stripHtml } from '../utils/stripHtml';

const BASE = 'https://ddragon.leagueoflegends.com';

// 並列呼び出し時の重複リクエストを防ぐ in-flight キャッシュ (A5)
let _versionPromise: Promise<string> | null = null;
// 解決済みバージョンのメモ化。パッチ更新はアプリ再起動時に取り込む
let _cachedVersion: string | null = null;

async function fetchLatestVersion(): Promise<string> {
  if (_cachedVersion) return _cachedVersion;
  if (!_versionPromise) {
    _versionPromise = fetch(`${BASE}/api/versions.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`); // A1
        return res.json() as Promise<string[]>;
      })
      .then((versions) => {
        _cachedVersion = versions[0];
        return versions[0];
      })
      .finally(() => { _versionPromise = null; });
  }
  return _versionPromise;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`); // A1
  return res.json() as Promise<T>;
}

async function safeParse<T>(json: string, cacheKey: string): Promise<T | null> {
  try {
    return JSON.parse(json) as T; // A2: 破損時は null を返して呼び元が再フェッチ
  } catch {
    await AsyncStorage.removeItem(cacheKey).catch(() => {});
    return null;
  }
}

/**
 * バージョン付きキャッシュの共通処理。
 * キャッシュのバージョンが最新と一致すればそれを返し、
 * そうでなければ fetcher(version) で取得してキャッシュを更新する。
 */
async function getVersionedCached<T>(
  cacheKey: string,
  versionKey: string,
  fetcher: (version: string) => Promise<T>
): Promise<T> {
  const latest = await fetchLatestVersion();
  const [cachedVersion, cachedData] = await Promise.all([
    AsyncStorage.getItem(versionKey),
    AsyncStorage.getItem(cacheKey),
  ]);

  if (cachedVersion === latest && cachedData) {
    const parsed = await safeParse<T>(cachedData, cacheKey);
    if (parsed) return parsed;
  }

  const data = await fetcher(latest);

  await AsyncStorage.multiSet([
    [versionKey, latest],
    [cacheKey, JSON.stringify(data)],
  ]).catch(() => {}); // A3: キャッシュ書き込み失敗は無視して続行

  return data;
}

export async function getChampions(): Promise<ChampionSummary[]> {
  return getVersionedCached<ChampionSummary[]>(
    'ddragon_champions',
    'ddragon_version_v2',
    async (latest) => {
      const json = await fetchJson<{
        data: Record<string, {
          id: string;
          key: string;
          name: string;
          title: string;
          tags: string[];
          image: { full: string };
        }>;
      }>(`${BASE}/cdn/${latest}/data/ja_JP/champion.json`);

      return Object.values(json.data)
        .map((c) => ({
          id: c.id,
          key: c.key,
          name: c.name,
          title: c.title,
          iconUrl: `${BASE}/cdn/${latest}/img/champion/${c.image.full}`,
          tags: c.tags,
          lanes: CHAMPION_LANES[c.id] ?? [],
        }))
        .sort((a, b) => a.name.localeCompare(b.name, 'ja'));
    }
  );
}

export type ItemInfo = {
  id: string;
  name: string;
  description: string;
};

export type RuneInfo = {
  id: number;
  key: string;
  name: string;
  shortDesc: string;
};

export async function getItems(): Promise<ItemInfo[]> {
  return getVersionedCached<ItemInfo[]>(
    'ddragon_items',
    'ddragon_items_version',
    async (latest) => {
      const json = await fetchJson<{
        data: Record<string, {
          name: string;
          description: string;
          hideFromAll?: boolean;
          maps: Record<string, boolean>;
          gold: { purchasable: boolean };
        }>;
      }>(`${BASE}/cdn/${latest}/data/ja_JP/item.json`);

      return Object.entries(json.data)
        .filter(([, item]) =>
          item.gold.purchasable &&
          !item.hideFromAll &&
          item.maps['11'] === true
        )
        .map(([id, item]) => ({
          id,
          name: item.name,
          description: item.description,
        }));
    }
  );
}

export async function getRunes(): Promise<RuneInfo[]> {
  return getVersionedCached<RuneInfo[]>(
    'ddragon_runes',
    'ddragon_runes_version',
    async (latest) => {
      const paths = await fetchJson<{
        slots: {
          runes: { id: number; key: string; name: string; shortDesc: string }[];
        }[];
      }[]>(`${BASE}/cdn/${latest}/data/ja_JP/runesReforged.json`);

      return paths.flatMap((path) =>
        path.slots.flatMap((slot) =>
          slot.runes.map((rune) => ({
            id: rune.id,
            key: rune.key,
            name: rune.name,
            shortDesc: rune.shortDesc,
          }))
        )
      );
    }
  );
}

export async function getChampionDetail(championId: string): Promise<ChampionDetail> {
  // キャッシュキーにバージョンを含め、パッチ更新後は古い説明を返さない。
  // 旧キー (ddragon_champion_<id>) のキャッシュは参照されなくなる。
  const version = await fetchLatestVersion();
  const cacheKey = `ddragon_champion_${version}_${championId}`;
  const cached = await AsyncStorage.getItem(cacheKey);
  if (cached) {
    const parsed = await safeParse<ChampionDetail>(cached, cacheKey);
    if (parsed) return parsed;
  }

  const json = await fetchJson<{
    data: Record<string, {
      id: string;
      name: string;
      title: string;
      passive: { name: string; description: string; image: { full: string } };
      spells: { id: string; name: string; description: string; image: { full: string } }[];
    }>;
  }>(`${BASE}/cdn/${version}/data/ja_JP/champion/${championId}.json`);
  const raw = json.data[championId];

  const detail: ChampionDetail = {
    id: raw.id,
    name: raw.name,
    title: raw.title,
    passive: {
      id: raw.passive.image.full,
      name: raw.passive.name,
      description: stripHtml(raw.passive.description),
      iconUrl: `${BASE}/cdn/${version}/img/passive/${raw.passive.image.full}`,
    },
    spells: raw.spells.slice(0, 4).map((spell) => ({
      id: spell.id,
      name: spell.name,
      description: stripHtml(spell.description),
      iconUrl: `${BASE}/cdn/${version}/img/spell/${spell.image.full}`,
    })) as ChampionDetail['spells'],
  };

  await AsyncStorage.setItem(cacheKey, JSON.stringify(detail)).catch(() => {}); // A3
  return detail;
}
