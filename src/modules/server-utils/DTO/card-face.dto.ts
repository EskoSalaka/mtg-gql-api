import { PickType } from '@nestjs/mapped-types';
import { CardFace, cardFaceUpdateFields } from 'src/modules/card/models/card-face.model';

/** A card face as Scryfall sends it, checked by the validators on the CardFace model's fields. */
export class CardFaceDTO extends PickType(CardFace, [
  'id', // card id + face index, set by CardDTO.card_faces
  'card_id', // set from the card's id, see CardDTO.card_faces
  ...cardFaceUpdateFields,
]) {}
