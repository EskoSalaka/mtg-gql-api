import {
  Args,
  createUnionType,
  Field,
  Mutation,
  ObjectType,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import type DataLoader from 'dataloader';
import { UUIDResolver } from 'graphql-scalars';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import { Loader } from 'src/common/interceptors/dataloader.interceptor';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import {
  buildPaginatedListResult,
  PaginatedListResult,
} from 'src/common/types/paginated-list-result.type';
import { Auth, CurrentUser } from 'src/modules/auth/auth.decorators';
import type { AuthenticatedUser } from 'src/modules/auth/auth.service';
import { BoosterGenerationError } from 'src/modules/booster/types/booster-generation-error.type';
import { CardFace } from 'src/modules/card/models/card-face.model';
import { Card } from 'src/modules/card/models/card.model';
import { LatestPrice } from 'src/modules/card/models/price.model';
import { Ruling } from 'src/modules/ruling/models/ruling.model';
import { UserLoader } from 'src/modules/user/dataloaders/user.loader';
import { User } from 'src/modules/user/models/user.model';
import { DeckCardsLoader, type DeckCardsLoaderKey } from './dataloaders/deck-cards.loader';
import { DeckService } from './deck.service';
import { DeckCard } from './models/deck-card.model';
import { Deck } from './models/deck.model';
import {
  CreateDeckInput,
  CreateSealedDeckArgs,
  DeckQueryArgs,
  MoveDeckCardArgs,
  SetDeckCardArgs,
  UpdateDeckInput,
} from './types/deck-inputs.type';
import { DeckVisibility } from './types/deck.enums';
import { NotEnoughCopiesError } from './types/not-enough-copies-error.type';

@ObjectType()
class DeckPage extends PaginatedListResult(Deck) {}

@ObjectType({ description: 'A deck that was deleted.' })
class DeletedDeck {
  @Field(() => UUIDResolver)
  id: string;

  constructor(id: string) {
    this.id = id;
  }
}

const DeckResult = createUnionType({
  name: 'DeckResult',
  description:
    "The deck, or EntityNotFoundError if the deck doesn't exist or isn't yours to see or change, or the card doesn't exist.",
  types: () => [Deck, EntityNotFoundError] as const,
});

const CreateSealedDeckResult = createUnionType({
  name: 'CreateSealedDeckResult',
  description:
    'The new deck, EntityNotFoundError if a set does not exist, or BoosterGenerationError if a set has too few cards for its packs.',
  types: () => [Deck, EntityNotFoundError, BoosterGenerationError] as const,
});

const MoveDeckCardResult = createUnionType({
  name: 'MoveDeckCardResult',
  description:
    'The deck, EntityNotFoundError if you have no deck with the id, or NotEnoughCopiesError if the board has too few copies of the card.',
  types: () => [Deck, EntityNotFoundError, NotEnoughCopiesError] as const,
});

const DeleteDeckResult = createUnionType({
  name: 'DeleteDeckResult',
  description: 'The deleted deck, or EntityNotFoundError if you have no deck with the id.',
  types: () => [DeletedDeck, EntityNotFoundError] as const,
});

@Resolver(() => Deck)
export class DeckResolver {
  constructor(private deckService: DeckService) {}

  @Query(() => DeckResult, { description: 'The deck, if it is public or yours.' })
  async deck(
    @Args('id', { type: () => UUIDResolver }) id: string,
    @CurrentUser() user: AuthenticatedUser | undefined,
  ): Promise<typeof DeckResult> {
    return (
      (await this.deckService.findVisible(id, user?.id)) ?? new EntityNotFoundError('Deck', id)
    );
  }

  @Query(() => DeckPage, {
    description: 'Public decks, the most recently changed first unless ordered otherwise.',
  })
  async decks(@Args() query: DeckQueryArgs) {
    const { rows, count } = await this.deckService.findPage(query, {
      visibility: DeckVisibility.public,
    });

    return buildPaginatedListResult(query, rows, count);
  }

  @Auth()
  @Query(() => DeckPage, {
    description:
      'Your decks, public and private, the most recently changed first unless ordered otherwise.',
  })
  async my_decks(@Args() query: DeckQueryArgs, @CurrentUser() user: AuthenticatedUser) {
    const { rows, count } = await this.deckService.findPage(query, { owner_id: user.id });

    return buildPaginatedListResult(query, rows, count);
  }

  @Auth()
  @Mutation(() => Deck, { description: 'Creates a deck that you own.' })
  create_deck(@Args('input') input: CreateDeckInput, @CurrentUser() user: AuthenticatedUser) {
    return this.deckService.create(user.id, input);
  }

  @Auth()
  @Mutation(() => CreateSealedDeckResult, {
    description:
      'Opens random booster packs of one or more sets, like booster_packs, and creates a private deck with their cards in the sideboard, to build the main deck from.',
  })
  create_sealed_deck(
    @Args() { boosters }: CreateSealedDeckArgs,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<typeof CreateSealedDeckResult> {
    return this.deckService.createSealed(user.id, boosters);
  }

  @Auth()
  @Mutation(() => DeckResult, { description: 'Changes one of your decks.' })
  async update_deck(
    @Args('id', { type: () => UUIDResolver }) id: string,
    @Args('input') input: UpdateDeckInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<typeof DeckResult> {
    const deck = await this.deckService.findOwned(id, user.id);

    return deck ? this.deckService.update(deck, input) : new EntityNotFoundError('Deck', id);
  }

  @Auth()
  @Mutation(() => DeleteDeckResult, { description: 'Deletes one of your decks and its cards.' })
  async delete_deck(
    @Args('id', { type: () => UUIDResolver }) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<typeof DeleteDeckResult> {
    const deck = await this.deckService.findOwned(id, user.id);
    if (!deck) {
      return new EntityNotFoundError('Deck', id);
    }

    await this.deckService.remove(deck);

    return new DeletedDeck(id);
  }

  @Auth()
  @Mutation(() => DeckResult, {
    description:
      'Sets how many copies of a card one board of your deck has. 0 takes the card out of the board.',
  })
  async set_deck_card(
    @Args() { deck_id, card_id, board, quantity }: SetDeckCardArgs,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<typeof DeckResult> {
    const deck = await this.deckService.findOwned(deck_id, user.id);

    if (!deck) {
      return new EntityNotFoundError('Deck', deck_id);
    }

    const isSet = await this.deckService.setCard(deck, card_id, board, quantity);

    return isSet ? deck : new EntityNotFoundError('Card', card_id);
  }

  @Auth()
  @Mutation(() => MoveDeckCardResult, {
    description: 'Moves copies of a card from one board of your deck to another.',
  })
  async move_deck_card(
    @Args() { deck_id, card_id, from, to, quantity }: MoveDeckCardArgs,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<typeof MoveDeckCardResult> {
    const deck = await this.deckService.findOwned(deck_id, user.id);
    if (!deck) {
      return new EntityNotFoundError('Deck', deck_id);
    }

    const isMoved = await this.deckService.moveCard(deck, card_id, from, to, quantity);

    return isMoved ? deck : new NotEnoughCopiesError(from, quantity);
  }

  @Auth()
  @Mutation(() => DeckResult, {
    description:
      'Copies a public deck, or one of your own, into a new private deck that you own. Later changes to either deck leave the other as it is.',
  })
  async clone_deck(
    @Args('id', { type: () => UUIDResolver }) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<typeof DeckResult> {
    const source = await this.deckService.findVisible(id, user.id);

    return source ? this.deckService.clone(source, user.id) : new EntityNotFoundError('Deck', id);
  }

  @ResolveField(() => User, { description: 'The user who owns the deck.' })
  owner(
    @Parent() deck: Deck,
    @Loader(UserLoader) userLoader: DataLoader<string, User | undefined>,
  ) {
    return userLoader.load(deck.owner_id);
  }

  @ResolveField(() => [DeckCard], {
    description: 'The cards in the deck, by board, then by card name.',
  })
  cards(
    @Parent() deck: Deck,
    @SelectedFields(Card, 'card') cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'card.card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'card.rulings') rulingFields: ModelField<Ruling>[],
    @SelectedFields(LatestPrice, 'card.prices') priceFields: ModelField<LatestPrice>[],
    @Loader(DeckCardsLoader) deckCardsLoader: DataLoader<DeckCardsLoaderKey, DeckCard[]>,
  ) {
    return deckCardsLoader.load({
      deckId: deck.id,
      fields: { cardFields, cardFaceFields, rulingFields, priceFields },
    });
  }
}
