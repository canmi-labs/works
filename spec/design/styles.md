# Design: the system the console and Lookout are built on

`@canmi/design` is the design system: a contract of names every style gives a value to, the styles,
a scale of measures, the frame's sheets, and the components and layouts standing on them, each the
console's own, moved here with its architecture. What it draws is [components.md](components.md),
and what it frames a page with [layouts.md](layouts.md).

## Design builds on kit, and on no framework

**`@canmi/kit` is the framework-free base, and design stands on it**: state with its seams, behavior,
theme and motion are kit's, [../kit/state.md](../kit/state.md) and [../kit/motion.md](../kit/motion.md),
and design imports them rather than holding copies. **Neither depends on a framework**: no
SvelteKit, no `$app`, by the author's word. What only an app's framework knows reaches a component as
a prop or a snippet, as the shell's `afterNavigate` and the loading bar's `navigating` do, and kit's
preferences are wired by the app through kit's seams, `@canmi/web/seams` for a SvelteKit app.

## A component reads a role, and a style gives every role a value

**The contract is a fixed set of names, each a role; a style is a value for every name**, in light
and in dark. A component reads only the contract's names and never a palette's color, so one
family of components takes any style, and a style is changed without touching a component. The
palettes under it -- `palettes/mono.css` and the rest -- keep their own names, which only a style
reads. What an app reads beyond the contract is its own and declared in its own stylesheet; a
value two apps declare alike moves into the contract.

**The names are listed once, in code: `@canmi/design/contract`**, which a page drawing the
system reads, and whose test holds every style to it -- each name given a value on the root and on
either theme's mark, and nothing declared outside the contract's groups.

**Mono is the first style, `@canmi/design/styles/mono.css`**, the console's neutral look. It imports
its palette itself, so an app imports the style and nothing under it. The palette is exported as well,
`@canmi/design/styles/palette.css`, for a page that reads the values as text -- space's
specimens, which write each value where the server renders it -- never for an app to import.

**Concrete is the second style, `@canmi/design/styles/concrete.css`**, gray on white, mono's names at
the values of the site's palette, laid over mono, which it imports itself, its four status colors
mono's own, copied by the author's word on 2026-12-06. Its light's strong interaction is 0.055
rather than the site's 0.07, by the author's word on 2026-12-09, as the site's stood a field
nearly twice as far off a surface as its default rank, where the dark's stands it in step with the
rest. **Which an app wears is by
whom it is for**, by the author's word on 2026-12-03: concrete for an app many people use who are no
specialists, its account pages and sign-in among them; mono's pure black and white only for a tool
that is deeply technical, as the console.

## A theme is a mark, and any element may carry one

**A theme is `data-theme="light"` or `data-theme="dark"`, and the nearest mark decides.** The
document's root carries one, set before the first frame by `@canmi/design/theme`'s script from the
reader's cookie or their system and moved by its `applyTheme`; any element below may carry the
other, and every token inside it takes that theme's value. A style declares its light on the root
and on `[data-theme='light']` and its dark over it on `[data-theme='dark']`, its palette too,
**every name declared again on each mark**. There is no `.dark` class: the kit's `.dark` stays with
the kit and the apps still on it -- [../kit/theme.md](../kit/theme.md).

**A component reads tokens and never asks which theme it is in**: no `dark:` variant, no branch on
the mark. Why one mark and not a second set of names, or the class beside it, is RFC mvplj.

## How a name is made

**`--{group}-{role}`**: the group is the property the value is laid on, the role what it does
there. Where a group ranks its roles, the ranks are one scale for every group: `subtle`, `muted`,
`default`, `strong`. Every word is the full word, and none is a component's: a name says what a
value is for, not who first wanted it.

| group         | names                                                                                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `background`  | `base`, under everything; `surface`, a card on it; `scrim`; `sheer`, the surface let thin; `opened`, what a row opens in place; `floating`, a menu or a tip over everything |
| `border`      | `subtle`, `default`, `strong`                                                                                                                                               |
| `foreground`  | `subtle`, `muted`, `default`, `strong`: text, and the icons and marks drawn as text is                                                                                      |
| `interaction` | `subtle`, `muted`, `default`, `strong`: ranks of one tint, laid over a ground; and `focus`                                                                                  |
| `status`      | `success`, `info`, `warning`, `critical`                                                                                                                                    |
| `shadow`      | `surface`, the shadow a surface casts, `none` in mono; `floating` and `raised`                                                                                              |
| `opacity`     | `dimmed`, a part shown but not to be reached                                                                                                                                |
| `font`        | `sans`, `mono`, and `sans-cap-height`                                                                                                                                       |

