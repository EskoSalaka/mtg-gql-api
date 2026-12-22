import { defineEnum, type EnumValue } from 'src/common/types/graphql-enum';

export const DeckVisibility = defineEnum('DeckVisibility', 'Who can see a deck.', {
  public: 'Anyone can see and clone the deck',
  private: 'Only its owner can see the deck',
});
export type DeckVisibility = EnumValue<typeof DeckVisibility>;

// In the order a deck lists its cards
export const DeckBoard = defineEnum('DeckBoard', 'The part of a deck that a card is in.', {
  commander: 'The commander zone',
  main: 'The main deck',
  sideboard: 'The sideboard',
  maybe: 'Cards being considered for the deck',
});
export type DeckBoard = EnumValue<typeof DeckBoard>;
