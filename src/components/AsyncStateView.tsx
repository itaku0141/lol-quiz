import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../theme/colors';

type Props =
  | { status: 'loading'; message?: string }
  | { status: 'error'; message: string; onRetry?: () => void };

/** ローディング／エラー表示の共通コンポーネント。 */
export default function AsyncStateView(props: Props) {
  if (props.status === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
        {props.message ? <Text style={styles.text}>{props.message}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.center}>
      <Text style={styles.text}>{props.message}</Text>
      {props.onRetry ? (
        <TouchableOpacity style={styles.retryButton} onPress={props.onRetry} activeOpacity={0.8}>
          <Text style={styles.retryText}>再試行</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  text: {
    color: Colors.textDim,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  retryButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  retryText: {
    color: Colors.background,
    fontWeight: '700',
  },
});
