# The shell

Hull is an iOS shell around a web app: one full screen WebView, and above it native chrome drawn in
Liquid Glass, which a page asks for over a bridge. An app gives a `Configuration` and shows a
`ShellController`; everything else is the page's. **Hull's own version is `Hull.version`**, in
`sources/version.swift`, raised by the workspace's `mise run bump` as Hull changes, so an app can
say which Hull it was built with. **Its name stands only where it represents the shell**, its
module, `Hull.version` and the token an app puts in its user agent, by the author's word of
2026-12-16: inside, the bridge, the scheme, the page's properties and the variable are named for
what they do, `shell` and `app://pages/`, the workspace's `docs/naming.md`.

**The shell is UIKit and WebKit alone, never SwiftUI**, by the author's word of 2026-12-15: its
chrome, its pill and its stand-in for a page that could not load are UIKit's views, glass by
`UIGlassEffect` and a button's `glass` configuration, and its state tells them by a callback.

## The page is loaded from the network, and stands while the network is gone

**The shell opens the app's own site, never a copy bundled into the app**, so a deploy reaches the
app at its next load with nothing installed. WebKit's own cache keeps what a page fetched, as
Safari's does. Once a page is drawn it stays drawn when the network goes, as a page in Safari does,
and only what it asks for next fails; the shell says so in a glass pill at the top, `Offline`,
from the system's network path rather than the page's `navigator.onLine`.

**Where nothing could be drawn, the shell draws a page of its own** saying the host cannot be
reached, with `Try again`, and loads again by itself once the network returns. A load the
navigation policy took over, or one the page cancelled, is no failure.

**A page whose process iOS ended is loaded again**: iOS ends a backgrounded WebView's process under
memory pressure, leaving it blank, as Safari reloads a tab left long enough.

## A tapped link leaves for the browser, and a redirect stays

**A link the person taps to a host outside `Configuration.hosts`, each with its subdomains, opens in
the system browser**, and so does any scheme but the web's, as `mailto:`. **Anything the site
navigates to by itself stays in the shell**, a redirect above all, so a sign-in that passes through
a provider's pages returns to the app. A link asking for a new window opens in place where its host
is kept, and in the browser where it is not. A swipe from the edge goes back, as in Safari.

## The bridge listens to the app's own pages alone

The page posts to `window.webkit.messageHandlers.shell` a JSON string tagged by `type`, `chrome` with
the whole chrome, `controls`, `screens`, `open` with a `url`, in Safari's sheet or, `away`, in the
default browser, `authenticate` with a `url` and a
`scheme`, `haptic` with a style, `copy` with the `text` it puts on the system's pasteboard,
`alert` with a `title` and a `message`, answered once the person dismisses the system's own alert,
`appearance` with a `style`, `light`, `dark` or `system`, which the window stands in and the shell
keeps so the next launch stands in it before the page loads, `motion` with `reduce`, which pushes
and pops the shell's own screens without their motion, by the author's word of 2026-12-18,
or `outdated`, which the page sends once a call meets a server whose
contract it was built before and the shell says in the top pill for as long as the app runs, under
`Offline` where both hold, and the shell answers through `window.shell.receive`, with `tab`,
`action`, `press` and `insets`. **A message is taken only from the main frame of a host the
configuration keeps**, so a page a redirect wandered to drives nothing. The chrome the page sends
replaces what was there, and `insets` says how much of the page the chrome covers, so its content
pads clear of the glass. **The chrome is a bar of `tabs`, each an `id` and a `title`, the `selected`
one's id, and one `action`**, a tab or the action drawn by its `icon`, the page's own drawing as a
control's is, at 25 points for a tab, or by a system `symbol` where it gives none; a tap answers
with `tab` or `action` and the id. **The tabs are the system's own `UITabBarController`'s**, by
the author's word of 2026-12-14 and of 2026-12-17, so their size, their selection and their place
are the system apps' own, never drawn to look like them: its bar along the screen's foot, or upright
down the trailing edge beside the status bar where the system stands its bars upright, as iPhone
Duo does from iOS 27.1 for a tab bar controller alone, its capsule and its chosen tab's ground the
system's, which no parameter shapes. Each tab is an empty place over the page, which alone draws,
held in a view that lets every touch through to the page but those on the bar; the screens' lists
end clear of the bar, and `insets` tells the page its width as `right` where it stands upright, the
page setting `--shell-chrome-right`. The action stands in glass over the bar along the foot, or
over the safe area where the bar stands upright or no tab is named.
**An icon of a screen's trailing corner stands in the upright bar where the system shows one**, by
the author's word of 2026-12-17, its sheet's close set `verticalPreferred`, so on iPhone Duo it
stands under the way back down the trailing edge and in the corner elsewhere; the search there is a
button of the screen's own set the same way, as the system's own search button keeps to the corner,
the bar holding the search only while it stands open. A button of words, as Save, is left where the
system places it.

