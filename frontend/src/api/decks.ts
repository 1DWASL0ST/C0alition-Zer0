import {request} from './client';
import {Deck, DeckDraft} from '../decks/deckTypes';
import {GameCardSpec} from '../game/gameTypes';

export const cardsApi = {list: () => request<GameCardSpec[]>('/api/cards', 'GET', undefined, false)};
export const decksApi = {
  list: () => request<Deck[]>('/api/decks'),
  save: (draft: DeckDraft) => request<Deck>(draft.id ? `/api/decks/${encodeURIComponent(draft.id)}` : '/api/decks', draft.id ? 'PUT' : 'POST', {name: draft.name.trim(), cards: draft.cards, ...(draft.id ? {version: draft.version} : {})}),
  select: (id: string) => request<Deck>(`/api/decks/${encodeURIComponent(id)}/select`, 'POST'),
  remove: (id: string) => request<void>(`/api/decks/${encodeURIComponent(id)}`, 'DELETE'),
};