**`--font-sans-cap-height` is the sans's capital height**, `H` from its baseline to its top, what
CSS's `cap` unit should give and Chrome does not read right from this sans. It names its font,
since another face's capitals stand at another height.

**The focus ring is information's hue at full OKHSL saturation, a shade darker than
`--status-info` in either theme, APCA Lc 5**, counted before APCA's clip at 10: in mono
`oklch(0.626 0.203 258.6)` in the light and `oklch(0.543 0.207 258.6)` in the dark. **There is no
`--accent`**: information's blue is held by `--status-info` as every other status holds its hue.
**A selection is drawn as focus is**: `--interaction-focus` solid, with white on it, declared by the
style on `::selection`. Why, and what was tried first, is RFC qb7r9.

## The scale

**`@canmi/design/scale.stylex` holds the measures, and they are the same under every style**: a
style changes colors and never a size. Each is a StyleX const, so a reading declaration keeps the
value as written. A measure joins when a component on the system first reads it, not before.

- **Type sizes are named for what they set, seven steps**: `caption` 12px, `label` 13px and `body`
  14px for the interface; `prose` 16px for text to be read; `title` 20px for a section, `headline`
  24px for a page and `display` 32px for a document and a figure read at a glance. Never a t-shirt
  size or a number -- RFC wb3ro.
- **Radii are named for what they round, six steps and the pill**: `chip`, `control`, `field`,
  `panel`, `card`, `stage` and `full`, each the `--radius-*` value the frame's `rounded-*` class
  reads, so a corner written in StyleX and one written as a class are one value. Their sizes and
  their nesting are "A corner is Apple's app icon curve, a step by what it rounds", below.
- **Weights are `regular`, `medium`, `semibold`; a border's width is `hairline`; a line's height
  `relaxed`; a ring's widths `rest`, `bold` and `offset`; a transition's length is `duration.base`.**
- **A wash under the pointer is drawn on a mouse alone, `pointer.fine`, and a press shows it**:
  `@media (hover: hover) and (pointer: fine)`, as a touch screen keeps `:hover` on whatever was last
  pressed. Every `:hover` is written `{ default: null, [pointer.fine]: value }` beside an `:active`
  of the same value, so a finger sees it while pressing and nothing once it lifts, a field's rule
  alone taking no press; `styles/src/pointing.test.ts` refuses a bare one.

A style may derive its values from parameters no component reads: mono's ranks and borders are one
tint of the foreground, `--interaction-tint`, and `--interaction-strength` is the default rank's
alpha, for a mark that lays that rank opaque.

**Every gray but the text steps off its base 1.5 times as far in the dark as in the light, measured
in CIELAB L\*.** The light's grounds are set and the dark's worked out, each on its own base, and each
value is written out since CSS cannot take L\*; mono's test reads its stylesheet and holds every
pair to the ratio.

**Every share of a color laid thin is a step of one ladder**, by the author's word on 2026-12-20:
`--interaction-step-0` stands 2.32 off the light's base in L\*, each step 1.5 times as far as the
one before, eight steps, and the dark's each 1.5 times the light's. A rank, a border, a shadow and
the scrim each take a step and never an alpha of their own, so the whole ladder is a start and a
ratio; mono's test holds both. sRGB levels are an encoding and oklch
L a cube root all the way to black, and neither reads as the eye does near black -- RFC trwdn.

**A surface is a step lighter than the base in both themes.** The light's surface is white and its
base `oklch(0.979 0 0)`; the dark's base is black and its surface `oklch(0.159 0 0)`, its step the
light's times 1.5 in L\*. Regions take the surface -- a card, the
shell's top bar and its sidebar -- and what is set into a region, a field or a framed button, stands
on the base again. **A surface casts no shadow in either theme.** Why, and what was tried first, is
RFC c656n.

**`--background-neutral` is one gray in both themes, CIELAB L\* 50**, halfway between them and
outside the 1.5 rule; mono's test holds it to both. It is a specimen box's, where the two themes are
drawn side by side, and never a page's or a component's -- RFC oonnv.

**Two grounds, and every other ground an interaction rank laid over one of them.** A ground that is
neither the page nor a card -- a hover, a selection, a control's fill, a skeleton -- is a rank: the
text's own color laid thin, translucent, so it adapts to the ground under it. A component takes a
rank, never an alpha of its own. **A control on a surface of its own lays the rank over that
surface, not in its place**, so it washes alike on the page and on a card, by the author's word on
2026-12-05: laid in its place on the page's ground, the dark's hover came out at the surface's own
gray. The ranks in mono, as the alpha of the text's color laid on:

