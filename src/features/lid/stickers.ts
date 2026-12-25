import type { Content, Stats } from '../../content'
import { copy } from '../../content/copy'
import { winName } from '../../content/winName'
import { deepFreeze } from '../../lib/deepFreeze'
import { ordinal } from '../../lib/formatNumber'
import { PATHS } from '../../lib/paths'
import { firstWeekNote, resultLabel } from '../cv/describe'
import { entryAnchor, sectionAnchor } from '../sections/sectionIds'
import { pileAnchor } from './anchor'
import { employers, introduction } from './career'
import {
  balanceLines,
  compactSats,
  fieldFigure,
  fieldWin,
  filingNumbers,
  findById,
  firstWeekSats,
  inPersonCity,
  latestPodiumWin,
  projectHome,
  projectSummary,
  shortEventName,
  siteHost,
} from './facts'
import type {
  BadgeSpec,
  ComplianceLabelSpec,
  GroupLabelSpec,
  GroupSpec,
  LidItem,
  MedalSpec,
  PillSpec,
  RibbonSpec,
  StickerSpec,
  TextLink,
  WristbandSpec,
} from './stickerSpecs'

/*
 * The lid's stickers in reading order. The DOM follows this order, so a
 * screen reader and the Tab key meet the name first, then the badge and its
 * ribbons, the introduction, the way to the contact section and the way
 * down; and then the pile under its own heading, in six groups that each say
 * one thing he did, and last the contact links. Where each sticker lands is
 * decided by placement/ alone.
 *
 * Which stickers exist is a design decision and is written here. What they
 * say is not: every name, count, city and address is read from the content.
 */

/** The cover: the first screen, and nothing but. */
export const COVER_IDS = ['name', 'lanyard', 'badge', 'hello', 'contact', 'cue'] as const

/**
 * The pile: everything else that has been stuck on, one scroll down. It is in
 * six groups, and each starts with its word.
 */
export const PILE_IDS = [
  'pile-title',
  'pile-kicker',
  'cv',
  'group-work',
  'job-finite-computer',
  'job-fedi',
  'job-zion',
  'job-blockspaces',
  'job-ncr',
  'group-patents',
  'patents',
  'group-wins',
  'wins-count',
  'ncr-win',
  'latest-win',
  'group-projects',
  'last-pay-wins',
  'clawthing-store',
  'pleb-fm',
  'arion-parking',
  'group-organized',
  'organized-count',
  'bitcoin-plus-plus',
  'city-florianopolis',
  'city-nairobi',
  'city-taipei',
  'city-riga',
  'city-istanbul',
  'city-toronto',
  'city-austin',
  'city-berlin',
  'group-talks',
  'workshop',
  'elsewhere',
  'tilt',
  'sound',
] as const

export const STICKER_IDS = [...COVER_IDS, ...PILE_IDS] as const

export type CoverId = (typeof COVER_IDS)[number]
export type PileId = (typeof PILE_IDS)[number]
export type StickerId = (typeof STICKER_IDS)[number]

export { EMPLOYER_IDS } from './career'

/**
 * The stickers that are buttons. They stay hidden until the page's script
 * shows them, so they are stuck down after everything else.
 */
export const CONTROL_IDS = ['tilt', 'sound'] as const satisfies readonly StickerId[]

type Spec = StickerSpec<StickerId>
type Item = LidItem<StickerId>
type ProfileLinkId = Content['profile']['links'][number]['id']

/** A city pill, and the hackathon that puts the city on the lid. */
const CITY_PILLS: readonly (readonly [StickerId, string])[] = [
  ['city-florianopolis', 'btcpp-florianopolis-2025'],
  ['city-nairobi', 'btcpp-nairobi-2026'],
  ['city-taipei', 'btcpp-taipei-2025'],
  ['city-riga', 'btcpp-riga-2025'],
  ['city-istanbul', 'btcpp-istanbul-2025'],
  ['city-toronto', 'btcpp-toronto-2026'],
  ['city-austin', 'btcpp-austin-2025'],
  ['city-berlin', 'lightning-pp-berlin-2025'],
]

