import { registerEnumType } from '@nestjs/graphql';

enum ManaType {
  W = 'W',
  U = 'U',
  B = 'B',
  R = 'R',
  G = 'G',
  C = 'C',
  T = 'T',
}

registerEnumType(ManaType, {
  name: 'ManaType',
  description: `
The types of mana a card can produce, as used in a Card object’s produced_mana.

Unlike Color, this includes C for colorless mana.
  `,
  valuesMap: {
    W: { description: 'White' },
    U: { description: 'Blue' },
    B: { description: 'Black' },
    R: { description: 'Red' },
    G: { description: 'Green' },
    C: { description: 'Colorless' },
    T: { description: 'Tap symbol (only produced by Sole Performer, Unfinity)' },
  },
});

export default ManaType;
