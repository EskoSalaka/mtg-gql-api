import { registerEnumType } from '@nestjs/graphql';

enum GameChangerCategory {
  combo = 'combo',
  fastmana = 'fastmana',
  disruption = 'disruption',
  advantage = 'advantage',
  tutor = 'tutor',
}

registerEnumType(GameChangerCategory, {
  name: 'GameChangerCategory',
  description: 'The category of a card on the Commander Game Changer list.',
  valuesMap: {
    combo: { description: 'Combo' },
    fastmana: { description: 'Fast mana' },
    disruption: { description: 'Disruption' },
    advantage: { description: 'Advantage' },
    tutor: { description: 'Tutor' },
  },
});

export default GameChangerCategory;
