import { registerEnumType } from '@nestjs/graphql';

enum Finish {
  nonfoil = 'nonfoil',
  foil = 'foil',
  etched = 'etched',
}

registerEnumType(Finish, {
  name: 'Finish',
  description: 'A finish a card print can come in.',
  valuesMap: {
    nonfoil: { description: 'Nonfoil' },
    foil: { description: 'Foil' },
    etched: { description: 'Etched foil' },
  },
});

export default Finish;
