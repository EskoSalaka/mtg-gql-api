import { Module } from '@nestjs/common';
import { CardModule } from '../card/card.module';
import { SetModule } from '../set/set.module';
import { BoosterResolver } from './booster.resolver';
import { BoosterService } from './booster.service';

@Module({
  imports: [CardModule, SetModule],
  providers: [BoosterService, BoosterResolver],
  exports: [BoosterService],
})
export class BoosterModule {}
