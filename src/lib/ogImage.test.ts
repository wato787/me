import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { layoutOgTitle, OG_HEIGHT, OG_WIDTH, renderOgImage } from './ogImage';

const date = '2026-02-21T00:00:00.000Z';
const title = 'microCMSのAPIの型を生成するCLIを作成しました';

describe('article OGP image', () => {
  test('generates a 1200×630 PNG with the article title', async () => {
    const image = renderOgImage(title, date);
    const decoded = await loadImage(image);
    assert.equal(decoded.width, OG_WIDTH);
    assert.equal(decoded.height, OG_HEIGHT);
    assert.notDeepEqual(image, renderOgImage('別の記事タイトル', date));

    const ctx = createCanvas(OG_WIDTH, OG_HEIGHT).getContext('2d');
    const layout = layoutOgTitle(ctx, title);
    assert.equal(layout.size, 70);
    assert.deepEqual(layout.lines, ['microCMSのAPIの型を', '生成するCLIを作成しました']);
  });

  test('wraps long Japanese and Latin titles within the title area', () => {
    renderOgImage(title, date); // register the bundled fonts
    const ctx = createCanvas(OG_WIDTH, OG_HEIGHT).getContext('2d');
    for (const text of ['長い技術記事のタイトルです。'.repeat(8), 'VeryLongIdentifier'.repeat(40)]) {
      const { lines, lineHeight } = layoutOgTitle(ctx, text);
      assert.ok(lines.length * lineHeight <= 400);
      assert.ok(lines.every((line) => ctx.measureText(line).width <= OG_WIDTH - 152));
    }
  });
});
