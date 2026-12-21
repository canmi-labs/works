# Layouts

What `@canmi/design` frames a page with, exported as `@canmi/design/layouts/<name>.svelte` and a
module beside it as `@canmi/design/layouts/<name>`. A layout stands between the components and an
app's own interface: it may draw components, and no component draws it -- [components.md](components.md).

## A layout owns the viewport, so it is never put inside anything

**A component may be put anywhere, as many times as wanted; a layout cannot be put inside
anything.** That is the line between the two, and size is not: a layout holds the viewport whole --
which regions are fixed, which one scrolls, how they stack where the screen is narrow -- so a page
has one, and nothing holds a second inside it. Like a component it knows nothing of an app's data:
it leaves places, and the app fills each.

**Where a place stands is the layout's, and what fills it is the app's.** The widths, the heights,
the insets, which region scrolls and where they stack are decided once here, so two apps on one
layout cannot drift apart by a pixel; the app passes what goes in each place and never sets how it
sits. Made after the console's and space's sidebars were found 4px apart on 2026-10-10, each drawn
by hand from the other.

## The shell

**`@canmi/design/layouts/shell.svelte` is the frame an app's pages stand in**, the console's. The sidebar down the left, 15rem
wide: its head as tall as the top bar, inset 0.75rem; its pages below, inset as the head is and a
quarter rem from the head, scrolling on their own; its foot under them. **The head is the app's to
give or leave out** -- the console's holds finding, space's sidebar has none -- and without one the
pages stand 0.75rem off the sidebar's top. The top bar, its three places in a grid of `1fr auto 1fr`
so the middle is centered whatever the sides hold, inset 2rem, both bars on `--background-surface`:
one frame a layer above the page as a card is, lighter than it in either theme. The page between
them, the one region that scrolls, its column at most 90rem wide, inset 2rem, its parts 1.5rem
apart. Where the viewport is narrower than 48rem the regions stack into one column that scrolls
whole.

**Two settings, and only two, vary it; everything else is fixed.**

- **`density` is how tall the top bar stands**: `regular`, 4rem, as Geist's does, and `compact`,
  3.5rem, the console's. The words are the size classes Apple's guidelines and the density
  settings of Material and Carbon use for one thing drawn closer.
- **`span` is which bar runs the whole edge**: `sidebar`, top to bottom, the top bar cut at it --
  the console's; or `bar`, side to side, the sidebar starting under it. **A spanning bar owes the
  sidebar and the page nothing**: its places stand as in the cut bar, inset by the bar's own 2rem,
  never aligned to the sidebar's width or the page's column, and the page keeps its own inset
  either way. The bar's left is one whole, `corner` first -- a name, a mark -- and `start` after
  it, 1rem apart, at every width.

Both named with the author on 2026-10-11: the console is `compact` and spans with its sidebar,
space's design pages `compact` and span with their bar.

**The page's region is `main#content`**, focusable, so a skip link lands on it, and given to the
app bound and with its scroll, for an app that keeps a reader's place in it.

**Neither bar is selectable, and the page is**; what a reader would quote in a bar is made
selectable by the app where it stands.

**What only the app's framework knows reaches the shell as a prop**: `afterNavigate`, which it calls
with what to do after each move to another page, as SvelteKit's `afterNavigate` is passed, and the
loading bar's `navigating`, a getter saying whether a move is under way, as SvelteKit's
`navigating.to` says. Design imports no framework, [styles.md](styles.md), "Design builds on kit,
and on no framework".

## The sidebar folds to its icons

**Where the app gives `onfold`, a button at the sidebar head's end folds it to a strip of its
icons**, by the author's word on 2026-12-19, a bare icon button, `layout-sidebar-right-filled`
giving way to `layout-sidebar-filled` as it folds. `folded` is the app's to keep, so the server draws the sidebar as it was left. Folded, the
strip is 3.6875rem wide, so the wash under a page's icon is a square, 34px, by the author's word:
its icons move 4px in with its edge and never up or down. **Folding is one movement, by the author's
word**: the edge, the page beside it, the icons, the words' fading and what the app stands there are
all drawn from the one value `--folded`, `pursue` of `@canmi/kit/motion`, so they begin and end
together, and a press midway turns them all from where they stand. None of them has a transition of
its own. A group's name, `nav-heading.svelte`, gives its place to a short rule of the same height,
and the way back, `back-link.svelte`, its chevron to `arrow-back` at an icon's size over the same
square wash, by the author's word. A page's name, a group's at its rule and the way back's are told by a tooltip to the right. The head's own content leaves the fold button
alone there, and a key that reaches it, as finding's shortcut, unfolds the sidebar around it. What
the app stands in the sidebar follows by `layouts/folding`, which reads `--folded`. The drawer of a
narrow screen is always whole.

