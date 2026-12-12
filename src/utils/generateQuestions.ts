import { getChampionDetail, getChampions, getItems, getRunes} from '../services/dataDragon';
import { QuizCategory, QuizDifficulty, QuizQuestion} from '../types/quiz';
import { maskAnswer, maskNumbers, pickDistractors, shuffle} from './quizUtils';
import { stripHtml} from './stripHtml';

/**
* 難易度ごとの出題仕様:
* - easy: 3択。スキル系はチャンピオン名を伏せない（文中に出ればヒントになる）
* - medium: 4択。答えに関する名前をすべて伏せる（従来仕様）
* - hard: 5択。名前に加えて説明文中の数値も伏せる
*/
const DISTRACTOR_COUNT: Record<QuizDifficulty, number> = {
easy: 2,
medium: 3,
hard: 4,
};

function applyDifficultyMask(
description: string,
difficulty: QuizDifficulty
): string {
return difficulty === 'hard'? maskNumbers(description): description;
}

async function generateSkillQuestions(
category: 'skill' | 'ultimate' | 'passive',
difficulty: QuizDifficulty,
count: number
): Promise<QuizQuestion[]> {
const allChampions = await getChampions();
const selected = shuffle(allChampions).slice(0, Math.min(25, allChampions.length));

const results = await Promise.allSettled(selected.map((c) => getChampionDetail(c.id)));
const details = results
.filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof getChampionDetail>>> => r.status === 'fulfilled')
.map((r) => r.value);

type SkillEntry = { championName: string; skillName: string; description: string; slot: 'Q' | 'W' | 'E' | 'R' | 'P'};

const buildEntry = (
championName: string,
skillName: string,
rawDescription: string,
slot: SkillEntry['slot']
): SkillEntry => {
const masks = [{ name: skillName, placeholder: ''}];
if (difficulty!== 'easy') {
masks.unshift({ name: championName, placeholder: ''});
}
return {
championName,
skillName,
description: applyDifficultyMask(maskAnswer(rawDescription, masks), difficulty),
slot,
};
};

const pool: SkillEntry[] = [];
for (const detail of details) {
if (category === 'passive') {
pool.push(buildEntry(detail.name, detail.passive.name, detail.passive.description, 'P'));
} else if (category === 'ultimate') {
if (detail.spells.length < 4) continue;
const spell = detail.spells[3];
pool.push(buildEntry(detail.name, spell.name, spell.description, 'R'));
} else {
const slots = ['Q', 'W', 'E'] as const;
detail.spells.slice(0, 3).forEach((spell, i) => {
pool.push(buildEntry(detail.name, spell.name, spell.description, slots[i]));
});
}
}

const namePool = pool.map((e) => `${e.championName} / ${e.skillName}`);
const questions = shuffle(pool).slice(0, count);

return questions.map((entry, i) => {
const correctChoice = `${entry.championName} / ${entry.skillName}`;
const distractors = pickDistractors(namePool, correctChoice, DISTRACTOR_COUNT[difficulty]);
return {
id: `${category}_${i}_${entry.championName}`,
meta: {
category,
championName: entry.championName,
skillSlot: entry.slot,
skillName: entry.skillName,
},
description: entry.description,
difficulty,
choices: shuffle([correctChoice,...distractors]),
correctChoice,
};
});
}

async function generateItemQuestions(
difficulty: QuizDifficulty,
count: number
): Promise<QuizQuestion[]> {
const allItems = await getItems();
const pool = shuffle(allItems).slice(0, Math.min(50, allItems.length));
const selected = pool.slice(0, count);
const namePool = pool.map((item) => item.name);

return selected.map((item, i) => {
const distractors = pickDistractors(namePool, item.name, DISTRACTOR_COUNT[difficulty]);
const description = maskAnswer(stripHtml(item.description), [
{ name: item.name, placeholder: ''},
]);
return {
id: `item_${i}_${item.id}`,
meta: { category: 'item' as const, itemName: item.name},
description: applyDifficultyMask(description, difficulty),
difficulty,
choices: shuffle([item.name,...distractors]),
correctChoice: item.name,
};
});
}

async function generateRuneQuestions(
difficulty: QuizDifficulty,
count: number
): Promise<QuizQuestion[]> {
const allRunes = await getRunes();
const pool = shuffle(allRunes);
const selected = pool.slice(0, count);
const namePool = pool.map((r) => r.name);

return selected.map((rune, i) => {
const distractors = pickDistractors(namePool, rune.name, DISTRACTOR_COUNT[difficulty]);
const description = maskAnswer(stripHtml(rune.shortDesc), [
{ name: rune.name, placeholder: ''},
]);
return {
id: `rune_${i}_${rune.key}`,
meta: { category: 'rune' as const, runeName: rune.name},
description: applyDifficultyMask(description, difficulty),
difficulty,
choices: shuffle([rune.name,...distractors]),
correctChoice: rune.name,
};
});
}

export async function generateQuestions(
category: QuizCategory,
difficulty: QuizDifficulty = 'medium',
count = 10
): Promise<QuizQuestion[]> {
switch (category) {
case 'skill':
case 'ultimate':
case 'passive':
return generateSkillQuestions(category, difficulty, count);
case 'item':
return generateItemQuestions(difficulty, count);
case 'rune':
return generateRuneQuestions(difficulty, count);
}
}
