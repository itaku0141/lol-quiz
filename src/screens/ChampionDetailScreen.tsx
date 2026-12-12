import { RouteProp } from '@react-navigation/native';
import { Image } from 'expo-image';
import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStateView from '../components/AsyncStateView';
import { useAsyncData } from '../hooks/useAsyncData';
import { getChampionDetail } from '../services/dataDragon';
import { Colors } from '../theme/colors';
import { RootStackParamList } from '../types/navigation';
import { ChampionDetail, ChampionSkillInfo } from '../types/champion';

type Props = {
  route: RouteProp<RootStackParamList, 'ChampionDetail'>;
};

const SLOT_LABELS = ['パッシブ', 'Q', 'W', 'E', 'R'] as const;

function SkillCard({ skill, slot }: { skill: ChampionSkillInfo; slot: string }) {
  return (
    <View style={styles.skillCard}>
      <View style={styles.skillHeader}>
        <View style={styles.slotBadge}>
          <Text style={styles.slotLabel}>{slot}</Text>
        </View>
        <Image
          source={{ uri: skill.iconUrl }}
          style={styles.skillIcon}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
        <Text style={styles.skillName}>{skill.name}</Text>
      </View>
      <Text style={styles.skillDescription}>{skill.description}</Text>
    </View>
  );
}

export default function ChampionDetailScreen({ route }: Props) {
  const { championId } = route.params;

  const { state, reload } = useAsyncData<ChampionDetail>(
    () => getChampionDetail(championId),
    'データの読み込みに失敗しました',
    [championId]
  );

  if (state.status === 'loading') {
    return <AsyncStateView status="loading" />;
  }

  if (state.status === 'error') {
    return <AsyncStateView status="error" message={state.message} onRetry={reload} />;
  }

  const detail = state.data;

  const allSkills = [detail.passive, ...detail.spells];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <Image
            source={{ uri: detail.passive.iconUrl }}
            style={styles.heroIcon}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
          <View style={styles.heroText}>
            <Text style={styles.heroName}>{detail.name}</Text>
            <Text style={styles.heroTitle}>{detail.title}</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>スキル</Text>

        {allSkills.map((skill, index) => (
          <SkillCard key={skill.id} skill={skill} slot={SLOT_LABELS[index]} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    padding: 16,
    gap: 12,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 4,
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: Colors.border,
  },
  heroText: {
    flex: 1,
    gap: 4,
  },
  heroName: {
    color: Colors.accent,
    fontSize: 22,
    fontWeight: '800',
  },
  heroTitle: {
    color: Colors.textDim,
    fontSize: 13,
  },
  sectionLabel: {
    color: Colors.textDim,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  skillCard: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  skillHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  slotBadge: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotLabel: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  skillIcon: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: Colors.border,
  },
  skillName: {
    flex: 1,
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  skillDescription: {
    color: Colors.textDim,
    fontSize: 13,
    lineHeight: 20,
  },
});