## The sidebar is dragged wider, to its icons, or away

**Where the app gives `onarrange`, the sidebar's edge is dragged**, by the author's word on
2026-12-20, and what a drag leaves, `Arranged` of `layouts/folding`, is the app's to keep with
`folded`, `hidden` and `width`. A pointer resting on the edge draws a 2px line in
`--color-accent` there. Dragged right, the sidebar widens from 240px, its narrowest and its first, up
to 480px. Dragged left past the narrowest, letting go folds it to its icons; dragged on to the
screen's edge, it is gone. While a let go would fold or unfold it, its place is drawn as a dashed box
in `--color-accent` with a caret, `caret-left-filled` or `caret-right-filled`, the way it would go.

**Gone, the sidebar leaves the screen to the page**, and the bar's left place holds the button that
brings it back, as the head's own fold button does; the fold button then folds it away rather than
to its icons. A drag from the screen's left edge brings back its icons. That edge starts below the
bar, which keeps its own controls.

**A pointer resting on the left edge for 200ms draws it over the page**, by the author's word, as a
window standing 0.375rem in from the screen's edges, ruled, lifted by a shadow and rounded concentric
with the macOS window's corner, a squircle of 1.5rem the author measured, `rounded-nested-squircle`.
Its content stands where it would pinned. It goes 300ms after the pointer leaves it, never while a
menu opened from it stands open, and Escape closing such a menu leaves it. Its edge, drawn only along
its straight side, widens it there without pinning it, and it stays 2 seconds after for the pointer
to come back. Its head's button is then `pin`, filled on hover, and pins it as it was. A press before
the 200ms drags as ever.

## A narrow screen keeps the page first and the sidebar in a drawer

Below 48rem the shell stands the top bar first and the page under it, by the author's word: the bar
holds the menu, the page's title and the theme switch, and the bar's left place moves to the top of
the drawer. The menu draws the sidebar from the left as a drawer over the page, the page dimmed
under it, closed by a press on the page, a move or Escape. The page runs under the browser's own
bars, `viewport-fit=cover`, its bar, its drawer and its foot kept clear by the safe area's insets,
and `page.svelte` holds a narrower inset. Safari colors its bottom bar from what stands at the
page's bottom edge, so while the drawer is drawn a strip of the drawer's surface stands there, and
for a moment after it closes a strip of the page's ground.

## A list of pages

**`nav-link.svelte` is one page in a list of pages**: an 18px icon, or the app's own mark given as
the `mark` snippet, and the page's name. Its `current` is what assistive technology is told, `page`
where it is the page and `true` where the page is somewhere under it, and either draws it selected.
**An entry leading a level below ends in a chevron**, `deeper`, as quiet as the way back up,
`up-link.svelte`; `back-link.svelte` is the way back to where the reader came from.

**A list's selection glides to the page pressed**, by the author's word: one wash drawn under the
page being read, `nav-selection.svelte`, which springs from the row it stood on to the one pressed,
its height following, at once where less motion is asked. Each row keeps the wash under the pointer
as its own, `lifted`, and draws its own selection until the list's stands, handing it over in one
frame. It is the reader's to turn off, kept by the app and passed as `glide`, and holds only while
motion is not reduced.

**A wait outlasting a glance draws a thin bar across the top**, `loading-bar.svelte`: while a move
is under way or `waiting` of `waiting.svelte` holds, shown after 120ms, easing toward the end and
never reaching it, still for a reader moving less.

## A move between pages carries its cards

By the author's word, a move between two pages of the same host is carried by their cards as a
container transform, `carry` of `@canmi/design/layouts/morph` on the app's `onNavigate`, and
`move.css`: every card marks its outer frame `data-card`, and each card of the page left shares a
view transition name with the new page's card of the same place among them. The transition draws
each outline itself at every size, its ground, rule, radius and corner shape easing from the old
card's to the new card's, on the author's spring of a card changing state, stiffness 280 and damping
32 on a mass of one, drawn by CSS as a `linear()` curve, its length following how far the outlines
travel. The contents cross with a blur, and a word or a mark standing the same on both pages slides
whole and sharp. Only cards with a match move. Which parts run is the reader's, kept by the app and
passed as `moves`: `cards` whether a move is carried at all, `pieces` whether the words and marks
slide; both hold only while motion is not reduced.

## A page and its head

`page.svelte` is a page's column inside the shell, and `page-head.svelte` its top: the title, named
once in the top bar and here for assistive technology alone, a line of facts or the page's own
`start`, as a search field, on the left, and the page's actions on the right.
