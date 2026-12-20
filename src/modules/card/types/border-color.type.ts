import { registerEnumType } from '@nestjs/graphql';

enum BorderColor {
  black = 'black',
  white = 'white',
  borderless = 'borderless',
  yellow = 'yellow',
  silver = 'silver',
  gold = 'gold',
}

registerEnumType(BorderColor, {
  name: 'BorderColor',
  description: 'The border color of a card print.',
  valuesMap: {
    black: { description: 'Black border' },
    white: { description: 'White border' },
    borderless: { description: 'No border' },
    yellow: { description: 'Yellow border' },
    silver: { description: 'Silver border' },
    gold: { description: 'Gold border' },
  },
});

export default BorderColor;
