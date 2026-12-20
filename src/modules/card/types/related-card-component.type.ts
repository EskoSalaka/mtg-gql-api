import { registerEnumType } from '@nestjs/graphql';

enum RelatedCardComponent {
  token = 'token',
  meld_part = 'meld_part',
  meld_result = 'meld_result',
  combo_piece = 'combo_piece',
}

registerEnumType(RelatedCardComponent, {
  name: 'RelatedCardComponent',
  description: 'The role a related card plays in a relationship between cards.',
  valuesMap: {
    token: { description: 'A token related to this card' },
    meld_part: { description: 'One of the cards that meld together' },
    meld_result: { description: 'The card that melded cards become' },
    combo_piece: { description: 'A card related in another way' },
  },
});

export default RelatedCardComponent;
