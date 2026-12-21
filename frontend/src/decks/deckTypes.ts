export type DeckEntry = {cardId: string; count: number};
export type Deck = {id: string; name: string; cards: DeckEntry[]; selected: boolean; version: number};
export type DeckDraft = {id?: string; name: string; cards: DeckEntry[]; version?: number};
