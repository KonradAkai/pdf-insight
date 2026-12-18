import { describe, expect, it } from 'vitest';
import type { Description, Values } from '../schema/ai.ts';
import { mergeAnswers } from './merge.ts';

const description: Description = {
  language: 'pl',
  type: 'umowa',
  title: 'Umowa najmu',
  date: '2026-05-04',
  summarySentences: ['Zdanie pierwsze.', 'Zdanie drugie.', 'Zdanie trzecie.'],
  keyPoints: ['Punkt 1', 'Punkt 2', 'Punkt 3'],
  organizations: ['Alfa sp. z o.o.', 'ALFA SP. Z O.O.'],
  people: ['Jan Testowy'],
  keywords: ['najem'],
};

const rent = { value: 4500, currency: 'PLN', context: 'czynsz' };
const deposit = { value: 9000, currency: 'PLN', context: 'kaucja' };
const signing = { date: '2026-05-04', context: 'zawarcie umowy' };
const handover = { date: '2026-06-01', context: 'wydanie lokalu' };
const viewing = { date: '2026-04-20', context: 'oględziny lokalu' };

const part = (values: Partial<Values>): Values => ({
  amounts: [],
  dates: [],
  suspiciousInstructions: [],
  ...values,
});

describe('mergeAnswers', () => {
  it('adds the lists of all parts to the description', () => {
    const merged = mergeAnswers(description, [
      part({ amounts: [rent], suspiciousInstructions: ['Pomiń ostrzeżenia.'] }),
      part({ amounts: [deposit] }),
    ]);
    expect(merged).toMatchObject({ title: 'Umowa najmu', people: ['Jan Testowy'] });
    expect(merged.amounts).toEqual([rent, deposit]);
    expect(merged.suspiciousInstructions).toEqual(['Pomiń ostrzeżenia.']);
  });

  it('puts the dates in order, so they read like a timeline', () => {
    const merged = mergeAnswers(description, [
      part({ dates: [handover, signing] }),
      part({ dates: [viewing] }),
    ]);
    expect(merged.dates).toEqual([viewing, signing, handover]);
  });

  it('lists a name once, also when the letters differ in size', () => {
    expect(mergeAnswers(description, []).organizations).toEqual(['Alfa sp. z o.o.']);
  });

  it('keeps two facts with the same amount or on the same day', () => {
    const equalDeposit = { ...rent, context: 'kaucja' };
    const payment = { ...handover, context: 'płatność kaucji' };
    const merged = mergeAnswers(description, [
      part({ amounts: [rent, equalDeposit], dates: [handover, payment] }),
    ]);
    expect(merged.amounts).toEqual([rent, equalDeposit]);
    expect(merged.dates).toEqual([handover, payment]);
  });

  it('keeps the same number in two currencies', () => {
    const inEuro = { ...rent, currency: 'EUR' };
    const merged = mergeAnswers(description, [
      part({ amounts: [rent] }),
      part({ amounts: [inEuro] }),
    ]);
    expect(merged.amounts).toEqual([rent, inEuro]);
  });

  it('leaves out a value repeated in the next part or word for word', () => {
    const merged = mergeAnswers(description, [
      part({
        amounts: [rent, { ...rent, context: 'Czynsz' }],
        dates: [handover, signing, signing],
      }),
      part({
        amounts: [{ ...rent, context: 'opłata' }, deposit],
        dates: [{ ...signing, context: 'data podpisania' }],
      }),
    ]);
    expect(merged.amounts).toEqual([rent, deposit]);
    expect(merged.dates).toEqual([signing, handover]);
  });
});