const WORKSHOP_TALK = 'how-to-win-every-hackathon'
/** The win that was chosen from a field of teams, and so gets a medal. */
export const FIELD_WIN = 'ncr-global-hackathon-2021'
const ELSEWHERE: readonly ProfileLinkId[] = ['github', 'x', 'linkedin']

type GroupName = keyof typeof copy.lid.pile.groups

function badge({ profile }: Content, stats: Stats): BadgeSpec<StickerId> {
  const { role, location } = profile
  const { badge: words, nav } = copy.lid

  return {
    id: 'badge',
    kind: 'badge',
    roles: words.roles,
    photoAlt: words.photoAlt(profile.name),
    givenName: profile.givenName,
    familyName: profile.familyName,
    title: role.title,
    organization: `${role.organization} · ${location.city}, ${location.regionCode}`,
    ribbonsLabel: nav.sections,
    ribbons: sectionRibbons(stats),
  }
}

/**
 * The badge's ribbons: what he is. Each leads to the section that shows it,
 * but the one for the hackathons, which stands for two sections: it carries a
 * pin for the ones he has won and a pin for the ones he has organized, each
 * with its count, and each pin leads to its own section.
 */
function sectionRibbons(stats: Stats): readonly RibbonSpec[] {
  const { ribbons } = copy.lid
  const won = ribbons.times(stats.wins.total)
  const ran = ribbons.times(stats.organized.count)

  return [
    { label: ribbons.engineer, href: sectionAnchor('work'), tone: 'ink' },
    {
      label: ribbons.hackathons,
      tone: 'hi',
      pins: [
        {
          id: 'winner',
          label: ribbons.winner,
          count: won,
          href: sectionAnchor('wins'),
          tone: 'ink',
        },
        {
          id: 'organizer',
          label: ribbons.organizer,
          count: ran,
          href: sectionAnchor('organized'),
          tone: 'tang',
        },
      ],
    },
    { label: ribbons.builder, href: sectionAnchor('projects'), tone: 'gum' },
    { label: ribbons.speaker, href: sectionAnchor('talks'), tone: 'mint' },
    { label: ribbons.inventor, href: sectionAnchor('patents'), tone: 'white' },
  ]
}

/**
 * The first screen: who he is, his badge, two lines of introduction, a quiet
 * way straight to the contact section for whoever came to write to him, and
 * the way down.
 */
function cover(content: Content, stats: Stats): readonly Spec[] {
  const { profile } = content
  const { hello, lanyard, cue, contact } = copy.lid

  return [
    {
      id: 'name',
      kind: 'name',
      name: profile.name,
      lines: [profile.givenName, profile.familyName],
    },
    {
      id: 'lanyard',
      kind: 'lanyard',
      left: [siteHost(profile.site), lanyard.city],
      right: lanyard.loop,
    },
    badge(content, stats),
    {
      id: 'hello',
      kind: 'hello',
      greeting: hello.greeting,
      lead: hello.lead,
      highlight: hello.highlight,
      lines: introduction(content),
    },
    {
      id: 'contact',
      kind: 'cue',
      text: contact.text,
      href: sectionAnchor('contact'),
      quiet: true,
    },
    { id: 'cue', kind: 'cue', text: cue.text, href: pileAnchor(), quiet: false },
  ]
}

/** What the pile opens with: its heading, a line under it, and the way to the plain CV. */
function pileOpening(): readonly Spec[] {
  const { pile, cvSticker } = copy.lid
  const [first = '', second = ''] = pile.title

  return [
    { id: 'pile-title', kind: 'heading', lines: [first, second] },
    { id: 'pile-kicker', kind: 'scrawl', text: pile.kicker },
    { id: 'cv', kind: 'assetTag', ...cvSticker, href: PATHS.cv },
  ]
}