## A native control stands where the page laid out its place

**The page lays a native control out and the shell draws it**: it posts `controls`, the whole set as
it stands, each with an `id`, a `kind` and a `frame` in the page's own coordinates, the
placeholder's rect plus the page's scroll. A `button` has a `title`, an `icon` or both, and a
`style`, `prominent` for the system's tinted glass, `glass` for its plain or `clear` for its clear,
an icon alone making it round, and a `column` the widest content among buttons stacked together,
from whose one edge each lays its own, so their icons stand in a line; a `panel` is a pane of glass
with the corner `radius` gives, its `glass` the system's `regular` or its `clear`; a `tint`, a color
for each appearance, is a `prominent` button's ground and a panel's color; a `text` is the `title`'s
words in the system's font at its `size`, `weight` and `align`, in the `color` it is given for each
appearance, the page's own token, the stretches `links` names in its `linkColor`, each the system's
text or link color where none is given, so words stand on glass where the page's own would lie
beneath it. **An `inert` control is shown as it is and takes no touch**, a place held for what is
not wired yet. **An icon is the page's own drawing**, a PNG data URL at three times its points that
the shell tints as text unless `tinted` is false, as a brand's mark keeps its colors, its `bleed`
the drawing reaching past its box on each side while only the box is laid out, never a symbol of the
system's, so an app draws the icons its pages draw. The controls stack in the order the page sends
them, so a button stands on the panel it lies in, and those whose `appear` is `rise` rise from the
screen's foot as they come and sink back as they go, the ones coming or going together by one
distance, so a panel and its buttons move as one piece. The shell keeps a view by its id rather than
making it again, places it in the WebView's scroll view, so it scrolls with the page without the
page following it, reads a button's `label` aloud where it has no title, and answers a tap with
`press` and the id; **a tap on a `text`'s link adds the link's words as `link`**, the link dimmed
while the finger stays on it as the system's own is, a touch landing 8 points past its words still
on it. **A navigation the shell commits takes every control away**, the new page
sending its own; a route the page changes itself keeps them.

**A sign-in the page asks to `authenticate` stands in the system's own sheet**, an
`ASWebAuthenticationSession` at the `url` it gives sharing Safari's cookies, so a provider signed in
there passes at once, ending where it leads to the `scheme` the page names; the message is answered
with the whole address it came back to, the page reading what it carries, or refused as `canceled`
where the person closed it. Nothing of the sign-in is the shell's, so it serves any app's.

## A screen the page describes is the system's own

**A page describes a screen as data and the shell draws it with UIKit's own**, by the author's word
of 2026-12-15: a list, a navigation and a control the system draws as standard are the system's,
never a web page made to look like them, and the page keeps every decision, so its logic stays in
TypeScript while the shell holds no app's own. Every color is the system's, so a screen follows the
appearance with no palette of the page's. This is the contract a shell for another platform keeps
too.

**What the page sends never cuts a motion the person began**, by the author's word of 2026-12-19:
the page answers at once where the system would wait on a network, so the shell keeps every motion
to its end, a switch flicked sliding on as the screen comes again, a pull's spinner let go only
once released and settled, and a screen whose rows stand as they were left undrawn.

The page posts `screens`, the whole stack from its root, for the `tab` it names or, under no tabs,
for none:

- **A screen** is an `id`, a `title`, large unless its `heading` is `inline`, its `sections`, an
  optional `button` at the bar's trailing edge, a `title`, `enabled`, and a `confirm` with its
  `warning` the system's sheet asks before the press is sent, the system's spinner standing in its
  place and taking no press while it is `busy`, by the author's word of 2026-12-18, and an optional
  `refreshable`, the system's pull to read again, told to the page as `refresh` and its spinner let
  go once the page sends it no longer `refreshing`, never while the list is held and a moment after
  it is let go, so a reading done at once still settles as the system's own does, a screen whose
  rows stand as they were leaving them undrawn, and an optional `search`, the words
  the system's own search shows while empty, a button in the bar's corner until it is pressed. The
  button stands in that corner where the screen has both, and each turns into the other in the
  system's own glass as the page sends one for the other, as an edit's Save stands where its search
  stood.
