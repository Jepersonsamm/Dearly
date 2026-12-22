import { Subscription, SubscriptionPlan } from '@/types';

export const FREE_FEATURE_LIMITS: SubscriptionPlan['feature_limits'] = {
  max_letters: 3,
  max_photos_per_letter: 2,
  max_voice_seconds: 60,
  custom_music_upload: false,
  premium_templates: false,
  scheduled_send: false,
  password_protection: true,
};

export function isSubscriptionActive(subscription: Subscription | null | undefined): boolean {
  if (!subscription || subscription.status !== 'active') return false;
  if (!subscription.ends_at) return true;
  return new Date(subscription.ends_at).getTime() > Date.now();
}

export function isPlusSubscription(subscription: Subscription | null | undefined): boolean {
  return isSubscriptionActive(subscription) && subscription?.plan?.code === 'premium';
}

export function getEffectiveLimits(
  subscription: Subscription | null | undefined,
  bonusLetterSlots = 0
): SubscriptionPlan['feature_limits'] {
  const base =
    isSubscriptionActive(subscription) && subscription?.plan?.feature_limits
      ? { ...FREE_FEATURE_LIMITS, ...subscription.plan.feature_limits }
      : { ...FREE_FEATURE_LIMITS };

  const safeBonus = Math.max(0, Number(bonusLetterSlots) || 0);
  if (base.max_letters >= 0 && safeBonus > 0) {
    base.max_letters += safeBonus;
  }
  return base;
}