/** The word over a group. Its id says which: `group-wins` stands over the wins. */
function groupLabel(name: GroupName): GroupLabelSpec<StickerId> {
  return { id: `group-${name}`, kind: 'groupLabel', text: copy.lid.pile.groups[name] }
}

/** What he has won: how many, the one from the largest field, and the latest. */
function winnings({ wins }: Content, stats: Stats): readonly Spec[] {
  const { winsSeal } = copy.lid
  const latest = latestPodiumWin(wins)
  const city = latest.eventPlace?.city ?? null
  const year = String(latest.year)

  return [
    {
      id: 'wins-count',
      kind: 'starburst',
      label: winsSeal.summary(stats.wins.total),
      top: winsSeal.top,
      figure: winsSeal.times(stats.wins.total),
      bottom: winsSeal.bottom,
      href: sectionAnchor('wins'),
    },
    medal(wins),
    {
      id: 'latest-win',
      kind: 'foilWin',
      rank: ordinal(latest.result.place),
      title: winName(latest),
      lines: [latest.event, city === null ? year : `${city}, ${year}`],
      href: entryAnchor('wins', latest.id),
    },
  ]
}

/** The medal for the win that was chosen from a field: its rank, the field and who took it. */
function medal(wins: Content['wins']): MedalSpec<StickerId> {
  const words = copy.lid.medal
  const win = fieldWin(findById(wins, FIELD_WIN, 'win'))
  const rank = ordinal(win.result.place)
  const field = fieldFigure(win.field)
  const event = `${win.event} ${String(win.year)}`

  return {
    id: 'ncr-win',
    kind: 'medal',
    label: words.summary(rank, field, event, win.team.name),
    rank,
    lines: [words.outOf(field), words.teams],
    rim: [event, words.team(win.team.name)],
    tone: 'hi',
    href: entryAnchor('wins', win.id),
  }
}

/** The compliance label: every filing that names him, by its publication number. */
function patentLabel({ patents }: Content): ComplianceLabelSpec<StickerId> {
  const words = copy.lid.patentLabel
  const numbers = filingNumbers(patents)

  return {
    id: 'patents',
    kind: 'complianceLabel',
    heading: numbers.length === 1 ? words.one : words.many,
    numbers,
    href: sectionAnchor('patents'),
  }
}

/** What he has organized: how many, for whom most of them were, and where. */
function organizing(content: Content, stats: Stats): readonly Item[] {
  const { organizedSeal, record } = copy.lid
  const { count, countryCount, includesOnline } = stats.organized
  const { editions, stageSessions } = stats.bitcoinPlusPlus

  return [
    {
      id: 'organized-count',
      kind: 'roundBadge',
      label: includesOnline
        ? organizedSeal.summary(count, countryCount)
        : organizedSeal.summaryInPerson(count, countryCount),
      ring: [
        organizedSeal.label,
        includesOnline
          ? organizedSeal.countries(countryCount)
          : organizedSeal.countriesInPerson(countryCount),
      ],
      figure: String(count),
      href: sectionAnchor('organized'),
    },
    {
      id: 'bitcoin-plus-plus',
      kind: 'record',
      mark: record.mark,
      lines: [record.name, record.editions(editions), record.sessions(stageSessions)],
      href: content.bitcoinPlusPlus.profileUrl,
    },
    cities(content),
  ]
}

/** The cities, all cut from the colour of the count they add up to, so that they read as one thing. */
function cities({ organized }: Content): GroupSpec<StickerId> {
  return {
    kind: 'group',
    key: 'cities',
    label: copy.lid.cities.label,
    stickers: CITY_PILLS.map(([id, eventId]): PillSpec<StickerId> => ({
      id,
      kind: 'pill',
      text: inPersonCity(findById(organized, eventId, 'hackathon')),
      tone: 'mint',
      href: entryAnchor('organized', eventId),
    })),
  }
}

