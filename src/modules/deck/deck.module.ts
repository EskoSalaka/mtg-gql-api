import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { BoosterModule } from '../booster/booster.module';
import { CardModule } from '../card/card.module';
import { SetModule } from '../set/set.module';
import { UserModule } from '../user/user.module';
import { DeckCardsLoader } from './dataloaders/deck-cards.loader';
import { DeckResolver } from './deck.resolver';
import { DeckService } from './deck.service';
import { DeckCard } from './models/deck-card.model';
import { Deck } from './models/deck.model';

@Module({
  imports: [
    SequelizeModule.forFeature([Deck, DeckCard]),
    BoosterModule,
    CardModule,
    SetModule,
    UserModule,
  ],
  providers: [DeckService, DeckResolver, DeckCardsLoader],
})
export class DeckModule {}
