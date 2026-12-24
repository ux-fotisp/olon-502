export interface MusicEmbed {
  id: string;
  provider: 'soundcloud';
  title: { en: string; el: string };
  artist: string;
  artistUrl: string;
  collectionTitle: string;
  collectionUrl: string;
  /** Verbatim SoundCloud widget player URL (loaded only after External Media consent). */
  playerSrc: string;
  height: number;
}

/**
 * Vertical stack of SoundCloud embeds rendered in /other-arts#music.
 * To add another embed, append one object below — no template or CSS changes required.
 */
export const MUSIC_EMBEDS: MusicEmbed[] = [
  {
    id: 'sipno-sounds-of-mine',
    provider: 'soundcloud',
    title: {
      en: 'Sipno — Sounds of mine (SoundCloud)',
      el: 'Sipno — Sounds of mine (SoundCloud)',
    },
    artist: 'Sipno',
    artistUrl: 'https://soundcloud.com/meizonlogos',
    collectionTitle: 'Sounds of mine',
    collectionUrl: 'https://soundcloud.com/meizonlogos/sets/sounds-of-mine',
    playerSrc:
      'https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/playlists/soundcloud%253Aplaylists%253A362696717&color=%23080404&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true&visual=true',
    height: 450,
  },
];
