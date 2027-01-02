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
  gold: { title: 'Flüelen, from the Lake of Lucerne', artist: 'J. M. W. Turner' },
  forest: { title: 'Sunny Autumn Day', artist: 'George Inness' },
  lagoon: { title: 'Low Tide at Pourville', artist: 'Claude Monet' },
  sea: { title: 'The Cliffs at Beg-ar-Fry', artist: 'Maxime Maufra' },
  tide: { title: 'Water Lilies', artist: 'Claude Monet' },
  blue: { title: 'Nocturne: Blue and Silver, Chelsea', artist: 'James McNeill Whistler' },
  green: { title: 'Bridge over a Pond of Water Lilies', artist: 'Claude Monet' },
  ink: { title: 'Point Judith, Rhode Island', artist: 'Martin Johnson Heade' },
};
