import { motion } from 'framer-motion';
import { useAchievements } from '@/hooks/useAchievements';
import type { Achievement, AchievementCategory, AchievementRarity } from '@/types';

const CATEGORY_LABELS: Record<AchievementCategory, { title: string; icon: string }> = {
  mastery: { title: 'Mastery', icon: '🎯' },
  consistency: { title: 'Consistency', icon: '📅' },
  exploration: { title: 'Exploration', icon: '🧭' },
  hidden: { title: 'Hidden', icon: '🔮' },
};

const RARITY_STYLES: Record<AchievementRarity, string> = {
  common: 'border-text-muted/30',
  rare: 'border-accent/40',
  epic: 'border-purple/40',
  legendary: 'border-score-orange/40',
};

const RARITY_LABEL_STYLES: Record<AchievementRarity, string> = {
  common: 'text-text-muted',
  rare: 'text-accent',
  epic: 'text-purple',
  legendary: 'text-score-orange',
};

export function AchievementsPage() {
  const { unlockedIds, getVisibleAchievements } = useAchievements();
  const visible = getVisibleAchievements();

  const categories = ['mastery', 'consistency', 'exploration', 'hidden'] as AchievementCategory[];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-8"
    >
      <div>
        <h1 className="font-display text-2xl font-bold">Achievements</h1>
        <p className="mt-1 text-base text-text-secondary">
          {unlockedIds.length} of {visible.length} unlocked
        </p>
      </div>

      {categories.map((cat) => {
        const badges = visible.filter((a) => a.category === cat);
        if (badges.length === 0) return null;

        return (
          <div key={cat}>
            <div className="mb-3 flex items-center gap-2">
              <span>{CATEGORY_LABELS[cat].icon}</span>
              <h2 className="font-display text-lg font-semibold">{CATEGORY_LABELS[cat].title}</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {badges.map((badge, i) => (
                <BadgeCard
                  key={badge.id}
                  badge={badge}
                  unlocked={unlockedIds.includes(badge.id)}
                  index={i}
                />
              ))}
            </div>
          </div>
        );
      })}
    </motion.div>
  );
}

function BadgeCard({
  badge,
  unlocked,
  index,
}: {
  badge: Achievement;
  unlocked: boolean;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`rounded-xl border p-4 transition-colors ${
        unlocked
          ? `bg-bg-card ${RARITY_STYLES[badge.rarity]}`
          : 'border-border bg-bg-card-alt opacity-50'
      }`}
    >
      <div className="text-2xl">{unlocked ? badge.icon : '🔒'}</div>
      <div className="mt-2 text-base font-semibold">
        {unlocked || !badge.isHidden ? badge.title : '???'}
      </div>
      <div className="mt-0.5 text-sm text-text-muted">
        {unlocked || !badge.isHidden ? badge.description : 'Hidden achievement'}
      </div>
      <div className={`mt-2 text-sm font-medium uppercase ${RARITY_LABEL_STYLES[badge.rarity]}`}>
        {badge.rarity}
      </div>
    </motion.div>
  );
}
