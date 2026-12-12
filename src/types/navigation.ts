import { QuizCategory, QuizDifficulty, QuizQuestion } from './quiz';

export type RootStackParamList = {
  Home: undefined;
  Quiz: {
    category: QuizCategory;
    difficulty: QuizDifficulty;
    reviewQuestions?: QuizQuestion[];
  };
  Result: {
    score: number;
    total: number;
    category: QuizCategory;
    difficulty: QuizDifficulty;
    wrongQuestions: QuizQuestion[];
  };
  ChampionList: undefined;
  ChampionDetail: { championId: string; championName: string };
};
