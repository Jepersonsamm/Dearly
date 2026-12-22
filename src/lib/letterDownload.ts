import { sanitizeLetterHtml } from './sanitize';
import { LetterDesignConfig, LetterMedia, PaperStyle } from '@/types';

const PAPER_PALETTE: Record<PaperStyle, { bg: string; border: string; defaultText: string }> = {
  'paper-cream': { bg: '#FFFDF8', border: '#E5D7C6', defaultText: '#2C1E21' },
  'paper-vintage': { bg: '#F6ECD9', border: '#DEC9A6', defaultText: '#3A2C22' },
  'paper-blush': { bg: '#FDF2F4', border: '#EBC8CF', defaultText: '#3A2329' },
  'paper-midnight': { bg: '#1F1B24', border: '#463C52', defaultText: '#F5EDE2' },
  'paper-sage': { bg: '#F2F6F3', border: '#CBD8CE', defaultText: '#243028' },
};

interface LoadedPhoto {
  media: LetterMedia;
  img: HTMLImageElement;
  objectUrlToRevoke?: string;
}

async function loadImageForCanvas(
  src: string
): Promise<{ img: HTMLImageElement; objectUrlToRevoke?: string } | null> {
  if (!src) return null;
  let objectUrl: string | undefined;
  let targetSrc = src;

  try {
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      const res = await fetch(src, { mode: 'cors' });
      if (!res.ok) return null;
      const blob = await res.blob();
      objectUrl = URL.createObjectURL(blob);
      targetSrc = objectUrl;
    }

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      if (!targetSrc.startsWith('data:') && !targetSrc.startsWith('blob:')) {
        el.crossOrigin = 'anonymous';
      }
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = targetSrc;
    });

    return { img, objectUrlToRevoke: objectUrl };
  } catch {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    return null;
  }
}

