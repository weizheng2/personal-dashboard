import { Accent } from '@modules/dashboard/domain/dashboard';

export interface Artwork {
  readonly title: string;
  readonly artist: string;
}

/**
 * The painting for each colour. `public/art/` has two crops of each: `<accent>-wide.avif`, and
 * `<accent>-small.avif` for phones.
 */
export const ARTWORKS: Readonly<Record<Accent, Artwork>> = {
  ember: { title: 'Twilight in the Wilderness', artist: 'Frederic Edwin Church' },
  sunset: { title: 'The Burning of the Houses of Lords and Commons', artist: 'J. M. W. Turner' },
  gold: { title: 'Flüelen, from the Lake of Lucerne', artist: 'J. M. W. Turner' },
  forest: { title: 'Sunny Autumn Day', artist: 'George Inness' },
  lagoon: { title: 'Low Tide at Pourville', artist: 'Claude Monet' },
  sea: { title: 'The Cliffs at Beg-ar-Fry', artist: 'Maxime Maufra' },
  aurora: { title: 'A View from Moel Cynwich', artist: 'William Turner of Oxford' },
  lilac: { title: 'Water Lilies (Agapanthus)', artist: 'Claude Monet' },
  rose: { title: 'The Pink Cloud', artist: 'Henri-Edmond Cross' },
  ink: { title: 'Point Judith, Rhode Island', artist: 'Martin Johnson Heade' },
};
