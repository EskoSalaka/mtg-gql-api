import { registerEnumType } from '@nestjs/graphql';

enum Game {
  paper = 'paper',
  arena = 'arena',
  mtgo = 'mtgo',
  astral = 'astral',
  sega = 'sega',
}

registerEnumType(Game, {
  name: 'Game',
  description: 'A game that a card print is available in.',
  valuesMap: {
    paper: { description: 'Paper Magic' },
    arena: { description: 'Magic: The Gathering Arena' },
    mtgo: { description: 'Magic Online' },
    astral: { description: 'Astral Cards' },
    sega: { description: 'Sega Dreamcast Cards' },
  },
});

export default Game;
