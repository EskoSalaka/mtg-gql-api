import { defineEnum, type EnumValue } from 'src/common/types/graphql-enum';

export const BorderColor = defineEnum('BorderColor', 'The border color of a card print.', {
  black: 'Black border',
  white: 'White border',
  borderless: 'No border',
  yellow: 'Yellow border',
  silver: 'Silver border',
  gold: 'Gold border',
});
export type BorderColor = EnumValue<typeof BorderColor>;

export const Color = defineEnum(
  'Color',
  `
Color Arrays

Whenever the API presents set of Magic colors, the field will be an array that uses the uppercase, single-character abbreviations for those colors. For example, ["W","U"] represents something that is both white and blue. Colorless sources are denoted with an empty array []

Common places were you might see this kind of array are a Card object’s colors and color_identity. When a color field is null or missing, it implies that that information is not pertinent for the current object. It does not imply that the object is colorless.

Color arrays are not guaranteed to be in a particular order.
  `,
  {
    W: 'White',
    U: 'Blue',
    B: 'Black',
    R: 'Red',
    G: 'Green',
  },
);
export type Color = EnumValue<typeof Color>;

export const Finish = defineEnum('Finish', 'A finish a card print can come in.', {
  nonfoil: 'Nonfoil',
  foil: 'Foil',
  etched: 'Etched foil',
});
export type Finish = EnumValue<typeof Finish>;

// GraphQL enum names can't start with a digit, so the years get a `y` prefix.
export const Frame = defineEnum(
  'Frame',
  `
  The frame field tracks the edition of the card frame of used for the re/print in question.
  The overall Magic frame has gone though several major revisions in the game's lifetime.
  `,
  {
    y1993: {
      value: '1993',
      description: 'The original Magic card frame, starting from Limited Edition Alpha.',
    },
    y1997: { value: '1997', description: 'The updated classic frame starting from Mirage block' },
    y2003: {
      value: '2003',
      description:
        'The “modern” Magic card frame, introduced in Eighth Edition and Mirrodin block.',
    },
    y2015: {
      value: '2015',
      description: 'The holofoil-stamp Magic card frame, introduced in Magic 2015.',
    },
    future: 'The frame used on cards from the future',
  },
);
export type Frame = EnumValue<typeof Frame>;

export const FrameEffect = defineEnum(
  'FrameEffect',
  `
  The frame_effects field tracks additional frame artwork applied over a particular frame.
  For example, there are both 2003 and 2015-frame cards with the Nyx-touched effect.
  `,
  {
    legendary: 'The cards have a legendary crown',
    miracle: 'The miracle frame effect',
    nyxtouched: 'The nyxtouched frame effect',
    draft: 'The draft-matters frame effect',
    devoid: 'The devoid frame effect',
    tombstone: 'The Odyssey tombstone mark',
    colorshifted: 'A colorshifted frame',
    inverted: 'The FNM-style inverted frame',
    sunmoondfc: 'The sun and moon transform marks',
    compasslanddfc: 'The compass and land transform marks',
    originpwdfc: 'The Origins and planeswalker transform marks',
    mooneldrazidfc: 'The moon and Eldrazi transform marks',
    waxingandwaningmoondfc: 'The waxing and waning crescent moon transform marks',
    showcase: 'A custom Showcase frame',
    extendedart: 'An extended art frame',
    companion: 'The cards have a companion frame',
    etched: 'The cards have an etched foil treatment',
    snow: 'The cards have the snowy frame effect',
    lesson: 'The cards have the Lesson frame effect',
    shatteredglass: 'The cards have the Shattered Glass frame effect',
    convertdfc: 'The cards have More Than Meets the Eye™ marks',
    fandfc: 'The cards have fan transforming marks',
    upsidedowndfc: 'The cards have the Upside Down transforming marks',
    spree: 'The cards have Spree asterisks',
    fullart: 'The cards have a full-art frame',
    enchantment: 'The cards have an enchantment frame',
    translucent: 'The cards have a translucent frame',
    surgefoil: 'The cards have a surge foil treatment',
  },
);
export type FrameEffect = EnumValue<typeof FrameEffect>;

export const Game = defineEnum('Game', 'A game that a card print is available in.', {
  paper: 'Paper Magic',
  arena: 'Magic: The Gathering Arena',
  mtgo: 'Magic Online',
  astral: 'Astral Cards',
  sega: 'Sega Dreamcast Cards',
});
export type Game = EnumValue<typeof Game>;

export const GameChangerCategory = defineEnum(
  'GameChangerCategory',
  'The category of a card on the Commander Game Changer list.',
  {
    combo: 'Combo',
    fastmana: 'Fast mana',
    disruption: 'Disruption',
    advantage: 'Advantage',
    tutor: 'Tutor',
  },
);
export type GameChangerCategory = EnumValue<typeof GameChangerCategory>;

