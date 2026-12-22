# Components

What `@canmi/design` draws: each a unit an interface is made of, standing on the contract and the
scale -- [styles.md](styles.md). What frames a whole page is a layout, not a component --
[layouts.md](layouts.md). Each is the console's own, moved here as it draws there, and is exported
by its name: `@canmi/design/components/<name>.svelte`, and a module beside it as
`@canmi/design/components/<name>`.

## What makes a component, and what does not

**A component knows nothing of any app's data**: it takes props and snippets and draws them. What
knows an app's own things -- the console's levels, its live socket, its author -- is that app's
interface, and stays in the app, however small it is. Size is not the line: a component may be one
element or several put together.

**A component may stand on smaller components and on primitives, never on a larger one**, so the
graph between them runs one way and has no loop; no directory says how large a component is, so one
that grows moves nowhere.

**One made of parts the app arranges is a compound component** -- `Menu.Root`, `Menu.Trigger`,
`Menu.Item` -- rather than one element configured by a heap of props. A fixed arrangement, a button
holding an icon, is one component.

**A component joins when a polished part of an app first draws it; one put together from others
joins once two apps have put it together the same way.** Until then it is made and used in the app
-- space first, where space needs something nothing has -- then split into its layers and moved
here, and the app reads it back.

## How one is written

**A component draws with StyleX and frames with Tailwind**, on the contract's names and the scale,
the two put on one element by `framed`, [styles.md](styles.md), "Tailwind is the frame, opened only
as far as the design allows". The app names design's `dist/` among Tailwind's sources, so a frame
class written here is generated; a caller's `class` is still taken and set after the component's own.

**A `.svelte` file is published as written** and imports its neighbors by the name the build gives
them -- `./optics.js` for `optics.ts` -- since the app's Svelte compiles it and the build only
copies it. **Each is declared beside it**, its `.svelte.d.ts` emitted by svelte2tsx as
`@sveltejs/package` emits one, a generic kept, and named by its export's `types`, so an app's
svelte-check holds every prop it passes; svelte2tsx reads TypeScript 6's API, which TypeScript 7 has
not, so design's build holds TypeScript 6 while works' own check runs 7. **StyleX is compiled by the app**, so what is published keeps every `stylex.create` and
`defineConsts` as written, for the app's StyleX plugin to compile with its own.

## A theme scope

**`@canmi/design/components/theme-scope.svelte` holds a part of a page in one theme**, its `theme`
the mark it puts on its element -- [styles.md](styles.md), "A theme is a mark, and any element may
carry one". Bare it is `display: contents` and lays out nothing of its own, so it may wrap as little
as one swatch, and a specimen may hold the two themes side by side, one scope each. With `ground` it
is a block painted in that theme's base and text: a window onto the other theme. What a reader is
told about a scope -- a label, a caption -- stands outside it, in the page's theme.

## A card's point runs on from its rule

**A card that points at what it is about does it with one point,
`@canmi/design/components/point.svelte`**: a triangle of the card's rule, and over it a triangle of
the card's ground standing in by the rule's width, both from the card's inner edge, the ground's
reaching a pixel into the card to cover the rule across the opening. The slanted sides run on from
the card's rule with no step at the joint. **The rule's width is read off the card as the browser
drew it**, since the browser snaps a rule to whole device pixels -- one at 1.8x, two at 2x -- and a
width written once would be right on one screen only; the slant takes half a device pixel more,
because a slanted line smoothed over its neighbors reads thinner than a straight one as wide. Drawn
first for the console's map card and timeline tip, decided with the author on 2026-10-10, and moved
here on 2026-10-11.

## A fold turns its chevron down and up

**A part that folds shows a chevron pointing down while shut and turns it to point up once open**,
never a chevron pointing sideways, by the author's word on 2026-12-22. **It is drawn by
`@canmi/design/components/fold-chevron.svelte` and by nothing else**, by the author's word on the same
day, so no fold picks its own icon, angle or timing: it owns `chevron-down`, the half turn over
`duration.base`, and in a head of words the muted foreground. Where the caller holds the state, as a
card folding its own record by a button, `open` turns it, and it takes the button's color; left off,
the trigger it stands directly in turns it by `data-state`, so an outer fold standing open turns no
inner one, as a foldable `settings/src/section.svelte` and `settings/src/fold.svelte` draw it.
`early`, how a kept fold was first drawn, lets the early script's flag stand over that state until
the fold reads itself back -- "State before the first frame" below.

