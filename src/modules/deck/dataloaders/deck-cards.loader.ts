import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import type { NestDataLoader } from 'src/common/interceptors/dataloader.interceptor';
import type { CardQueryFields } from 'src/modules/card/card.service';
import { DeckService } from '../deck.service';
import type { DeckCard } from '../models/deck-card.model';

export interface DeckCardsLoaderKey {
  deckId: string;
  fields: CardQueryFields; // The fields the query selected from the cards and their relations
}

const union = <T>(lists: T[][]) => [...new Set(lists.flat())];

function mergeFields(fields: CardQueryFields[]): CardQueryFields {
  return {
    cardFields: union(fields.map((field) => field.cardFields)),
    cardFaceFields: union(fields.map((field) => field.cardFaceFields)),
    rulingFields: union(fields.map((field) => field.rulingFields)),
    priceFields: union(fields.map((field) => field.priceFields)),
  };
}

/**
 * Loads the cards of decks, a batch in one query that selects every card field requested in it.
 * The cache key includes the fields, so cards loaded with fewer fields are never reused for a
 * selection that needs more.
 */
@Injectable()
export class DeckCardsLoader implements NestDataLoader<DeckCardsLoaderKey, DeckCard[]> {
  constructor(private deckService: DeckService) {}

  generateDataLoader(): DataLoader<DeckCardsLoaderKey, DeckCard[], string> {
    return new DataLoader<DeckCardsLoaderKey, DeckCard[], string>(
      async (keys) => {
        const deckIds = [...new Set(keys.map((key) => key.deckId))];
        const deckCards = await this.deckService.findCards(
          deckIds,
          mergeFields(keys.map((key) => key.fields)),
        );

        const cardsByDeck = new Map<string, DeckCard[]>();
        for (const deckCard of deckCards) {
          const cards = cardsByDeck.get(deckCard.deck_id);
          if (cards) {
            cards.push(deckCard);
          } else {
            cardsByDeck.set(deckCard.deck_id, [deckCard]);
          }
        }

        return keys.map((key) => cardsByDeck.get(key.deckId) ?? []);
      },
      {
        cacheKeyFn: (key) =>
          `${key.deckId}|${JSON.stringify(Object.values(key.fields).map((list: string[]) => [...list].sort()))}`,
      },
    );
  }
}
