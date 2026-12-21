import { PickType } from '@nestjs/mapped-types';
import { Exclude } from 'class-transformer';
import { Ruling } from 'src/modules/ruling/models/ruling.model';

/** A ruling as Scryfall sends it, checked by the validators on the Ruling model's fields. */
export class RulingDTO extends PickType(Ruling, [
  'oracle_id',
  'source',
  'published_at',
  'comment',
]) {
  @Exclude()
  object: unknown; // always 'ruling', not stored
}