- **A section** is an `id`, an optional `title` and `footer`, a `problem` said in red where the
  footer would stand, an `align` of `center` for a footer in the middle, as an app's version at the
  foot of its list, and its `rows`.
- **A row** is an `id`, a `kind`, a `title`, and as its kind takes them a `subtitle` under the
  title, a `value` at its edge, an `icon`, the page's own drawing, with `iconDark` where the dark
  appearance draws it apart, a `tint`, a system color by its name for the tile under the icon,
  `destructive`, `muted`, a button's words in gray as one whose act waits on something else,
  still pressed, `on`, a `confirm` with its `warning`, and a `pictureAction`, the action pressing a
  person's or a head's picture takes, said to VoiceOver, and an `action`, the words of a capsule
  button at a link's trailing edge in place of its chevron, red where `destructive`, which alone
  presses the row, asked once more where it has `confirm`, as Connect beside an account, and a
  `progress`, from 1 to 0, how much of a span is left, its words then standing over a native
  `UIProgressView` with its value at the title's edge, both orange where `late`, as a token's life
  to its roll, by the author's word of 2026-12-18, one that leads on and says a value drawing its
  chevron at its second line's end, in line with the list's own, so the value keeps the edge and
  the bar its whole width. A section may
  stand an `icon`, with `iconDark` apart, before its title, as the service its rows belong to. An icon
  with no tint is a mark beside a value, else a picture stood as drawn, as a person's face. A
  toggle's switch is kept for its row, so one flicked slides on as the screen is sent again and one
  the page turns slides to its place.
- **A row's kind** is `link`, leading on with a chevron; `button`, its words alone in the middle
  where it is its section's one row and leading among others, by the author's word of 2026-12-17,
  or with an `icon` leading with it and its words and `subtitle` beside it, as a choice of ways in; `toggle`; `choice`, one of a
  list's options, checked where `on`; `field`, words the person types, as a name is written or,
  `typing` `plain`, as a handle is, or `code`, a one-time code's digits on the number pad, which
  offers the code a message or a password manager holds, its return pressing the bar's button; `value`, read and copied
  from its menu but never pressed, standing beside its title on one line and cut in its middle
  where the two do not fit, as an address is read by both ends, by the author's word of 2026-12-16; `profile`, a person's own at the top, shown with its picture
  alone pressed, as a row below leads on to the same; or `hero`, a screen's own head, its tile or
  picture large over its title and subtitle, centered on the screen's ground, the bar's title fading
  in only as the head scrolls under it, so the name is never said twice.

**The shell draws them as grouped lists in its own navigation**, over the WebView and under the
chrome, keeping a screen whose id stands where it stood and drawing anew only the rows, headers and
footers that changed, pushing and popping to the rest with the system's own motion, while a check or
a value changing in place changes at once, and moving the stack only as a screen comes or goes, so a
push in flight plays out. An empty stack takes that tab's screens away and leaves the page. A row
stands at the system's height from its first drawing, 52 points with a 28 point tile, a tile drawn
bare while its icon is still coming and a figure standing in for a person's picture. A row the shell
lays out itself, a person's, a head or a field, stands 20 points in from its edges as the system's
own rows do, fixed rather than the margins a cell hands down, which differ between devices. A
field's words are the person's while they type, the page's echo of them never written back but for
a code's field the page empties, as a refused code is taken back, and the first field of a screen is
typed into as it shows. A screen that leaves puts its search away first.

**One screen stands in the system's sheet over everything where the page posts `sheet`**, by the
author's word of 2026-12-16, as an act asks something of the person before it goes on: the same
`screen` drawn in a navigation of its own, its close in the trailing corner as the system's own
asking sheets place it, or its cancel at the leading edge where the screen's `button` takes that
corner, as tall as its rows on the system's floating glass, updated in place while its
id stands, another standing in its stead, and a `sheet` with no screen putting it away with nothing
told. The person putting it away, by its close or by pulling it down, is told with `dismiss` and the
screen's id; its rows are told as a stack's are.

