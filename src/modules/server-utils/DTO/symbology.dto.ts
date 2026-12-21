import { PickType } from '@nestjs/mapped-types';
import { Symbology } from 'src/modules/symbology/models/symbology.model';

/** A symbol as Scryfall sends it, checked by the validators on the Symbology model's fields. */
export class SymbologyDTO extends PickType(Symbology, [
  'object',
  'symbol',
  'svg_uri',
  'loose_variant',
  'english',
  'transposable',
  'represents_mana',
  'appears_in_mana_costs',
  'mana_value',
  'hybrid',
  'phyrexian',
  'cmc',
  'funny',
  'colors',
  'gatherer_alternates',
]) {}