function htmlToBlocks(html: string): Array<{ text: string; kind: 'p' | 'quote' | 'heading' }> {
  const clean = sanitizeLetterHtml(html);
  if (typeof DOMParser === 'undefined') {
    const plain = clean.replace(/<[^>]+>/g, ' ').trim();
    return plain ? [{ text: plain, kind: 'p' }] : [];
  }

  const doc = new DOMParser().parseFromString(`<div>${clean}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return [];

  const blocks: Array<{ text: string; kind: 'p' | 'quote' | 'heading' }> = [];
  for (const child of Array.from(root.children)) {
    const tag = child.tagName.toLowerCase();
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(child.querySelectorAll('li'));
      items.forEach((li, idx) => {
        const text = (li.textContent || '').replace(/\s+/g, ' ').trim();
        if (text) {
          blocks.push({
            text: tag === 'ol' ? `${idx + 1}. ${text}` : `• ${text}`,
            kind: 'p',
          });
        }
      });
      continue;
    }

    // Preserve explicit <br> breaks inside paragraphs
    const clone = child.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
    const text = (clone.textContent || '').replace(/[ \t]+/g, ' ').trim();
    if (!text) continue;

    if (tag === 'blockquote') {
      blocks.push({ text, kind: 'quote' });
    } else if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      blocks.push({ text, kind: 'heading' });
    } else {
      blocks.push({ text, kind: 'p' });
    }
  }

  if (blocks.length === 0) {
    const fallback = (root.textContent || '').trim();
    if (fallback) blocks.push({ text: fallback, kind: 'p' });
  }
  return blocks;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  for (const hardLine of text.split('\n')) {
    const words = hardLine.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = `${current} ${words[i]}`;
      if (ctx.measureText(next).width <= maxWidth) {
        current = next;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

export async function downloadLetterAsImage(params: {
  title: string;
  recipientName: string;
  content: string;
  designConfig: LetterDesignConfig;
  photos: LetterMedia[];
}): Promise<void> {
  const { title, recipientName, content, designConfig, photos } = params;
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const palette = PAPER_PALETTE[designConfig.paperStyle] ?? PAPER_PALETTE['paper-cream'];
  const isMidnight = designConfig.paperStyle === 'paper-midnight';
  const textColor = isMidnight ? '#F5EDE2' : designConfig.textColor || palette.defaultText;
  const mutedColor = isMidnight ? 'rgba(245, 237, 226, 0.7)' : 'rgba(90, 74, 78, 0.8)';
  const accentColor = designConfig.isPlusEdition ? '#C59B48' : designConfig.sealColor || '#8B2E46';
  const isScrapbook = designConfig.format === 'scrapbook';
  const fontFamily = `"${designConfig.fontFamily}", Georgia, serif`;

  // Load images cleanly without tainting canvas
  const loadedPhotos: LoadedPhoto[] = [];
  const revokeList: string[] = [];
  let signatureImg: HTMLImageElement | null = null;

  try {
    const photoPromises = photos
      .filter((p) => Boolean(p.signedUrl))
      .map(async (p) => {
        const res = await loadImageForCanvas(p.signedUrl!);
        if (res?.objectUrlToRevoke) revokeList.push(res.objectUrlToRevoke);
        if (res?.img) return { media: p, img: res.img, objectUrlToRevoke: res.objectUrlToRevoke };
        return null;
      });
    const sigPromise =
      designConfig.signatureMode === 'drawn' && designConfig.signatureDataUrl
        ? loadImageForCanvas(designConfig.signatureDataUrl)
        : Promise.resolve(null);

    const [photoResults, sigResult] = await Promise.all([Promise.all(photoPromises), sigPromise]);
    for (const item of photoResults) {
      if (item) loadedPhotos.push(item);
    }
    if (sigResult?.objectUrlToRevoke) revokeList.push(sigResult.objectUrlToRevoke);
    if (sigResult?.img) signatureImg = sigResult.img;

    const WIDTH = 1120;
    const OUTER_PAD = 48;
    const INNER_PAD = 64;
    const CONTENT_LEFT = OUTER_PAD + INNER_PAD;
    const CONTENT_WIDTH = WIDTH - CONTENT_LEFT * 2;

    const measureCanvas = document.createElement('canvas');
    measureCanvas.width = WIDTH;
    measureCanvas.height = 400;
    const mctx = measureCanvas.getContext('2d');
    if (!mctx) throw new Error('Canvas tidak didukung di browser ini.');

    // Calculate vertical layout height
    let cursorY = OUTER_PAD + INNER_PAD;

    if (isScrapbook && designConfig.scrapbookSubtitle) {
      cursorY += 42;
    }
    if (designConfig.dateLine) {
      cursorY += 32;
    }

    const salutationText =
      designConfig.salutation ||
      (recipientName ? `Untuk ${recipientName},` : '');
    if (salutationText) {
      mctx.font = `italic 34px ${fontFamily}`;
      const salLines = wrapText(mctx, salutationText, CONTENT_WIDTH);
      cursorY += salLines.length * 44 + 12;
    }

    mctx.font = `700 44px ${fontFamily}`;
    const titleLines = wrapText(mctx, title || 'Dearly', CONTENT_WIDTH);
    cursorY += titleLines.length * 54 + 28;

    const bodyBlocks = htmlToBlocks(content);
    const bodyLayouts: Array<{ kind: 'p' | 'quote' | 'heading'; lines: string[] }> = [];
    for (const block of bodyBlocks) {
      if (block.kind === 'heading') {
        mctx.font = `700 30px ${fontFamily}`;
      } else if (block.kind === 'quote') {
        mctx.font = `italic 26px ${fontFamily}`;
      } else {
        mctx.font = `26px ${fontFamily}`;
      }
      const lines = wrapText(mctx, block.text, block.kind === 'quote' ? CONTENT_WIDTH - 28 : CONTENT_WIDTH);
      bodyLayouts.push({ kind: block.kind, lines });
      const lineH = block.kind === 'heading' ? 42 : 40;
      cursorY += lines.length * lineH + 22;
    }

    // Photo Grid Layout (2 columns)
    const GAP = 32;
    const CARD_W = (CONTENT_WIDTH - GAP) / 2;
    const PHOTO_BOX_H = 300;
    const photoCardRows: Array<{
      items: Array<{
        loaded: LoadedPhoto;
        captionLines: string[];
        storyLines: string[];
        dateText: string;
        cardH: number;
      }>;
      rowH: number;
    }> = [];

    if (loadedPhotos.length > 0) {
      cursorY += 20;
      for (let i = 0; i < loadedPhotos.length; i += 2) {
        const pair = loadedPhotos.slice(i, i + 2);
        const prepared = pair.map((loaded) => {
          const caption = designConfig.photoCaptions?.[loaded.media.id]?.trim() || '';
          const dateText = designConfig.photoDates?.[loaded.media.id]?.trim() || '';
          const story = designConfig.photoStories?.[loaded.media.id]?.trim() || '';

          mctx.font = `600 28px "Caveat", Georgia, serif`;
          const captionLines = caption ? wrapText(mctx, caption, CARD_W - 44) : [];

          mctx.font = `18px "Plus Jakarta Sans", sans-serif`;
          const storyLines = story ? wrapText(mctx, story, CARD_W - 44) : [];

          let cardH = 22 + PHOTO_BOX_H + 22;
          if (dateText) cardH += 26;
          if (captionLines.length > 0) cardH += captionLines.length * 34 + 8;
          if (storyLines.length > 0) cardH += storyLines.length * 25 + 6;
          return { loaded, captionLines, storyLines, dateText, cardH };
        });
        const rowH = Math.max(...prepared.map((p) => p.cardH));
        photoCardRows.push({ items: prepared, rowH });
        cursorY += rowH + 28;
      }
    }

    // Footer & Signature height
    cursorY += 36;
    const hasPostscript = Boolean(designConfig.postscript);
    mctx.font = `24px "Caveat", Georgia, serif`;
    const psLines = hasPostscript
      ? wrapText(mctx, designConfig.postscript!, CONTENT_WIDTH * 0.48)
      : [];
    const sigBlockHeight = Math.max(
      psLines.length * 30,
      (designConfig.closingLine ? 30 : 0) +
        (signatureImg ? 96 : designConfig.signature ? 52 : 0) +
        (signatureImg && designConfig.signature ? 32 : 0)
    );
    cursorY += Math.max(80, sigBlockHeight) + 64 + OUTER_PAD;

    // Create actual high-DPI canvas
    const TOTAL_H = Math.max(900, Math.ceil(cursorY));
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = TOTAL_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Gagal membuat canvas.');

    // Outer stationery paper background
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, WIDTH, TOTAL_H);

    // Subtle decorative border frame
    ctx.strokeStyle = designConfig.isPlusEdition ? 'rgba(197, 155, 72, 0.65)' : palette.border;
    ctx.lineWidth = designConfig.isPlusEdition ? 3 : 2;
    drawRoundedRect(ctx, OUTER_PAD, OUTER_PAD, WIDTH - OUTER_PAD * 2, TOTAL_H - OUTER_PAD * 2, 24);
    ctx.stroke();

    if (designConfig.isPlusEdition) {
      ctx.strokeStyle = 'rgba(197, 155, 72, 0.35)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(
        ctx,
        OUTER_PAD + 12,
        OUTER_PAD + 12,
        WIDTH - (OUTER_PAD + 12) * 2,
        TOTAL_H - (OUTER_PAD + 12) * 2,
        18
      );
      ctx.stroke();
    }

    let y = OUTER_PAD + INNER_PAD;

    // Scrapbook subtitle badge
    if (isScrapbook && designConfig.scrapbookSubtitle) {
      ctx.font = `600 18px "Plus Jakarta Sans", sans-serif`;
      const pillText = designConfig.scrapbookSubtitle;
      const pillW = Math.min(CONTENT_WIDTH, ctx.measureText(pillText).width + 34);
      ctx.fillStyle = isMidnight ? 'rgba(197, 155, 72, 0.2)' : 'rgba(139, 46, 70, 0.1)';
      drawRoundedRect(ctx, CONTENT_LEFT, y, pillW, 32, 16);
      ctx.fill();
      ctx.fillStyle = isMidnight ? '#F2D08A' : '#7A2840';
      ctx.fillText(pillText, CONTENT_LEFT + 17, y + 22);
      y += 46;
    }

    // Date line
    if (designConfig.dateLine) {
      ctx.font = `500 19px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = mutedColor;
      ctx.fillText(designConfig.dateLine, CONTENT_LEFT, y + 18);
      y += 34;
    }

    // Salutation
    if (salutationText) {
      ctx.font = `italic 34px ${fontFamily}`;
      ctx.fillStyle = textColor;
      const salLines = wrapText(ctx, salutationText, CONTENT_WIDTH);
      for (const line of salLines) {
        ctx.fillText(line, CONTENT_LEFT, y + 32);
        y += 44;
      }
      y += 12;
    }

    // Title
    ctx.font = `700 44px ${fontFamily}`;
    ctx.fillStyle = textColor;
    for (const line of titleLines) {
      ctx.fillText(line, CONTENT_LEFT, y + 40);
      y += 54;
    }
    y += 26;

    // Body blocks
    for (const block of bodyLayouts) {
      if (block.kind === 'quote') {
        const blockH = block.lines.length * 40;
        ctx.fillStyle = accentColor;
        ctx.fillRect(CONTENT_LEFT, y + 6, 4, blockH - 6);
        ctx.font = `italic 26px ${fontFamily}`;
        ctx.fillStyle = textColor;
        for (const line of block.lines) {
          ctx.fillText(line, CONTENT_LEFT + 22, y + 30);
          y += 40;
        }
      } else if (block.kind === 'heading') {
        ctx.font = `700 30px ${fontFamily}`;
        ctx.fillStyle = textColor;
        for (const line of block.lines) {
          ctx.fillText(line, CONTENT_LEFT, y + 32);
          y += 42;
        }
      } else {
        ctx.font = `26px ${fontFamily}`;
        ctx.fillStyle = textColor;
        for (const line of block.lines) {
          ctx.fillText(line, CONTENT_LEFT, y + 28);
          y += 40;
        }
      }
      y += 22;
    }

    // Photo Polaroid Cards
    if (photoCardRows.length > 0) {
      y += 18;
      let globalPhotoIdx = 0;
      for (const row of photoCardRows) {
        row.items.forEach((item, colIdx) => {
          const cardX = CONTENT_LEFT + colIdx * (CARD_W + GAP);
          const cardY = y;
          const tiltRad = ((globalPhotoIdx % 2 === 0 ? -1.1 : 1.1) * Math.PI) / 180;
          const cx = cardX + CARD_W / 2;
          const cy = cardY + item.cardH / 2;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(tiltRad);
          ctx.translate(-cx, -cy);

          // Card shadow & paper
          ctx.shadowColor = 'rgba(38, 27, 30, 0.14)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 8;
          ctx.fillStyle = '#FFFDF9';
          drawRoundedRect(ctx, cardX, cardY, CARD_W, item.cardH, 8);
          ctx.fill();

          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = '#E5D7C6';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Washi tape strip
          ctx.fillStyle =
            globalPhotoIdx % 2 === 0
              ? 'rgba(232, 197, 200, 0.85)'
              : 'rgba(197, 155, 72, 0.5)';
          ctx.fillRect(cardX + CARD_W / 2 - 48, cardY - 10, 96, 20);

          let innerY = cardY + 20;
          if (item.dateText) {
            ctx.font = `600 16px "Plus Jakarta Sans", sans-serif`;
            ctx.fillStyle = '#8C7A7D';
            ctx.textAlign = 'right';
            ctx.fillText(item.dateText, cardX + CARD_W - 20, innerY + 14);
            ctx.textAlign = 'left';
            innerY += 26;
          }

          drawCoverImage(ctx, item.loaded.img, cardX + 18, innerY, CARD_W - 36, PHOTO_BOX_H);
          innerY += PHOTO_BOX_H + 18;

          if (item.captionLines.length > 0) {
            ctx.font = `600 28px "Caveat", Georgia, serif`;
            ctx.fillStyle = '#2C1E21';
            ctx.textAlign = 'center';
            for (const cLine of item.captionLines) {
              ctx.fillText(cLine, cardX + CARD_W / 2, innerY + 24);
              innerY += 34;
            }
            ctx.textAlign = 'left';
          }

          if (item.storyLines.length > 0) {
            innerY += 4;
            ctx.font = `18px "Plus Jakarta Sans", sans-serif`;
            ctx.fillStyle = '#5A4A4E';
            ctx.textAlign = 'center';
            for (const sLine of item.storyLines) {
              ctx.fillText(sLine, cardX + CARD_W / 2, innerY + 16);
              innerY += 25;
            }
            ctx.textAlign = 'left';
          }

          ctx.restore();
          globalPhotoIdx++;
        });
        y += row.rowH + 28;
      }
    }

    // Divider above signature
    y += 18;
    ctx.strokeStyle = isMidnight ? 'rgba(245, 237, 226, 0.18)' : 'rgba(44, 30, 33, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(CONTENT_LEFT, y);
    ctx.lineTo(WIDTH - CONTENT_LEFT, y);
    ctx.stroke();
    y += 32;

    // P.S. on left
    if (psLines.length > 0) {
      ctx.font = `24px "Caveat", Georgia, serif`;
      ctx.fillStyle = mutedColor;
      let psY = y;
      for (const line of psLines) {
        ctx.fillText(line, CONTENT_LEFT, psY + 22);
        psY += 30;
      }
    }

    // Closing & Signature on right
    let sigY = y;
    ctx.textAlign = 'right';
    if (designConfig.closingLine) {
      ctx.font = `19px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = mutedColor;
      ctx.fillText(designConfig.closingLine, WIDTH - CONTENT_LEFT, sigY + 18);
      sigY += 30;
    }

    if (signatureImg) {
      const ratio = signatureImg.naturalWidth / Math.max(1, signatureImg.naturalHeight);
      const drawH = 84;
      const drawW = Math.min(280, drawH * ratio);
      ctx.drawImage(signatureImg, WIDTH - CONTENT_LEFT - drawW, sigY + 6, drawW, drawH);
      sigY += drawH + 14;
      if (designConfig.signature) {
        ctx.font = `26px "Caveat", Georgia, serif`;
        ctx.fillStyle = textColor;
        ctx.fillText(designConfig.signature, WIDTH - CONTENT_LEFT, sigY + 20);
      }
    } else if (designConfig.signature) {
      ctx.font = `600 40px "Caveat", Georgia, serif`;
      ctx.fillStyle = textColor;
      ctx.fillText(designConfig.signature, WIDTH - CONTENT_LEFT, sigY + 34);
    }
    ctx.textAlign = 'left';

    // Subtle Dearly footer watermark
    ctx.textAlign = 'center';
    ctx.font = `500 15px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = mutedColor;
    ctx.fillText(
      'Dearly · A little letter, a lot of feelings · senddearly.my.id',
      WIDTH / 2,
      TOTAL_H - OUTER_PAD - 22
    );
    ctx.textAlign = 'left';

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png', 0.95)
    );
    if (!blob) throw new Error('Gagal menghasilkan gambar untuk diunduh.');

    const safeSlug = (title || 'dearly-letter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'dearly-letter';

    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = `dearly-${safeSlug}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
  } finally {
    for (const u of revokeList) {
      URL.revokeObjectURL(u);
    }
  }
}