## A tooltip

**A tooltip, `@canmi/design/components/tooltip.svelte`, stands in the theme, never inverted**: on the
theme's own surface and rule as a menu's panel does, light in the light theme and dark in the dark,
its point drawn in the same two colors over the label's rule, and never in the words' ink turned
into a ground. It names what it holds, in as few words as say it, and never by the browser's own
`title`. `info.svelte` is a tooltip on an info mark, for a note beside a label.

**Beside an icon, `side="right"`, it is a step smaller**, by the author's word on 2026-12-19: the
caption's size, a `chip` corner and 24px tall, its point touching the icon's wash.

## Compact things that answer a pointer share their gaps

**Where small things that answer a pointer stand side by side, the gap between two is split into
exact halves, each half the reach of the one beside it**, by the author's word on 2026-12-06: the
row stands with no gap, and each holds half of it as its own padding around what it draws, so a
pointer passing along never falls between two and a hover or a tooltip carries on unbroken. What is
drawn keeps its own size and the gap it was meant to show; a key's focus rings what is drawn, not the
reach around it. Their hover is sharp: a tooltip among them is `instant`, opening the moment a
pointer reaches it and closing the moment it leaves, with no delay, no grace toward its label and no
fade, so two never stand at once.

## A timezone choice

**`@canmi/design/components/zone-choice.svelte` is the one way a reader picks a timezone**, found by
typing, each zone beside its time of day on a 24 hour clock, UTC and the device's own suggested
first and the rest under their regions, the groups and the search `@canmi/kit/state/zones`. It
takes the zones offered and binds the one picked; whether dates follow the device is the app's
switch beside it. Moved from the console on 2026-12-10. An app of another design language draws its own field
in its own parts and shares `state/zones` alone, by the author's word on 2026-12-10.

## A list that scrolls inside a panel

**A list inside a panel shows how far it goes on by `scrolling.panel` of
`@canmi/design/styles/scrolling`**, by the author's word on 2026-12-19: a slim bar on the panel's
edge, always drawn, in a room of its own the rows' washes stop short of, its ends clear of the round
corners. The list stands its inset within the panel at both ends, and `scrolling.cut` cuts a row
passing either end in the row's own rounded shape, so its wash closes as it goes and never meets the
panel's edge. A timezone choice draws it; the console's switches show their bar only while the list
moves, by the author's word on 2026-12-22.

## An error page

**A page that fails is drawn as the site draws one**: the status, a hairline, and a sentence for a
person on one line in the middle -- `This page could not be found` for a 404, `Something went
wrong` for the rest -- and the way out at the foot;
`@canmi/design/components/error-page/status.svelte`. Where the sentence does not fit it breaks
at its own side of the hairline alone, into lines of one length by `text-wrap: balance`, its box
drawn in to the widest so the two stay centered, the status standing as it is. A browser that
broke, with no status, gets `client.svelte`: `This page crashed in the browser. Describing what
you were doing helps`, and the way out under it. Which of the two a page is, and the protocol's
names, are `@canmi/web/error`'s -- [../web/error.md](../web/error.md).

**The way out is `offer.svelte`, and the app gives it what it names**: the address to write to, and
the function that opens its report form. A component knows no app's mail and no error reporter, so
an app with neither still draws the page; with no report it offers the address alone, as a 404
does, since nothing failed. Each is told from the muted sentence around it by its ink alone, with
no underline.

## Icons

**Tabler is the system's icon family**, a peer every app that draws an icon depends on itself.

### An icon button

