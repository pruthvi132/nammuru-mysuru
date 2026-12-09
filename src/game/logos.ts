import type { SignLogo } from './textures'

// Real places' own logos, for their signboards: each from the place's website (public/logos), except AIISH's crest,
// from its Wikipedia page. Places without a logo online keep a painted board.

export const LOGOS = {
  borrbo: { src: '/logos/borrbo.png', aspect: 4.892 },
  roambay: { src: '/logos/roambay.png', aspect: 4.452 },
  xplorest: { src: '/logos/xplorest.png', aspect: 2.793 },
  greenhotel: { src: '/logos/greenhotel.png', aspect: 1.683 },
  leovishroam: { src: '/logos/leovishroam.png', aspect: 1, mark: true },
  vvce: { src: '/logos/vvce.png', aspect: 0.805, mark: true, plate: '#FFF6E5' },
  nie: { src: '/logos/nie.png', aspect: 0.786, mark: true, plate: '#FFF6E5' },
  jss: { src: '/logos/jss.png', aspect: 2.076, mark: true },
  aiish: { src: '/logos/aiish.png', aspect: 1, mark: true, plate: '#FFF6E5' },
} satisfies Record<string, SignLogo>
