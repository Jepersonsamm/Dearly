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

import { DEFAULT_DESIGN_CONFIG, demoStore } from '../demoStore';

describe('Dearly PRD acceptance criteria (demoStore)', () => {
  beforeEach(() => {
    store.clear();
  });

  it('prevents user B from accessing or modifying user A draft', async () => {
    const userA = await demoStore.signUp('a@dearly.app', 'secret123', 'User A', 'id');
    const draft = await demoStore.createLetter(userA.id, {
      title: 'Private Draft',
      recipient_name: 'Someone',
      content: '<p>Secret</p>',
      design_config: DEFAULT_DESIGN_CONFIG,
    });

    const userB = await demoStore.signUp('b@dearly.app', 'secret123', 'User B', 'id');
    const fetchedByB = await demoStore.getLetter(userB.id, draft.id);
    expect(fetchedByB).toBeNull();

    await expect(
      demoStore.updateLetter(userB.id, draft.id, { title: 'Hacked' })
    ).rejects.toThrow();
  });

  it('blocks draft letters from public access and enforces password gate without leaking content', async () => {
    const user = await demoStore.signUp('writer@dearly.app', 'secret123', 'Writer', 'id');
    const letter = await demoStore.createLetter(user.id, {
      title: 'Protected Love Letter',
      recipient_name: 'Mira',
      content: '<p>Top secret feelings</p>',
      design_config: DEFAULT_DESIGN_CONFIG,
    });

    const published = await demoStore.publishLetter(user.id, {
      letterId: letter.id,
      password: 'mira-password',
      maxViews: 1,
    });

    const gate = await demoStore.getPublicLetter(published.shareToken);
    expect(gate.requiresPassword).toBe(true);
    expect(gate.letter).toBeUndefined();

    await expect(
      demoStore.unlockPublicLetter(published.shareToken, 'wrong-password')
    ).rejects.toThrow('invalid_password');

    const unlocked = await demoStore.unlockPublicLetter(published.shareToken, 'mira-password');
    expect(unlocked.letter?.content).toContain('Top secret feelings');

    // Second open must fail because maxViews = 1
    await expect(demoStore.getPublicLetter(published.shareToken)).rejects.toThrow(
      'max_views_reached'
    );
  });

  it('blocks expired or disabled letters from opening', async () => {
    const user = await demoStore.signUp('exp@dearly.app', 'secret123', 'Writer', 'id');
    const letter = await demoStore.createLetter(user.id, {
      title: 'Expiring Letter',
      recipient_name: 'Budi',
      content: '<p>Hello</p>',
      design_config: DEFAULT_DESIGN_CONFIG,
    });

    const published = await demoStore.publishLetter(user.id, {
      letterId: letter.id,
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    });

    await expect(demoStore.getPublicLetter(published.shareToken)).rejects.toThrow('expired');
  });

  it('enforces Free plan limits and unlocks features after upgrading to Dearly Plus', async () => {
    const user = await demoStore.signUp('free@dearly.app', 'secret123', 'Free User', 'id');

    // Free user cannot use premium template, premium music, or scheduled send
    await expect(
      demoStore.createLetter(user.id, {
        title: 'Plus Template',
        recipient_name: 'Sari',
        content: '<p>Hi</p>',
        template_id: 'tpl-midnight',
        design_config: DEFAULT_DESIGN_CONFIG,
      })
    ).rejects.toThrow();

    await expect(
      demoStore.createLetter(user.id, {
        title: 'Plus Track',
        recipient_name: 'Sari',
        content: '<p>Hi</p>',
        music_track_id: 'trk-midnight-lullaby',
        design_config: DEFAULT_DESIGN_CONFIG,
      })
    ).rejects.toThrow();

    let lastLetterId = '';
    for (let i = 0; i < 3; i++) {
      const created = await demoStore.createLetter(user.id, {
        title: `Letter ${i + 1}`,
        recipient_name: 'Sari',
        content: '<p>Hi</p>',
        design_config: DEFAULT_DESIGN_CONFIG,
      });
      lastLetterId = created.id;
    }

    // 4th letter blocked for Free
    await expect(
      demoStore.createLetter(user.id, {
        title: 'Letter 4',
        recipient_name: 'Sari',
        content: '<p>Hi</p>',
        design_config: DEFAULT_DESIGN_CONFIG,
      })
    ).rejects.toThrow();

    // Scheduled send blocked for Free
    await expect(
      demoStore.publishLetter(user.id, {
        letterId: lastLetterId,
        scheduledAt: new Date(Date.now() + 3600_000).toISOString(),
      })
    ).rejects.toThrow();

    // Upgrade to Dearly Plus unlocks everything
    await demoStore.simulateUpgradePremium(user.id);
    const payments = await demoStore.listUserPayments(user.id);
    expect(payments).toHaveLength(1);
    expect(payments[0].amount).toBe(20000);
    expect(payments[0].status).toBe('paid');

    const letter4 = await demoStore.createLetter(user.id, {
      title: 'Letter 4 Plus',
      recipient_name: 'Sari',
      content: '<p>Hi</p>',
      template_id: 'tpl-midnight',
      music_track_id: 'trk-midnight-lullaby',
      design_config: DEFAULT_DESIGN_CONFIG,
    });
    expect(letter4.template_id).toBe('tpl-midnight');

    const scheduled = await demoStore.publishLetter(user.id, {
      letterId: letter4.id,
      scheduledAt: new Date(Date.now() + 3600_000).toISOString(),
    });
    expect(scheduled.letter.status).toBe('scheduled');
  });
});
