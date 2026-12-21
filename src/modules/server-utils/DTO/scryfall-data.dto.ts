import { Expose, Type } from 'class-transformer';
import { IsArray, IsOptional, ValidateNested } from 'class-validator';
import { CardDTO } from './card.dto';
import { RulingDTO } from './ruling.dto';
import { SetDTO } from './set.dto';
import { SymbologyDTO } from './symbology.dto';

export class ScryfallDataDTO {
  @Expose()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CardDTO)
  cards: CardDTO[];

  @Expose()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SetDTO)
  sets: SetDTO[];

  @Expose()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RulingDTO)
  rulings: RulingDTO[];

  @Expose()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SymbologyDTO)
  symbology: SymbologyDTO[];
}
