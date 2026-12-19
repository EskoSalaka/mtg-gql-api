import { registerEnumType } from '@nestjs/graphql';

enum SecurityStamp {
  oval = 'oval',
  triangle = 'triangle',
  acorn = 'acorn',
  circle = 'circle',
  arena = 'arena',
  heart = 'heart',
}

registerEnumType(SecurityStamp, {
  name: 'SecurityStamp',
  description: 'The security stamp on a card print.',
  valuesMap: {
    oval: { description: 'Oval stamp' },
    triangle: { description: 'Triangle stamp' },
    acorn: { description: 'Acorn stamp' },
    circle: { description: 'Circle stamp' },
    arena: { description: 'Arena stamp' },
    heart: { description: 'Heart stamp' },
  },
});

export default SecurityStamp;
