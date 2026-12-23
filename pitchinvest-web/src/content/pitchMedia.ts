/**
 * Médias de démo (miniatures + clips MP4) pour le feed et le lecteur.
 * Les mêmes URLs sont reprises dans supabase/seed.sql.
 */

export interface PitchMedia {
  thumbnailUrl: string
  previewUrl: string
}

const THUMB = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1280&h=720&q=80`

export const PITCH_MEDIA: Record<string, PitchMedia> = {
  'pa-nova': {
    thumbnailUrl: THUMB('photo-1625246333195-78d9c38ad449'),
    previewUrl:
      'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  },
  'cf-sante': {
    thumbnailUrl: THUMB('photo-1576091160399-112ba8d25d1d'),
    previewUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  },
  'ed-rw': {
    thumbnailUrl: THUMB('photo-1503676260728-1c00da094a0b'),
    previewUrl:
      'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
  },
  'log-gha': {
    thumbnailUrl: THUMB('photo-1586528116311-ad8dd3c8310d'),
    previewUrl:
      'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  },
  'tech-ng': {
    thumbnailUrl: THUMB('photo-1556742049-0cfed4f6a45d'),
    previewUrl: 'https://flutter.github.io/assets-for-api-docs/assets/videos/bee.mp4',
  },
  'agri-ke': {
    thumbnailUrl: THUMB('photo-1500595046743-cd271d694d30'),
    previewUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
  },
  'edu-ci': {
    thumbnailUrl: THUMB('photo-1509062522246-3755977927d7'),
    previewUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
  },
  'sante-ke': {
    thumbnailUrl: THUMB('photo-1579684385127-1ef15d508118'),
    previewUrl: 'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4',
  },
  'energy-tn': {
    thumbnailUrl: THUMB('photo-1509391366360-2e959784a276'),
    previewUrl: 'https://www.w3schools.com/html/movie.mp4',
  },
  'food-sn': {
    thumbnailUrl: THUMB('photo-1488459716781-31db52582fe9'),
    previewUrl: 'https://filesamples.com/samples/video/mp4/sample_640x360.mp4',
  },
  'edu-ng': {
    thumbnailUrl: THUMB('photo-1523240795612-9a054b0db644'),
    previewUrl:
      'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  },
}

export function getPitchMedia(pitchId: string): PitchMedia | undefined {
  return PITCH_MEDIA[pitchId]
}
