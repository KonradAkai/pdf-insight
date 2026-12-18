import { describe, expect, it } from 'vitest';
import type { AnalyzeRequest } from '../../shared/schema/api.ts';
import { aiResponseSchema } from '../../shared/schema/ai.ts';
import { aiAnswer } from '../testing.ts';
import { buildMessages, overviewMessages } from './prompt.ts';

const request: AnalyzeRequest = {
  fileName: 'umowa.pdf',
  pageCount: 3,
  pdfTitle: 'Umowa najmu',
  truncated: false,
  pages: [
    { page: 1, text: 'Pierwsza strona', source: 'text' },
    { page: 2, text: 'Druga strona', source: 'text' },
  ],
  pagesWithoutText: [3],
};

describe('buildMessages', () => {
  it('keeps the document out of the system prompt', () => {
    const [system, user] = buildMessages(request, { nonce: 'n0nce' });
    expect(system?.role).toBe('system');
    expect(system?.content).not.toContain('Pierwsza strona');
    expect(system?.content).not.toContain('Umowa najmu');
    expect(user?.role).toBe('user');
    expect(user?.content).toContain('PDF title: Umowa najmu');
    expect(user?.content).not.toContain('umowa.pdf'); // the model does not need the file name
  });

  it('puts every page between the markers of this request, with its number', () => {
    const [system, user] = buildMessages(request, { nonce: 'n0nce' });
    expect(system?.content).toContain('<document-n0nce>');
    const body = user?.content.split('<document-n0nce>')[1]?.split('</document-n0nce>')[0];
    expect(body).toContain('<<page 1>>\nPierwsza strona');
    expect(body).toContain('<<page 2>>\nDruga strona');
    expect(body).toContain('Pages without text: 3');
  });

  it('uses a different marker for every request, so the document cannot close it', () => {
    const first = buildMessages(request)[1]?.content;
    const second = buildMessages(request)[1]?.content;
    expect(first).not.toBe(second);
  });
});

describe('overviewMessages', () => {
  it('passes the partial summaries as data of an untrusted file', () => {
    const part = aiResponseSchema.parse(aiAnswer());
    const [system, user] = overviewMessages([part, part], 'n0nce');
    expect(system?.content).not.toContain('Zdanie pierwsze.');
    const body = user?.content.split('<parts-n0nce>')[1]?.split('</parts-n0nce>')[0];
    expect(body).toContain('Zdanie pierwsze.');
    expect(body).toContain('"part":2');
  });
});
