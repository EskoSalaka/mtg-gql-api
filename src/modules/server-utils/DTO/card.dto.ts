import { PickType } from '@nestjs/mapped-types';
import { CardFaceDTO } from './card-face.dto';
import { Exclude, Expose, Transform, Type } from 'class-transformer';
import { IsArray, IsDefined, isObject, IsOptional, ValidateNested } from 'class-validator';
import { PriceDto } from './price.dto';
import { Card, cardUpdateFields } from 'src/modules/card/models/card.model';

/**
 * A card as Scryfall sends it, checked by the validators on the Card model's fields.
 * Only what differs from the model is declared here: the card's faces and prices, which are
 * stored in their own tables, and the keys Scryfall names differently or that are not stored.
 */
export class CardDTO extends PickType(Card, ['id', ...cardUpdateFields]) {
  /**
   * When creating a new CardFace, we need to create a unique id for it based on the related card_id so
   * that it is always the same for the same card face. We can do this simply by using the card_id and
   * appending a number to it. This way we can always identify the card face and update it in the database
   * when we get new data from the scryfall API. Its not a UUID but its fine for our purposes.
   *
   * We cant use a simple auto-incrementing id for the CardFace because we cant ensure the order of the data
   * coming from the scryfall API. We need to be able to uniquely identify each card face so that we can
   * update the data in the database when we get new data from the scryfall API.
   */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CardFaceDTO)
  @Transform(({ value, obj }) =>
    Array.isArray(value)
      ? value.map((v: CardFaceDTO, i: number) => {
          v.card_id = obj.id;
          v.id = `${obj.id}-${i}`;

          return v;
        })
      : value,
  )
  card_faces: CardFaceDTO[] = [];

  @IsDefined()
  @ValidateNested()
  @Type(() => PriceDto)
  @Transform(({ value, obj }) =>
    isObject(value) ? Object.assign(value, { card_id: obj.id }) : value,
  )
  prices: PriceDto;

  @Expose({ name: 'set' })
  override set_code: string; // Scryfall calls it `set`

  // Sent by Scryfall but not stored. Every other unknown key fails the update.
  @Exclude()
  foil: unknown; // deprecated by Scryfall, replaced by `finishes`

  @Exclude()
  nonfoil: unknown; // deprecated by Scryfall, replaced by `finishes`

  @Exclude()
  image_updated_at: unknown; // not stored yet
}
