import { defineEnum, type EnumValue } from 'src/common/types/graphql-enum';

export const SetType = defineEnum(
  'SetType',
  `
  Scryfall provides an overall categorization for each Set in the set_type property.
  `,
  {
    core: 'A yearly Magic core set (Tenth Edition, etc)',
    expansion: 'A rotational expansion set in a block',
    masters: 'A reprint set that contains no new cards',
    eternal: 'An Eternal companion set (e.g. The Hobbit Eternal)',
    alchemy: 'An Arena-only digital set',
    masterpiece: 'Masterpiece Series premium foil cards',
    arsenal: 'A set that contains a marketing card',
    from_the_vault: 'From the Vault gift sets',
    spellbook: 'Spellbook series gift sets',
    premium_deck: 'Premium Deck Series decks',
    duel_deck: 'Duel Decks',
    draft_innovation: 'Draft Innovation product sets',
    treasure_chest: 'Magic Online treasure chest prize sets',
    commander: 'Commander preconstructed decks',
    planechase: 'Planechase sets',
    archenemy: 'Archenemy sets',
    vanguard: 'Vanguard card sets',
    funny: 'A funny un-set or set with funny promos',
    starter: 'A starter/introductory set',
    box: 'A gift box set',
    promo: 'A set with non-redeemable promotional cards',
    token: 'A set made up of tokens and emblems',
    memorabilia: 'A set made up of gold-bordered, oversize, or trophy cards that are not legal',
    minigame: 'A set made up of minigames',
  },
);
export type SetType = EnumValue<typeof SetType>;
