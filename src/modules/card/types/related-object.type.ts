import { Field, ObjectType } from '@nestjs/graphql';
import { Expose } from 'class-transformer';
import { IsEnum, IsString, IsUrl, IsUUID } from 'class-validator';
import { RelatedCardComponent } from './card.enums';

@ObjectType({
  description: `An object describing a related card.
  
  Cards that are closely related to other cards (because they call them by name, 
  or generate a token, or meld, etc) have a all_parts property that contains 
  Related Card objects. Those objects have the following properties:`,
})
export class RelatedCardInfo {
  @Expose()
  @IsUUID()
  @Field({ description: 'The ID of the related card.' })
  id: string;

  @Expose()
  @IsString()
  @Field({ description: 'A content type for this object, always related_card. ' })
  object: string;

  @Expose()
  @IsEnum(RelatedCardComponent)
  @Field(() => RelatedCardComponent, {
    description: `A field explaining what role this card plays in this relationship,
    one of token, meld_part, meld_result, or combo_piece. `,
  })
  component: RelatedCardComponent;

  @Expose()
  @IsString()
  @Field({ description: 'The name of the related card.' })
  name: string;

  @Expose()
  @IsString()
  @Field({ description: 'The type line of the related card.' })
  type_line: string;

  @Expose()
  @IsUrl()
  @Field({ description: 'The URI for this card on Scryfall API.' })
  uri: string;
}