/** The two project stickers that also say what the project won. */
function winners({ projects: records, wins }: Content): readonly [Spec, Spec] {
  const button = findById(records, 'last-pay-wins', 'project')
  const buttonWin = findById(wins, 'last-pay-wins', 'win')
  const jukebox = findById(records, 'pleb-fm', 'project')
  const jukeboxWin = findById(wins, 'pleb-fm', 'win')
  const result = `${resultLabel(jukeboxWin.result)} · ${shortEventName(jukeboxWin.event)}`
  const firstWeek = firstWeekSats(buttonWin)

  return [
    {
      id: 'last-pay-wins',
      kind: 'arcadeButton',
      label: `${button.name}: ${firstWeekNote(firstWeek)}`,
      top: button.name,
      bottom: copy.lid.button.firstWeek(compactSats(firstWeek)),
      href: projectHome(button),
    },
    {
      id: 'pleb-fm',
      kind: 'jukebox',
      name: jukebox.name,
      lines: [copy.lid.jukebox.tagline, `${result} ${String(jukeboxWin.year)}`],
      href: projectHome(jukebox),
    },
  ]
}

function projects(content: Content): GroupSpec<StickerId> {
  const parking = findById(content.projects, 'arion-parking', 'project')
  const crab = findById(content.projects, 'clawthing-store', 'project')
  const [button, jukebox] = winners(content)

  return {
    kind: 'group',
    key: 'projects',
    label: copy.lid.projects.label,
    stickers: [
      button,
      {
        id: 'clawthing-store',
        kind: 'crab',
        label: projectSummary(crab),
        caption: siteHost(projectHome(crab)),
        href: projectHome(crab),
      },
      jukebox,
      {
        id: 'arion-parking',
        kind: 'parkingSign',
        letter: copy.lid.parkingSign.letter,
        name: parking.name,
        href: projectHome(parking),
      },
    ],
  }
}

function workshop({ talks }: Content): Spec {
  const talk = findById(talks, WORKSHOP_TALK, 'talk')

  return {
    id: 'workshop',
    kind: 'bumper',
    lines: balanceLines(talk.title),
    note: copy.lid.bumper.note,
    href: entryAnchor('talks', talk.id),
  }
}

/** Where else he is to be found, on one band. The contact section has every way to reach him. */
function elsewhere({ profile: { links } }: Content): WristbandSpec<StickerId> {
  return {
    id: 'elsewhere',
    kind: 'wristband',
    label: copy.lid.nav.elsewhere,
    tone: 'hi',
    links: ELSEWHERE.map((linkId): TextLink => {
      const link = findById(links, linkId, 'profile link')
      return { label: link.shortLabel ?? link.label, href: link.url }
    }),
  }
}

/** The buttons, last in the markup: they are the lid's furniture, not its content. */
function controls(): readonly Spec[] {
  const words = copy.lid.controls

  return [
    { id: 'tilt', kind: 'tilt', lines: words.tilt },
    { id: 'sound', kind: 'sound', label: words.sound },
  ]
}

/** The cover's stickers, in reading order. */
export function coverStickers(content: Content, stats: Stats): readonly Item[] {
  return deepFreeze([...cover(content, stats)]) as readonly Item[]
}

/** The pile's stickers, in reading order: its heading first, then each group under its word, the buttons last. */
export function pileStickers(content: Content, stats: Stats): readonly Item[] {
  const items: readonly Item[] = [
    ...pileOpening(),
    groupLabel('work'),
    employers(content),
    groupLabel('patents'),
    patentLabel(content),
    groupLabel('wins'),
    ...winnings(content, stats),
    groupLabel('projects'),
    projects(content),
    groupLabel('organized'),
    ...organizing(content, stats),
    groupLabel('talks'),
    workshop(content),
    elsewhere(content),
    ...controls(),
  ]
  return deepFreeze(items) as readonly Item[]
}

/** Every sticker on the lid, the cover's and then the pile's, filled in from the content. */
export function lidStickers(content: Content, stats: Stats): readonly Item[] {
  return deepFreeze([
    ...coverStickers(content, stats),
    ...pileStickers(content, stats),
  ]) as readonly Item[]
}