**A button that is only an icon is one component, `@canmi/design/components/icon-button.svelte`, in
one of three kinds, square or round.** `ghost` has no ground of its own and takes
`--interaction-default` on hover -- a bar's own controls, where nothing is chosen beside it.
`framed` is set into what it stands on, filled with the page's base as finding's field is, and ruled
by a one-pixel shadow rather than a border, as Geist's secondary button is, so the rule takes no
room and the button is exactly its size; its hover lays `--interaction-strong` over the fill and
leaves the rule -- a control set apart from what is around it. `bare`, by the author's word on
2026-12-20, has no ground at all and only darkens on hover, its icon a size larger, 22px, for the
sidebar's fold, the button bringing it back and the theme switch. A `filled` icon, where given,
stands in for the icon while hovered or pressed. A kind is added to it rather than
drawn again where it is wanted, so every icon answers a hover the same way; its `label` is its name
and its title both.

### An icon is drawn in layers

**An icon's box, its drawing's offset, its drawing's scale, and where its box sits among words are
four things, and only the first and the last are layout's.** The box is a square of the size asked
for, and its center is the one point everything around it aligns to. The drawing is then moved off
that center, and scaled about it, by the icon's row in `components/icon/src/optics.ts` -- in the
units of its own 24-unit grid, so one correction holds at every size it is drawn at. Both are done
through the drawing's `viewBox`, as the site's player's cog is -- web's `spec/styling/player.md` --
so the box, and any focus ring or frame around it, never moves; and a scaled drawing is given its
stroke back, so it keeps the weight of the icons beside it. `@canmi/design/components/icon.svelte`
draws every icon that way.

**An icon beside words is set in their line, its box's center on the middle of the letter nearest
it.** Find the words' baseline; take the height that letter stands to -- a lowercase to `1ex`, since
lowercase reaches neither up to the capitals nor down past the baseline as a whole; a capital or a
figure, which stand as tall, to the capital height -- and the middle of it is where the box's center
goes. The letter is the one the icon touches: the first of the words it stands before, the last of
the words it stands after, so `Deploys` centers its rocket on the capitals and a lowercase label on
its lowercase. The capital height is the contract's `--font-sans-cap-height` -- [styles.md](styles.md).
`words` on the icon does this, and `heightBeside` in `optics.ts` names the letter. The drawing's own
correction stays inside the box and the caller never sees it: the caller places the box, the icon's
row places the ink. **A dot set by words follows the same rule**, its middle on the middle of the
letter nearest it, whichever side it stands on. **A state an icon carries is a dot in the icon's
lower corner**, ringed in the surface -- or in `--badge-ground` where it stands on something else --
`badge` on the icon, so a line of icons, names and words needs no dot of its own beside the words.
Decided with the author on 2026-10-10.

**A correction is measured, and then judged.** An outline icon's ink is weighed by rendering it and
taking its centroid against the grid's center: `git-merge` centers at x 9.97, two units left,
because two circles and the stem sit on the left and one on the right. Its correction is three
quarters of that, 1.5 units right, since a drawing moved all the way to its centroid reads as having
overshot. The table holds one row per icon, so an icon is corrected once and is the same wherever it
appears.

## A link is never underlined

No link drawn on design is underlined, at rest or pointed at: a link in running words is told apart
by its stronger ink alone, and an app takes the line off every `a` in its own sheet.

## A button says its tone and whether it may be pressed, apart

A button's tone, primary, danger, warning or success, the last only ringed in its color, says what the action is; whether it may be pressed is
said apart, the same for every tone: one that cannot be stands on the card's own ground in the
default rule and muted words, so it keeps its place on a washed foot as on a card, by the author's
word on 2026-12-20, with a `not-allowed` cursor and no change under a pointer, never faded and never
tinted, by the author's word on 2026-12-06; `unready` draws it so while it still takes a
press, for a page that answers the press on a touch, where no pointer shows it refused,
`@canmi/design/components/button.svelte`. A card refusing what it holds says so by its words in
critical and its rule round in critical, its foot on its own ground, and its button simply waits.
**A quiet button that cannot be pressed stands bare**, no ground and no rule, its words the
faintest, so a Save waiting on a change reads as nothing to press, by the author's word on
2026-12-20. **A quiet button that destroys, `perilous`, turns its words critical under a pointer**,
its wash laid as on any quiet one, and back once the pointer leaves.

## A control holds until its act is confirmed