| rank      | light                | dark                 |
| --------- | -------------------- | -------------------- |
| `subtle`  | step 0, 2.69 percent | step 0, 4.91 percent |
| `muted`   | step 0, 2.69 percent | step 0, 4.91 percent |
| `default` | step 1, 4.03 percent | step 1, 6.82 percent |
| `strong`  | step 2, 6.04 percent | step 2, 9.09 percent |

**`muted` shares `subtle`'s step**, as the two stood 0.39 apart in L\*, nearer than an eye tells side
by side, so the chosen and the hover below draw alike until the ladder gives them two steps. **Where
something chosen stands among what can be pointed at, the chosen takes `muted` and the hover
`subtle`; where only a hover shows, it takes `default`.** Why, and what was tried first, is RFC
ic4cd.

**A border is the text's own color laid thin too, on the same ladder**: `subtle` step 1, `default`
step 2 and `strong` step 5, in the light 4.03, 6.04 and 20.07 percent -- RFC h27v0 for what a border
is, RFC trwdn for the ratio. **A floating part, a menu, a tip or a notice, casts
`--shadow-floating`, and a raised control `--shadow-raised`**, black in both themes at steps 4 and 3
and at step 4; the scrim is black at step 7, and `--opacity-dimmed` fades a part out of reach to
half, one value wherever it is faded.

**Text is set by its APCA contrast on a surface, one target per tier in both themes**: `subtle` Lc
60, `muted` 75, `default` 90, `strong` the most there is, black or white, and each theme's lightness
worked back from the target -- RFC yvws0.

**A hue is drawn as graphics, and is set in OKHSL: saturation 100 in both themes, and its lightness
9 deeper in the dark than in the light.** The dark's lightness is chosen per hue: in mono
information is OKHSL lightness 50.8 at 258.6 in the dark, success 58.9 at 147.2, critical 56.5 at
23.1, each 9 lighter in the light. **Warning is the one exception: one value in both themes**, 79.1
at 76. Why, and what was tried first, is RFC b0i0r.

## Tailwind is the frame, opened only as far as the design allows

**Three layers write a page's CSS, and a declaration's layer is what it says, never where it is
written.** A static structure is Tailwind's, written on the element: display, flex and grid,
alignment, gap, padding and margin, size, position and layering, overflow, radius, a border's width
and style, text alignment, wrapping and truncation, the cursor, pointer events and selection.
StyleX keeps the design: every color and type size, transitions and animations, a structure that
moves with an animation or a state, a value worked out at run time, and a value the frame's steps
cannot write. A Svelte `<style>` is for an element with no class.

**Tailwind is opened only as far as the design allows, `@canmi/design/styles/tailwind.css`**: no
color, type size, weight or shadow of its own, the design's radii, one breakpoint, the reading
width, and spacing on the steps of `@canmi/design/styles/spacing`, which StyleX's spacing keeps as
well. **`framed` of `@canmi/design/styles/framed` puts the frame and StyleX's styles on one
element**, and one family of properties, its sides and shorthand folded in, is set on an element by
one of them alone, as StyleX's layers stand above Tailwind's and the frame would lose without a word.

**An app builds the frame itself**: its own sheet imports Tailwind's theme,
`@canmi/design/styles/tailwind.css`, Tailwind's utilities and `@canmi/design/styles/corners.css`,
and names its own markup and design's `dist/` as Tailwind's sources, so the classes design's
components write are generated.

**An app's `verify` holds its markup to the frame by a check**, by the author's word on 2026-12-07,
the console's the first and every app's the same: it refuses a class the frame does not open, a
value written in brackets, a class that colors or sizes type, a spacing off the steps, a family set
by both, and a static structure StyleX holds that the frame could write, naming the class for it.
A structure stays in StyleX where its value is one of states, its style is worked out from
arguments, taken under a condition or by an index, or switched with another on one element, where
the frame cannot write its value or the rest of its family, or where a comment `// held,` gives the
reason on the style or the line; design ships the steps the check reads.

- **A distance taken from another thing's size is named, never rounded onto a step**, a custom
  property on the app's sheet, as a title clearing the theme's switch beside it by the switch's
  side; a plain spacing is a step.
- **A rule reaching into a design component stands in the app's own sheet**, scoped by the mark its
  page sets and outside StyleX's layers so it stands over the component's own, never in a page's
  `<style>`, so no page ships a sheet of its own; the root layout's `<style>` alone stays, for the
  body and what has no class.

## An app's CSS ships as three sheets, apart by how often each changes

By the author's word on 2026-12-07, every app's build writes its CSS as three files, each named by
the hex of its content, so a deploy that leaves one alone leaves it cached: its `app.css`,
Tailwind's reset with design's tokens and rules, changing with the design and linked first as it
declares the layers' order; its frame's sheet, Tailwind's theme and every class in use, changing
when a class first comes into use; and `@canmi/design/styles/drawn.css`, which StyleX's build fills,
changing with any look. The split is three chunks of the bundler's `codeSplitting`, StyleX's
`cssInjectionTarget` the drawn one, and every hash the bundler writes is hex, `hashCharacters:
'hex'`.

