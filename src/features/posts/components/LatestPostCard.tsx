import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import { getImageUrl } from '@/core/cms/image';
import { useLatestPost } from '@/features/posts/useLatestPost';
import { Banner } from '@/shared/components/Banner';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '@/shared/theme';

const CARD_MAX_WIDTH = 500;

export function LatestPostCard() {
  const { data: post, isLoading, errorMessage } = useLatestPost();

  if (isLoading) return <ActivityIndicator color={COLORS.primary} />;
  if (errorMessage) return <Banner message={errorMessage} />;
  if (!post) return null;

  return (
    <View style={styles.card}>
      {post.coverImageUrl ? (
        <Image source={{ uri: getImageUrl(post.coverImageUrl, CARD_MAX_WIDTH) }} style={styles.cover} />
      ) : null}
      <View style={styles.body}>
        {post.date ? <Text style={styles.date}>{new Date(post.date).toLocaleDateString('it-IT')}</Text> : null}
        <Text style={styles.title}>{post.title}</Text>
        <Text style={styles.excerpt} numberOfLines={3}>
          {post.excerpt}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: CARD_MAX_WIDTH,
    overflow: 'hidden',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
  },
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: COLORS.background,
  },
  body: {
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  date: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  title: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  excerpt: {
    fontSize: FONT_SIZE.md,
    color: COLORS.textSecondary,
  },
});