By the author's word on 2026-12-20, **a control whose act has not been confirmed stands on hold**:
it keeps the look it had, takes no other press and tells assistive technology it is busy, and it
turns to what the act made only once the act is confirmed done. Nothing is drawn ahead of the
answer. A wait outlasting a glance is told by the thin bar across the top alone, as every command
under way is counted by `waitedOn`, spec/design/layouts.md, "A wait outlasting a glance draws a
thin bar across the top"; a refused act leaves the control where it stood and the page says why.
`Held` of `@canmi/design/components/held` is the one mechanism: a button whose `onclick` answers
with an act holds until it settles, a switch whose `onchange` answers with an act turns only once
it comes to anything but false, and a settings card holds its Save while `onsave` is under way. A
command names the facets it changes by `touches`, so what is read again once it is done is exactly
those, spec/web/api.md, "A facet's answer is cached as it declares".

## A checkbox fills in the focus blue unless a tone says otherwise

A ticked box fills in `--interaction-focus`, as a switch turned on does; `tone` fills it in one of
the four status colors instead, and `color` takes any color of the app's own, used only where no
token fits, by the author's word on 2026-12-06, `@canmi/design/components/checkbox.svelte`. `box`
puts it before its words or after them.

## A field's menu keeps to the field's width

**A menu a field opens, `matched` on `menu-content.svelte`, is as wide as the field at least and one
and a half times it at most**, by the author's word on 2026-12-20: within that it is as wide as its
longest row, and a row longer still is cut short. It stands flush with the field's start and moves
only where the window's edge would cut it. Its rows may name what the field then shows short, as
North for N, or 1 hour for 1 hr, by the author's word on 2026-12-20.

**A menu leans below its trigger**, by the author's word on 2026-12-20: where its rows do not fit
below, it stays there and scrolls, and opens above only where the room below is under 30 percent
of the room above and below together. A menu that scrolls shows how far it goes on by
`scrolling.panel`, the bar always drawn, "A list that scrolls inside a panel". **A row's leading
column is drawn only in a menu where some row marks it**, an icon, a tick or a mark of its own, so a
menu of plain choices sets its words at the row's inset.

## A lone action stands bare, and a menu only where a neighbour holds more

A row's actions go in a menu behind its three dots, `more-menu.svelte`, only where the rows around it
hold more than one; where every row of a list holds one, each stands bare, pressed twice when it
cannot be undone, by the author's word. Such an action is a `compact` button, 24px, its row's words'
own height, its inline padding 8px and its corner `chip`, beside an icon button's `xs` of the same
side; `small`, 32px, stays a card's lesser action and `regular`, 40px, its main one. Its words may
widen as it asks a second press, never narrow.

## An action asked twice in place

An action in a row or a menu that cannot be undone runs on a second press, and the first asks for it
there: its words turn to `Confirm` in the action's tone, warning yellow or critical red, while its
ground and border stay as they were, and a menu stays open. The words keep at least the room the
action's own took, so a longer action never shrinks and a shorter one grows only once asked.
Pressing elsewhere or closing the menu puts it back. `confirm-words.svelte` holds the words for a
button's `armed` and a menu row's `confirm`. A card's two-press Save keeps its own solid Confirm.
A card asks twice by `confirm`: its words take the foot on the first press, or, given as `true`, the
foot keeps its own words and the button alone turns to Confirm, by the author's word on 2026-12-20.
Once a save is done and the foot holds nothing more to show, it closes at once, keeping the words it
had until it is gone.

**A bare action asked twice at a panel's foot lays its box solid once asked**, by the author's word
on 2026-12-20: Delete turns to Confirm on the critical ground in white, the box kept where it stood,
its start at the fields' edge, and its width easing from the one word's to the other's, growing or
shrinking from its start edge, `eased` of `confirm-words.svelte`, the word unseen standing out of
flow so the first frame is as wide as the one shown. What it asks is never kept; a reload finds it
unasked.

## A word the interface repeats is not selectable, and everything else is

Text a person may want to copy is selectable wherever it stands, inside a link, a button or a fold's
head alike, by the author's word: an item of a sidebar, a card's title and lead, a note, a refusal,
and every value. What the interface repeats is not: a kind's name, a status word, a button's verb, a
count, a group's heading and a bar's page title, marked by `REPEATED` of
`@canmi/design/styles/selecting`. A link is not draggable, so a drag inside it selects rather than
carrying the link, and a head holding selectable text is not a `<button>`, inside which Firefox
selects nothing.

