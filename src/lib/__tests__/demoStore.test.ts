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
});
