import {GameCardSpec} from '../game/gameTypes';
import {DeckDraft, DeckEntry} from './deckTypes';

export function composition(entries: DeckEntry[], catalog: GameCardSpec[]) {
  const result = {ordinary: 0, general: 0, special: 0, total: 0, people: 0, fuel: 0};
  for (const entry of entries) {
    const card = catalog.find(c => c.id === entry.cardId);
    result.total += entry.count;
    if (!card) continue;
    if (card.role === 'GENERAL') result.general += entry.count;
    else if (card.role === 'SPECIAL') result.special += entry.count;
    else result.ordinary += entry.count;
    result.people += card.people * entry.count;
    result.fuel += card.fuel * entry.count;
  }
  return result;
}
export function deckProblems(draft: DeckDraft, catalog: GameCardSpec[]): string[] {
  const errors: string[] = [];
  if (!draft.name.trim() || draft.name.trim().length > 60) errors.push('Название: 1–60 символов');
  if (draft.cards.length < 1 || draft.cards.length > 46) errors.push('Некорректный размер списка');
  if (new Set(draft.cards.map(e => e.cardId)).size !== draft.cards.length) errors.push('Повтор идентификатора карты');
  for (const entry of draft.cards) {
    const card = catalog.find(c => c.id === entry.cardId);
    if (!card) { errors.push(`Карта ${entry.cardId} удалена из каталога — уберите её`); continue; }
    if (!Number.isInteger(entry.count) || entry.count < 1 || entry.count > (card.role === 'UNIT' ? 4 : 1)) errors.push(`Недопустимое количество: ${card.name}`);
  }
  const stats = composition(draft.cards, catalog);
  if (stats.general !== 1) errors.push('Нужен ровно один генерал');
  if (stats.special !== 1) errors.push('Нужен ровно один спецназ');
  if (stats.ordinary < 1 || stats.ordinary > 44) errors.push('Нужно от 1 до 44 обычных карт');
  return errors;
}
export function canAdd(card: GameCardSpec, entries: DeckEntry[], catalog: GameCardSpec[]) {
  const count = entries.find(e => e.cardId === card.id)?.count ?? 0;
  const stats = composition(entries, catalog);
  return stats.total < 46 && (card.role === 'UNIT' ? count < 4 && stats.ordinary < 44 : card.role === 'GENERAL' ? stats.general < 1 : stats.special < 1);
}
export function changeCount(entries: DeckEntry[], id: string, delta: number): DeckEntry[] {
  const previous = entries.find(e => e.cardId === id)?.count ?? 0;
  const remaining = entries.filter(e => e.cardId !== id);
  return previous + delta > 0 ? [...remaining, {cardId: id, count: previous + delta}] : remaining;
}
