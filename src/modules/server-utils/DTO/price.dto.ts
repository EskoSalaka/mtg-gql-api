import { PickType } from '@nestjs/mapped-types';
import { Price } from 'src/modules/card/models/price.model';

/** A card's prices as Scryfall sends them, checked by the validators on the Price model's fields. */
export class PriceDto extends PickType(Price, [
  'card_id', // set from the card's id, see CardDTO.prices
  'usd',
  'usd_foil',
  'usd_etched',
  'eur',
  'eur_foil',
  'eur_etched',
  'tix',
]) {}
