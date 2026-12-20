# What moves, and what moves it

**GSAP moves a page, and `@canmi/kit/motion` holds every movement made with it**: a menu unfolding,
the support row's spring, a menu resizing as it turns to another list, a label fading, a line
retold, a sidebar's list shifting a level, a page rising to its top. The console's
architecture is the one followed; the `motion` package, which was Framer Motion, is not used.

**A reader who asks for less motion gets none.** Every movement first asks `stilled()`, read off
the root's `data-motion` mark, and puts its end state at once where it is set. The mark is the
reader's own choice, kept in the `motion` cookie by `@canmi/kit/motion/preference` and written
before the first frame by its `motionScript`, the device's setting taken on a first visit; the
server, which draws no motion, reads as stilled.

**Many things moving as one are drawn from one value, `pursue`**, as a sidebar folding is: each is a
`calc` of it with no timing of its own, so they begin and end together, and sent back midway it turns
from where it stands at the speed it had.

**Svelte's own motion is not used.** No `svelte/motion` -- its `Tween` and `Spring` -- no
`svelte/animate`, and no `animate:` directive. Their timings would be a second set of numbers
beside GSAP's. A Svelte transition is the hook GSAP draws in, as `shift` and `glide` are, its
`duration` the one the movement runs for, and `svelte/transition`'s own `fly` and `fade` are used
where a part comes and goes whole, as a notice and a face do, at no duration where less motion is
asked.
