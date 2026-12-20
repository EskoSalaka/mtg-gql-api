import { registerEnumType } from '@nestjs/graphql';

enum Rarity {
  common = 'common',
  uncommon = 'uncommon',
  rare = 'rare',
  special = 'special',
  mythic = 'mythic',
  bonus = 'bonus',
}

registerEnumType(Rarity, {
  name: 'Rarity',
  description: 'The rarity of a card print.',
  valuesMap: {
    common: { description: 'Common' },
    uncommon: { description: 'Uncommon' },
    rare: { description: 'Rare' },
    special: { description: 'Special' },
    mythic: { description: 'Mythic rare' },
    bonus: { description: 'Bonus' },
  },
});

export default Rarity;
