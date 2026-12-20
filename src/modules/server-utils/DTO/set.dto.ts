import { PickType } from '@nestjs/mapped-types';
import { Set, setUpdateFields } from 'src/modules/set/models/set.model';

/** A set as Scryfall sends it, checked by the validators on the Set model's fields. */
export class SetDTO extends PickType(Set, ['id', ...setUpdateFields]) {}
