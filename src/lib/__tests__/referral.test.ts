import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../sanitize', () => ({
  sanitizeLetterHtml: (html: string) => html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, ''),
  stripHtml: (html: string) => html.replace(/<[^>]*>/g, '').trim(),
}));

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  },
  configurable: true,
});

import { demoStore } from '../demoStore';
import { getEffectiveLimits } from '../planLimits';

describe('Referral Program', () => {
  beforeEach(() => {
    store.clear();
  });

  it('adds bonusLetterSlots to free max_letters limit and preserves unlimited', () => {
    const freeWithBonus = getEffectiveLimits(null, 2);
    expect(freeWithBonus.max_letters).toBe(5);

    const unlimitedWithBonus = getEffectiveLimits(
      {
        id: 'sub-1',
        user_id: 'u-1',
        plan_id: 'p-plus',
        status: 'active',
        starts_at: new Date().toISOString(),
        ends_at: new Date(Date.now() + 86_400_000).toISOString(),
        created_at: new Date().toISOString(),
        plan: {
          id: 'p-plus',
          name: 'Dearly Plus',
          code: 'premium',
          price: 20000,
          currency: 'IDR',
          is_active: true,
          feature_limits: {
            max_letters: -1,
            max_photos_per_letter: 12,
            max_voice_seconds: 300,
            custom_music_upload: true,
            premium_templates: true,
            scheduled_send: true,
            password_protection: true,
          },
        },
      },
      3
    );
    expect(unlimitedWithBonus.max_letters).toBe(-1);
  });

  it('awards +1 slot to both users, blocks self-referral, and grants 7-day Plus on 3rd referral', async () => {
    const referrer = await demoStore.signUp('ref@dearly.app', 'secret123', 'Referrer', 'id');
    const summary0 = await demoStore.getMyReferralSummary();
    expect(summary0.referral_code).toMatch(/^DEAR-[A-Z0-9]{6}$/);

    // Cannot self-refer
    await expect(demoStore.applyReferralCode(summary0.referral_code)).rejects.toThrow();

    // Friend 1
    await demoStore.signUp('f1@dearly.app', 'secret123', 'Friend 1', 'id');
    const res1 = await demoStore.applyReferralCode(summary0.referral_code);
    expect(res1.bonus_slots_awarded).toBe(1);
    expect(res1.plus_days_awarded).toBe(0);

    // Cannot apply twice
    await expect(demoStore.applyReferralCode(summary0.referral_code)).rejects.toThrow();

    // Friend 2
    await demoStore.signUp('f2@dearly.app', 'secret123', 'Friend 2', 'id');
    const res2 = await demoStore.applyReferralCode(summary0.referral_code);
    expect(res2.plus_days_awarded).toBe(0);

    // Friend 3 -> triggers 7 days Dearly Plus milestone for referrer
    await demoStore.signUp('f3@dearly.app', 'secret123', 'Friend 3', 'id');
    const res3 = await demoStore.applyReferralCode(summary0.referral_code);
    expect(res3.plus_days_awarded).toBe(7);

    // Check referrer's summary & active subscription
    await demoStore.signIn('ref@dearly.app', 'secret123');
    const summaryAfter = await demoStore.getMyReferralSummary();
    expect(summaryAfter.total_referred).toBe(3);
    expect(summaryAfter.bonus_letter_slots).toBe(3);
    expect(summaryAfter.total_plus_days_earned).toBe(7);
    expect(summaryAfter.next_plus_milestone_progress).toBe(0);

    const sub = await demoStore.getUserSubscription(referrer.id);
    expect(sub?.status).toBe('active');
    expect(sub?.plan?.code).toBe('premium');
  });
});
