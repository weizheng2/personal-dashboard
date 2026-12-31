import { Accent } from '@modules/dashboard/domain/dashboard';

export interface Artwork {
  readonly title: string;
  readonly artist: string;
  /** How far down the part to show is, because the header is much wider than it is tall. */
  readonly focus: string;
}

/** The painting for each colour, stored as `public/art/<accent>.webp`. */
export const ARTWORKS: Readonly<Record<Accent, Artwork>> = {
  ember: { title: 'Twilight in the Wilderness', artist: 'Frederic Edwin Church', focus: '64%' },
  sunset: {
    title: 'The Burning of the Houses of Lords and Commons',
    artist: 'J. M. W. Turner',
    focus: '43%',
  },
  gold: { title: 'Flüelen, from the Lake of Lucerne', artist: 'J. M. W. Turner', focus: '60%' },
  forest: { title: 'Sunny Autumn Day', artist: 'George Inness', focus: '28%' },
  lagoon: { title: 'Low Tide at Pourville', artist: 'Claude Monet', focus: '45%' },
  sea: { title: 'The Cliffs at Beg-ar-Fry', artist: 'Maxime Maufra', focus: '30%' },
  aurora: { title: 'A View from Moel Cynwich', artist: 'William Turner of Oxford', focus: '42%' },
  lilac: { title: 'Water Lilies (Agapanthus)', artist: 'Claude Monet', focus: '8%' },
  rose: { title: 'The Pink Cloud', artist: 'Henri-Edmond Cross', focus: '38%' },
  ink: { title: 'Point Judith, Rhode Island', artist: 'Martin Johnson Heade', focus: '22%' },
};