## Every file an app names itself is named by its type, its source and its hash

**Every such file stands at `_app/immutable/{type}/{name.}{hash}.{ext}`**, by the author's word,
the console's the first: `{type}` is `styles`, `fonts` or `images`, `{hash}` the first eight hex
digits of its BLAKE3, and `{name}` its source where a type holds more than one, as
`images/vendor.{hash}.webp`, left out where one source fills the type, as every sheet and every
face. SvelteKit's own `assets` is left empty, and a build leaving a file there is refused; its
`entry`, `nodes` and `chunks` stay SvelteKit's.

- **An SVG is never a file of its own**: a mark is text by `?raw`, written into the page from the
  JS that imports it, each vendor's marks a chunk of their own, so a change to the code drawing them
  leaves them cached; a raster or a face asked by `?url` is named by the build before a page asks
  for it, so the server's page and the browser's name it alike. A tab's icon is a data address in
  its link alone, as a tab's icon can be named no other way; a page showing the same drawing writes
  it as markup.
- **A mark drawn into a page prefixes every id in it**, and every reference to one, by that copy's
  own `$props.id()`, so two of one mark on a page, or one hidden, never borrow each other's
  definitions. A mark coloring itself by a stylesheet of its own has it folded into its paths and
  the stylesheet left out, as a page holds every inline stylesheet as one.

## A color is mixed only at a strength the scale names

`color-mix` derives a color the contract does not hold, so a component mixes only at one of the
contract's four strengths, `--mix-subtle`, `--mix-muted`, `--mix-default` and `--mix-strong`, ranked
as the interactions are and set for each theme, in oklab, and never writes a percentage of its own.
Each strength is the one before times 1.5, 8, 12, 18 and 27 percent in the light, and the dark's
the light's times 1.5.

## A corner is Apple's app icon curve, a step by what it rounds

**Every corner is the superellipse Apple masks an app icon with**, `corner-shape: superellipse(1.585)`
on every element where the browser draws one, `@canmi/design/styles/corners.css`, a pill or a circle,
`full`, kept round. A square, as a face, a mark's box or a square button, takes `rounded-icon`, the
app icon's own corner, 36% of the side, and where the browser draws no corner shape the round corner
nearest it, 26.8%, `--radius-icon`.

**Anything else takes a step named for what it rounds**, its value at 1.33 h^0.6 of the height it
stands at, so a corner grows slower than what it rounds: `chip` 8px, a key, an inline label;
`control` 10px, a button of 32px, a link, a tooltip, a row's wash; `field` 12px, a field, a button of
40px; `panel` 16px, a menu, a tile; `card` 28px, a card or a section; `stage` 40px, a card standing
alone on a stage. A step holds a kind of thing, never a measured height. Where the browser draws no
corner shape each step stands round at 0.744 of its value, `@canmi/design/styles/tailwind.css`.

**A corner sitting in its container's corner takes `rounded-nested`, concentric with it**: the
container's `--outer-radius` less the `--inset` its place declares, never under `control`. A long one
keeps the squircle, `rounded-nested-squircle`, and a short one is a plain arc; elements side by side
take one shape, their longest's. No other value is written.

**The squircle is the reader's**, on unless turned off, kept as `squircle=off` in the `switches`
cookie and marked on the root as `data-corners` before the first frame, `@canmi/kit/theme/corners`;
off, each step is a plain arc at its first values, 4, 6, 6, 8, 10 and 10px, a square keeping its own.

## The focus ring marks the control a key reached, in its shape

**Keyboard focus draws a `0.125rem` outline in `--interaction-focus`, flush with the shape a person
sees**: a nav row's ring is on its inset wash, a field's on its whole box. A press draws none, as
`@canmi/kit/behavior/focus-source` records which input came last and
`@canmi/design/styles/interaction.css` takes the ring away after a pointer. A roving menu row is
marked by its highlighted ground and no ring. Where a control already draws a line for being chosen,
its focus ring is that same line. **A ring's width is one of `ring` of the scale**, never a number
written where it is drawn: `rest` a choice's own rule while unpicked, `bold`, 2px, the accent on
every ring, flush with what it surrounds or standing apart by a gap `offset` wide. A ring stands
apart only around a bare mark that fills no box of its own; a flush ring lies wholly outside the
edge, so it takes nothing of the room inside.

## Who is on it

The console, and Lookout, the workshop's plan board, by the author's word of 2026-11-29. The site and
space stay on the versions they pin until each moves.
