import Contact from '@/components/sections/Contact'
import Forbes from '@/components/sections/Forbes'
import Hero from '@/components/sections/Hero'
import Numbers from '@/components/sections/Numbers'
import People from '@/components/sections/People'
import Philosophy from '@/components/sections/Philosophy'
import Pillars from '@/components/sections/Pillars'
import Positioning from '@/components/sections/Positioning'
import Process from '@/components/sections/Process'
import Work from '@/components/sections/Work'

/**
 * A fragment, not a wrapper element: every section is full-bleed and brings its
 * own background, and the layout already provides the <main> around them.
 *
 * The order alternates paper / alt all the way down, which is the only thing
 * separating one section from the next. Six of these hide themselves when the
 * dataset has nothing for them (`Philosophy`, `Process`, `Work`, `Numbers`,
 * `Forbes`, `People`), and when one does its neighbours end up on the same tone
 * and read as a single tall band. That is the right trade — a stripe of empty
 * paper is worse — but it is why the tones are worth re-checking once the
 * dataset is filled in.
 *
 * `People` is last before the contact form on purpose: the page ends on the
 * person you would be writing to. It is `alt` against `Contact`'s paper, which
 * holds as long as `Forbes` is empty — once a press quote exists the two alt
 * bands meet, and that is the pair to look at first.
 *
 * `Pillars` and `Process` are both paper and adjacent, which is the one place
 * the alternation does not hold: what we do, then how we do it, reading as one
 * passage. If they need separating, it is a rule or a heading between them —
 * not a tone, which would make `Process` the odd band on the page.
 *
 * `Philosophy` comes second, straight off the back of the hero: the phrase is
 * what the claim means, so it is read while the claim is still in the room,
 * before the page starts explaining what the company does. It and `Numbers` are
 * the two dark bands and they are deliberately far apart — one near the top as a
 * full stop on the opening, one further down under the work. They are separate
 * sections, so either can be empty without taking the other with it.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <Philosophy />
      <Positioning />
      <Pillars />
      <Process />
      <Work />
      <Numbers />
      <Forbes />
      <People />
      <Contact />
    </>
  )
}