## A field is marked wrong once left

A form of several fields says nothing of a field the person has not reached, by the author's word:
an empty field is no problem, and Save stays dimmed until every field is filled and none is wrong. A
field filled wrongly is marked, and its problem said in the card's foot, once the person leaves it
with something in it, and from then on as it is typed, so a mend clears the mark at once. What the
server refuses is said once Save was pressed. A card of one field keeps checking it as it is typed.

A field's `trail` follows its typing in muted words it never holds, as a record's name is read
against its zone, by the author's word on 2026-12-20; an empty field shows its placeholder alone.

## A list of data is a table

**A list of like things read across and down is a table and not a card of rows**, by the author's
word, `@canmi/design/components/table.svelte`: one row each, its columns under a head whose every
column sorts by a press, descending, then ascending, then back to the order given, the column sorted
by in the stronger ink with its chevron, the whole row washed under the pointer, on the card's own
ground and rule at the page's full width. A row holding no value in the column stands last either
way, and rows holding the same keep the order given either way. A card of rows stays for settings, a
thing to switch or press in each.

**A table given `choice` lets a reader choose its rows**, by the author's word on 2026-12-22: a
column of boxes stands first, `pick.svelte`, a box in each row that may be chosen and one in the
head choosing every such row, ticked where all are and mixed where some, and a press anywhere in a
box's cell chooses and never opens the row. `Choice` names where the choice is kept, `key`, and the
app's kept list there, `kept`, as ``localKept(`chosen.${key}`, [])`` of `@canmi/kit/state/kept`
gives it; `can` says whether a row may be chosen, every row where none is given, and a row that may
not draws `fixed` in its box's place, as a lock, standing last when the boxes sort; `named` gives a
box its words for assistive technology, `Choose` and the row's key where none is given. **The keys
chosen are `picked`**, a `SvelteSet` a page binds and reads for what it does to them. `Choice` and
`Stage` are types of `table.svelte`'s module, beside `Column` and `Merged`.

**The rows chosen are the reader's, kept as `chosen.{key}` in the `reader` record** by the app, one
list a table and what it holds, by the author's word on 2026-12-22: read back once the rows are,
those gone or no longer choosable dropped, and kept as they change once read, so one name's choice
never writes over another's. `choice.ts` holds what reads it back, apart from the table drawing it.
Each row carries its key as `data-row` and the table the choice's key as `data-chosen`, and until
the table settles the head's script marks the rows kept chosen, their count and the box choosing
every row, "State before the first frame", below.

**While any row is chosen the head says how many**, as `2 of 5 selected`, over the rest of the head
and followed by `acting`, as the chosen rows' Delete, the heads under it held unseen so no column
moves, and the sorting words back once none is chosen. **A column given `acts` draws them in its own
head while rows are chosen**, inset as its head is, so a switch for the chosen stands under the
rows' own, the count passing the pointer through but at its own parts. `acting` and `acts` are each
given a `Stage`: `early` until the kept choice is read back, as the head's script marks it, and
`eased` once a change is the reader's own and motion is not stilled, so a restored choice is drawn
at once and a reader's own change fades in. **A column given `head` draws it in place of its sorting
words.**

**A row of a table given `opened` opens in place on a press**, by the author's word on 2026-12-20:
its panel stands under it across every column, ruled from the row, opened on the reveal and one
row open at once, so what is done to one row never moves what stands around the table. Enter or
Space turns a focused row, and a press inside the panel leaves the row open. **Its actions stand in
`@canmi/design/components/panel-foot.svelte`**, a row at the panel's end on its own ground and with
no rule of its own; a Cancel there shuts the row, `opened` given what does it, and the row takes
the focus back.

**An open row and its panel stand on `--background-opened`**, by the author's word on 2026-12-20: in
the light a ground step below the page, the panel sunk into the card, and in the dark a step past the
card, as raised. A pointer washes the row's head alone, never the panel. A field in the panel stands
on the card's white in the light, its hover a step darker as a wash is, and in the dark on the
subtle wash, its hover the strong one, `--field-ground` and `--field-hover`, which the panel sets
and a field reads.

