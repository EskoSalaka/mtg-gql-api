import { Field, ObjectType } from '@nestjs/graphql';
import { Expose } from 'class-transformer';
import { IsOptional, IsUrl } from 'class-validator';

@ObjectType()
export class CardImagery {
  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, {
    nullable: true,
    description:
      'A transparent, rounded full card PNG. This is the best image to use for videos or other high-quality content.',
  })
  png: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, {
    nullable: true,
    description:
      'A full card image with the rounded corners and the majority of the border cropped off. Designed for dated contexts where rounded images can’t be used.',
  })
  border_crop: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, {
    nullable: true,
    description:
      'A rectangular crop of the card’s art only. Not guaranteed to be perfect for cards with outlier designs or strange frame arrangements',
  })
  art_crop: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true, description: 'A large full card image' })
  large: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true, description: 'A medium-sized full card image' })
  normal: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, {
    nullable: true,
    description: 'A small full card image. Designed for use as thumbnail or list icon.',
  })
  small: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true, description: 'A full card JPEG image' })
  jpeg: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true, description: 'A thumbnail-sized full card WebP image' })
  thumb: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true, description: 'A grid-sized full card WebP image' })
  grid: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true, description: 'A display-sized full card WebP image' })
  display: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true, description: 'A WebP crop of the card’s art only' })
  art: string | null;

  @Expose()
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true, description: 'A cropped full card WebP image' })
  crop: string | null;
}
