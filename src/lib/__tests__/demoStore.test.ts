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

  it('supports manual QRIS proof submission, admin approval/rejection, and direct Plus access', async () => {
    const user = await demoStore.signUp('qris@dearly.app', 'secret123', 'QRIS User', 'id');
    const admin = await demoStore.signUp('boss@dearly.app', 'secret123', 'Admin Boss', 'id');

    // Submitted QRIS proof starts as pending and does not activate Plus yet
    const rejectedPay = await demoStore.submitManualQrisPayment(user.id, {
      proofDataUrl: 'data:image/png;base64,abc',
      senderName: 'QRIS User - GoPay',
      note: 'Transfer pertama',
    });
    expect(rejectedPay.provider).toBe('qris_manual');
    expect(rejectedPay.status).toBe('pending');
    expect(await demoStore.getUserSubscription(user.id)).toBeNull();

    // Admin rejects with reason
    const rejected = await demoStore.adminRejectManualPayment(
      rejectedPay.id,
      admin.id,
      'Bukti kurang jelas'
    );
    expect(rejected.status).toBe('failed');
    expect(rejected.note).toBe('Bukti kurang jelas');
    expect(await demoStore.getUserSubscription(user.id)).toBeNull();

    // User resubmits and admin approves -> Dearly Plus activates
    const validPay = await demoStore.submitManualQrisPayment(user.id, {
      proofDataUrl: 'data:image/png;base64,xyz',
      senderName: 'QRIS User - BCA',
    });
    const approved = await demoStore.adminApproveManualPayment(validPay.id, admin.id, 30);
    expect(approved.status).toBe('paid');
    expect(approved.subscription_id).toBeTruthy();

    const activeSub = await demoStore.getUserSubscription(user.id);
    expect(activeSub?.status).toBe('active');
    expect(activeSub?.plan?.code).toBe('premium');

    // Admin can directly revoke and grant Plus access on Users tab
    await demoStore.adminRevokeUserPlus(user.id);
    expect(await demoStore.getUserSubscription(user.id)).toBeNull();

    const granted = await demoStore.adminGrantUserPlus(user.id, 30);
    expect(granted.status).toBe('active');
    expect((await demoStore.getUserSubscription(user.id))?.plan?.code).toBe('premium');
  });

  it('supports Scrapbook Polaroid album with up to 12 photos and per-moment metadata for Dearly Plus', async () => {
    const user = await demoStore.signUp('scrapbook@dearly.app', 'secret123', 'Samuel', 'id');
    await demoStore.adminGrantUserPlus(user.id, 30);

    const album = await demoStore.createLetter(user.id, {
      title: 'Recap Liburan 2026',
      recipient_name: 'Madeline',
      content: '<p>Delapan momen terbaik kita.</p>',
      design_config: {
        ...DEFAULT_DESIGN_CONFIG,
        format: 'scrapbook',
        scrapbookLayout: 'timeline',
        scrapbookSubtitle: 'Year in Review 2026',
      },
    });

    const blob = new Blob(['fake-image'], { type: 'image/png' });
    const addedPhotos = [];
    for (let i = 0; i < 12; i++) {
      const m = await demoStore.addLetterMedia(album.id, {
        media_type: 'image',
        storage_path: `data:image/png;base64,${i}`,
        original_filename: `moment-${i + 1}.png`,
        mime_type: 'image/png',
        file_size: blob.size,
        duration_seconds: null,
        sort_order: i,
        signedUrl: `data:image/png;base64,${i}`,
      });
      addedPhotos.push(m);
    }
    expect(addedPhotos).toHaveLength(12);

    const voice = await demoStore.addLetterMedia(album.id, {
      media_type: 'voice',
      storage_path: 'data:audio/webm;base64,abc',
      original_filename: 'moment-1.webm',
      mime_type: 'audio/webm',
      file_size: 120,
      duration_seconds: 12,
      sort_order: 0,
      signedUrl: 'data:audio/webm;base64,abc',
    });

    const updated = await demoStore.updateLetter(user.id, album.id, {
      design_config: {
        ...album.design_config,
        photoCaptions: { [addedPhotos[0].id]: 'Pagi di Canggu' },
        photoDates: { [addedPhotos[0].id]: '14 Mei 2026' },
        photoStories: { [addedPhotos[0].id]: 'Kopi pertama sebelum hujan.' },
        photoVoiceIds: { [addedPhotos[0].id]: voice.id },
      },
    });
    expect(updated.design_config.format).toBe('scrapbook');
    expect(updated.design_config.photoVoiceIds?.[addedPhotos[0].id]).toBe(voice.id);
  });
});
