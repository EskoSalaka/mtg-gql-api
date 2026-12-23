import { Injectable } from '@nestjs/common';
import * as _ from 'lodash';
import { CardService } from 'src/modules/card/card.service';
import type { Card } from 'src/modules/card/models/card.model';
import { Rarity } from 'src/modules/card/types/card.enums';
import type { BoosterContentsArgs } from './types/booster-args.type';
import { BoosterGenerationError } from './types/booster-generation-error.type';

const MYTHIC_CHANCE = 1 / 8;

type Printings = Card[]; // The cards of a set that have the same name, e.g. with different art

@Injectable()
export class BoosterService {
  constructor(private cardService: CardService) {}

  /**
   * Opens random booster packs of the set. Returns the ids of each pack's cards: the rares first,
   * then the uncommons, the commons and the basic land. A pack has no two cards with the same name.
   *
   * It is a simple approximation of a real booster: every card of a rarity is as likely, and there
   * are no foils or special slots.
   */
  async openPacks(
    setId: string,
    count: number,
    contents: BoosterContentsArgs,
  ): Promise<string[][] | BoosterGenerationError> {
    const cards = await this.cardService.findBoosterCards(setId);
    const [basicLands, others] = _.partition(cards, (card) => card.type_line?.startsWith('Basic '));
    const ofRarity = (rarity: Rarity) =>
      groupByName(others.filter((card) => card.rarity === rarity));

    const lands = groupByName(basicLands);
    const commons = ofRarity(Rarity.common);
    const uncommons = ofRarity(Rarity.uncommon);
    const rares = ofRarity(Rarity.rare);
    const mythics = ofRarity(Rarity.mythic);

    const slots: [kind: string, wanted: number, available: number][] = [
      ['rares', contents.rares, rares.length + mythics.length],
      ['uncommons', contents.uncommons, uncommons.length],
      ['commons', contents.commons, commons.length],
    ];
    for (const [kind, wanted, available] of slots) {
      if (available < wanted) {
        return new BoosterGenerationError(kind, wanted, available);
      }
    }

    return _.times(count, () => {
      const mythicCount = _.clamp(
        _.times(contents.rares, Math.random).filter((roll) => roll < MYTHIC_CHANCE).length,
        Math.max(0, contents.rares - rares.length), // Mythics fill in when the rares run out
        mythics.length,
      );

      return [
        ...pick(mythics, mythicCount),
        ...pick(rares, contents.rares - mythicCount),
        ...pick(uncommons, contents.uncommons),
        ...pick(commons, contents.commons),
        ...pick(lands, contents.land ? 1 : 0),
      ];
    });
  }
}

function groupByName(cards: Card[]): Printings[] {
  return Object.values(_.groupBy(cards, 'name'));
}

/**
 * The ids of random cards with different names. The name is picked before the printing, so having
 * several printings doesn't make a card more likely.
 */
function pick(cards: Printings[], count: number): string[] {
  return _.sampleSize(cards, count).map((printings) => _.sample(printings)!.id);
}