**The row open is the app's to keep, `open`, where the server reads it**, by the author's word on
2026-12-21: the console keeps it in the address, so a reload or a link draws the row open from its
first frame and the page comes back to its place without a move.

**The table is one grid of its columns' tracks, `minmax(least, max-content)`, and every row a
subgrid of it**, so a column is as wide as its widest cell and the room left stands evenly between
the columns. As the screen narrows, columns that read as a state are first merged and only then left
out: a merged column, `Merged`, stands below the width it names `until`, drawing each of its columns
as an icon side by side, and each stands apart as its own column from that width up; its head sorts
by an order of its own. A column a narrower screen can do without names the width it is shown
`from`, `md`, `lg`, `xl`, `2xl` or `3xl`, the last the table's own at 112rem. A column a reader
changes from the table, as a switch, is never merged.

**The order chosen is the reader's, kept as `sort.{kept}` in the `reader` record** through
`@canmi/kit/state/kept`. Every row carries its rank under each column as `--o-{column}` and
`--d-{column}`, which design's head script orders a kept table's rows by before the first frame,
"State before the first frame", below.

## State before the first frame

**What the `reader` record keeps of design's components is drawn from the first frame**: a section's
or a fold's open or shut, and a table's order. `earlyScript(key)` of `@canmi/design/styles/early` is
that script, `key` the `localStorage` name the app's `reader` record is kept under, and an app puts
it in its head, as the console's own head script runs beside it. It writes CSS for each part until
the part marks itself `data-settled`: `--kept`, or `--shut` and `--shut-turn`, on the `data-kept` a
flag names, and for a kept order its rows' `order` by their ranks and `--sorted` with its way on the
sorting head, and for rows kept chosen, a list of keys under `chosen.{key}`, `--acting` with
their count as `--chosen-count` on the table, `--chosen` on each row and `--chosen-all` or
`--chosen-some` on the box choosing every row by its `data-choosable` count, and `--chosen-marked`
where a chosen row holds a `data-chosen-mark`, with `--chosen-off` and `--chosen-on` as `none` where
one is marked `off`. A key's quotes and backslashes are dropped, and an order is read only as
letters, so nothing kept closes a selector. An app without it draws each part at its default first,
and in its kept state once the page has loaded. **The head holds one style element, `<style
id="early">`**: every early rule, design's and an app's own, is written through the one appender
`EARLY_STYLE` declares, `earlyStyle(text)`, called as `writeEarly(expression)`, which adds the text
to that element and makes it only where the page holds none, so an app's `app.html` places it above
its script, and no part makes a style element of its own.

## A pill says a word about a thing

**`pill.svelte` says a word beside a thing's name**, a role, a default or a state, in a pill a caption
high. Bare it stands in the muted ink on the default rule; `strong` is the contract's blue; a `tone`
says a state in its status color, `success`, `info`, `warning` or `critical`, each on a thin wash of
itself and no rule, warning's yellow deepened toward the ink in the light theme, where it reads faint.

## A notice says what has no card to say it

A problem is said in its card's foot where a card holds the thing done, and where none does it is
said as a notice, by the author's word: what happened in one line in its tone, critical, warning,
success or info, and why under it, quieter, with its icon and a way to close it, on a panel's ground
and corner, standing in the window's lower right, three at most, the oldest going as one more comes.
**Several fold into one stack**, the newest in front nearest the corner and each older one behind it
a step smaller, showing an edge over it and none of its words; pointing at the stack or focusing one
by a key opens it upward into a list, all by the author's spring, and leaving folds it again. Saying
what one standing already says gives that one its time again rather than another line. It goes by
itself after six seconds, every one's time held while the stack is open, and comes and goes from the
right, at once where less motion is
asked; a critical one is told to assistive technology at once. A page raises one by `notify` of
`@canmi/design/components/notify`, and the app's root layout draws the corner once,
`notices.svelte`.

## A theme switch

`theme-switch.svelte` is a quick switch between light and dark, wherever one stands: a press always
fixes the color opposite the one painted, so a theme following the system or the sun stops until a
preferences page saves that again. It paints at once through `@canmi/kit/theme` and holds the choice
in `@canmi/kit/theme/applied`, so every switch shows the same, [../kit/theme.md](../kit/theme.md).