**A tab's stack stands in the system's split**, by the author's word of 2026-12-17: on a screen
wider than tall and wide enough, as iPhone Duo unfolded and held sideways, its first screen stands
in the column at the leading edge as the list, drawn as the system's sidebar as its own Settings
draws it, on the plain ground in the light and #141416 in the dark, by the author's word, a step under the
system's own #1C1C1E, its rows leading on with no chevron and the row whose id is the screen's beside it
chosen as the sidebar chooses one, a row pressed that led nowhere let go once the page sends its
screens again unchanged, and the rest beside it, a ground of its own standing there while nothing past the first is open, the way
back in that column leading only as far as its first, and a screen beside the list leaving
out a head that says the person at the list's top by the same name and address, as Profile beside
the person; on a narrow one the whole stack stands in one
column as before, as on iPhone Duo unfolded and held upright, the screen open filling it, the
system's `UISplitViewController` moving between the two as the screen folds, unfolds or turns,
and the page sending the same stack either way. **Each tab keeps its stack, as the system's own bar of tabs keeps its controllers**: the shell holds
every one, hidden but whole while its tab is not chosen, and shows a tab's the moment the person
chooses it rather than once the page has followed, so a page sends a tab's screens before the tab
is chosen.

**What the person does is told back** by the screen's id, the section's and the row's, as rows of
two sections may share an id: a tap with `select`, a switch with `toggle` and its state, a field's
words with `edit` and its `text`, the bar's button with `button`, a picture with `picture`, a search
with `search` and its `text`, empty once it is put away, a pull with `refresh`, and going back by
the button or the edge
with `back`, the `tab` and the depth its stack now stands at.

**A page asks which addresses an app on the device would open with `openable` and its `urls`**,
answered with those it would, by the author's word of 2026-12-16, so it offers to open only an app
that is there; the system answers only for a scheme the app declares among its
`LSApplicationQueriesSchemes`.

**A page keeps keys of this device's own, each used only behind the person's face or finger**, by
the author's word of 2026-12-16, so its server can be proved to that the person holding the device
is the one who set it up. `biometry` answers what the device has enrolled, `faceID`, `touchID` or
`none`, and its model as people know it, as iPhone 17 Pro, its hardware identifier named by
DeviceKit, the system's plain iPhone where DeviceKit knows none, by the author's word of
2026-12-17. `deviceIdentifier` answers an identifier of the
device's own, made once and kept in its keychain on it alone, standing across the app's reinstalls
and never carried to another device, which names the device and never proves it. `keyCreate` makes the key its `tag` names, one it named
before let go, and answers its public half, P-256 as X9.63 bytes in base64; `keyPublic` answers that
half while the device holds the key, none else; `keySign` asks the person's face with `reason`, the
passcode never offered, and answers the `data` it was given, base64, signed as ECDSA over SHA-256 in
DER; `keyDelete` lets the key go. A key lives in the Secure Enclave, its private half never leaving
it, and stops answering once the enrolled faces or fingers change; a refusal answers `canceled`
where the person put the asking away, `invalidated` where the key no longer answers, and `missing`
where there is none. The simulator, which has no enclave, keeps the key in the keychain behind the
same biometry, so its flows can be tried there.

**A page the page asks to `open` is shown over it in Safari's own sheet**, the app's own hosts
as well as any other, so the page stays where it was beneath it; a scheme but the web's opens in
the app it names.

**A server tells the shell from a browser by its user agent**, which ends with
`Configuration.agent`, so the first paint can already leave out what the native chrome replaces.

**An app may carry its own pages built into it**, `Configuration(pages:)` naming a directory of its
bundle, which the shell serves at `app://pages/` and opens there, every address naming no file
answered by its `index.html`, as a single-page app's host falls back. **A call it makes to its own
origin under a path `Forwarding` names goes on to a server online**, `Configuration(pages:forwarding:)`,
asked natively by `URLSession` with the server's own origin as `Origin` and no `Referer`, the
answer handed back as the page's own, so the page asks its relative paths as if served by that
server, which needs no cross-origin rule; the cookies stay in the app's own store and never reach
the page.

**The page has the screen's safe area from its first paint**: the shell loads the first page once
its view stands in its window and sets `--shell-safe-top`, `--shell-safe-right`, `--shell-safe-bottom`
and `--shell-safe-left` on the page's root before the page's own scripts run, again as the safe area
changes, as WebKit gives `env(safe-area-inset-*)` only after a first paint, so a page built into
the app would otherwise move once it shows; a page reads `var(--shell-safe-top,
env(safe-area-inset-top))`, a browser's own inset where there is no shell. **The page sends its
first controls only after it has painted**, two frames on, so no native button stands on the
screen before the page it lies on.

**`SHELL_URL` in the environment replaces the start page**, its host kept as well, so a development
build opens a dev server on `localhost`; the simulator passes it as `SIMCTL_CHILD_SHELL_URL`.