export const ImageStatus = defineEnum(
  'ImageStatus',
  'The state of a card print’s image on Scryfall.',
  {
    missing: 'No image yet, or the image is still being processed',
    placeholder: 'A placeholder image is shown until a real one is available',
    lowres: 'The image is from a low-quality source',
    highres_scan: 'The image is a high-resolution scan',
  },
);
export type ImageStatus = EnumValue<typeof ImageStatus>;

export const Language = defineEnum(
  'Language',
  `
  Scryfall archives Magic cards in 17 languages (including some unofficial languages).

  Each Card object indicates its language in the lang property using an ISO-like code. When available, cards may also include their printed text in printed_name, printed_type_line, and printed_text fields.

  Please note that Oracle text is always English, per game rules. Cards printed in non-English languages are a translation of the Oracle text at the time the card was printed, but these texts do not receive errata.

  Our support for multiple languages in older sets is limited. We are expanding this data slowly over time.
  `,
  {
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    it: 'Italian',
    pt: 'Portuguese',
    ja: 'Japanese',
    ko: 'Korean',
    ru: 'Russian',
    zhs: 'Simplified Chinese',
    zht: 'Traditional Chinese',
    he: 'Hebrew',
    la: 'Latin',
    grc: 'Ancient Greek',
    ar: 'Arabic',
    sa: 'Sanskrit',
    ph: 'Phyrexian',
    tlh: 'Klingon',
    qya: 'Quenya',
    dw: 'Dwarvish',
  },
);
export type Language = EnumValue<typeof Language>;

export const Layout = defineEnum(
  'Layout',
  `
  The layout property categorizes the arrangement of card parts, faces, and other bounded regions on cards. The layout can be used to programmatically determine which other properties on a card you can expect.

  Specifically:

      Cards with the layouts split, flip, transform, and double_faced_token will always have a card_faces property describing the distinct faces.
      Cards with the layout meld will always have an all_parts property pointing to the other meld parts.
  `,
  {
    normal: 'A standard Magic card with one face',
    split: 'A split-faced card',
    flip: 'Cards that invert vertically with the flip keyword',
    transform: 'Double-sided cards that transform',
    modal_dfc: 'Double-sided cards that can be played either-side',
    meld: 'Cards with meld parts printed on the back',
    leveler: 'Cards with Level Up',
    class: 'Class-type enchantment cards',
    case: 'Case-type enchantment cards',
    saga: 'Saga-type cards',
    adventure: 'Cards with an Adventure spell part',
    mutate: 'Cards with Mutate',
    prototype: 'Cards with Prototype',
    battle: 'Battle-type cards',
    planar: 'Plane and Phenomenon-type cards',
    scheme: 'Scheme-type cards',
    vanguard: 'Vanguard-type cards',
    token: 'Token cards',
    double_faced_token: 'Tokens with another token printed on the back',
    emblem: 'Emblem cards',
    augment: 'Cards with Augment',
    host: 'Host-type cards',
    art_series: 'Art Series collectable double-faced cards',
    reversible_card: 'A Magic card with two sides that are unrelated',
    prepare: 'Two-part cards with a prepare spell (e.g. Adventurous Eater // Have a Bite)',
    front_card: 'Jumpstart front cards',
  },
);
export type Layout = EnumValue<typeof Layout>;

export const Legality = defineEnum(
  'Legality',
  `
  An object describing the legality of a card across play formats. Possible legalities are legal, not_legal, restricted, and banned.
  `,
  {
    legal: 'Legal',
    not_legal: 'Not Legal',
    restricted: 'Restricted',
    banned: 'Banned',
  },
);
export type Legality = EnumValue<typeof Legality>;

export const ManaType = defineEnum(
  'ManaType',
  `
The types of mana a card can produce, as used in a Card object’s produced_mana.

Unlike Color, this includes C for colorless mana.
  `,
  {
    W: 'White',
    U: 'Blue',
    B: 'Black',
    R: 'Red',
    G: 'Green',
    C: 'Colorless',
    T: 'Tap symbol (only produced by Sole Performer, Unfinity)',
  },
);
export type ManaType = EnumValue<typeof ManaType>;

export const Rarity = defineEnum('Rarity', 'The rarity of a card print.', {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  special: 'Special',
  mythic: 'Mythic rare',
  bonus: 'Bonus',
});
export type Rarity = EnumValue<typeof Rarity>;

export const RelatedCardComponent = defineEnum(
  'RelatedCardComponent',
  'The role a related card plays in a relationship between cards.',
  {
    token: 'A token related to this card',
    meld_part: 'One of the cards that meld together',
    meld_result: 'The card that melded cards become',
    combo_piece: 'A card related in another way',
  },
);
export type RelatedCardComponent = EnumValue<typeof RelatedCardComponent>;

export const SecurityStamp = defineEnum('SecurityStamp', 'The security stamp on a card print.', {
  oval: 'Oval stamp',
  triangle: 'Triangle stamp',
  acorn: 'Acorn stamp',
  circle: 'Circle stamp',
  arena: 'Arena stamp',
  heart: 'Heart stamp',
});
export type SecurityStamp = EnumValue<typeof SecurityStamp>;
