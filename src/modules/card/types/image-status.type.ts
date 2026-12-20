import { registerEnumType } from '@nestjs/graphql';

enum ImageStatus {
  missing = 'missing',
  placeholder = 'placeholder',
  lowres = 'lowres',
  highres_scan = 'highres_scan',
}

registerEnumType(ImageStatus, {
  name: 'ImageStatus',
  description: 'The state of a card print’s image on Scryfall.',
  valuesMap: {
    missing: { description: 'No image yet, or the image is still being processed' },
    placeholder: { description: 'A placeholder image is shown until a real one is available' },
    lowres: { description: 'The image is from a low-quality source' },
    highres_scan: { description: 'The image is a high-resolution scan' },
  },
});

export default ImageStatus;
