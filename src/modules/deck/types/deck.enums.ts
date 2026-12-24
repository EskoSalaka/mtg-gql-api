import { defineEnum, type EnumValue } from 'src/common/types/graphql-enum';

export const DeckVisibility = defineEnum('DeckVisibility', 'Who can see a deck.', {
  public: 'Anyone can see and clone the deck',
  private: 'Only its owner can see the deck',
});
export type DeckVisibility = EnumValue<typeof DeckVisibility>;

// The constructed formats have the same names as in Legalities
export const DeckFormat = defineEnum('DeckFormat', 'The format a deck is built for.', {
  casual: 'No particular format',
  standard: 'Standard',
  pioneer: 'Pioneer',
  modern: 'Modern',
  legacy: 'Legacy',
  vintage: 'Vintage',
  pauper: 'Pauper',
  commander: 'Commander',
  sealed: 'Built from the cards of opened packs, which start in its sideboard',
});
export type DeckFormat = EnumValue<typeof DeckFormat>;

// In the order a deck lists its cards
export const DeckBoard = defineEnum('DeckBoard', 'The part of a deck that a card is in.', {
  commander: 'The commander zone',
  main: 'The main deck',
  sideboard: 'The sideboard',
  maybe: 'Cards being considered for the deck',
});
export type DeckBoard = EnumValue<typeof DeckBoard>;
