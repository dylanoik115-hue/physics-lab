// Cards Explorer content data.
// Source of truth: the Topic 7 Gravitational Field, Topic 10 Oscillations, Topic 11 Wave Motion
// and Topic 12 Superposition
// card decks (H2 9749). Claims mirror the printed cards; *asterisks* mark the
// mark-earning phrases for the UI to bold.

export type CardEntry = {
  slug: string;
  topic: "oscillations" | "waves" | "gravitation" | "superposition";
  section: string;
  title: string;
  verbatim: boolean;
  claim: string;
  formula?: string;
  explain: string[];
  prove?: {
    route: string;
    params?: string;
    steps: string[];
  };
  trap?: string;
};

export const CARDS: CardEntry[] = [
  // ============================================================
  // WAVES — A. Definitions
  // ============================================================
  {
    slug: "progressive-wave",
    topic: "waves",
    section: "Definitions",
    title: "Progressive wave",
    verbatim: true,
    claim:
      "The propagation of a disturbance which *transfers energy (and momentum)* from one point to another *by means of oscillations/vibrations*, *without the physical transfer of matter* — particles only oscillate about fixed equilibrium positions.",
    explain: [
      "The wave is the pattern, not the stuff. Watch a leaf floating on a pond when a ripple passes: the ripple travels across the water, but the leaf only bobs on the spot. Energy rides the pattern from particle to particle; no particle ever travels with it.",
      "Examiners want three ingredients: energy (and momentum) is transferred, the transfer happens through oscillations, and no matter travels along. Miss any one and the definition mark is gone.",
      "Common slip: writing 'the particles move along the wave'. They never do. Each particle oscillates about its own fixed equilibrium position and hands the motion to its neighbour, like a stadium wave passing through seated fans.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=progressive-wave",
      steps: [
        "Press play and watch the ghost profile sweep along the chain",
        "Pick any bead: its horizontal position never changes, it only bobs up and down",
        "That is the definition in one view: the shape (energy) travels, the matter stays put",
      ],
    },
    trap: "Writing that particles travel along with the wave — they only oscillate about fixed positions.",
  },
  {
    slug: "transverse-wave",
    topic: "waves",
    section: "Definitions",
    title: "Transverse wave",
    verbatim: true,
    claim:
      "A wave in which the *oscillations* of the wave particles are *perpendicular to the direction of propagation* (direction of energy transfer). Say *oscillations* — the word \"movement\" is marked WRONG.",
    explain: [
      "Two directions matter on every wave: the direction each particle wobbles, and the direction the energy travels. Transverse means those two are at right angles.",
      "The word 'oscillations' is doing legal work. 'Movement perpendicular to propagation' is marked wrong because 'movement' could mean drifting along, which never happens. Oscillation says back-and-forth about a fixed point, which is exactly what occurs.",
      "Examples to quote: light and all EM waves, waves on a rope, water surface waves. To justify 'transverse', name the oscillation direction, name the energy direction, and say perpendicular.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=transverse-wave",
      steps: [
        "Watch the beads: every one moves vertically only",
        "Watch the ghost profile: it travels horizontally",
        "Perpendicular oscillation and propagation — that is the whole definition",
      ],
    },
    trap: "Writing 'movement' instead of 'oscillations' — marked wrong at your school.",
  },
  {
    slug: "longitudinal-wave",
    topic: "waves",
    section: "Definitions",
    title: "Longitudinal wave",
    verbatim: true,
    claim:
      "A wave in which the *oscillations* of the wave particles are *parallel to the direction of propagation* of the wave. Sound is THE example; has compressions and rarefactions.",
    explain: [
      "Here the particle wobble lies along the same line as the energy travel, like a slinky pushed end-on: each coil shunts forwards and back along the slinky's own length.",
      "Because the oscillations are parallel to propagation, the medium bunches up where neighbours converge (compressions) and thins out where they separate (rarefactions). Sound in air is the exam example every time.",
      "Same wording trap as transverse: say oscillations parallel to the direction of propagation, never 'particles move along the wave'.",
    ],
    prove: {
      route: "/longitudinal",
      params: "confirm=longitudinal-wave",
      steps: [
        "Watch the air-column particles shuffle left-right along the tube",
        "Watch the compression and rarefaction halos travel through them",
        "Oscillation parallel to travel: longitudinal",
      ],
    },
  },
  {
    slug: "displacement-y",
    topic: "waves",
    section: "Definitions",
    title: "Displacement, y",
    verbatim: true,
    claim:
      "The distance *in a specified direction* of a particle from its *equilibrium position*. Vector — can be negative. Unlike y₀, λ, f, T and v (all constants of the wave), displacement differs from particle to particle at an instant.",
    explain: [
      "Displacement is a per-particle, per-instant quantity: this particle, right now, sits 2 mm above its rest position. It is a vector, so below equilibrium counts as negative.",
      "'In a specified direction' and 'from its equilibrium position' are the mark words. Distance from where it started, or from another particle, is wrong.",
      "Contrast with the wave's constants: y₀, λ, f, T and v describe the whole wave and are the same everywhere. Displacement is the one quantity that varies from particle to particle at a single instant.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=displacement-y",
      steps: [
        "Pick two particles P and Q at the same instant",
        "Their y values differ, while amplitude, wavelength and frequency are shared",
        "Step time forward: each particle's y changes; the wave's constants do not",
      ],
    },
  },
  {
    slug: "amplitude-y0",
    topic: "waves",
    section: "Definitions",
    title: "Amplitude, y₀",
    verbatim: true,
    claim:
      "The *magnitude of the maximum displacement* of a particle *from its equilibrium position*. Never \"height of the wave\".",
    explain: [
      "Amplitude belongs to the oscillation, not the picture: the largest displacement magnitude a particle reaches, measured from equilibrium.",
      "'Height of the wave' fails twice. Crest-to-trough distance is 2y₀, and 'height' is not measured from equilibrium. If a graph gives you crest to trough, halve it.",
      "On a snapshot, amplitude is the distance from the centre line to a crest, and in an ideal 1-D wave every particle shares the same y₀.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=amplitude-y0",
      steps: [
        "Drag the amplitude slider and watch crests rise from the centre line",
        "Note crest-to-trough is twice the amplitude",
        "Every bead peaks at the same height: shared y₀",
      ],
    },
  },
  {
    slug: "wavelength",
    topic: "waves",
    section: "Definitions",
    title: "Wavelength, λ",
    verbatim: true,
    claim:
      "The *shortest distance* between two points on a wave that are *in phase* (at the same instant) — equivalently, between successive crests/troughs or compressions/rarefactions. \"Shortest\" (or \"successive/adjacent\") is a mark-bearing word.",
    explain: [
      "λ is a distance measured on a snapshot: from any particle to the nearest particle doing exactly the same thing at the same moment (same displacement AND same direction of motion).",
      "'Shortest' matters because points 2λ or 3λ apart are also in phase. Without 'shortest' or 'successive', the definition picks out infinitely many distances and earns nothing.",
      "Crest to next crest works; compression to next compression works for sound. Crest to trough is only λ/2, a classic misread.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=wavelength",
      steps: [
        "Pick particles P and Q and snap their separation to λ",
        "Δφ reads zero: in phase, and this is the shortest such distance",
        "Snap to λ/2 instead: Δφ jumps to π — that pair is NOT in phase",
      ],
    },
  },
  {
    slug: "period-and-frequency",
    topic: "waves",
    section: "Definitions",
    title: "Period & frequency",
    verbatim: true,
    claim:
      "T: time for *one complete oscillation* of a particle. f: *number of complete oscillations per unit time*. Set by the *source* — every particle oscillates at the source's frequency.",
    formula: "f = 1/T",
    explain: [
      "T and f are two views of the same fact: how long one full wobble takes, and how many full wobbles fit into each second. f = 1/T converts between them.",
      "The source sets the frequency and every particle down the line copies it. That is why f is the one quantity that survives a change of medium: the source has not changed.",
      "Graph discipline: T is read only from a displacement-time graph. A snapshot cannot show you time.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=period-and-frequency",
      steps: [
        "Raise the f slider and watch every bead oscillate faster together",
        "Read T off the y–t graph: one full cycle of a single particle",
        "Check f = 1/T against the slider value",
      ],
    },
  },
  {
    slug: "wave-speed",
    topic: "waves",
    section: "Definitions",
    title: "Wave speed, v",
    verbatim: true,
    claim:
      "The speed at which the *wave profile (energy)* travels in the direction of propagation. A *constant* for a given wave in a given medium — NOT the particle velocity.",
    formula: "v = fλ",
    explain: [
      "v is how fast the shape travels, not how fast any particle moves. The crest you watched a moment ago is now downstream; v tracks that crest.",
      "For a given medium, v is fixed. Turn the frequency up and the wavelength shrinks so that fλ still equals the medium's speed.",
      "Never apply v = fλ to a particle. Particle speed varies through every cycle (it is SHM); wave speed never does.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=wave-speed",
      steps: [
        "Set v with the slider and watch the ghost profile advance steadily",
        "Compare with any single bead: it speeds up and slows down every cycle",
        "Two different speeds live on one wave — the constant one is v",
      ],
    },
  },
  {
    slug: "phase",
    topic: "waves",
    section: "Definitions",
    title: "Phase, φ",
    verbatim: true,
    claim:
      "An angle giving a measure of the *fraction of a cycle* completed by an oscillating particle or wave. One full cycle = *2π rad = 360°*; half cycle = π (NOT π/2). Independent of amplitude.",
    explain: [
      "Phase answers 'where in its cycle is this particle right now?': just starting, at the crest, on the way down. Because cycles repeat, it is naturally an angle, with one full cycle equal to 2π.",
      "Half a cycle is π, not π/2. The lecturer's warning: get this wrong and it is your maths being blamed, not your physics.",
      "Phase carries no information about amplitude. A tiny wobble and a huge one can sit at identical phase.",
    ],
    prove: {
      route: "/circular-shm",
      params: "confirm=phase",
      steps: [
        "Watch the phasor: one full revolution is one complete cycle, 2π of phase",
        "STEP π/4 four times: half a revolution, half a cycle — π, not π/2",
        "Shrink the radius in your head: the angle swept is unchanged — phase ignores amplitude",
      ],
    },
    trap: "Calling half a cycle π/2 — a full cycle is 2π, so half is π.",
  },
  {
    slug: "phase-difference",
    topic: "waves",
    section: "Definitions",
    title: "Phase difference, Δφ",
    verbatim: true,
    claim:
      "A measure, in angular form, of how much one particle/wave is *out of step* with another — the fraction of a cycle one is ahead of or behind the other. Quote in the range *0 ≤ Δφ < 2π*. Only meaningful for the *same frequency*.",
    explain: [
      "Δφ measures how far ahead or behind one oscillation is compared with another, as a fraction of a cycle written as an angle. One wavelength apart is a full cycle, 2π; half a wavelength is π.",
      "Always reduce into the range 0 to 2π. An answer of 9π/2 should be quoted as π/2, with a line saying you reduced it.",
      "It only means anything for two oscillations of the same frequency. Different frequencies drift past each other, so their phase difference changes constantly; if asked, say exactly that.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=phase-difference",
      steps: [
        "Pick particles P and Q and read the live Δφ",
        "Drag them further apart: Δφ grows with separation",
        "Snap to λ: Δφ wraps back to 0 — a full cycle of separation",
      ],
    },
    trap: "Quoting a phase difference between waves of different frequencies — it is meaningless because it keeps changing.",
  },
  {
    slug: "in-phase-antiphase",
    topic: "waves",
    section: "Definitions",
    title: "In phase / antiphase",
    verbatim: true,
    claim:
      "In phase: Δφ = 0 (or 2nπ) — *same displacement AND same direction of motion*; particles nλ apart. Antiphase: Δφ = *π* — always opposite; particles (n + ½)λ apart. Same amplitude NOT required.",
    explain: [
      "In phase is stricter than 'same displacement': the two particles must also be moving the same way. Two particles crossing zero in opposite directions share a displacement but are in antiphase.",
      "Separations translate directly: whole-wavelength gaps mean in phase; odd half-wavelength gaps mean antiphase.",
      "Amplitude is irrelevant. Two waves of different heights can still be perfectly in phase.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=in-phase-antiphase",
      steps: [
        "Snap P and Q to λ apart: Δφ = 0, and they move together frame by frame",
        "Snap to λ/2: they mirror each other at every instant — Δφ = π",
        "Now pick two adjacent zero crossings: same displacement, opposite motion — antiphase, not in phase",
      ],
    },
    trap: "Calling two adjacent zero crossings 'in phase' — they move opposite ways: antiphase, λ/2 apart.",
  },
  {
    slug: "wavefront-and-ray",
    topic: "waves",
    section: "Definitions",
    title: "Wavefront & ray",
    verbatim: true,
    claim:
      "Wavefront: a line/surface joining points *in phase* (e.g. all crests); consecutive wavefronts one λ apart. Ray: direction of propagation, *always perpendicular to wavefronts*.",
    explain: [
      "A wavefront joins points that are all at the same phase, usually all the crests. Picture the circular ridges spreading when a stone drops into a pond.",
      "Rays are arrows showing where the energy goes, and they always cross wavefronts at right angles. Given either one, you can construct the other.",
      "Adjacent wavefronts sit one wavelength apart, which is what lets you read λ straight off a wavefront diagram.",
    ],
    prove: {
      route: "/wavefronts",
      params: "confirm=wavefront-and-ray",
      steps: [
        "Watch circular fronts spread from the point source with rays drawn through them",
        "Check any crossing: ray meets front at 90°, everywhere",
        "Measure front-to-front spacing: one λ",
      ],
    },
  },
  {
    slug: "compression-rarefaction",
    topic: "waves",
    section: "Definitions",
    title: "Compression & rarefaction",
    verbatim: true,
    claim:
      "Compression: region of a longitudinal wave where particles are *closest together* — pressure *above* normal. Rarefaction: *furthest apart* — pressure below normal. (Not \"refraction\".)",
    explain: [
      "Compression: neighbours have converged, so density and pressure sit above normal. Rarefaction: neighbours have spread out, pressure below normal.",
      "Watch the spelling: rarefaction, not 'refraction'. Different word, different chapter, real marks lost.",
      "C and R are regions of the medium, not peaks of the displacement graph. They sit at zero displacement, which the longitudinal section makes precise.",
    ],
    prove: {
      route: "/longitudinal",
      params: "confirm=compression-rarefaction",
      steps: [
        "Watch a compression halo: particles bunched, Δp positive",
        "Watch a rarefaction halo: particles spread, Δp negative",
        "Check the Δp–x graph: peaks at C, troughs at R",
      ],
    },
  },
  {
    slug: "intensity",
    topic: "waves",
    section: "Definitions",
    title: "Intensity, I",
    verbatim: true,
    claim:
      "The *rate of energy transfer (power) per unit area* *normal (perpendicular) to the direction of energy transfer* of the wave. The perpendicular clause carries a mark.",
    formula: "I = P/A",
    explain: [
      "Intensity is power spread over area: how much energy per second passes through each square metre held face-on to the wave. Units W m⁻².",
      "'Normal (perpendicular) to the direction of energy transfer' is a marked phrase. Tilt the area and less energy passes through it; the definition fixes the orientation so the number is well defined.",
      "Same sunlight, bigger detector: more power collected, identical intensity. Intensity describes the location, not the instrument.",
    ],
    prove: {
      route: "/intensity",
      params: "confirm=intensity",
      steps: [
        "Set a detector distance and note the intensity readout",
        "Double the detector area: power collected doubles, intensity does not move",
        "Intensity belongs to the place; power belongs to the detector",
      ],
    },
  },
  {
    slug: "plane-polarisation",
    topic: "waves",
    section: "Definitions",
    title: "Plane polarisation",
    verbatim: true,
    claim:
      "A wave is plane polarised when its oscillations are *confined to one direction only*, in a *plane normal to the direction of energy transfer*. A phenomenon of *transverse waves only*.",
    explain: [
      "An unpolarised transverse wave wobbles in every direction perpendicular to travel. Polarising it means confining that wobble to one single direction, for example vertical only.",
      "The oscillation direction always lies in the plane at right angles to the energy direction. That clause is part of the definition and worth a mark.",
      "Only transverse waves qualify, because only they have oscillations in that perpendicular plane to restrict in the first place.",
    ],
    prove: {
      route: "/polarisation",
      params: "confirm=plane-polarisation&mode=transverse",
      steps: [
        "Start with the transverse wave oscillating in one plane",
        "Rotate the polariser: transmission is full when aligned, zero when crossed",
        "One surviving oscillation direction, perpendicular to travel — that is plane polarisation",
      ],
    },
  },
  {
    slug: "why-sound-cannot-be-polarised",
    topic: "waves",
    section: "Definitions",
    title: "Why sound cannot be polarised",
    verbatim: true,
    claim:
      "Sound is *longitudinal*: oscillations are *parallel to the direction of energy transfer*, so there are *no oscillations in the plane normal* to the propagation direction to restrict. Restricting them would stop the wave itself. Three-line template — learn the chain.",
    explain: [
      "Polarisation works by killing off oscillation directions in the plane perpendicular to travel. Sound has nothing in that plane: all of its oscillation points along the travel direction.",
      "So a slit at any angle changes nothing. And if you somehow blocked the parallel oscillation, you would not have polarised the wave, you would have stopped it existing.",
      "Write it as a three-step chain: sound is longitudinal → oscillations are parallel to the energy transfer → there are no oscillations in the normal plane to restrict. Each arrow is roughly a mark.",
    ],
    prove: {
      route: "/polarisation",
      params: "confirm=why-sound-cannot-be-polarised&mode=longitudinal",
      steps: [
        "Switch to the longitudinal mode",
        "Rotate the slit through a full turn — the transmitted wave never changes",
        "That absence IS the answer: nothing oscillates in the perpendicular plane for the slit to block",
      ],
    },
  },
  {
    slug: "electromagnetic-wave",
    topic: "waves",
    section: "Definitions",
    title: "Electromagnetic wave",
    verbatim: true,
    claim:
      "Mutually *perpendicular oscillating E and B fields*, both perpendicular to the propagation direction — hence *transverse*, needs *no medium*, travels at *c = 3.00 × 10⁸ m s⁻¹* in vacuum. Polarisation direction of light = direction of the *E-field* oscillation.",
    explain: [
      "Light is oscillating fields, not oscillating stuff: an electric field and a magnetic field at right angles to each other, and both at right angles to the travel direction. That geometry is what makes every EM wave transverse.",
      "Fields need no medium, which is why starlight crosses vacuum. In vacuum, every EM wave from radio to gamma moves at the same c = 3.00 × 10⁸ m s⁻¹.",
      "When light is polarised, the direction quoted is the E-field's oscillation direction, by convention.",
    ],
    prove: {
      route: "/radar-em",
      params: "confirm=electromagnetic-wave",
      steps: [
        "Open the field visual: E and B oscillate at right angles to each other",
        "Both are perpendicular to the propagation arrow — transverse by construction",
        "Slide across the spectrum: every band shares the same c in vacuum",
      ],
    },
  },

  // ============================================================
  // WAVES — B. The two graphs
  // ============================================================
  {
    slug: "snapshot-vs-biography",
    topic: "waves",
    section: "The two graphs",
    title: "Snapshot vs biography",
    verbatim: true,
    claim:
      "Displacement–*distance*: photo of *ALL particles at one instant* → read y₀ and λ; *T is unreadable* (use T = 1/f). Displacement–*time*: one particle tracked → read y₀ and T; λ unreadable. Same shape, different universe. *Look at the axes before anything else* — the school lecturer repeats this \"like a broken recorder\".",
    explain: [
      "The two graphs look identical, both sinusoids, but answer different questions. The y–x graph freezes time: every particle photographed at one instant. The y–t graph freezes space: one particle tracked through time.",
      "So a y–x graph hands you y₀ and λ but can never show T; a y–t graph hands you y₀ and T but can never show λ. Reading T off a distance axis is the most reliable way to throw away the first mark of a question.",
      "Build the habit: read the axis labels before your eyes touch the curve.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=snapshot-vs-biography",
      steps: [
        "Compare the y–x and y–t panels side by side: same shape",
        "Measure λ on the y–x panel and T on the y–t panel",
        "Try to find T on the y–x panel — you cannot, and that is the point",
      ],
    },
    trap: "Reading T off a y–x graph, or λ off a y–t graph — check axes first, every time.",
  },
  {
    slug: "v-f-lambda-derivation",
    topic: "waves",
    section: "The two graphs",
    title: "v = fλ — and its derivation",
    verbatim: true,
    claim:
      "Syllabus demands the *deduction*, not just the formula: in one period T the waveform advances *one wavelength λ*, so v = distance/time = *λ/T*; with f = 1/T, *v = fλ*. Applies to the wave profile, never to particles.",
    formula: "v = λ/T = fλ",
    explain: [
      "The exam wants the logic, not the recall. In one period, each particle completes exactly one cycle, and in that same time the whole pattern slides forward exactly one wavelength.",
      "Speed is distance over time: v = λ/T. Substitute f = 1/T and you have v = fλ. Two lines, both markable.",
      "Note whose speed this is: the profile's. No particle ever moves at fλ.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=v-f-lambda-derivation",
      steps: [
        "Mark a crest, then STEP T/8 eight times: exactly one period has passed",
        "The crest has advanced exactly one wavelength",
        "Distance λ in time T: v = λ/T = fλ, derived on screen",
      ],
    },
  },
  {
    slug: "wave-vs-particle-velocity",
    topic: "waves",
    section: "The two graphs",
    title: "Wave velocity ≠ particle velocity",
    verbatim: true,
    claim:
      "Wave velocity: *constant*, = fλ, direction of propagation. Particle velocity: *SHM variable* — v = y₀ω cos(ωt), equal to the *gradient of the y–t graph*, zero at crest/trough, max (= ωy₀) at equilibrium. Raising intensity raises PARTICLE max speed, *never wave speed* — wave speed is a property of the medium.",
    explain: [
      "Two different speeds live on the same picture. The profile slides along at a constant v = fλ. Each bead does SHM: momentarily at rest at the crest, fastest through equilibrium at ωy₀.",
      "Particle velocity is the gradient of the y–t graph, so it changes at every instant. Wave velocity never changes while the medium is fixed.",
      "Turning up the volume raises the amplitude, so particles hit higher top speeds, but the sound still crosses the room at the same speed. Wave speed belongs to the medium, not to the source.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=wave-vs-particle-velocity",
      steps: [
        "Turn on the velocity arrows: longest at the equilibrium crossings, zero at the crests",
        "Watch the ghost profile: it never speeds up or slows down",
        "Raise the amplitude: particle arrows grow, profile speed unchanged",
      ],
    },
    trap: "Using v = fλ for a particle, or claiming the crest particle is fastest — it is momentarily at rest.",
  },
  {
    slug: "particle-state-checklist",
    topic: "waves",
    section: "The two graphs",
    title: "Particle state checklist (SHM on a wave)",
    verbatim: true,
    claim:
      "Every point performs *SHM*: speed *max at equilibrium crossings*, *zero at crest/trough*; acceleration a = −ω²y — *max at extremes, towards equilibrium*, zero at equilibrium; energy all-kinetic at centre, all-potential at extremes. All points share the *same amplitude and energy* (1-D, no losses). Chains straight back to Topic 10.",
    explain: [
      "Every particle on a wave is a Topic 10 oscillator, so the whole SHM state table transfers: speed max at zero displacement and zero at the extremes; acceleration max at the extremes and always aimed at equilibrium.",
      "Energy trades between kinetic (through the centre line) and potential (at the extremes), with a constant total per particle.",
      "In an ideal 1-D wave with no losses, every particle carries the same amplitude and hence the same energy. Amplitude only decays through spreading (2-D or 3-D geometry) or damping.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=particle-state-checklist",
      steps: [
        "Pick a particle at a crest: velocity arrow zero, about to accelerate downwards",
        "Pick one crossing equilibrium: velocity arrow at its longest",
        "STEP T/8 and watch each particle run the full SHM cycle",
      ],
    },
  },
  {
    slug: "sign-conventions",
    topic: "waves",
    section: "The two graphs",
    title: "Sign conventions flip graphs",
    verbatim: false,
    claim:
      "Default: upward positive (transverse), rightward positive (longitudinal). If the question declares *downward/leftward positive*, the same motion plots as *minus the default graph*. Read the convention first; a sinusoidal y–t graph does *NOT* mean the wave is transverse — graph shape never reveals wave type.",
    explain: [
      "Graphs are drawn against a declared positive direction. Flip the declaration and the same physical motion plots upside down. Nothing about the wave changed, only the bookkeeping.",
      "First check on any unfamiliar graph: which direction is positive. Second check: never deduce wave type from graph shape. A longitudinal wave's displacements plot as a perfectly good sinusoid.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=sign-conventions",
      steps: [
        "Flip the sign-convention toggle",
        "Watch the graph mirror while the beads move exactly as before",
        "Same physics, opposite plot — the convention is a choice, not a fact",
      ],
    },
    trap: "Assuming a sinusoidal graph means a transverse wave — graph shape never reveals wave type.",
  },
  {
    slug: "shortest-time-questions",
    topic: "waves",
    section: "The two graphs",
    title: "Shortest-time / next-instant questions",
    verbatim: false,
    claim:
      "Convert distance to time through the wave's motion: the profile moves λ per T. For \"shortest time until P has displacement X\": slide the profile *in the travel direction* until the required feature reaches P; t = (distance moved/λ) × T.",
    explain: [
      "The wave is a conveyor belt for shapes: whatever feature P needs (a crest, a particular displacement) already exists somewhere upstream, and it arrives after travelling its separation at speed v.",
      "Recipe: find the nearest copy of the required feature on the side the wave comes FROM, measure its distance to P, then t = (distance/λ) × T.",
      "Sliding the profile the wrong way gives the complementary, wrong time. Direction discipline is the entire question.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=shortest-time-questions",
      steps: [
        "Pick particle P and note the nearest upstream crest",
        "STEP T/8 repeatedly, counting steps until the crest reaches P",
        "Check: steps × T/8 equals (separation/λ) × T",
      ],
    },
  },

  // ============================================================
  // WAVES — C. Longitudinal & sound
  // ============================================================
  {
    slug: "c-r-zero-displacement",
    topic: "waves",
    section: "Longitudinal & sound",
    title: "C and R live at ZERO displacement",
    verbatim: true,
    claim:
      "On the displacement–distance graph of a sound wave, compressions and rarefactions *all sit at equilibrium (zero-displacement) positions* — never at the peaks. The lecturer makes the class chant this; it is the #1 weak-student error.",
    explain: [
      "A compression is where neighbours have closed in from both sides. The particle at its centre has been shoved equally from the left and from the right, so its own displacement is zero.",
      "Peaks of the displacement graph are particles far from home, but their neighbours moved with them, so nothing is bunched there. Distance from equilibrium and crowding are different things.",
      "So on the s–x graph, every C and every R sits on the x-axis. Chant it like the lecture did: compressions and rarefactions live at zero displacement.",
    ],
    prove: {
      route: "/longitudinal",
      params: "confirm=c-r-zero-displacement",
      steps: [
        "Follow the guide lines from each C and R halo down to the s–x graph",
        "Every one lands on a zero crossing, never a peak",
        "Pause and check a displacement peak: the particles there are evenly spaced",
      ],
    },
    trap: "Placing a compression at a displacement peak — C and R sit at zero displacement.",
  },
  {
    slug: "neighbour-analysis",
    topic: "waves",
    section: "Longitudinal & sound",
    title: "Neighbour analysis",
    verbatim: true,
    claim:
      "At a zero crossing, check the neighbours (with + = right): left neighbour displaced *towards* the point AND right neighbour displaced towards it → *converging → compression*. Both displaced away → *rarefaction*. This is how you tell WHICH zero crossing is which.",
    explain: [
      "Zero crossings alternate C, R, C, R along the wave. To identify which is which, interrogate the neighbours on either side.",
      "With rightward taken as positive: left neighbour displaced right (towards the point) and right neighbour displaced left (also towards it) means both converge, so that crossing is a compression. Both fleeing means rarefaction.",
      "This is two lines of working, and drawing the two little arrows on the graph is what convinces the marker you did it rather than guessed.",
    ],
    prove: {
      route: "/longitudinal",
      params: "confirm=neighbour-analysis",
      steps: [
        "Pick a zero crossing on the s–x graph",
        "Read the displacement of the particle on each side: towards or away?",
        "Both towards: watch a compression halo sit exactly there",
      ],
    },
  },
  {
    slug: "pressure-graphs",
    topic: "waves",
    section: "Longitudinal & sound",
    title: "Pressure graphs — two flavours",
    verbatim: true,
    claim:
      "*Δp–x graph*: centred on zero, positive at C, negative at R — *λ/4 (π/2) out of step* with the displacement graph. *Absolute p–x graph*: same shape but centred on *atmospheric pressure* — it can never start from zero (zero pressure = vacuum). Displacement wave and pressure wave differ in phase by *π/2*.",
    explain: [
      "Two pressure plots exist. The Δp–x graph (variation from atmospheric) is a sinusoid through zero, peaking positive at compressions and negative at rarefactions. The absolute p–x graph is the same curve lifted to sit on atmospheric pressure.",
      "Absolute pressure can never touch zero on these graphs, because zero pressure means vacuum. Sketching it from the origin is a giveaway error.",
      "Displacement and pressure graphs sit λ/4 apart along x, which is a phase difference of π/2. Quote both forms: pressure peaks where displacement is zero.",
    ],
    prove: {
      route: "/longitudinal",
      params: "confirm=pressure-graphs",
      steps: [
        "Line up the s–x and Δp–x graphs with the guide lines",
        "Δp peaks sit exactly where s crosses zero: shifted by λ/4",
        "A quarter wavelength of offset is π/2 of phase",
      ],
    },
  },
  {
    slug: "longitudinal-bookkeeping",
    topic: "waves",
    section: "Longitudinal & sound",
    title: "Longitudinal bookkeeping",
    verbatim: false,
    claim:
      "λ = C-to-next-C (or R-to-R). *C to adjacent R = λ/2*, not λ. Pressure ideas exist *only for longitudinal* waves — never sketch Δp for a transverse wave.",
    explain: [
      "Wavelength is measured compression to next compression, or rarefaction to next rarefaction. Compression to the adjacent rarefaction is only half a wavelength.",
      "Pressure language belongs exclusively to longitudinal waves. A transverse wave has no compressions, so a Δp sketch for one is physics nonsense and marked as such.",
    ],
    prove: {
      route: "/longitudinal",
      params: "confirm=longitudinal-bookkeeping",
      steps: [
        "Check the C-to-C marker: exactly λ",
        "Check the C-to-R marker: exactly λ/2",
        "Two different rulers — never swap them",
      ],
    },
    trap: "Measuring λ from a compression to the adjacent rarefaction — that is λ/2.",
  },

  // ============================================================
  // WAVES — D. Phase & phase difference
  // ============================================================
  {
    slug: "two-phase-formulas",
    topic: "waves",
    section: "Phase & phase difference",
    title: "The two phase formulas",
    verbatim: true,
    claim:
      "Space version (snapshot): *Δφ = (Δx/λ) × 2π*. Time version (y–t graphs): *Δφ = (Δt/T) × 2π*. If λ missing, get it from *λ = v/f* first. If Δφ > 2π, *reduce into 0–2π* and say so (9π/2 → π/2).",
    formula: "Δφ = (Δx/λ)·2π = (Δt/T)·2π",
    explain: [
      "Both formulas are one idea: what fraction of a full cycle separates the two things, times 2π. In space the fraction is Δx/λ; in time it is Δt/T.",
      "If λ is not given, compute it from λ = v/f before anything else. If the answer exceeds 2π, subtract whole cycles and state that you did: 9π/2 becomes π/2.",
      "Choose the version by graph type: separations on a y–x snapshot feed the space formula; offsets between y–t curves feed the time formula.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=two-phase-formulas",
      steps: [
        "Pick P and Q with a known separation Δx",
        "Compute (Δx/λ) × 2π by hand",
        "Compare with the live Δφ readout — they match",
      ],
    },
  },
  {
    slug: "who-leads-whom",
    topic: "waves",
    section: "Phase & phase difference",
    title: "Who leads whom",
    verbatim: true,
    claim:
      "The particle *nearer the source leads* (it started first). On y–t graphs: whoever reaches the crest *earlier leads* — measure *crest-to-crest*, never at intersection points (a named examiner complaint). Cyclic equivalence: *B leads A by φ ⇔ A leads B by 2π − φ ⇔ A leads B by −φ*. Two separate y–x graphs = two different *waves*: the one further advanced *in the travel direction* leads by (Δx/λ)2π. y–t graphs always compare particles, *never whole waves*.",
    explain: [
      "'Leads' means 'got there first'. On a single travelling wave, the particle closer to the source started oscillating earlier, so it leads.",
      "On two y–t curves, the one whose crest occurs earlier leads. Measure crest to crest; intersection points are a named examiner complaint because both curves pass through them without it meaning anything.",
      "Lead and lag are cyclic: B leading A by φ is the same statement as A leading B by 2π − φ. And two separate y–x graphs compare two different waves, not two particles: the wave further advanced in the travel direction leads.",
    ],
    prove: {
      route: "/wave-anatomy",
      params: "confirm=who-leads-whom",
      steps: [
        "Pick P nearer the source and Q further away",
        "Read the who-leads indicator: P leads",
        "Watch the y–t curves: P's crest arrives earlier than Q's",
      ],
    },
    trap: "Measuring phase offset at graph intersection points — measure crest to crest.",
  },
  {
    slug: "trig-phase-method",
    topic: "waves",
    section: "Phase & phase difference",
    title: "Trig method — no axis values",
    verbatim: true,
    claim:
      "When x and λ can't be read: relabel the x-axis as a *phase axis* (1λ ↔ 360°). A particle at displacement y sits at angle given by *sin θ = y/y₀* — at half amplitude, θ = 30°. Work out each particle's angle, subtract. The \"hard\" phase question is pure trig, not a new formula.",
    formula: "sin θ = y/y₀",
    explain: [
      "Some graphs give no numbers on the axes, only displacements as fractions of the amplitude. The trick: relabel the x-axis as phase, with one wavelength spanning 360°.",
      "A particle at displacement y sits at the angle θ where sin θ = y/y₀. Half amplitude means 30°, not 45°, because the sine curve is steep near zero.",
      "Find each particle's angle, subtract, done. The 'hard' phase question is O-level trigonometry wearing a wave costume.",
    ],
    prove: {
      route: "/wavefronts",
      params: "confirm=trig-phase-method",
      steps: [
        "Open the phase protractor and drag the marker to y = y₀/2",
        "The angle reads 30°, not 45°",
        "Drag a second marker, subtract the two angles: that is Δφ",
      ],
    },
    trap: "Assuming half amplitude means 45° of phase — sin 30° = ½, so it is 30°.",
  },
  {
    slug: "oblique-wavefronts",
    topic: "waves",
    section: "Phase & phase difference",
    title: "Oblique wavefronts → effective separation Δx",
    verbatim: false,
    claim:
      "Two points along a boundary hit by wavefronts at angle θ: effective separation is *Δx = d sin θ* (perpendicular distance between wavefronts through the points), THEN Δφ = (Δx/λ)2π. Draw the right triangle — the setup mark is the hard mark (N95 sea-wall).",
    explain: [
      "When wavefronts arrive at an angle to a line of points, the separation that matters is not the distance d between the points but its component along the travel direction: Δx = d sin θ.",
      "Draw the right-angled triangle between a wavefront and the line of points; that setup is where the hard mark sits. Then feed Δx into (Δx/λ) × 2π exactly as usual.",
      "The N95 sea-wall question is this card in exam clothing: two posts on a wall, waves arriving obliquely, one triangle to draw.",
    ],
    prove: {
      route: "/wavefronts",
      params: "confirm=oblique-wavefronts",
      steps: [
        "Switch to oblique incidence and place two points distance d apart",
        "Watch the Δx = d·sinθ triangle build itself between the wavefronts",
        "Vary θ: at 90° the full d counts; at 0° the points are hit together",
      ],
    },
  },

  // ============================================================
  // WAVES — E. Energy & intensity
  // ============================================================
  {
    slug: "intensity-chain-shm",
    topic: "waves",
    section: "Energy & intensity",
    title: "The intensity chain from SHM",
    verbatim: true,
    claim:
      "Each particle is an SHM oscillator: E = *½mω²y₀²* → energy ∝ *f²y₀²* → wave = sum of oscillating particles → *I ∝ y₀²* at constant f, *I ∝ f²y₀²* in general. Doubling frequency at fixed amplitude ALSO quadruples intensity. Quote the SHM chain when asked to justify.",
    formula: "I ∝ f²y₀² · I₂/I₁ = (y₀₂/y₀₁)²(f₂/f₁)²",
    explain: [
      "Each particle stores E = ½mω²y₀² as an SHM oscillator, and a wave is a train of such oscillators. Since ω = 2πf, that energy scales with f²y₀², and so does the intensity.",
      "At fixed frequency this collapses to the familiar I ∝ y₀². But doubling frequency at fixed amplitude also quadruples intensity, a fact most students have never confronted.",
      "When the question says 'explain', quote the chain: SHM energy formula, so E ∝ f²y₀², so I ∝ f²y₀².",
    ],
    prove: {
      route: "/boundary",
      params: "confirm=intensity-chain-shm",
      steps: [
        "Press the A ×2 button: the I ∝ f²A² meter jumps by 4",
        "Press the f ×2 button: it jumps by 4 again",
        "Both squares are real — amplitude is not the only lever",
      ],
    },
  },
  {
    slug: "ratio-method",
    topic: "waves",
    section: "Energy & intensity",
    title: "Proportionality → ratio, always",
    verbatim: true,
    claim:
      "I ∝ y₀² is not an equation — *solve by ratio*: I₂/I₁ = (y₀₂/y₀₁)². If P and A are both unknown, I = P/A is unusable; ratios still work. Amplitude ratio = *√(intensity ratio)* — square/root in the right direction.",
    explain: [
      "A proportionality has no equals sign, so numbers cannot be plugged in directly. Divide two instances instead: I₂/I₁ = (y₀₂/y₀₁)², and every unknown constant cancels.",
      "Going the other way, the amplitude ratio is the square ROOT of the intensity ratio. Halve the amplitude, quarter the intensity; four times the intensity means the amplitude doubled.",
      "When P and A are both unknown, I = P/A is a dead end, but ratios still close the question. That is the whole method.",
    ],
    prove: {
      route: "/boundary",
      params: "confirm=ratio-method",
      steps: [
        "Note the intensity meter, then press A ×2",
        "The meter shows ×4: the ratio (2)² in action",
        "Reverse it: to halve intensity you need A divided by √2, not by 2",
      ],
    },
    trap: "Squaring or rooting in the wrong direction — amplitude ratio is the square root of the intensity ratio.",
  },
  {
    slug: "geometry-decides-law",
    topic: "waves",
    section: "Energy & intensity",
    title: "Geometry decides the law",
    verbatim: true,
    claim:
      "*3-D spherical* (point source, \"all directions\"): I = P/4πr², *I ∝ 1/r², A ∝ 1/r*. *Hemisphere* (\"all directions in front\"): P/2πr². *2-D ripple* (pond surface): energy over circumference → *I ∝ 1/r, A ∝ 1/√r* — DHS prints the warning: the 3-D law CANNOT be used. *1-D beam/plane* (laser): I, A constant. Only *I ∝ A² is universal*.",
    formula: "spherical: I = P/4πr² · ripple: I ∝ 1/r · beam: I const",
    explain: [
      "The inverse-square law is not a law of waves; it is a law of spheres. A point source spreads its power over area 4πr², so I = P/4πr² and amplitude falls as 1/r.",
      "Change the geometry and the law changes with it. 'All directions in front' means a hemisphere: P/2πr². Pond ripples spread around a circumference, so I ∝ 1/r and A ∝ 1/√r. A laser beam barely spreads at all: I stays constant.",
      "Read the geometry cue words before writing any r-dependence. The only relation that survives every geometry is I ∝ A².",
    ],
    prove: {
      route: "/intensity",
      params: "confirm=geometry-decides-law&geometry=sphere",
      steps: [
        "In sphere mode, press r ×2: intensity drops to a quarter",
        "Switch to ripple mode, press r ×2: intensity only halves",
        "Check the log-log plot: slope −2 for the sphere, −1 for the ripple",
      ],
    },
    trap: "Using the 3-D inverse-square law for a 2-D surface ripple — ripples give I ∝ 1/r, A ∝ 1/√r.",
  },
  {
    slug: "receiver-questions",
    topic: "waves",
    section: "Energy & intensity",
    title: "Receiver questions",
    verbatim: true,
    claim:
      "Power collected = *I at that point × receiver area* (perpendicular). Detector size changes the *power collected, never the intensity there*. Energy received = I × A × t. Two routes to I at a receiver: P_source/4πr² or P_received/A_receiver — use whichever pair the question supplies. Convert cm² → m² religiously.",
    formula: "P_received = I × A_receiver",
    explain: [
      "Two-step logic every time: find the intensity at the receiver's location, then multiply by the receiver's perpendicular area to get power collected. Multiply by time for energy.",
      "A bigger detector catches more power, but the intensity at that spot is a property of the location, not of the instrument sitting there.",
      "There are two independent routes to I: from the source side (P/4πr²) or from the receiver side (P_received/A_receiver). Use whichever pair of numbers the question hands you, and convert cm² to m² before touching anything.",
    ],
    prove: {
      route: "/intensity",
      params: "confirm=receiver-questions",
      steps: [
        "Fix the detector distance and read I",
        "Press area ×2: power collected doubles, I readout unchanged",
        "Press r ×2 instead: now I itself falls — location changed, not instrument",
      ],
    },
    trap: "Claiming a larger detector raises the intensity — it only raises the power collected.",
  },
  {
    slug: "radar-d4",
    topic: "waves",
    section: "Energy & intensity",
    title: "Radar / reflection — the d⁴ pattern",
    verbatim: true,
    claim:
      "Two inverse-square trips. (1) I at target = P/4πd². (2) Power intercepted = that × S. (3) Target *re-emits fraction k as a NEW point source*. (4) Back at transmitter: divide by 4πd² again →",
    formula: "I_return = PkS/(16π²d⁴)",
    explain: [
      "Radar is two inverse-square journeys chained together. Outbound: the intensity arriving at the target is P/4πd². Interception: the target's area S turns that intensity into a captured power.",
      "The target then behaves as a brand-new point source, re-emitting a fraction k of what it caught. Return trip: divide by 4πd² again. Multiply the chain out and d⁴ appears in the denominator.",
      "The skill is bookkeeping whose power is whose at each step. Write the four steps as four labelled lines and the 'show that' takes care of itself.",
    ],
    prove: {
      route: "/radar-em",
      params: "confirm=radar-d4",
      steps: [
        "Assemble the four steps of the formula one by one",
        "Watch the two 4πd² factors multiply into 16π²d⁴",
        "Check the log-log plot: return signal slope is −4, a one-way trip is only −2",
      ],
    },
  },
  {
    slug: "boundary-f-sacred",
    topic: "waves",
    section: "Energy & intensity",
    title: "Boundary crossing — f is sacred",
    verbatim: true,
    claim:
      "Entering a new medium: *frequency unchanged* (set by the source), speed changes, so *λ = v/f scales with v*. With amplitude info, I ∝ A² finishes the row: v and A both halved → (0.25I, f, 0.50λ). Writing \"frequency halves\" = instant lost mark.",
    explain: [
      "Frequency counts oscillations arriving per second, and it is set by the source. The boundary cannot swallow cycles or invent them, so f is identical on both sides.",
      "Speed changes with the medium, so λ = v/f stretches or shrinks in proportion to v. Slower medium, shorter wavelength.",
      "If amplitude information is given, finish with I ∝ A². State f constant FIRST, then one quantity per sentence. Writing 'frequency halves' anywhere is an instant lost mark.",
    ],
    prove: {
      route: "/boundary",
      params: "confirm=boundary-f-sacred",
      steps: [
        "Watch the wave cross the boundary: the two f counters tick in step",
        "The wavelength visibly shrinks on the slow side",
        "Same beat, shorter steps: λ follows v, f follows the source",
      ],
    },
    trap: "Writing that frequency changes at a boundary — only v and λ change.",
  },
  {
    slug: "energy-lost-two-amplitudes",
    topic: "waves",
    section: "Energy & intensity",
    title: "Energy lost between two amplitudes",
    verbatim: false,
    claim:
      "Read the amplitude at two positions/times off the decaying envelope → energy lost to resistive forces = *½mω²(y₀₁² − y₀₂²)* — the Oscillations formula carried over. Intensity ratio between the same two points: I₂/I₁ = (y₀₂/y₀₁)².",
    explain: [
      "A decaying envelope on a y–t graph means damping: energy leaving to resistive forces. Read the amplitude at two moments and the loss is ½mω²(y₀₁² − y₀₂²), straight from Topic 10.",
      "Distinguish this from an amplitude fall along a y–x graph caused by spreading. In spreading, energy is NOT lost, it is diluted over a growing wavefront; writing 'energy lost' there kills the explanation mark.",
      "Between the same two points, the intensity ratio is the amplitude ratio squared, as always.",
    ],
    prove: {
      route: "/boundary",
      params: "confirm=energy-lost-two-amplitudes",
      steps: [
        "Open the spreading-vs-damping twin graphs",
        "Damping side: read two envelope amplitudes and watch the ΔE readout",
        "Spreading side: amplitude falls too, but ΔE stays zero — nothing was lost",
      ],
    },
    trap: "Writing 'energy lost' for spreading — spreading dilutes energy over area; only damping removes it.",
  },

  // ============================================================
  // WAVES — F. Polarisation
  // ============================================================
  {
    slug: "unpolarised-half",
    topic: "waves",
    section: "Polarisation",
    title: "Unpolarised → polariser: HALF",
    verbatim: true,
    claim:
      "Unpolarised light = random mix of all oscillation planes. An ideal polariser transmits *exactly ½ the intensity, regardless of orientation* (average of cos²θ = ½), output polarised *along its axis*. This ½ comes *before* any Malus step — forgetting it is THE classic error (I₀/8, not I₀/4).",
    formula: "I after first polariser = I₀/2",
    explain: [
      "Unpolarised light is a rapidly changing random mix of every oscillation direction. A polariser passes the component along its axis, and averaging cos²θ over all random angles gives exactly one half.",
      "So the first polariser transmits I₀/2 whatever its orientation, and the light leaves polarised along that polariser's axis.",
      "This half comes BEFORE any Malus calculation. The classic error chain: forget the half and get I₀/4 where the answer is I₀/8.",
    ],
    prove: {
      route: "/polarisation",
      params: "confirm=unpolarised-half&mode=unpolarised",
      steps: [
        "Switch to unpolarised light and watch the first meter",
        "Rotate the polariser anywhere you like: the meter is parked at 50%",
        "That flat 50% is the averaged cos², before Malus ever enters",
      ],
    },
    trap: "Forgetting the ½ step for unpolarised light before applying Malus' law.",
  },
  {
    slug: "malus-discipline",
    topic: "waves",
    section: "Polarisation",
    title: "Malus discipline",
    verbatim: true,
    claim:
      "I = I₀cos²θ applies *only to already-polarised light*; θ is between the light's *polarisation plane and the analyser axis* — i.e. between *consecutive axes*, computed from geometry, never the printed angle to the vertical (axis 40° to horizontal + vertically polarised light → θ = 50°). Chains: multiply cos²θ per filter, amplitude (A ≡ y₀ throughout) picks up cosθ per filter.",
    formula: "I = I₀cos²θ · A = A₀cosθ",
    explain: [
      "Malus' law applies only to light that is already polarised. The angle θ is between the light's current polarisation plane and the next axis it meets, in other words between consecutive axes.",
      "The printed angle is usually measured to the vertical or horizontal, which is rarely the angle you need. Vertically polarised light meeting an axis at 40° to the horizontal: θ = 50°.",
      "Chains multiply: another factor of cos²θ per filter for intensity, and a single factor of cosθ per filter for amplitude.",
    ],
    prove: {
      route: "/polarisation",
      params: "confirm=malus-discipline&mode=unpolarised",
      steps: [
        "Set the polariser at θ₁ and the analyser at θ₂",
        "Watch the live cos² curve: the input is the angle BETWEEN them",
        "Rotate both together: intensity unchanged, because their difference did not change",
      ],
    },
    trap: "Using the printed angle to the vertical instead of the angle between consecutive axes.",
  },
  {
    slug: "crossed-polars-middle-filter",
    topic: "waves",
    section: "Polarisation",
    title: "Crossed polars + middle filter paradox",
    verbatim: true,
    claim:
      "Crossed pair alone: zero. Insert a middle polaroid at 45°: I = I₁cos²45° × cos²45° = *I₁/4 ≠ 0* — the middle filter *rotates the polarisation plane*, reopening the door. Minimum transmission through a chain ⇔ some *consecutive pair perpendicular*; give BOTH angle answers in 0–360° (e.g. 120° and 300°).",
    explain: [
      "Crossed polarisers alone pass nothing: cos²90° = 0. Slide a third polaroid at 45° BETWEEN them and light gets through again, a quarter of the polarised input.",
      "The middle filter works by rotating the polarisation plane in two 45° steps, so no single step ever meets a 90° gap. Adding a filter added light, which is the paradox examiners love.",
      "For minimum transmission through any chain, hunt for a consecutive pair at right angles, and give both solutions in 0 to 360°, for example 120° and 300°.",
    ],
    prove: {
      route: "/polarisation",
      params: "confirm=crossed-polars-middle-filter&mode=unpolarised",
      steps: [
        "Load the crossed + middle-filter preset: crossed pair alone reads zero",
        "Insert the 45° middle filter: the output meter jumps to I₁/4",
        "Rotate the middle filter to 0° or 90°: back to darkness — the rotation was doing the work",
      ],
    },
  },
  {
    slug: "polarisation-test",
    topic: "waves",
    section: "Polarisation",
    title: "Test for plane polarisation",
    verbatim: true,
    claim:
      "Rotate a polaroid between beam and detector through *at least 180°*: intensity falling to *zero at some orientation* ⇒ plane polarised; constant intensity ⇒ unpolarised. Stock 2-marker, exact phrasing.",
    explain: [
      "The stock two-marker: place a polaroid between the beam and a detector and rotate it through at least 180°. Intensity falling to zero at some orientation means plane polarised; intensity never varying means unpolarised.",
      "180° is enough because cos² repeats every 180°; a full turn shows nothing new.",
      "Give the observation AND the conclusion together; the mark scheme pairs them.",
    ],
    prove: {
      route: "/polarisation",
      params: "confirm=polarisation-test&mode=unpolarised",
      steps: [
        "Send polarised light in and rotate the analyser through 180°",
        "The meter dips to exactly zero once: verdict, plane polarised",
        "Swap to unpolarised light: the meter never moves — that constancy is the other verdict",
      ],
    },
  },
  {
    slug: "rotating-analyser-graph",
    topic: "waves",
    section: "Polarisation",
    title: "Rotating-analyser graph",
    verbatim: false,
    claim:
      "cos² shape: maxima at *0°, 180°, 360°*, zeros at *90°, 270°*, *period 180°*, never negative. Unpolarised source through a polariser THEN a rotating analyser: maxima at ½I₀. A single polaroid rotating in unpolarised light gives constant ½I₀ — no zeros (that constancy IS the unpolarised verdict). Applications: polaroid sunglasses (cut horizontally-polarised glare), 3-D cinema (orthogonal filters per eye).",
    explain: [
      "Transmitted intensity against analyser angle is a cos² curve: maxima at 0°, 180° and 360°, zeros at 90° and 270°, period 180°, and never negative.",
      "Feed unpolarised light through a fixed polariser first and the maxima of that curve sit at ½I₀, because the half was taken upfront.",
      "A single polaroid rotating in unpolarised light draws a flat line at ½I₀ instead. Real uses to quote: polaroid sunglasses cut horizontally polarised glare; 3-D cinema sends each eye orthogonally polarised images.",
    ],
    prove: {
      route: "/polarisation",
      params: "confirm=rotating-analyser-graph&mode=unpolarised",
      steps: [
        "Sweep the analyser through 360° and watch the cos² curve draw itself",
        "Count the features: two maxima, two zeros, period 180°",
        "Note the maxima sit at half the source intensity — the upfront ½ again",
      ],
    },
  },

  // ============================================================
  // WAVES — G. The two experiments (LO j & k)
  // ============================================================
  {
    slug: "cro-frequency-measurement",
    topic: "waves",
    section: "The two experiments",
    title: "CRO measurement of frequency",
    verbatim: false,
    claim:
      "Microphone into a CRO. Adjust the time-base until 2–3 cycles fill the screen. T = (divisions spanned by ONE cycle) × time-base setting, then *f = 1/T*. Count intervals honestly — traces usually show 2.5 cycles, and μs/ms time-base conversions are part of the question.",
    explain: [
      "The CRO turns sound into a voltage-time graph. The only measurement you make is the period: count the divisions spanned by one complete cycle and multiply by the time-base setting. Then f = 1/T.",
      "For accuracy, measure across several cycles and divide by the number of cycles, and choose a time-base that puts two to three cycles on screen, neither a squash nor a stretch.",
      "Cycle counting is where marks die: a screen usually shows 2.5 cycles, not 2 or 3. And watch the time-base units; ms versus μs conversion errors are built into the question on purpose.",
    ],
    prove: {
      route: "/measurement",
      params: "confirm=cro-frequency-measurement",
      steps: [
        "Turn the time-base knob until 2–3 cycles sit on screen",
        "Place the cursors exactly one cycle apart and read T",
        "Compute f = 1/T and compare with the hidden true frequency — the % error is your honesty score",
      ],
    },
    trap: "Miscounting cycles on screen (2.5, not 3) or fumbling the ms/μs time-base conversion.",
  },
  {
    slug: "stationary-wave-wavelength",
    topic: "waves",
    section: "The two experiments",
    title: "Stationary-wave measurement of λ",
    verbatim: false,
    claim:
      "Speaker facing a reflector; microphone moved between them; signal swings max ↔ min. *Adjacent maxima are λ/2 apart*, so λ = 2d for neighbouring maxima. The mic senses *pressure* — its maxima sit at *displacement nodes*. Then v = fλ, compare with 340 m s⁻¹.",
    explain: [
      "Point a speaker at a reflector and the reflected wave overlaps the incident one, forming a stationary wave. Slide a microphone along the line and its signal swings between maxima and minima.",
      "Adjacent maxima are λ/2 apart, so the spacing d between neighbouring maxima gives λ = 2d. Measure across several intervals and divide by the number of INTERVALS: A₁ to A₅ spans four half-wavelengths, not five.",
      "The mic responds to pressure, and pressure varies most where displacement is zero. So the mic's maxima sit at displacement nodes, a reveal examiners consider a discriminator.",
      "Finish with v = fλ and compare against roughly 340 m s⁻¹ for sound in air.",
    ],
    prove: {
      route: "/measurement",
      params: "confirm=stationary-wave-wavelength",
      steps: [
        "Drag the mic along the rig and drop a flag at each signal maximum",
        "Read the flag spacing d: the rig confirms λ = 2d",
        "Open the mic-senses-pressure reveal: your flags sit at displacement nodes",
        "Compute v = fλ and compare with 340 m s⁻¹",
      ],
    },
    trap: "Treating adjacent maxima as λ apart (they are λ/2), or dividing by the count of maxima instead of intervals.",
  },

  // ============================================================
  // WAVES — H. EM spectrum
  // ============================================================
  {
    slug: "visible-band-numbers",
    topic: "waves",
    section: "EM spectrum",
    title: "Visible-band numbers",
    verbatim: true,
    claim:
      "Visible: *400 nm (violet) – 700 nm (red)*. f = c/λ: *4.3 × 10¹⁴ Hz (red, 700 nm)* to *7.5 × 10¹⁴ Hz (violet, 400 nm)*. Trap: minimum frequency pairs with the *LONGEST* wavelength.",
    formula: "f = c/λ",
    explain: [
      "Memorise the window: 400 nm violet to 700 nm red. The rest of the spectrum is anchored around it: radio, micro, IR below; UV, X, gamma above.",
      "Frequencies come from f = c/λ: red at 700 nm gives 4.3 × 10¹⁴ Hz, violet at 400 nm gives 7.5 × 10¹⁴ Hz.",
      "The trap is the inversion: minimum frequency pairs with the LONGEST wavelength. Asked for the lowest visible frequency, reach for 700 nm, not 400 nm.",
    ],
    prove: {
      route: "/radar-em",
      params: "confirm=visible-band-numbers",
      steps: [
        "Slide the log-λ slider into the coloured visible band",
        "Park at 700 nm: f reads 4.3 × 10¹⁴ Hz at the red edge",
        "Park at 400 nm: f reads 7.5 × 10¹⁴ Hz — shortest λ, highest f",
      ],
    },
    trap: "Pairing minimum frequency with minimum wavelength — f and λ run in opposite directions.",
  },

  // ============================================================
  // OSCILLATIONS — A. Definitions
  // ============================================================
  {
    slug: "displacement-x",
    topic: "oscillations",
    section: "Definitions",
    title: "Displacement, x",
    verbatim: true,
    claim:
      "The distance of the particle *from its equilibrium position* *in a stated direction*.",
    explain: [
      "Same word as in waves, same discipline: measured from equilibrium, in a stated direction, with the sign carrying meaning.",
      "'From its equilibrium position' is the phrase that earns. 'From the start' or 'distance travelled' earn nothing.",
      "Everything else in SHM is built on x: velocity and acceleration are its derivatives, and every energy formula is a function of it.",
    ],
    prove: {
      route: "/mass-spring",
      params: "confirm=displacement-x",
      steps: [
        "Watch the x–t graph: it oscillates about zero",
        "Zero is the equilibrium position, not the release point",
        "Above and below equilibrium carry opposite signs",
      ],
    },
  },
  {
    slug: "amplitude-x0",
    topic: "oscillations",
    section: "Definitions",
    title: "Amplitude, x₀",
    verbatim: true,
    claim:
      "The *maximum displacement* of the particle from the equilibrium position.",
    explain: [
      "The maximum displacement from equilibrium; the edges of the motion sit at ±x₀.",
      "Amplitude sets the energy scale (E ∝ x₀²) but, for true SHM, never the period.",
      "On a damped graph, the amplitude is the envelope value at that moment, not the first peak forever.",
    ],
    prove: {
      route: "/mass-spring",
      params: "confirm=amplitude-x0",
      steps: [
        "Read the peak height of the x–t graph: that is x₀",
        "Turn on damping: each successive peak is a smaller amplitude",
        "The envelope through the peaks tracks the shrinking x₀",
      ],
    },
  },
  {
    slug: "period-frequency-omega",
    topic: "oscillations",
    section: "Definitions",
    title: "Period, frequency & ω",
    verbatim: true,
    claim:
      "Period T: time for *one complete oscillation*. Frequency f: *number of complete oscillations per unit time*.",
    formula: "f = 1/T · ω = 2πf = 2π/T",
    explain: [
      "T is seconds per cycle, f is cycles per second, and ω is the same rhythm expressed as phase per second: 2π of phase every cycle.",
      "ω is the workhorse because the mathematics of SHM is written in angles: x = x₀ sin ωt only works with ω in rad s⁻¹ and the calculator in radian mode.",
      "Given any one of T, f, ω you have all three. Convert without thinking.",
    ],
    prove: {
      route: "/mass-spring",
      params: "confirm=period-frequency-omega",
      steps: [
        "Read T off the x–t graph, peak to peak",
        "Compute f = 1/T and ω = 2π/T",
        "One cycle of the graph = 2π of phase, whatever the amplitude",
      ],
    },
  },
  {
    slug: "phase-difference-shm",
    topic: "oscillations",
    section: "Definitions",
    title: "Phase difference, φ",
    verbatim: false,
    claim:
      "The *fraction of a cycle* by which one oscillation *leads or lags* another, expressed as an angle (2π rad = one full cycle).",
    explain: [
      "How far one oscillation is ahead of or behind another, as a fraction of a cycle in angle form. There is no λ here; the working fraction is Δt/T.",
      "0 means in phase, π means antiphase. Quote answers within 0 to 2π.",
      "Phase difference between two oscillations only holds meaning when they share a frequency; otherwise it drifts continuously.",
    ],
    prove: {
      route: "/circular-shm",
      params: "confirm=phase-difference-shm",
      steps: [
        "Watch the x and v phasors rotate together",
        "The angle between them never changes: a fixed phase difference",
        "Read it off: a quarter turn, π/2",
      ],
    },
  },
  {
    slug: "finding-phase-difference",
    topic: "oscillations",
    section: "Definitions",
    title: "How to FIND φ — the recipe",
    verbatim: false,
    claim:
      "(1) Read *T* off either graph. (2) Pick the *same feature* on both curves — peak→peak, or zero-crossings *going the same direction*. (3) Measure the time offset *Δt* between them. (4) Convert fraction of cycle to angle. The curve whose feature comes *earlier leads*. From equations instead: φ = *difference of the brackets* — sin vs cos with the same argument is automatically π/2. Traps: up-crossing vs down-crossing silently adds π; take the *nearest* corresponding feature — if φ > π, quote 2π − φ and swap leads↔lags; φ = 0 in phase, φ = π antiphase.",
    formula: "φ = (Δt/T) × 2π rad = (Δt/T) × 360°",
    explain: [
      "The recipe: read T; pick the SAME feature on both curves (peak to peak, or zero crossings heading the same way); measure the time offset Δt; convert with (Δt/T) × 2π. The curve whose feature arrives earlier leads.",
      "'Going the same direction' is the silent killer: matching an up-crossing on one curve with a down-crossing on the other adds a hidden π to your answer.",
      "Take the nearest matching feature. If you land on φ greater than π, the neater answer is 2π − φ with leads and lags swapped.",
      "From equations, φ is simply the difference of the brackets, and sin against cos of the same argument is automatically π/2.",
    ],
    prove: {
      route: "/shm-graphs",
      params: "confirm=finding-phase-difference",
      steps: [
        "Read T off the x–t graph, peak to peak",
        "Take the SAME feature on the x and v curves — peak to peak — and measure the offset: Δt = T/4, so φ = (T/4)/T × 2π = π/2, and v's peak arrives first so v leads",
        "Flip the sin/cos start-convention toggle: both curves shift together, so φ between them is unchanged — phase difference does not care where the clock started",
      ],
    },
    trap: "Matching an up-crossing with a down-crossing — it silently adds π.",
  },
  {
    slug: "shm-definition",
    topic: "oscillations",
    section: "Definitions",
    title: "Simple harmonic motion",
    verbatim: true,
    claim:
      "Motion in which the *acceleration is directly proportional to the displacement* from a fixed point *and is always directed towards that point* (opposite in direction to the displacement). Both clauses required — proportionality AND direction.",
    formula: "a = −ω²x",
    explain: [
      "Two clauses, both compulsory: acceleration proportional to displacement, AND always directed towards the fixed point. The equation a = −ω²x says both at once; the minus sign carries the direction clause.",
      "Proportionality alone is not enough: a ball rolling off a dome also has acceleration growing with displacement, but pointing AWAY. The direction clause is what pulls the motion back and makes it oscillate.",
      "When asked to 'show SHM': reduce the net force to F = −(constant)x, state both clauses in words, then read off ω² = constant/m.",
    ],
    prove: {
      route: "/shm-graphs",
      params: "confirm=shm-definition",
      steps: [
        "Open the a–x tester on the true SHM candidate: the points fall on a straight line through the origin",
        "The gradient is negative, so a always points back at the fixed point — that is the second clause, and the line's straightness is the first",
        "Switch to the a ∝ x³ and a ∝ sign(x) candidates: both leave the straight line, so neither is SHM even though both still point inward",
      ],
    },
    trap: "Quoting a ∝ x without 'always directed towards the fixed point' — half the definition, half the marks.",
  },
  {
    slug: "restoring-force",
    topic: "oscillations",
    section: "Definitions",
    title: "Restoring force",
    verbatim: true,
    claim:
      "The net force on the body that is *always directed towards the equilibrium position*, acting to restore it there. F–x graph: *straight line through the origin, negative gradient*. Describing it (4-mark N2016 pattern): pendulum — the *component of the weight along the arc*, towards the lowest point; floating object — displaced down, *upthrust exceeds weight* (net up); displaced up, weight exceeds upthrust (net down).",
    formula: "F = −kx · F = ma = −mω²x",
    explain: [
      "The restoring force is the net force that always points back to equilibrium. Its F–x graph is a straight line through the origin with negative gradient, and that straightness is exactly what makes the motion simple harmonic.",
      "Describing it in context is a four-mark pattern. Pendulum: the component of the weight along the arc, towards the lowest point. Floating object pushed down: upthrust now exceeds weight, so the net force is upward; pushed up, weight wins and the net force is downward.",
      "F = −mω²x ties the force picture back to the kinematics: identify the constant in front of x and you have ω.",
    ],
    prove: {
      route: "/shm-graphs",
      params: "confirm=restoring-force",
      steps: [
        "Read the SHM candidate on the a–x tester: straight line, through the origin, negative gradient — multiply the axis by m and that is the F–x graph the card demands",
        "Check the sign: for positive x the line sits below the axis, so F is directed back towards equilibrium, which is F = −kx = −mω²x",
        "Switch to the a ∝ sign(x) candidate: the force still points inward but is no longer proportional to x, so the F–x graph is no longer a line and the motion is not SHM",
      ],
    },
  },
  {
    slug: "omega-vs-angular-velocity",
    topic: "oscillations",
    section: "Definitions",
    title: "Angular frequency ω vs angular velocity",
    verbatim: false,
    claim:
      "Same units (rad s⁻¹), different meanings. Angular velocity = rate of change of *angular displacement* of something actually rotating. Angular frequency ω = *2πf — rate the oscillation moves through phase*; an SHM particle moves in a line, nothing rotates. Only for the circular-motion projection are they numerically the same thing.",
    explain: [
      "Same unit, different job. Angular velocity is a real rotation rate: something physically sweeps out angle. Angular frequency is a bookkeeping rate: how fast an oscillation moves through its cycle, 2π per period, with nothing actually turning.",
      "An SHM mass moves along a straight line, so it has no angular velocity at all, yet ω appears in every one of its equations because phase is measured as an angle.",
      "The two coincide numerically only in the circular-motion projection picture, where the turntable's angular velocity equals the shadow's angular frequency.",
    ],
    prove: {
      route: "/circular-shm",
      params: "confirm=omega-vs-angular-velocity",
      steps: [
        "The peg on the turntable really rotates: that rate is angular velocity",
        "Its shadow moves on a straight line: nothing rotates, yet it oscillates with ω",
        "Same number, two meanings — the projection is where they meet",
      ],
    },
  },
  {
    slug: "natural-frequency",
    topic: "oscillations",
    section: "Definitions",
    title: "Natural frequency, f₀",
    verbatim: true,
    claim:
      "The frequency at which a system oscillates *freely* when displaced and released, with *no external driving force* and negligible resistive forces.",
    explain: [
      "Displace the system, let go, and interfere no further: the frequency it chooses for itself is f₀. It is a property of the system, set by its stiffness and inertia, not of anything driving it.",
      "'Freely', 'no external driving force' and negligible resistive forces are the definition's working parts; each one is checkable in a mark scheme.",
      "f₀ is the frequency a driver must match to cause resonance, which is why the definition matters beyond itself.",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=natural-frequency",
      steps: [
        "Switch to free damping with light damping",
        "Displace and release: the system rings at one particular frequency",
        "That self-chosen frequency is f₀ — no driver anywhere in sight",
      ],
    },
  },
  {
    slug: "driving-frequency",
    topic: "oscillations",
    section: "Definitions",
    title: "Driving frequency, f_d",
    verbatim: true,
    claim:
      "The frequency of the *external periodic force* applied to the system. It belongs to the *driver, not the system* — a forced oscillation settles at *the driving frequency*, not at f₀. Amplitude of the response depends on how close f_d is to f₀.",
    explain: [
      "f_d belongs to the driver, full stop. Once the initial transients die away, a forced system oscillates at f_d, not at its own natural frequency.",
      "What f₀ controls is the SIZE of that response: large amplitude when f_d sits near f₀, small when far away.",
      "Exam phrasing to expect: 'at what frequency does the system oscillate?' Answer: the driving frequency.",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=driving-frequency",
      steps: [
        "Set f_d well away from f₀ and let the motion settle",
        "The system oscillates at f_d, just with a small amplitude",
        "Sweep f_d towards f₀: frequency follows the driver, amplitude follows the match",
      ],
    },
  },
  {
    slug: "damping-definition",
    topic: "oscillations",
    section: "Definitions",
    title: "Damping",
    verbatim: true,
    claim:
      "The *continuous loss of energy* of an oscillating system to *resistive forces*, causing the *amplitude to decrease progressively*.",
    explain: [
      "Damping is continuous energy loss to resistive forces such as drag and friction, showing up as a progressively shrinking amplitude.",
      "It removes energy; it does not change what the system fundamentally is. Under light damping the period is almost untouched.",
      "Definition marks come from the three phrases: continuous energy loss, resistive forces, amplitude decreasing progressively.",
    ],
    prove: {
      route: "/mass-spring",
      params: "confirm=damping-definition",
      steps: [
        "Raise the damping slider",
        "Watch the x–t peaks shrink inside a decaying envelope",
        "Watch the total-energy bar drain — that drain IS the damping",
      ],
    },
  },
  {
    slug: "resonance-definition",
    topic: "oscillations",
    section: "Definitions",
    title: "Resonance",
    verbatim: true,
    claim:
      "Occurs when the *driving frequency equals the natural frequency* of the system: there is *maximum rate of energy transfer* from driver to system and the *amplitude is maximum*.",
    explain: [
      "Resonance is the matched condition: the driving frequency equals the natural frequency. Energy then flows from driver to system at the maximum rate, and the amplitude peaks.",
      "All three phrases earn: f_d = f₀, maximum rate of energy transfer, maximum amplitude. Write all three.",
      "Amplitude at resonance is large but finite; damping caps it (see the resonance section).",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=resonance-definition",
      steps: [
        "Sweep f_d slowly across f₀",
        "Watch the response amplitude climb, peak at the match, then fall",
        "The peak of that curve is resonance, by definition",
      ],
    },
  },

  // ============================================================
  // OSCILLATIONS — B. Equations & the two systems
  // ============================================================
  {
    slug: "equations-of-motion",
    topic: "oscillations",
    section: "Equations & the two systems",
    title: "Equations of motion — pick by the start",
    verbatim: false,
    claim:
      "Starts at *equilibrium*: x = x₀ sin ωt. Starts at an *extreme*: x = x₀ cos ωt. Differentiate for v, again for a. Calculator in *radians*, always.",
    formula: "x = x₀ sin ωt → v = ωx₀ cos ωt → a = −ω²x₀ sin ωt",
    explain: [
      "The choice of sin or cos is set entirely by where the motion is at t = 0. Starting at equilibrium: sin (begins at zero, rising). Starting at an extreme: cos (begins at maximum).",
      "Differentiate to descend the ladder from x to v to a. Each step multiplies the amplitude by ω and shifts the phase by a quarter cycle.",
      "Radians, always. Degree mode silently wrecks every substituted value, and the error propagates through the whole question.",
    ],
    prove: {
      route: "/shm-graphs",
      params: "confirm=equations-of-motion",
      steps: [
        "Set the start-convention toggle to cos: the x–t graph opens at a peak — the extreme-release case",
        "Flip the toggle to sin: the identical motion now opens at zero and rising — the equilibrium-release case",
        "In either setting take gradients down the x → v → a graphs with the tangent construction: each step multiplies the amplitude by ω and shifts a quarter cycle",
      ],
    },
    trap: "Choosing sin vs cos without checking the t = 0 position — every later part inherits the error.",
  },
  {
    slug: "speed-at-any-displacement",
    topic: "oscillations",
    section: "Equations & the two systems",
    title: "Speed at any displacement",
    verbatim: true,
    claim:
      "The timing-free workhorse — no t needed, only position. Sign gives direction.",
    formula: "v = ±ω√(x₀² − x²)",
    explain: [
      "Given a position, this hands you the speed with no timing information at all. It is energy conservation in disguise: kinetic energy is whatever total energy is left after potential.",
      "The ± is direction: the particle passes each x twice per cycle, once moving each way.",
      "Two-position problems: write the formula at both positions and divide; ω or x₀ cancels and the unknowns fall out without any clock.",
    ],
    prove: {
      route: "/shm-graphs",
      params: "confirm=speed-at-any-displacement",
      steps: [
        "Open the v–x ellipse: it is v = ±ω√(x₀² − x²) plotted whole, with no time axis anywhere",
        "Read the intercepts: ±x₀ on the x-axis where v = 0, and ±ωx₀ on the v-axis where the speed is greatest",
        "Pick any x between them: the ellipse gives two v values, equal in size and opposite in sign — that is the ± in the formula",
      ],
    },
  },
  {
    slug: "the-two-maxima",
    topic: "oscillations",
    section: "Equations & the two systems",
    title: "The two maxima",
    verbatim: true,
    claim:
      "Each differentiation multiplies the amplitude by ω. Speed peaks at *equilibrium*; acceleration peaks at the *extremes*, directed towards equilibrium.",
    formula: "v_max = ωx₀ (at x = 0) · a_max = ω²x₀ (at x = ±x₀)",
    explain: [
      "Speed peaks at equilibrium, where all the energy is kinetic. Acceleration peaks at the extremes, where the restoring force is largest, and it always points towards the centre.",
      "The ω powers are the classic mix-up: v_max = ωx₀ but a_max = ω²x₀. Each differentiation buys exactly one more factor of ω.",
      "The two maxima never happen at the same place or moment: max speed at the centre, max acceleration at the edges, a quarter period apart.",
    ],
    prove: {
      route: "/shm-graphs",
      params: "confirm=the-two-maxima",
      steps: [
        "Read the v-axis intercept of the v–x ellipse: ±ωx₀, reached at x = 0 — v_max lives at equilibrium",
        "Read the ends of the a–x line at x = ±x₀: |a| is largest there at ω²x₀, pointing inward — a_max lives at the extremes",
        "Line up the x, v and a–t graphs: the v peak and the a peak sit a quarter cycle apart, so the two maxima never coincide",
      ],
    },
    trap: "Swapping the ω powers — v_max = ωx₀, a_max = ω²x₀.",
  },
  {
    slug: "two-standard-systems",
    topic: "oscillations",
    section: "Equations & the two systems",
    title: "The two standard systems",
    verbatim: false,
    claim:
      "Spring: stiffness and mass only — *g does not appear* (same period on the Moon). Pendulum: length and g only — *mass does not appear*, valid for *small angles* (sin θ ≈ θ).",
    formula: "spring: T = 2π√(m/k) · ω = √(k/m) · pendulum: T = 2π√(L/g) · ω = √(g/L)",
    explain: [
      "Spring: T = 2π√(m/k). Gravity is absent from the formula, so the period is identical on the Moon. Gravity only shifts where equilibrium sits, and SHM cares only about displacement FROM equilibrium.",
      "Pendulum: T = 2π√(L/g). Mass is absent because the restoring force (a component of weight) and the inertia both scale with m, so m cancels exactly.",
      "The pendulum result holds only for small angles, where sin θ ≈ θ makes the restoring force genuinely proportional to displacement.",
    ],
    prove: {
      route: "/pendulum",
      params: "confirm=two-standard-systems",
      steps: [
        "Drag the mass slider: the period does not move",
        "Switch gravity to the Moon: the swing visibly slows, T grows",
        "Compare measured T with 2π√(L/g) — the match is the formula",
      ],
    },
    trap: "Putting g in the spring period or m in the pendulum period — each formula excludes exactly one of them.",
  },
  {
    slug: "isochronism",
    topic: "oscillations",
    section: "Equations & the two systems",
    title: "Isochronism",
    verbatim: false,
    claim:
      "For true SHM the period is *independent of amplitude* — a larger swing takes the same time. Favourite true/false trap.",
    explain: [
      "For true SHM the period does not depend on amplitude: a bigger swing travels further but moves proportionally faster, and the two effects cancel exactly.",
      "It follows from a = −ω²x: ω is fixed by the system alone, so T = 2π/ω is fixed too, whatever x₀ is.",
      "For pendulums this only holds inside the small-angle regime; push θ₀ large and the period starts to stretch.",
    ],
    prove: {
      route: "/pendulum",
      params: "confirm=isochronism",
      steps: [
        "Set a small θ₀, measure T; double θ₀ (still small), measure again: same T",
        "Now crank θ₀ large: the measured period drifts above 2π√(L/g)",
        "Isochronism is an SHM property, and large swings stop being SHM",
      ],
    },
  },
  {
    slug: "effective-k-and-m",
    topic: "oscillations",
    section: "Equations & the two systems",
    title: "Effective k and m — the tweak questions",
    verbatim: false,
    claim:
      "Trolley between *two springs* (both stay stretched): displace x → one pulls harder, other pulls less → F = 2kx, so *k_eff = 2k*, ω = √(2k/m). *Spring with mass* (not light): part of the spring also oscillates → effective m larger → *f lower* than 2π-formula predicts. *Mass removed* from a spring system (washing-machine concrete): M drops → f₀ = √(k/M)/2π *rises* — resonance now happens at a higher rotation speed.",
    explain: [
      "Many 'new' systems are the standard spring with a disguised k or m. Trolley between two stretched springs: displace it by x and one spring pulls harder while the other relaxes, so the net restoring force is 2kx and k_eff = 2k.",
      "A spring that is not light oscillates part of itself along with the load, raising the effective inertia. Measured frequency comes out LOWER than the light-spring formula predicts.",
      "Remove mass instead (the washing machine that loses its concrete block): M falls, so f₀ = √(k/M)/2π rises, and resonance shifts to a higher rotation speed. The exam question is always 'which way does f move' — trace it through the formula.",
    ],
    prove: {
      route: "/mass-spring",
      params: "confirm=effective-k-and-m",
      steps: [
        "Note T with the defaults, then double the spring constant k — the period shrinks by √2, exactly what k_eff = 2k does to a two-spring trolley",
        "Halve the mass m instead — frequency rises as f = √(k/m)/2π predicts, the washing-machine-concrete effect",
        "The tweak questions are all this one readout: push k up or m down, watch f follow √(k/m)",
      ],
    },
  },
  {
    slug: "losing-contact",
    topic: "oscillations",
    section: "Equations & the two systems",
    title: "Losing contact with an oscillating platform",
    verbatim: true,
    claim:
      "An object resting on a vertically oscillating plate stays in contact only while the plate's downward acceleration ≤ g (normal force N ≥ 0). Contact is lost *at the highest point*, where downward acceleration is largest, when *ω²x₀ exceeds g*. Condition to stay in contact: *ω²x₀ ≤ g*. N = 0 at the moment a = g.",
    formula: "just loses contact: ω²x₀ = g",
    explain: [
      "An object riding a vertically oscillating platform is held by two forces only: weight down and the normal force up. The platform can push but never pull.",
      "Trouble arrives at the top of the motion, where the platform accelerates DOWNWARDS at its maximum ω²x₀. Gravity can supply at most g of downward acceleration; if the platform demands more, the object cannot follow and contact breaks with N = 0.",
      "So the condition to stay in contact is ω²x₀ ≤ g, and 'just loses contact' means ω²x₀ = g at the highest point. Solve that for the limiting frequency or amplitude.",
    ],
    prove: {
      route: "/mass-spring",
      params: "confirm=losing-contact",
      steps: [
        "Read a_max = ω²x₀ off the a–t graph: it occurs at the extremes",
        "Compare it with g = 9.81 m s⁻²",
        "If the top-of-motion downward acceleration beats g, a passenger there would lift off",
      ],
    },
  },

  // ============================================================
  // OSCILLATIONS — C. State of motion & graphs
  // ============================================================
  {
    slug: "phase-relationships-xva",
    topic: "oscillations",
    section: "State of motion & graphs",
    title: "Phase relationships between x, v and a",
    verbatim: false,
    claim:
      "v leads x by *π/2* (max speed through equilibrium); a leads v by π/2, so a is in *antiphase (π) with x* — the graphical face of the minus sign. Given one graph, get the next by *taking gradients*, not from memory.",
    explain: [
      "v leads x by a quarter cycle: the mass is moving fastest as it crosses zero, a quarter period before x peaks. a leads v by another quarter, which puts a a full half-cycle from x.",
      "That antiphase between a and x is nothing more than the minus sign in a = −ω²x drawn as graphs.",
      "Given one curve, generate the next by taking gradients, not by recalling shapes. Gradient logic survives any starting phase; memorised shapes do not.",
    ],
    prove: {
      route: "/shm-graphs",
      params: "confirm=phase-relationships-xva",
      steps: [
        "Drop the tangent on the x–t graph: the gradient is steepest where x crosses zero, and that is where the v–t curve built from it peaks — v leads x by π/2",
        "Repeat the tangent construction on v–t to build a–t: another quarter-cycle shift, so a leads v by π/2",
        "Compare a–t with x–t: an exact flip, antiphase, the minus sign of a = −ω²x drawn as graphs",
      ],
    },
  },
  {
    slug: "reading-directions-x-t",
    topic: "oscillations",
    section: "State of motion & graphs",
    title: "Reading directions off an x–t graph",
    verbatim: false,
    claim:
      "At any point: *v = sign of the gradient*; *a = opposite sign of x* (always towards centre). So: moving *away* from equilibrium → v and a *opposite* (slowing down); moving *towards* equilibrium → v and a same direction (speeding up). That's the whole \"at which point are v and a opposite\" MCQ.",
    explain: [
      "At any instant on an x–t graph: velocity is the sign of the gradient, and acceleration takes the opposite sign of x, because it always aims at the centre.",
      "Put together: moving away from equilibrium, v and a oppose each other (the mass is decelerating); moving towards it, they agree (speeding up).",
      "That single pairing rule is the entire 'at which point are v and a in opposite directions' multiple-choice question.",
    ],
    prove: {
      route: "/shm-graphs",
      params: "confirm=reading-directions-x-t",
      steps: [
        "Put the tangent on the x–t graph while the curve is climbing away from equilibrium: positive gradient, so v is positive",
        "Read a–t at that same instant: a carries the opposite sign to x, so v and a oppose and the mass is slowing down",
        "Move the tangent to a point heading back towards equilibrium: v and a now share a sign and the mass speeds up — that pairing is the whole MCQ",
      ],
    },
  },
  {
    slug: "v-x-ellipse",
    topic: "oscillations",
    section: "State of motion & graphs",
    title: "The v–x graph is an ellipse",
    verbatim: true,
    claim:
      "From v = ±ω√(x₀² − x²). Cuts the x-axis at *±x₀* (v = 0 at extremes), the v-axis at *±ωx₀* (v_max at equilibrium); traversed *clockwise* (x right, v up). Label questions: release point sits *on the x-axis* at the release displacement; first return to equilibrium is the *v-axis intercept*. With damping the curve *spirals inward* — same centre, shrinking amplitude.",
    formula: "(x/x₀)² + (v/ωx₀)² = 1",
    explain: [
      "Plot v against x across one cycle and you trace an ellipse: it cuts the x-axis at ±x₀ (speed zero at the extremes) and the v-axis at ±ωx₀ (top speed through equilibrium), traversed clockwise with x rightward and v upward.",
      "It is the equation v = ±ω√(x₀² − x²) drawn whole, or equivalently the circular-motion phasor with its axes scaled.",
      "Labelling questions: the release point sits ON the x-axis at the release displacement (v = 0 there); the first pass through equilibrium is the v-axis intercept. With damping, the ellipse becomes an inward spiral about the same centre.",
    ],
    prove: {
      route: "/shm-graphs",
      params: "confirm=v-x-ellipse",
      steps: [
        "Open the v–x plot: one cycle closes into an ellipse, traversed clockwise with x rightward and v upward",
        "Read the intercepts: ±x₀ on the x-axis (v = 0 at the extremes, so the release point sits here) and ±ωx₀ on the v-axis (the first pass through equilibrium)",
        "Switch damping on: the ellipse becomes an inward spiral about the same centre, with x₀ and ωx₀ shrinking together",
      ],
    },
  },
  {
    slug: "circular-motion-projection",
    topic: "oscillations",
    section: "State of motion & graphs",
    title: "SHM = projection of circular motion",
    verbatim: false,
    claim:
      "A peg on a turntable (radius r, angular speed ω) casts a shadow on a screen: θ = ωt, shadow displacement *x = r sin ωt* — SHM with amplitude r and the same ω. Shadow speed passing the centre = *rω*; shadow acceleration when instantaneously at rest (edges) = *rω²*. This is why ω, rad s⁻¹ and phase-as-angle appear in a straight-line motion.",
    explain: [
      "Spin a peg on a turntable and light it from the side: the shadow on the wall performs exact SHM with amplitude r and the turntable's ω.",
      "This is where all the angular language of SHM comes from. Phase is literally the angle the peg has swept; 2π of angle is one full cycle of the shadow.",
      "Useful numbers transfer directly: shadow speed through the centre is rω (the peg's full speed, momentarily parallel to the screen) and shadow acceleration at the edges is rω² (the peg's centripetal acceleration, momentarily along the screen).",
    ],
    prove: {
      route: "/circular-shm",
      params: "confirm=circular-motion-projection",
      steps: [
        "Watch the turntable peg and its shadow side by side",
        "The shadow oscillates in a straight line while the peg circles",
        "STEP π/4 and watch angle swept translate directly into phase gained",
      ],
    },
  },
  {
    slug: "non-zero-centre",
    topic: "oscillations",
    section: "State of motion & graphs",
    title: "Oscillation about a non-zero centre",
    verbatim: true,
    claim:
      "Tides, mass below a ceiling, floating tubes: the reading oscillates about a mean, not zero. *Centre = (max + min)/2*, *amplitude = (max − min)/2*, equation = mean + x₀ sin ωt. Trap: in a distance-from-ceiling graph the amplitude is NOT the max reading — subtract the centre first. Time between high and low = *T/2*.",
    formula: "reading = centre + x₀ sin ωt",
    explain: [
      "Tides, a mass hanging below a ceiling, floating tubes: the measured reading oscillates about a mean value, not about zero. First job: extract centre = (max + min)/2 and amplitude = (max − min)/2.",
      "The amplitude is NOT the maximum reading. In a distance-from-ceiling graph, subtract the centre before calling anything an amplitude. Time from a high to the next low is T/2, not T.",
      "Once centre and amplitude are extracted, everything is ordinary SHM about that centre: reading = centre + x₀ sin ωt, and all the standard formulas apply to the x measured from the centre.",
    ],
    prove: {
      route: "/mass-spring",
      params: "confirm=non-zero-centre",
      steps: [
        "Note the x–t graph oscillates about zero only because x is measured from equilibrium",
        "A raw ruler reading (mass to ceiling) would trace the same curve lifted to a non-zero mean",
        "Recover the physics: centre = (max + min)/2, amplitude = (max − min)/2",
      ],
    },
    trap: "Reading the amplitude as the maximum value on a distance-from-ceiling graph — subtract the centre first.",
  },
  {
    slug: "quarter-period-gaps",
    topic: "oscillations",
    section: "State of motion & graphs",
    title: "Quarter-period gaps",
    verbatim: false,
    claim:
      "Max speed (at centre) and the next max acceleration (at an extreme) are separated by *T/4* — adjacent special points are always a quarter period apart: centre → extreme → centre → other extreme, each step T/4.",
    explain: [
      "The special points of the motion alternate every quarter period: centre (max speed), extreme (max acceleration), centre again, other extreme. Each hop is T/4.",
      "So maximum speed and the next maximum acceleration are T/4 apart, and consecutive passes through the centre are T/2 apart. Timing questions are usually just counting these hops.",
    ],
    prove: {
      route: "/circular-shm",
      params: "confirm=quarter-period-gaps",
      steps: [
        "STEP π/4 twice: exactly a quarter period has passed",
        "The shadow has moved centre to extreme: max speed point to max acceleration point",
        "Two more steps: back to the centre — every hop is T/4",
      ],
    },
  },

  // ============================================================
  // OSCILLATIONS — D. Energy
  // ============================================================
  {
    slug: "three-energies",
    topic: "oscillations",
    section: "Energy",
    title: "The three energies",
    verbatim: true,
    claim:
      "Total energy is constant (undamped) and *proportional to amplitude²* and to f² — double x₀ → four times E.",
    formula: "KE = ½mω²(x₀² − x²) · PE = ½mω²x² · E_total = ½mω²x₀²  = ½m v_max²",
    explain: [
      "Kinetic and potential energy trade back and forth with a constant total (undamped): all kinetic through the centre, all potential at the extremes.",
      "The total is ½mω²x₀², so energy scales with amplitude squared and with frequency squared. Double the amplitude and the energy quadruples.",
      "All three formulas are one identity rearranged: KE = E_total − PE. Learn one, derive the rest.",
    ],
    prove: {
      route: "/shm-energy",
      params: "confirm=three-energies",
      steps: [
        "Read KE, PE and Total against displacement: KE fills at x = 0, PE fills at x = ±x₀, and Total is flat right across the range",
        "Press the E ∝ x₀² doubling button: doubling the amplitude makes Total four times as tall, not twice",
        "Press the E ∝ f² doubling button: doubling f quadruples it too — both squares of E = ½mω²x₀²",
      ],
    },
    trap: "Halving the amplitude and halving the energy — E ∝ x₀², so it quarters.",
  },
  {
    slug: "standard-energy-fractions",
    topic: "oscillations",
    section: "Energy",
    title: "Standard fractions",
    verbatim: false,
    claim:
      "At x = x₀/2 → KE = *¾E_total*. KE = PE at x = *x₀/√2 ≈ 0.707x₀*. One line each: KE/E = 1 − (x/x₀)².",
    explain: [
      "The one-line tool: KE/E = 1 − (x/x₀)². No mass, no ω, no timing needed.",
      "At half amplitude the kinetic energy is ¾ of the total, not half, because energy is quadratic in x. And KE equals PE at x = x₀/√2 ≈ 0.707x₀, not at x₀/2.",
      "Both results drop straight out of the one-liner; quote it, substitute, done.",
    ],
    prove: {
      route: "/shm-energy",
      params: "confirm=standard-energy-fractions",
      steps: [
        "Press the x = x₀/2 snap button: KE reads ¾ of Total, not ½",
        "Press the x = x₀/√2 snap button: KE and PE land exactly on each other, half the total each",
        "Both readings are KE/E = 1 − (x/x₀)² evaluated at the two snap points — no mass, no ω, no timing",
      ],
    },
    trap: "Assuming KE = PE at half amplitude — the crossover is at x₀/√2.",
  },
  {
    slug: "energy-at-2f",
    topic: "oscillations",
    section: "Energy",
    title: "Energy against time runs at 2f",
    verbatim: true,
    claim:
      "KE and PE each oscillate at *frequency 2f* — the particle hits max speed twice per cycle. The energy graphs are NOT at f.",
    explain: [
      "The mass passes through maximum speed twice per cycle, once in each direction, so kinetic energy peaks twice per cycle. The energy graphs therefore oscillate at 2f.",
      "Sketch marks hang on two facts: energy curves are never negative, and they run at double the displacement frequency.",
    ],
    prove: {
      route: "/shm-energy",
      params: "confirm=energy-at-2f",
      steps: [
        "Switch the energy plot to the vs-time view and run one full oscillation",
        "Count peaks against the displacement cycle: KE peaks twice per cycle, and so does PE — the energy curves run at 2f",
        "Note both curves stay above zero the whole way: energy graphs are never negative, unlike x, v and a",
      ],
    },
    trap: "Drawing energy–time graphs at f instead of 2f.",
  },
  {
    slug: "vertical-spring-energies",
    topic: "oscillations",
    section: "Energy",
    title: "Vertical spring — the four energies",
    verbatim: true,
    claim:
      "Track GPE, EPE, KE, Total (columns of the classic table). Lowest point: EPE *max*, GPE min (reference 0), KE 0. Equilibrium: KE *max*. Highest point: GPE max, EPE *min (not zero* if spring still stretched), KE 0. Total constant. Shortcut for everything else: measure x *from equilibrium* and use the combined PE = ½kx² — gravity is already absorbed into the equilibrium position, so all standard SHM formulas apply unchanged.",
    explain: [
      "Four ledgers run at once: gravitational PE, elastic PE, kinetic energy, total. Lowest point: EPE max, GPE min, KE zero. Equilibrium: KE max. Highest point: GPE max, KE zero, and EPE at its minimum but NOT necessarily zero, because the spring can still be stretched there.",
      "The shortcut that dissolves the whole table: measure x from the equilibrium position and use one combined PE = ½kx². Gravity is already absorbed into where equilibrium sits.",
      "With that shortcut, every standard SHM formula applies unchanged, and the GPE-versus-EPE bookkeeping the question was designed to drown you in never starts.",
    ],
    prove: {
      route: "/shm-energy",
      params: "confirm=vertical-spring-energies",
      steps: [
        "Turn on the vertical-spring four-energy mode: GPE, EPE, KE and Total tracked side by side",
        "Step through the three named positions — lowest (EPE max, GPE min, KE zero), equilibrium (KE max), highest (GPE max, KE zero)",
        "At the highest point EPE is at its minimum but not zero if the spring is still stretched, while Total has not moved at any position",
      ],
    },
    trap: "Chasing GPE and EPE separately — measure x from equilibrium and use the combined ½kx².",
  },
  {
    slug: "half-k-a-squared",
    topic: "oscillations",
    section: "Energy",
    title: "Energy of the oscillation = ½kA²",
    verbatim: true,
    claim:
      "Pull the mass a distance A below equilibrium, release from rest → total oscillation energy is *½kA²* (A measured *from equilibrium*, k the spring constant). Then v_max = ωA, ω = √(k/m). This sidesteps every GPE-vs-EPE headache the question tries to cause.",
    formula: "E_osc = ½kA² = ½m v_max²",
    explain: [
      "Pull the mass a distance A below equilibrium and release from rest: the oscillation's total energy is ½kA², with A measured from equilibrium.",
      "From there the chain is short: ½mv_max² = ½kA² gives v_max, and ω = √(k/m) gives everything else.",
      "This is the vertical-spring shortcut in its most examinable form. No GPE-versus-EPE ledger required at any point.",
    ],
    prove: {
      route: "/shm-energy",
      params: "confirm=half-k-a-squared",
      steps: [
        "On the energy-vs-displacement plot read the extreme x = ±x₀: Total is entirely potential there, which is ½kA² with A measured from equilibrium",
        "Read x = 0: the same Total is now entirely kinetic, so ½mv_max² = ½kA² and v_max = ωA",
        "Press the E ∝ x₀² doubling button: E tracks A² exactly, with no GPE-versus-EPE ledger opened at any point",
      ],
    },
  },
  {
    slug: "lowered-gently",
    topic: "oscillations",
    section: "Energy",
    title: "Lowered GENTLY ≠ energy conserved",
    verbatim: false,
    claim:
      "Mass lowered gently to equilibrium (extension e): GPE lost = *mge*, but EPE gained = ½ke² = *½mge — exactly half*. The other half went into *the hand* (external force did negative work). Classic \"explain why the two answers differ\" 2-marker: the mass was not in free fall; an external force removed energy.",
    explain: [
      "Lower a mass gently to its equilibrium extension e: the mass loses GPE = mge, but the spring stores only ½ke², which works out to exactly half of that. Half the energy has apparently vanished.",
      "It went into your hand. Lowering gently means an external upward force acted throughout the descent, doing negative work on the mass and carrying energy away.",
      "The examiner phrases it as 'explain why the two answers differ'. Answer: the mass was not in free fall; an external force removed energy. Two sentences, two marks.",
    ],
  },
  {
    slug: "damped-energy-loss",
    topic: "oscillations",
    section: "Energy",
    title: "Damped: energy lost between amplitudes",
    verbatim: true,
    claim:
      "Amplitude decays x₀₁ → x₀₂ (read two peaks off the graph) → energy lost to resistive forces:",
    formula: "ΔE = ½mω²(x₀₁² − x₀₂²)",
    explain: [
      "Read the amplitudes off two peaks of a decaying x–t graph; the energy surrendered to resistive forces between them is ½mω²(x₀₁² − x₀₂²).",
      "It is nothing new: E ∝ amplitude squared, applied at two moments and subtracted.",
      "The same formula reappears in Waves for a damped wave's envelope, so it pays double to own it here.",
    ],
    prove: {
      route: "/mass-spring",
      params: "confirm=damped-energy-loss",
      steps: [
        "Turn damping on and let the motion decay",
        "Read the amplitudes of two chosen peaks",
        "Compare ½mω²(x₀₁² − x₀₂²) with the drop in the total-energy bar",
      ],
    },
  },

  // ============================================================
  // OSCILLATIONS — E. Damping
  // ============================================================
  {
    slug: "three-degrees-of-damping",
    topic: "oscillations",
    section: "Damping",
    title: "Three degrees of damping",
    verbatim: true,
    claim:
      "*Light*: still oscillates; amplitude decays *exponentially* (constant fraction lost per cycle); period almost unchanged. *Critical*: returns to equilibrium in the *shortest time without oscillating* — car suspension, meter needles. *Heavy*: returns *slowly*, no oscillation. Sketch tip: exponential envelope, but zero-crossings stay equally spaced.",
    explain: [
      "Light damping: the system still oscillates, the amplitude decays exponentially (a constant fraction lost each cycle), and the period is almost unchanged.",
      "Critical damping: the system returns to equilibrium in the shortest possible time WITHOUT oscillating. This is the engineered sweet spot: car suspension, meter needles.",
      "Heavy damping: no oscillation either, but a slow crawl back. Sketch discipline: draw the exponential envelope, and keep the zero crossings equally spaced even as the peaks shrink.",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=three-degrees-of-damping",
      steps: [
        "Open free damping and run light: decaying oscillation inside an exponential envelope",
        "Run critical: straight home in the shortest time, no overshoot",
        "Run heavy: still no overshoot, but a visibly slower return",
      ],
    },
    trap: "Calling heavy damping the fastest return — critical damping returns in the shortest time without oscillating.",
  },

  // ============================================================
  // OSCILLATIONS — F. Forced oscillations & resonance
  // ============================================================
  {
    slug: "free-vs-forced",
    topic: "oscillations",
    section: "Forced oscillations & resonance",
    title: "Free vs forced",
    verbatim: false,
    claim:
      "Free: oscillates at its *natural frequency f₀* after a single displacement. Forced: driven by an external *periodic* force, oscillates *at the driving frequency* with amplitude depending on how close f_d is to f₀.",
    explain: [
      "Free oscillation: displace once, let go, and the system rings at its own natural frequency f₀.",
      "Forced oscillation: an external periodic force feeds it continuously, and the settled motion runs at the driving frequency, not at f₀.",
      "The response amplitude is the bridge between the two ideas: it depends on how close f_d sits to f₀.",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=free-vs-forced",
      steps: [
        "Run free damping: the system picks its own frequency",
        "Now drive it at a chosen f_d: the settled motion follows the driver",
        "Move f_d closer to f₀: frequency still the driver's, amplitude growing",
      ],
    },
  },
  {
    slug: "damping-response-curve",
    topic: "oscillations",
    section: "Forced oscillations & resonance",
    title: "Damping and the response curve",
    verbatim: true,
    claim:
      "More damping → peak *lower and broader*, at *slightly below f₀*; resonance amplitude is large but *finite* — never infinite.",
    explain: [
      "More damping drags the resonance peak lower and broader, and nudges its position slightly below f₀.",
      "The amplitude at resonance is large but always finite: damping caps it. 'Infinite amplitude' is never the answer to anything.",
      "Damping does not PREVENT resonance; it tames it. The peak survives, just lower and wider.",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=damping-response-curve",
      steps: [
        "Sweep f_d and trace the response curve at light damping",
        "Raise the damping and sweep again: lower, broader, peak nudged below f₀",
        "Note every peak is finite — no setting produces a runaway",
      ],
    },
    trap: "Claiming resonance amplitude is infinite, or that damping prevents resonance — it only lowers and broadens the peak.",
  },
  {
    slug: "four-mark-resonance-answer",
    topic: "oscillations",
    section: "Forced oscillations & resonance",
    title: "The 4-mark resonance answer",
    verbatim: true,
    claim:
      "(1) System has natural frequency f₀. (2) Periodic driver transfers energy to it. (3) As f_d → f₀ the *rate of energy transfer increases*, so amplitude grows. (4) At f_d = f₀, energy transfer is at the *maximum rate* and amplitude is *maximum* — resonance. (+ damping lowers and broadens the peak.)",
    explain: [
      "The model paragraph, four steps: the system has a natural frequency f₀; the periodic driver transfers energy to it; as f_d approaches f₀ the rate of energy transfer increases, so the amplitude grows; at f_d = f₀ the energy transfer is at its maximum rate and the amplitude is maximum. That is resonance.",
      "Add the damping rider when the question shows curves: heavier damping lowers and broadens the peak.",
      "Deploy it verbatim. It is a mark scheme wearing paragraph clothing.",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=four-mark-resonance-answer",
      steps: [
        "Sweep f_d slowly from far below f₀",
        "Watch the amplitude climb as the match improves: step 3 happening live",
        "Park at f_d = f₀: maximum energy transfer, maximum amplitude — step 4",
      ],
    },
  },
  {
    slug: "resonance-applications",
    topic: "oscillations",
    section: "Forced oscillations & resonance",
    title: "Applications, one line each",
    verbatim: false,
    claim:
      "*Useful*: microwave ovens (matched to water molecules) · radio tuning circuits · MRI · instrument sound boards. *Destructive*: bridges near f₀ (Tacoma Narrows 1940; soldiers break step) · buildings in earthquakes. *Cures*: dampers (Taipei 101's 660-tonne sphere) or shift f₀ by stiffening/adding mass.",
    explain: [
      "Useful resonance: microwave ovens tuned to water molecules, radio tuning circuits, MRI, instrument sound boards. Destructive: bridges driven near f₀ (Tacoma Narrows 1940, soldiers breaking step on a bridge), buildings in earthquakes.",
      "The cures are exactly two: add damping (Taipei 101's 660-tonne sphere) or move f₀ out of harm's way by stiffening or adding mass.",
      "One line per example is all the exam wants; name something real.",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=resonance-applications",
      steps: [
        "Sweep to the resonance peak and note the amplification",
        "That amplification is every application: harvested when useful, feared when structural",
        "Raise the damping and watch the peak shrink — that is what Taipei 101's sphere does",
      ],
    },
  },
  {
    slug: "resonance-perturbation",
    topic: "oscillations",
    section: "Forced oscillations & resonance",
    title: "Resonance perturbation — the 3-step answer",
    verbatim: true,
    claim:
      "\"X changes; what happens to the amplitude?\" Always: (1) name what changed → (2) trace it to *f_d, f₀ or damping* → (3) state the amplitude effect. Worked set (N94 floating block at resonance): bigger incident waves → *driver amplitude up* → larger amplitude, still at resonance. Crest spacing (λ) increases at same wave speed → *f_d = v/λ falls below f₀* → off resonance → amplitude drops. Block absorbs water → m up → *f₀ = √(k/m)/2π falls* → mismatch (and heavier damping) → amplitude drops. Rotating machinery (washing machine): the *imbalanced rotation IS the periodic driver*; max amplitude when rev s⁻¹ = f₀ = 1/T.",
    explain: [
      "Every 'X changes, what happens to the amplitude?' question has the same skeleton: name the change, trace it to one of f_d, f₀ or damping, state the amplitude consequence. Three sentences, every time.",
      "The N94 floating block runs the full set. Bigger incident waves: driver amplitude up, response larger, still resonant. Longer crest spacing at the same wave speed: f_d = v/λ falls below f₀, off resonance, amplitude drops. Block absorbs water: m rises, f₀ = √(k/m)/2π falls, mismatch again, amplitude drops.",
      "Rotating machinery is the same skeleton in disguise: the imbalanced rotation IS the periodic driver, so maximum shaking arrives when revolutions per second equal f₀.",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=resonance-perturbation",
      steps: [
        "Park the system at resonance",
        "Shift f_d slightly off f₀: amplitude falls — that is the λ-change case",
        "Instead raise the damping: amplitude falls a different way — trace each change to its lever",
      ],
    },
  },
  {
    slug: "f0-out-of-operating-range",
    topic: "oscillations",
    section: "Forced oscillations & resonance",
    title: "Why keep f₀ OUT of the operating range",
    verbatim: false,
    claim:
      "Loudspeaker cone (N09): if the cone's natural frequency sat inside the audio range, signals near it would *resonate — that frequency reproduced with exaggerated amplitude*, distorting the sound. Same logic for machine mounts, buildings, bridges: design f₀ away from the driving frequencies the system will meet.",
    explain: [
      "The loudspeaker classic: if the cone's natural frequency sat inside the audio range, any signal near it would resonate and be reproduced with exaggerated amplitude, distorting the sound.",
      "Same design logic everywhere: machine mounts, buildings, bridges. Place f₀ well away from the driving frequencies the system will actually meet in service.",
    ],
    prove: {
      route: "/resonance",
      params: "confirm=f0-out-of-operating-range",
      steps: [
        "Sweep f_d across a working range containing f₀",
        "Every crossing of f₀ produces an exaggerated response spike",
        "Now imagine f₀ moved outside the sweep: flat, faithful response — the design goal",
      ],
    },
  },


  // ==========================================================
  // GRAVITATION — Topic 7
  // ==========================================================
  // ─────────────────────────────────────────────────────────────
  // A · DEFINITIONS
  // ─────────────────────────────────────────────────────────────
  {
    slug: "grav-field-region",
    topic: "gravitation",
    section: "Definitions",
    title: "Gravitational field",
    verbatim: true,
    claim:
      "A gravitational field is *a region of space in which a mass experiences a gravitational force*. It is an example of a *field of force*.",
    explain: [
      "This is the cheapest definition mark in the topic and the one most people fumble, because it sounds too obvious to be worth learning. Say region of space, say a mass, say experiences a force. Three ideas, one line.",
      "The word field exists so we can talk about what the Earth does to space itself, without having to name the second object. Earth sets up the field everywhere; the field only shows itself when you put a mass in it. That is why the definition is phrased as a conditional: a mass placed there WOULD experience a force.",
      "Syllabus LO (a) also wants you to know this is an example of a field of force, i.e. the same idea as an electric field or a magnetic field. Examiners sometimes ask you to name another field of force, so keep electric field in your back pocket.",
      "Do not write 'a region where gravity acts' or 'a region around a mass'. Neither names the test object or the force, so neither scores. The field extends to infinity in principle, it just becomes negligibly weak, so avoid saying it 'stops' anywhere.",
    ],
    prove: {
      route: "/gravity-field",
      params: "preset=earth&confirm=grav-field-region",
      steps: [
        "Load the Earth planet preset and look at the 3D field vector arrows filling the space around the planet.",
        "Drag the test mass probe to any empty point and read the non-zero F and g readouts, showing a mass placed there does feel a force.",
        "Drag the probe far out and watch the arrows shrink but never vanish, so the field has no edge.",
      ],
    },
    trap: "Defining the field without mentioning that a mass placed there experiences a force.",
  },
  {
    slug: "grav-field-strength",
    topic: "gravitation",
    section: "Definitions",
    title: "Gravitational field strength g",
    verbatim: true,
    claim:
      "Gravitational field strength at a point is *the gravitational force per unit mass* exerted on *a small test mass* placed at that point. Vector, unit *N kg⁻¹*.",
    formula: "g = F/m,  and for a point mass g = GM/r²",
    explain: [
      "Word for word, this is force per unit MASS. The single most common one-mark loss in the whole topic is writing 'the force acting on a mass at that point', which is just force, not force per unit mass. The words 'per unit mass' must physically appear.",
      "Say small test mass, not just mass. A large test mass has its own gravitational field, which would pull the source around and distort the very field you are trying to measure. Small keeps that disturbance negligible. That is a separate mark in a two-mark version of this question.",
      "g is a vector. It points towards the mass creating it, always, because gravity is only ever attractive. When two bodies are involved you must add the two g values by direction, and they can cancel to exactly zero at a neutral point.",
      "Units: N kg⁻¹. If a synoptic units MCQ turns up, derive it from g = F/m rather than guessing. And note N kg⁻¹ is dimensionally identical to m s⁻², which is exactly why g doubles as the acceleration of free fall.",
      "Two formulae live under this one heading and they are not the same statement. g = F/m is the definition, true everywhere and for any source. g = GM/r² is the result for a point mass (or outside a uniform sphere). Quote the definition when asked to define, the point-mass form when asked to calculate.",
    ],
    prove: {
      route: "/gravity-field",
      params: "preset=earth&show=gvsr&confirm=grav-field-strength",
      steps: [
        "Pick the Earth planet preset and place the test mass probe at some radius.",
        "Read off the F readout and the g readout together and check F/g equals the probe mass you set.",
        "Change the probe mass and confirm F changes but g does not, because g is per unit mass.",
      ],
    },
    trap: "Writing 'the force on a mass' instead of 'the force per unit mass', and forgetting the word 'small'.",
  },
  {
    slug: "grav-newtons-law",
    topic: "gravitation",
    section: "Definitions",
    title: "Newton's law of gravitation",
    verbatim: true,
    claim:
      "The gravitational force of attraction between two point masses is *directly proportional to the product of their masses* and *inversely proportional to the square of the separation between their centres*.",
    formula: "F = Gm₁m₂ / r²,  G = 6.67 × 10⁻¹¹ N m² kg⁻²",
    explain: [
      "Three ingredients must appear for full marks: two POINT masses, proportional to the PRODUCT of the masses, and inversely proportional to the SQUARE of their separation. Miss any one and the mark goes.",
      "Note the word product. 'Proportional to their masses' is vague and examiners have penalised it. Also say separation between their centres, not 'the distance between them', because for spheres the r in the formula runs centre to centre, not surface to surface.",
      "G is the only quantity in this whole topic printed on the data sheet. Everything else, g = GM/r², φ = −GM/r, v = √(GM/r), you must recall. G = 6.67 × 10⁻¹¹ N m² kg⁻².",
      "The forces on the two bodies are equal in magnitude and opposite in direction, by Newton's third law, no matter how lopsided the masses are. The Earth pulls the Moon with exactly the force the Moon pulls the Earth. A favourite MCQ asks for the ratio of the two, and the answer is 1.",
      "In practice the smartest move is often not to substitute at all. If two situations share the same planet, divide the two equations so G and M cancel and you are left with a clean ratio. Reaching for G and M when a ratio would do is how people burn time and drop sig-fig marks.",
    ],
    prove: {
      route: "/gravity-field",
      params: "preset=earth&mode=twomass&confirm=grav-newtons-law",
      steps: [
        "Switch on the two-mass mode so a second body appears alongside the planet.",
        "Read the F readout on each body and confirm the two magnitudes are equal even when the masses are very different.",
        "Halve the separation using the position control and check the F readout goes up by a factor of four, the inverse-square signature.",
      ],
    },
    trap: "Saying 'proportional to their masses' instead of 'to the product of their masses'.",
  },
  {
    slug: "grav-point-mass",
    topic: "gravitation",
    section: "Definitions",
    title: "Point mass",
    verbatim: false,
    claim:
      "A point mass is *an object with mass but negligible volume*. Two bodies may be treated as point masses when *their dimensions are negligible compared with their separation*.",
    explain: [
      "This looks like a throwaway definition until a question asks 'state one assumption made in your calculation'. The answer is usually that the bodies are treated as point masses, because their sizes are tiny next to the distance between them.",
      "There is a second, stronger result you are allowed to use without proof: outside a uniform sphere, the field is identical to that of a point mass of the same total mass located at the centre. That is why you can apply F = GMm/r² to whole planets with r measured centre to centre.",
      "This is also why the Earth-Moon force calculation works with r = 3.8 × 10⁸ m even though both bodies are thousands of kilometres across. Their radii are a fraction of a percent of the separation.",
      "Where it breaks: a person standing on the Earth's surface is not far from the Earth compared with the Earth's radius, so you use r = R (the radius), not r = 0. Every year someone puts a tiny r in and gets an absurd answer.",
    ],
    prove: {
      route: "/gravity-field",
      params: "preset=earth&show=gvsr&confirm=grav-point-mass",
      steps: [
        "Open the g vs r graph, which is plotted both inside and outside the planet.",
        "Confirm that outside the surface the curve is exactly the point-mass GM/r² shape.",
        "Move the probe inside the planet and see the curve switch to a straight line rising from zero, proving the point-mass result only holds outside.",
      ],
    },
    trap: "Using surface-to-surface distance instead of centre-to-centre separation.",
  },
  {
    slug: "grav-potential-def",
    topic: "gravitation",
    section: "Definitions",
    title: "Gravitational potential φ",
    verbatim: true,
    claim:
      "Gravitational potential at a point is *the work done per unit mass by an external force* in bringing *a small test mass from infinity to that point*, *without change in kinetic energy*. Scalar, unit *J kg⁻¹*.",
    formula: "φ = −GM/r  (always negative; φ = 0 at infinity)",
    explain: [
      "Four things must be in the sentence: work done, PER UNIT MASS, from INFINITY to that point, and by an external force with no change in kinetic energy. The last clause is what stops the test mass arriving with a pile of KE and ruining the bookkeeping.",
      "Infinity is the reference point where we DEFINE φ = 0. It is a choice, not a discovery, and it is the reason every real potential comes out negative. Say 'from infinity' explicitly; 'from far away' is not the same thing.",
      "Potential is a scalar. Two masses? Add their potentials algebraically, both negative, no components, no angles. Contrast field strength, which needs vector addition. Examiners love a question that gives you both bodies and checks which rule you reach for.",
      "The unit is J kg⁻¹, not J. J is potential ENERGY, U. Keep the two symbols apart in your working: φ per unit mass, U for an actual mass m, with U = mφ.",
      "Practical use: potential is the quantity that makes energy questions easy. Work done moving a mass between two points is m(φ_final − φ_initial), and you never have to integrate anything.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "view=well&confirm=grav-potential-def",
      steps: [
        "Look at the 3D potential well and note the surface sits at zero far out and dips downwards near the planet.",
        "Read the φ–r graph and confirm φ → 0 as r → ∞, which is the infinity reference in the definition.",
        "Use the work-done two-marker tool with marker A at infinity and marker B at your chosen point, and check the work per unit mass equals φ at B.",
      ],
    },
    trap: "Omitting 'per unit mass' or 'from infinity', which turns a definition of φ into a definition of nothing.",
  },
  {
    slug: "grav-potential-energy-def",
    topic: "gravitation",
    section: "Definitions",
    title: "Gravitational potential energy U",
    verbatim: true,
    claim:
      "Gravitational potential energy at a point is *the work done by an external force in bringing a mass from infinity to that point*, *without change in kinetic energy*. Scalar, unit *J*.",
    formula: "U = mφ = −GMm/r",
    explain: [
      "Same sentence as potential, minus 'per unit mass' and with a specific mass instead of a test mass. If you can say one you can say the other, so learn them as a pair and keep the difference sharp.",
      "U is negative for the same reason φ is: U = 0 at infinity by definition, and gravity does positive work as the mass falls inwards, so the store of energy drops below zero. Dropping the minus sign here is the single most expensive habit in the topic.",
      "U belongs to the SYSTEM of two masses, not to the small one alone. In H2 you can speak loosely about 'the satellite's GPE', but if a question asks whose energy it is, it is the Earth-satellite system's.",
      "Near the Earth's surface U ≈ mgh, but that is a special case with the zero shifted to ground level and g assumed constant. The two zeros are different, so never mix a mgh answer with a −GMm/r answer in the same calculation.",
      "In energy questions always work with CHANGES: ΔU = U_final − U_initial = (−GMm/r_f) − (−GMm/r_i). Subtract in that order and the sign of the answer tells you which way the mass moved.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "view=well&tool=work&confirm=grav-potential-energy-def",
      steps: [
        "Set the work-done two-marker tool with marker A far out and marker B close to the planet.",
        "Read the work done and confirm it is negative, meaning the external force did negative work bringing the mass in.",
        "Check the U readout equals m × φ at the same point by changing the mass and watching U scale while φ stays fixed.",
      ],
    },
    trap: "Quoting U as positive, or reusing mgh over heights comparable with the Earth's radius.",
  },
  {
    slug: "grav-geostationary-def",
    topic: "gravitation",
    section: "Definitions",
    title: "Geostationary orbit",
    verbatim: true,
    claim:
      "A geostationary orbit is a circular orbit in which *a satellite appears stationary when observed from a fixed point on the Earth's surface*.",
    explain: [
      "Learn the sentence exactly. The key phrase is 'appears stationary to an observer on the Earth's surface'. The satellite is very much moving, at about 3.1 km s⁻¹, it just keeps pace with the ground beneath it.",
      "The word 'appears' is doing real work. If you write 'the satellite is stationary', you have said something false and the mark goes. Relative to the Earth's centre it is in continuous circular motion.",
      "Geostationary is not the same as geosynchronous. Geosynchronous only requires a 24-hour period; geostationary additionally requires the equatorial plane and the west-to-east sense, so the satellite hovers over one fixed point rather than tracing a figure of eight.",
      "There is exactly ONE geostationary radius, r = 4.23 × 10⁷ m from the Earth's centre, which is an altitude of about 3.6 × 10⁷ m (35 800 km). It is fixed by T = 24 h through Kepler's third law, so it is the same for every satellite regardless of mass.",
      "Application marks usually ask why it is useful: a ground aerial can be pointed once and left alone, giving permanent line of sight for telecommunications and TV broadcasting.",
    ],
    prove: {
      route: "/orbits",
      params: "panel=geostationary&confirm=grav-geostationary-def",
      steps: [
        "Open the geostationary panel with all three conditions satisfied.",
        "Watch the ground track and confirm it stays pinned to a single point on the equator.",
        "Read the orbit radius and period and check you get 4.23 × 10⁷ m and 24 h.",
      ],
    },
    trap: "Writing that the satellite 'is stationary' rather than 'appears stationary' to a ground observer.",
  },
  {
    slug: "grav-escape-velocity-def",
    topic: "gravitation",
    section: "Definitions",
    title: "Escape velocity",
    verbatim: true,
    claim:
      "Escape velocity is *the minimum velocity at which a mass must be projected from a planet's surface in order to reach infinity*, that is, to *completely escape the planet's gravitational field*.",
    formula: "v_esc = √(2GM/r) = √(2gr)  ≈ 11 km s⁻¹ for Earth",
    explain: [
      "The word doing the work is MINIMUM. Escape means arriving at infinity with exactly zero kinetic energy left, nothing to spare. Anything faster also escapes, so the definition has to pin down the smallest speed that does.",
      "Say 'to reach infinity' or 'to escape the gravitational field completely'. Vague phrases like 'to leave the Earth' are not enough, because a ball thrown upwards also leaves the ground and comes straight back.",
      "It is independent of the mass of the escaping object, because m cancels in ½mv² = GMm/r, and independent of launch direction, because energy is a scalar and does not care which way you point. Both facts are separately creditable.",
      "For Earth it is about 1.1 × 10⁴ m s⁻¹, roughly 11 km s⁻¹, and it is √2 times the speed of a circular orbit at that same radius. A neat check on any answer you produce.",
      "The name is a historical misnomer: it is a speed, not a velocity, precisely because direction is irrelevant. Examiners still use the term, so use it too, but if asked to comment, that is the comment they want.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "tool=launcher&confirm=grav-escape-velocity-def",
      steps: [
        "Open the escape-velocity launcher and set the launch speed just below the quoted escape value.",
        "Watch the outcome readout show fall back or orbit, not escape.",
        "Nudge the launch speed up to the escape value and confirm the outcome flips to escape, with the projectile coasting away and its speed tending to zero.",
      ],
    },
    trap: "Leaving out 'minimum', or claiming escape velocity depends on the projectile's mass or direction.",
  },

  // ─────────────────────────────────────────────────────────────
  // B · NEWTON'S LAW & FIELD STRENGTH
  // ─────────────────────────────────────────────────────────────
  {
    slug: "grav-g-point-mass-derive",
    topic: "gravitation",
    section: "Newton's law & field strength",
    title: "Deriving g = GM/r² for a point mass",
    verbatim: false,
    claim:
      "Combining *Newton's law of gravitation* with *the definition g = F/m* gives the field strength of a point mass M at distance r as *g = GM/r²*, directed towards M.",
    formula: "F = GMm/r²  and  g = F/m  ⇒  g = GM/r²",
    explain: [
      "This is syllabus LO (d), a named derivation, and it is worth two marks for two lines. Write F = GMm/r² for the force on a small test mass m, then divide by m using the definition g = F/m. The m cancels and you are done.",
      "The physics point that earns the second mark is that m CANCELS. Field strength is a property of the source M and the position r only. It does not depend on what you put there to test it, which is exactly what 'per unit mass' was promising.",
      "State the direction. g is a vector pointing towards the centre of M. A derivation that produces only a magnitude is incomplete if the question says 'derive an expression for the gravitational field strength'.",
      "The result holds outside a uniform sphere as well as for a genuine point mass, with r measured from the centre. Inside a uniform sphere it fails completely: there g rises linearly from zero at the centre to the surface value.",
      "Once you have this, notice you can also run it backwards. At a planet's surface g_s = GM/R², so GM = g_s R². That substitution kills G and M in one move and is the trick behind v_esc = √(2gR) and v_orbit = √(gr).",
    ],
    prove: {
      route: "/gravity-field",
      params: "preset=earth&show=gvsr&confirm=grav-g-point-mass-derive",
      steps: [
        "Choose the Earth planet preset and open the g vs r graph.",
        "Place the test mass probe outside the surface, read F and g, and confirm g = F/m for whatever probe mass you set.",
        "Double r on the probe and check the g readout falls to a quarter, confirming the GM/r² form.",
        "Switch planet presets and confirm g changes with M while the 1/r² shape does not.",
      ],
    },
    trap: "Quoting g = GM/r² without showing the m cancelling, or omitting the direction.",
  },
  {
    slug: "grav-g-near-surface",
    topic: "gravitation",
    section: "Newton's law & field strength",
    title: "g is constant near the surface and equals free-fall acceleration",
    verbatim: false,
    claim:
      "Near the Earth's surface g is *approximately constant* because *h is negligible compared with R, so (R + h)² ≈ R²*. Its value, *9.81 N kg⁻¹*, is *numerically equal to the acceleration of free fall*, 9.81 m s⁻².",
    formula: "g_h / g_s = (R / (R + h))² ≈ 1 when h ≪ R",
    explain: [
      "Syllabus LO (f) asks for both halves: that g is roughly constant near the surface, and that it equals the acceleration of free fall. Answer both or lose half the marks.",
      "The constancy argument is a ratio, not a hand-wave. g_h/g_s = (R/(R+h))². Earth's radius is 6400 km, so at 1 km up the ratio is (6400/6401)² = 0.99969, i.e. 9.81 N kg⁻¹ to three significant figures. Quote a number if the question says 'show that'.",
      "Why the two are equal: g = F/m from the definition, and F = ma from Newton's second law for a freely falling body, so a = F/m = g. Field strength and free-fall acceleration are the same number because they are the same quotient.",
      "Follow that through to units. N kg⁻¹ and m s⁻² are dimensionally identical, since 1 N = 1 kg m s⁻². If a units MCQ appears, that is the whole question.",
      "Careful with the word 'constant'. g is only approximately constant, and only near the surface. The moment a question gives you a height comparable with R (say 1000 km), the approximation dies and so does ΔU = mgh.",
      "Small refinement worth knowing: a weighing scale reads slightly less at the equator than at the poles, because at the equator part of the weight is used up providing centripetal force for the Earth's rotation, so N = mg − F_c.",
    ],
    prove: {
      route: "/gravity-field",
      params: "preset=earth&show=gvsr&confirm=grav-g-near-surface",
      steps: [
        "Open the g vs r graph with the Earth preset and zoom the probe to just above the surface.",
        "Step the probe up by a few kilometres and watch the g readout barely move.",
        "Now drag the probe out to several Earth radii and watch g collapse, showing where the constant-g approximation stops working.",
      ],
    },
    trap: "Calling g exactly constant, or forgetting to state that it equals the acceleration of free fall.",
  },
  {
    slug: "grav-g-ratio-method",
    topic: "gravitation",
    section: "Newton's law & field strength",
    title: "Field-strength ratios: never plug in G",
    verbatim: false,
    claim:
      "When two situations share the same M, divide the equations: *g₂/g₁ = (r₁/r₂)²*. If instead the DENSITY is fixed, *M ∝ r³* so *g ∝ r*.",
    formula: "g₂/g₁ = (r₁/r₂)²   ·   same density ⇒ g = (4/3)πGρr ∝ r",
    explain: [
      "This is the single highest-yield technique in the topic and it is almost always an MCQ. Spot it when the question gives you RELATIONSHIPS rather than numbers: 'at a height 2R', 'a sphere of twice the diameter', 'the surface value is g_s, find it at...'.",
      "Write g = GM/r² twice and divide. G and M vanish and you are left with a pure ratio you can do in your head. A meteorite at height 2R above a planet of radius R is at r = 3R from the CENTRE, so a/g_s = (R/3R)² = 1/9.",
      "That centre business is where most marks die. Heights are measured from the surface, but r in the formula is measured from the centre. Always convert: r = R + h, every single time.",
      "The same-density variant is a different beast. If ρ is fixed then M = ρ(4/3)πr³, so g = GM/r² = (4/3)πGρr, i.e. g ∝ r, not 1/r². Double the diameter at the same density and you DOUBLE g. Students who reflexively reach for the inverse square get this exactly backwards.",
      "Combined versions exist: 'the acceleration of free fall on Earth is 6 times that on the Moon and Earth's density is 5/3 of the Moon's, find the radius ratio'. Use g ∝ ρr, so r_E/r_M = (g_E/g_M)(ρ_M/ρ_E) = 6 × 3/5 = 3.6.",
    ],
    prove: {
      route: "/gravity-field",
      params: "preset=earth&show=gvsr&confirm=grav-g-ratio-method",
      steps: [
        "With the Earth preset, note the g readout at the surface.",
        "Drag the test mass probe to r = 3R and check g has fallen to one ninth of the surface value.",
        "Switch to a denser or larger planet preset and compare surface g values to see how M and R trade off.",
      ],
    },
    trap: "Using height above the surface as r instead of r = R + h, and assuming g ∝ 1/r² in a fixed-density comparison.",
  },
  {
    slug: "grav-null-point",
    topic: "gravitation",
    section: "Newton's law & field strength",
    title: "The neutral point between two masses",
    verbatim: false,
    claim:
      "Between two masses there is a point where the two fields are *equal in magnitude and opposite in direction*, so the *resultant field strength is zero*. It lies *closer to the smaller mass*.",
    formula: "GM₁/x² = GM₂/(d − x)²  ⇒  x/(d − x) = √(M₁/M₂)",
    explain: [
      "Between the two bodies the fields point in opposite directions, so setting their MAGNITUDES equal is enough. G cancels immediately, then take the square root of both sides to turn a quadratic into a linear equation. That square-root step is what keeps the algebra clean.",
      "For Earth and Moon, √(M_E/M_M) = √(6.0 × 10²⁴ / 7.4 × 10²²) = 9.0, so x = 9d/10. The null sits about 3.4 × 10⁸ m from Earth, roughly 90% of the way to the Moon. It hugs the lighter body, which makes intuitive sense: you have to get very close to the weakling before it can match the giant.",
      "Squaring both sides instead throws up a second root that lies OUTSIDE the two masses, where the fields point the same way and cannot cancel. Reject it and say why. 'Taking the physically valid root' is a real mark in some schemes.",
      "The potential at this point is NOT zero. Field strength cancels because it is a vector; potential is a scalar and both contributions are negative, so they add to something distinctly negative. Mixing these up is a classic MCQ trap.",
      "What IS true at the null point is that φ is a MAXIMUM (least negative) along the line joining the masses, because g = −dφ/dr and g = 0 means the gradient is zero. That fact powers the 'minimum speed to travel from the Moon to the Earth' question.",
    ],
    prove: {
      route: "/gravity-field",
      params: "mode=twomass&confirm=grav-null-point",
      steps: [
        "Turn on the two-mass mode so both bodies and their fields are shown.",
        "Slide the test mass probe along the line joining them and watch the two field arrows fight, one shrinking as the other grows.",
        "Snap to the computed neutral point and confirm the resultant g readout goes to zero, and that the point sits close to the smaller mass.",
      ],
    },
    trap: "Assuming the potential is also zero at the neutral point, or keeping the unphysical root outside the two masses.",
  },
  {
    slug: "grav-field-lines-equipotentials",
    topic: "gravitation",
    section: "Newton's law & field strength",
    title: "Field lines and equipotentials",
    verbatim: false,
    claim:
      "Far from a planet the field lines are *radial, pointing to the centre, non-uniform* with spacing widening outwards. Near the surface they are *parallel, equally spaced and uniform*. *Line density represents field strength*, and *equipotentials are perpendicular to field lines* with *no work done moving along one*.",
    explain: [
      "Two diagrams, two descriptions, and examiners want the words as much as the picture. For the point-mass case say radial, directed towards the centre, and getting further apart as r increases. For the surface case say parallel, equally spaced, uniform, directed vertically downwards.",
      "These are the same picture at different zoom. Zoom right in on a small patch of a radial field and the curvature becomes invisible, which is exactly why a uniform field is a fair model near the ground.",
      "The spacing rule is the whole point of drawing field lines: closer lines mean a stronger field. Arrows are compulsory, since a line without an arrow does not say whether the field points in or out. Gravitational field lines always point IN, because gravity only attracts.",
      "Equipotentials are surfaces of constant φ. Around a point mass they are concentric spheres, near the ground they are horizontal planes. They cut the field lines at right angles everywhere, and they are NOT equally spaced for equal steps in φ: they bunch up close to the planet where the field is strong.",
      "No work is done moving a mass along an equipotential, because ΔU = mΔφ and Δφ = 0. That is the cleanest one-line answer to 'a satellite in a circular orbit does no work against gravity, explain', since a circular orbit follows an equipotential.",
    ],
    prove: {
      route: "/gravity-field",
      params: "preset=earth&show=lines&confirm=grav-field-lines-equipotentials",
      steps: [
        "Load the Earth preset and look at the 3D field vectors far from the planet, noting they are radial and spread out with distance.",
        "Zoom the view down to a small patch just above the surface and see the arrows become effectively parallel and equal in length.",
        "Move the test mass probe around a circle at fixed r and confirm the g magnitude readout never changes, which is what an equipotential means.",
      ],
    },
    trap: "Drawing field lines without arrows, or spacing equipotentials evenly when they should crowd near the planet.",
  },
  {
    slug: "grav-small-test-mass",
    topic: "gravitation",
    section: "Newton's law & field strength",
    title: "Why the test mass must be small",
    verbatim: false,
    claim:
      "The test mass must be *small* because *it produces its own gravitational field*, which would *distort the field being measured*. A small mass keeps that disturbance *negligible*.",
    explain: [
      "This is a stock two-mark explain question and the answer is two clauses: the test mass has its own field, and that field would disturb the source and change the very thing you are measuring.",
      "Physically, a heavy test mass pulls the source body towards it. The source shifts, the separation changes, and the g you measure is no longer the g that existed before you arrived. Measurement should not vandalise the thing measured.",
      "Say 'negligible', not 'zero'. The disturbance never truly disappears; it just becomes small enough to ignore. Strictly the definition uses a limiting process, g = lim(m→0) F/m, though H2 does not require you to write that.",
      "The identical argument reappears in Electric Fields for the small positive test CHARGE, so learning it once buys you the mark twice. Swap mass for charge and field for electric field and the sentence transfers unchanged.",
      "Do not confuse this with the reason m cancels in the derivation. m cancels because the definition divides by it. The test mass must be SMALL for a completely separate reason, namely non-disturbance.",
    ],
    prove: {
      route: "/gravity-field",
      params: "mode=twomass&confirm=grav-small-test-mass",
      steps: [
        "Switch to two-mass mode and set the second mass to something tiny, then look at the field vectors near the planet.",
        "Raise the second mass towards planetary scale and watch the field pattern warp and a neutral point appear.",
        "Take the second mass back down and see the pattern relax to the undisturbed radial field.",
      ],
    },
    trap: "Saying only 'so it does not affect the field' without stating that the test mass has a field of its own.",
  },
  {
    slug: "grav-four-quantities",
    topic: "gravitation",
    section: "Newton's law & field strength",
    title: "The four quantities: two vectors, two scalars",
    verbatim: false,
    claim:
      "*F = GMm/r²* (vector, N) and *g = GM/r²* (vector, N kg⁻¹) fall off as *1/r²* and are *always attractive*. *U = −GMm/r* (scalar, J) and *φ = −GM/r* (scalar, J kg⁻¹) fall off as *1/r* and are *always negative*. Linked by *g = −dφ/dr* and *F = −dU/dr*.",
    formula: "per unit mass: g = F/m, φ = U/m   ·   gradient link: g = −dφ/dr, F = −dU/dr",
    explain: [
      "Build the 2 × 2 table once and the whole topic collapses into it. Columns: vector and scalar. Rows: between two masses (F, U) and at a point per unit mass (g, φ). Every gravitation formula lives in one of the four boxes.",
      "The addition rule follows from the column. Field strength and force are vectors, so for two bodies you resolve by direction and they can cancel to zero. Potential and potential energy are scalars, so you add them algebraically and they can never cancel, since both are negative.",
      "The r-dependence follows from the row: the force-type quantities go as 1/r², the energy-type quantities as 1/r. That single fact answers most of the graph-shape MCQs without any calculation.",
      "Signs: F and g have no minus sign when you are quoting magnitudes, because attraction is handled by the stated direction. U and φ carry a compulsory minus sign, because their zero is at infinity. Never let a stray minus wander from one column to the other.",
      "The bottom row of the table is the bridge between the columns: g = −dφ/dr and F = −dU/dr. Force-type equals minus the gradient of energy-type. That is the relationship graph questions are built on.",
      "This exact structure returns in Electric Fields with charge in place of mass, so a table you build now is a table you reuse in a whole other topic.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "view=graphs&confirm=grav-four-quantities",
      steps: [
        "Display the φ–r and g–r graphs side by side and compare how fast each falls towards zero.",
        "Confirm φ is negative everywhere while the g magnitude is always positive and drops off faster.",
        "Drop the live tangent onto the φ–r curve and read its gradient against the g value at the same r.",
      ],
    },
    trap: "Adding field strengths as if they were scalars, or trying to resolve potentials into components.",
  },

  // ─────────────────────────────────────────────────────────────
  // C · POTENTIAL & ENERGY
  // ─────────────────────────────────────────────────────────────
  {
    slug: "grav-why-phi-negative",
    topic: "gravitation",
    section: "Potential & energy",
    title: "Why gravitational potential is always negative",
    verbatim: false,
    claim:
      "Potential at infinity is *defined as zero*. The gravitational field is *attractive*, so as a mass is brought in from infinity *gravity does positive work* and the *external force does negative work*. Hence *φ (and U) fall below zero*, and *φ increases towards zero as r increases*.",
    explain: [
      "This is a two-mark explain that appears almost every year. The answer needs two ingredients: the zero of potential is at infinity by definition, and the field is attractive so the work done by the external force in bringing the mass in is negative.",
      "Trace the logic slowly. The external force must oppose the displacement to stop the mass accelerating inwards, so F_ext points outwards while the mass moves inwards. Force opposite to displacement means negative work. Negative work done from a zero starting point lands you below zero.",
      "Equivalently, gravity does POSITIVE work pulling the mass in. Energy has to leave the system for the mass to arrive with no extra kinetic energy, so the store ends up negative.",
      "The consequence students most often get backwards: as r increases, φ INCREASES, because it goes from very negative towards zero. Less negative means larger. So a satellite moved to a higher orbit gains potential energy even though the number on your calculator gets closer to zero.",
      "This is also why there is no positive gravitational potential anywhere in the universe. Electric potential can be either sign because charges repel as well as attract; gravity has only one sign of mass, so its potential has only one sign.",
      "Marker's phrasing to copy: 'Since potential at infinity is defined as zero and the gravitational force is attractive, work is done BY the field in bringing a mass from infinity, so the potential at any finite point is negative.'",
    ],
    prove: {
      route: "/gravity-potential",
      params: "view=well&confirm=grav-why-phi-negative",
      steps: [
        "Look at the 3D potential well and note the flat zero plane far from the planet and the funnel dipping below it.",
        "Read the φ–r graph and check every value is below the axis, rising towards zero as r grows.",
        "Use the work-done two-marker tool from far out to close in and confirm the work comes out negative.",
      ],
    },
    trap: "Saying φ 'decreases' as you move away, when it actually increases towards zero.",
  },
  {
    slug: "grav-g-potential-gradient",
    topic: "gravitation",
    section: "Potential & energy",
    title: "g = −dφ/dr : field is minus the potential gradient",
    verbatim: false,
    claim:
      "Gravitational field strength is *minus the potential gradient*: *g = −dφ/dr*. Equivalently *F = −dU/dr*. The field points *in the direction of decreasing potential*, and the *magnitude of g equals the gradient of the φ–r graph*.",
    formula: "g = −dφ/dr   ·   F = −dU/dr   ·   |g| = |gradient of φ–r graph|",
    explain: [
      "The minus sign is not decoration. It says the field points DOWNHILL in potential, towards more negative φ, which is towards the mass. Write g = +dφ/dr and you have pointed gravity outwards.",
      "Check the signs with numbers rather than trusting memory. φ = −GM/r, so dφ/dr = +GM/r². Then g = −dφ/dr = −GM/r², where the minus sign simply says the vector points inwards, towards decreasing r. Magnitude GM/r², as expected.",
      "In graph questions this is a gradient-reading skill, not an algebra skill. Given a φ–r curve, the magnitude of g at any point is the steepness of the tangent there. Steep curve, strong field. Flat curve, weak field.",
      "The flat-tangent case is worth its own note. Where the φ–r curve reaches a maximum, between two bodies, the gradient is zero, so g = 0. That is precisely the neutral point, arrived at from the energy side instead of the force side.",
      "The reverse operation shows up too: the area under a g–r graph between two radii gives the change in potential, since Δφ = −∫g dr. H2 rarely asks you to integrate, but recognising area-means-energy stops you panicking at a g–r graph.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "view=graphs&tool=tangent&confirm=grav-g-potential-gradient",
      steps: [
        "Show the φ–r and g–r graphs together with the live tangent tool on the φ curve.",
        "Slide the tangent along and compare its gradient with the g value read from the g–r graph at the same r.",
        "Move in close where the φ curve is steep and confirm both the gradient and g shoot up together.",
      ],
    },
    trap: "Dropping the minus sign, which reverses the field direction, or reading potential where the gradient is wanted.",
  },
  {
    slug: "grav-work-done-move-mass",
    topic: "gravitation",
    section: "Potential & energy",
    title: "Work done moving a mass between two points",
    verbatim: false,
    claim:
      "Work done by an external force in moving a mass m between two points is *W = ΔU = m(φ_final − φ_initial)*. Since *φ ∝ −1/r*, doubling r *halves the potential*, making it *less negative*, so moving outwards gives *positive work*.",
    formula: "W = m(φ_f − φ_i) = (−GMm/r_f) − (−GMm/r_i)",
    explain: [
      "Subtract in the right order: FINAL minus INITIAL, always. Reverse it and you get a correct magnitude with the wrong sign, which in a sign-sensitive question is a wrong answer.",
      "Work out the sign check first and the arithmetic second. Moving away from the planet means work done against gravity, so W is positive. Moving inwards means gravity does the work for you, so W is negative. If your sign disagrees with the direction, you have flipped the subtraction.",
      "The scaling trick saves whole minutes. Since φ ∝ −1/r, if X and Y sit at R and 2R then φ_Y = φ_X/2. Given φ_X = −800 kJ kg⁻¹ you get φ_Y = −400 kJ kg⁻¹ immediately, and for 1 kg the work is (−400) − (−800) = +400 kJ.",
      "That halving catches people out because dividing a negative number by two makes it BIGGER. −400 is greater than −800. The mass has gained energy by moving out, which is exactly what you expect.",
      "Multiply by the actual mass at the end, not the middle. Potentials are per kilogram. A 3 kg mass over the same move does three times the work, so a question quoting φ in kJ kg⁻¹ and a mass in kg is testing whether you noticed.",
      "This method sidesteps integration entirely, which is the whole reason potential was invented. You never need to know the path taken, only the two endpoints, because gravity is a conservative field.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "tool=work&confirm=grav-work-done-move-mass",
      steps: [
        "Place marker A at radius R and marker B at radius 2R with the work-done two-marker tool.",
        "Check the tool reports φ at B as exactly half the value at A, and the work as positive.",
        "Swap the two markers and confirm the work flips sign with the same magnitude.",
      ],
    },
    trap: "Computing φ_initial − φ_final, or forgetting that a smaller-magnitude negative potential is a LARGER potential.",
  },
  {
    slug: "grav-f-u-graph-shapes",
    topic: "gravitation",
    section: "Potential & energy",
    title: "Reading F–r, g–r, U–r and φ–r graph shapes",
    verbatim: false,
    claim:
      "Force-type curves (*F, g*) fall as *1/r²*; energy-type curves (*U, φ*) fall as *1/r*. Plotted with sign, *U and φ are negative and rise towards zero*, and *the 1/r curve approaches zero more slowly than the 1/r² curve*. All four tend to *zero as r → ∞*.",
    explain: [
      "The examinable content is SHAPE, not numbers. Learn four sketches: g and F as inverse-square decays, φ and U as negative curves climbing towards the axis from below. Every graph MCQ in this topic is one of those four or a combination.",
      "The discriminator between the two families is how fast they die. Because 1/r² shrinks faster than 1/r, the force curve collapses towards the axis while the potential curve is still noticeably below it. In the standard MCQ the potential-type curve is the one that approaches zero more gradually.",
      "One honesty note the deck glosses over: you cannot literally compare a force in newtons with an energy in joules on a shared vertical axis. The diagram is about relative rate of decay and sign, not about which line is numerically higher, so answer on shape.",
      "Sign discipline. If the question plots F with sign (attractive taken as negative) then both F and U sit below the axis. If it plots the MAGNITUDE of g, it sits above. Read the axis label before you pick.",
      "For the two-body case along the line joining Earth and Moon, the g graph dips to zero at the neutral point and then reverses sign, while the φ graph has a MAXIMUM there and stays negative throughout. Those two shapes are a favourite paired MCQ, and confusing them is the single commonest slip.",
      "Inside a uniform planet the picture changes: g rises linearly from zero at the centre out to the surface, then switches to the 1/r² decay. The kink is at r = R, which is where every 'sketch g from the centre outwards' question hides its marks.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "view=graphs&confirm=grav-f-u-graph-shapes",
      steps: [
        "Put the φ–r and g–r graphs on screen together and compare how fast each approaches zero.",
        "Note φ is negative throughout while the g curve decays faster towards the axis.",
        "Cross-check the inside-the-planet behaviour on the /gravity-field g vs r graph, where g rises linearly to the surface then turns over.",
      ],
    },
    trap: "Drawing φ crossing the axis, or giving the potential curve the same steepness as the field curve.",
  },
  {
    slug: "grav-escape-velocity-derive",
    topic: "gravitation",
    section: "Potential & energy",
    title: "Deriving v_esc = √(2GM/r) = √(2gr)",
    verbatim: false,
    claim:
      "Escape means arriving at infinity with *zero KE and zero PE*, so by *conservation of energy* *½mv² + (−GMm/r) = 0*, giving *v_esc = √(2GM/r) = √(2gr)*, which is *√2 × the orbital speed* at the same radius.",
    formula: "½mv_esc² = GMm/r  ⇒  v_esc = √(2GM/r) = √(2gR)  ≈ 11 km s⁻¹",
    explain: [
      "Open with the energy statement, not the formula: KE_i + U_i = KE_∞ + U_∞ = 0 + 0. Both terms at infinity are zero, KE because 'minimum' means arriving with nothing left, U because infinity is where we set the zero. That sentence is usually worth a mark on its own.",
      "Then substitute: ½mv² + (−GMm/r) = 0, so ½mv² = GMm/r. All the launch kinetic energy is spent paying off the depth of the potential well. Cancel m, multiply by 2, take the root.",
      "Say out loud that m cancels, and say why it matters: escape speed is a property of the PLANET, not of the thing escaping. A pebble and a rocket need the same 11 km s⁻¹.",
      "The √(2gR) form comes from GM = gR² at the surface. Use it when the question gives you g and R but not M, which it usually does. For Earth, √(2 × 9.81 × 6.4 × 10⁶) = 1.1 × 10⁴ m s⁻¹.",
      "Compare with orbit: v_orbit = √(GM/r), so v_esc = √2 × v_orbit at the same radius. Handy sanity check, and it also answers the 'how much extra KE to escape from orbit' question, since KE scales as v² so you need exactly double the kinetic energy.",
      "Two facts the mark scheme wants stated explicitly: independent of the object's mass, and independent of launch direction (energy is a scalar). Air resistance and the planet's own rotation are ignored in this treatment, which is worth flagging if asked for assumptions.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "tool=launcher&confirm=grav-escape-velocity-derive",
      steps: [
        "Open the escape-velocity launcher and sweep the launch speed from low to high, watching the outcome flip from fall back, to orbit, to escape.",
        "Find the exact threshold where the outcome first reads escape and compare it with √(2gR) for that planet.",
        "Compare that threshold with the circular-orbit speed shown for the same radius and confirm the ratio is √2.",
      ],
    },
    trap: "Setting KE at infinity to some non-zero value, or forgetting the minus sign on the potential energy term.",
  },
  {
    slug: "grav-potential-maximum-point",
    topic: "gravitation",
    section: "Potential & energy",
    title: "The maximum-potential point between two bodies",
    verbatim: false,
    claim:
      "Along the line joining two bodies, φ reaches a *maximum (least negative) value* at the point where *the resultant field is zero*, because *g = −dφ/dr* and a *zero gradient means g = 0*. A projectile only needs enough energy *to reach that point*; beyond it the far body pulls it in.",
    explain: [
      "This is the tidy payoff for having both the vector and the scalar picture. The neutral point is defined by the fields cancelling; the potential maximum is defined by the φ–r curve turning over. They are the SAME point, because g is minus the gradient of φ.",
      "It is a maximum, not a minimum, because φ plunges towards minus infinity at each body and has to come back up in between. Least negative equals largest, so the top of the hump is the highest potential anywhere on the line.",
      "The classic question: what is the minimum speed for a meteorite leaving the Moon to reach the Earth? Answer by energy conservation from the Moon's surface to the maximum-potential point P, arriving there with zero kinetic energy. ½mv² = m(φ_P − φ_Moon).",
      "The follow-up asks why reaching the Earth needs no more speed than reaching P. Because from P onwards the resultant field points towards the Earth, so the Earth's pull does positive work and accelerates the meteorite the rest of the way. P is the top of the hill; after that it is downhill all the way.",
      "Sketch the shape correctly: two deep wells joined by a hump that never rises above the axis. The peak sits much closer to the smaller body, and the whole curve stays negative throughout.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "view=graphs&mode=twomass&confirm=grav-potential-maximum-point",
      steps: [
        "Switch the φ–r graph into the two-body view along the line joining the masses.",
        "Drop the live tangent on the hump and confirm the gradient is zero exactly where the g–r graph crosses zero.",
        "Use the work-done two-marker tool from the smaller body's surface to that peak to read the minimum energy per kilogram needed.",
      ],
    },
    trap: "Calling the turning point a minimum, or claiming φ is zero there because the field is zero.",
  },

  // ─────────────────────────────────────────────────────────────
  // D · CIRCULAR ORBITS
  // ─────────────────────────────────────────────────────────────
  {
    slug: "grav-gravity-provides-centripetal",
    topic: "gravitation",
    section: "Circular orbits",
    title: "Gravity provides the centripetal force",
    verbatim: false,
    claim:
      "For any body in a circular orbit, *the gravitational force provides the centripetal force*: *GMm/r² = mv²/r = mrω²*. Gravity *is* that centripetal force; it is *not an additional force*.",
    formula: "GMm/r² = mv²/r = mrω² = m(4π²r/T²)",
    explain: [
      "Every orbit question in this topic opens with the same sentence, so bank it: 'The gravitational force provides the centripetal force required for circular motion.' Then write the equation. Two marks before you have thought about the actual question.",
      "Pick the right right-hand side for what you are given. Use mv²/r for speed, mrω² for angular velocity, and m(4π²r/T²) for period. They are the same equation wearing different clothes; converting later wastes time.",
      "The conceptual point examiners chase: centripetal force is a ROLE, not a new kind of force. On a free-body diagram for a satellite you draw ONE arrow, gravity, pointing at the Earth's centre. Adding a separate centripetal arrow, or a centrifugal one, is an automatic loss.",
      "Since the force points at the centre and the velocity is tangential, they are perpendicular. So gravity does NO work on a circular orbit, the speed is constant, and the satellite stays on a single equipotential. Very neat, and it answers a lot of explain questions in one line.",
      "The satellite's own mass m appears on both sides and cancels every time. That is why orbital speed, angular velocity and period depend only on M and r, never on the satellite. Get in the habit of cancelling it explicitly so the marker can see you knew.",
      "The same equation run backwards gives you the mass of the central body. Measure r and T for a moon, and M = 4π²r³/GT². That is literally how the Earth's mass was first found.",
    ],
    prove: {
      route: "/orbits",
      params: "show=forces&confirm=grav-gravity-provides-centripetal",
      steps: [
        "Set a circular orbit and watch the single red gravitational force arrow, which always points at the planet's centre.",
        "Confirm the blue velocity arrow stays tangential and perpendicular to it at every instant.",
        "Drag the orbit radius slider and check the speed readout changes while the force stays the only arrow drawn.",
      ],
    },
    trap: "Drawing a separate centripetal (or centrifugal) force arrow in addition to gravity.",
  },
  {
    slug: "grav-orbital-speed-derive",
    topic: "gravitation",
    section: "Circular orbits",
    title: "Deriving orbital speed v = √(GM/r)",
    verbatim: false,
    claim:
      "Setting gravity equal to the centripetal force, *GMm/r² = mv²/r*, *m cancels*, and rearranging gives *v = √(GM/r) = √(gr)*. So *a larger orbit means a slower satellite*, independent of the satellite's mass.",
    formula: "v = √(GM/r) = √(gr)   ·   T = 2πr/v = 2π√(r³/GM)",
    explain: [
      "Four lines, done. Write GMm/r² = mv²/r. Cancel m to get GM/r² = v²/r. Multiply through by r to get v² = GM/r. Square root. Show every step, because 'derive' means the marker wants to see the cancellation.",
      "Because g = GM/r², you can also write v = √(gr), where g is the field strength AT THE ORBIT, not at the surface. That distinction bites in questions about satellites 'orbiting close to the surface', where the two happen to coincide.",
      "The counterintuitive bit is that v falls as r grows. Push a satellite further out and it moves SLOWER, not faster. Students expect the opposite because the orbit is longer, but the period grows faster than the circumference does, so the speed drops.",
      "m cancelling is the headline result. Two satellites of wildly different masses at the same radius have identical speeds and identical periods. Ask what happens to the orbit if the satellite's mass doubles, and the answer is nothing at all.",
      "Feed v back into T = 2πr/v and you get T = 2π√(r³/GM), which squared is Kepler's third law. So orbital speed and Kepler III are the same physics arriving in different currency.",
      "Sanity numbers worth memorising: low Earth orbit is about 7.9 km s⁻¹ with a period near 90 minutes, geostationary is about 3.1 km s⁻¹ with a period of 24 h. If your answer is nowhere near those, check your radius.",
    ],
    prove: {
      route: "/orbits",
      params: "panel=speed&confirm=grav-orbital-speed-derive",
      steps: [
        "Drag the orbit radius slider outwards and watch the orbital speed readout drop.",
        "Check a specific radius against √(GM/r) using the values the panel displays.",
        "Change the satellite mass and confirm the speed and period readouts do not budge.",
      ],
    },
    trap: "Assuming a bigger orbit means a faster satellite, or using surface g instead of g at the orbital radius.",
  },
  {
    slug: "grav-kepler-third-derive",
    topic: "gravitation",
    section: "Circular orbits",
    title: "Deriving Kepler's third law T² ∝ r³",
    verbatim: false,
    claim:
      "From *GMm/r² = mrω²* and *ω = 2π/T*, we get *T² = (4π²/GM) r³*, so *T² ∝ r³* for all bodies orbiting the same central mass. A graph of *T² against r³ is a straight line through the origin with gradient 4π²/GM*.",
    formula: "GMm/r² = mrω²  ⇒  ω² = GM/r³  ⇒  T² = (4π²/GM) r³",
    explain: [
      "Standard four-line derivation. Gravity equals centripetal force in the ω form, cancel m to get ω² = GM/r³, substitute ω = 2π/T to get 4π²/T² = GM/r³, rearrange. Using the ω version from the start saves you a substitution.",
      "The proportionality only holds for bodies orbiting the SAME central mass, since the constant contains M. Earth and Jupiter both orbit the Sun, so you can compare them. An Earth satellite and a Jupiter moon you cannot.",
      "In practice the ratio form does everything: (r₂/r₁)³ = (T₂/T₁)². Jupiter takes 11.9 years, so r_J = 1.50 × 10¹¹ × 11.9^(2/3) = 7.82 × 10¹¹ m. No G, no M, no solar mass needed.",
      "That two-thirds power is where calculator errors happen. r ∝ T^(2/3) and T ∝ r^(3/2). Write down which one you need before touching the calculator, since swapping them gives a plausible-looking but wrong number.",
      "For the practical-skills angle: plot T² on the y-axis against r³ on the x-axis and you get a straight line through the origin, gradient 4π²/GM. Measure the gradient and you have found the mass of the central body. That is a favourite planning-question answer.",
      "Watch out for the trap version. 'A 24-hour satellite is replaced by one of twice the mass, also 24-hour. Ratio of radii?' Mass cancelled in the derivation, so same period means same radius, ratio 1 : 1.",
    ],
    prove: {
      route: "/orbits",
      params: "panel=kepler&confirm=grav-kepler-third-derive",
      steps: [
        "Open the T² vs r³ builder and add several orbits at different radii.",
        "Confirm the plotted points fall on a straight line passing through the origin.",
        "Read the gradient and compare it with the displayed 4π²/GM value for that planet.",
      ],
    },
    trap: "Applying T² ∝ r³ across two different central bodies, or mixing up T ∝ r^(3/2) with r ∝ T^(2/3).",
  },
  {
    slug: "grav-geostationary-conditions",
    topic: "gravitation",
    section: "Circular orbits",
    title: "The three conditions for a geostationary orbit",
    verbatim: true,
    claim:
      "A geostationary satellite must have (1) *period exactly 24 hours*, matching the Earth's rotation, (2) *orbit from west to east*, the same sense as the Earth's rotation, and (3) *lie in the plane of the equator*. These fix *r = 4.23 × 10⁷ m* from the Earth's centre.",
    formula: "T = 24 h = 86 400 s  ⇒  r = ∛(GMT²/4π²) = 4.23 × 10⁷ m (altitude ≈ 3.6 × 10⁷ m)",
    explain: [
      "Three conditions, three marks, and they are commonly asked as a straight recall. Period 24 h, direction west to east, plane of the equator. Learn them as a list and write all three even if the question seems to want fewer.",
      "Condition 1 gives the radius through Kepler III. T = 86 400 s into r³ = GMT²/4π² gives r = 4.23 × 10⁷ m from the CENTRE, which is an altitude of about 35 800 km. Quote the radius or the altitude, but make clear which.",
      "Condition 2 is often skipped. A 24-hour orbit going east to west would sweep past the ground observer twice a day rather than hovering. Matching the period is not enough; you have to match the sense of rotation too.",
      "Condition 3 has the best explanation and it is worth learning properly. The gravitational force always points at the Earth's CENTRE, so the centre of any orbit must be the Earth's centre. That immediately rules out an orbit hovering above, say, Singapore's latitude, because such a circle is not centred on the Earth's centre. Even a correctly centred but tilted 24-hour orbit drifts north and south over a day, tracing a figure of eight on the ground, so only the equatorial orbit stays over one fixed point.",
      "Everything follows from the radius: v = 3.07 km s⁻¹, ω = 7.27 × 10⁻⁵ rad s⁻¹, and g at that height is only about 0.22 N kg⁻¹. Those numbers turn up in the long chain question.",
      "Uses: telecommunications, TV broadcast and weather monitoring, because a ground dish can be aimed once and never moved, giving permanent line of sight.",
    ],
    prove: {
      route: "/orbits",
      params: "panel=geostationary&confirm=grav-geostationary-conditions",
      steps: [
        "Start from the correct geostationary orbit and confirm the ground track is a single fixed point.",
        "Violate the period condition and watch the ground track drift steadily east or west.",
        "Restore the period, then tilt the orbital plane off the equator and watch the ground track trace a figure of eight.",
        "Reverse the direction of travel and watch the satellite race backwards across the ground.",
      ],
    },
    trap: "Giving only the 24-hour condition, or forgetting that the orbit's centre must be the Earth's centre.",
  },
  {
    slug: "grav-satellite-energies",
    topic: "gravitation",
    section: "Circular orbits",
    title: "Satellite KE, GPE and total energy",
    verbatim: false,
    claim:
      "For a circular orbit, *KE = +GMm/2r*, *GPE = −GMm/r* and *TE = KE + GPE = −GMm/2r*. So *KE = −TE = −½ GPE*, and the *total energy is always negative*, which is what *bound* means.",
    formula: "KE = +GMm/2r · GPE = −GMm/r · TE = −GMm/2r",
    explain: [
      "Derive KE rather than memorising it. From GMm/r² = mv²/r you get mv² = GMm/r, so KE = ½mv² = GMm/2r. Show that line and the KE mark is safe even if you misremember the final expression.",
      "GPE is just the definition, −GMm/r. Add them and the halves do the work: −GMm/r + GMm/2r = −GMm/2r. Notice TE is exactly minus KE, and exactly half of GPE.",
      "The negative total energy IS the definition of a bound orbit. You would have to SUPPLY energy, exactly +GMm/2r, to lift the satellite to infinity where all three quantities are zero. A body with TE ≥ 0 is not bound and escapes.",
      "Structured questions chain these: ω = 2π/T, then v = rω, then a = rω², then F = ma, then M from F = GMm/r², then KE = ½mv², then GPE = −GMm/r, then TE. Each answer feeds the next, so an early slip cascades. Carry full precision through and round only at the end.",
      "Sign audit before you write the final line. KE positive, GPE negative and twice the size of KE, TE negative and equal in magnitude to KE. If your three numbers do not obey that pattern, something is wrong.",
      "Worked scale for a 2400 kg geostationary satellite: KE = +1.13 × 10¹⁰ J, GPE = −2.27 × 10¹⁰ J, TE = −1.14 × 10¹⁰ J.",
    ],
    prove: {
      route: "/orbits",
      params: "panel=energy&confirm=grav-satellite-energies",
      steps: [
        "Open the KE, PE and Total energy bars and pick any orbit radius.",
        "Check the KE bar is exactly half the height of the GPE bar and opposite in sign.",
        "Confirm the Total bar sits below zero at every radius and equals minus the KE bar.",
      ],
    },
    trap: "Giving the total energy as positive, or forgetting that GPE is twice the magnitude of KE.",
  },
  {
    slug: "grav-higher-orbit-more-energy",
    topic: "gravitation",
    section: "Circular orbits",
    title: "Higher orbit: slower, but more total energy",
    verbatim: false,
    claim:
      "Moving to a larger orbit makes the satellite *slower* (v = √(GM/r)) with *less kinetic energy*, yet its *total energy increases* (becomes less negative), so *work must be done on it*: *W = GMm/2 (1/r₁ − 1/r₂)*.",
    formula: "ΔTE = (−GMm/2r₂) − (−GMm/2r₁) = GMm/2 (1/r₁ − 1/r₂) > 0 for r₂ > r₁",
    explain: [
      "This is the paradox questions are built on: a higher satellite moves slower but has MORE energy. Both halves are true and they are not in conflict, so say both clearly.",
      "The bookkeeping resolves it. KE = GMm/2r goes down when r goes up. GPE = −GMm/r also goes up, but it is twice as large in magnitude, so it rises by twice as much as KE falls. The net change is an increase.",
      "So raising an orbit costs energy, ΔTE = GMm/2 (1/r₁ − 1/r₂), even though the satellite ends up moving more slowly. Thrusters supply that energy; most of it goes into potential energy, and some kinetic energy is actually given back.",
      "Watch the wording in comparison MCQs. 'Which satellite has more potential energy?' The higher one, always, because its GPE is less negative. 'Which is faster?' The lower one. Students who assume higher means faster get both wrong.",
      "The same reasoning shows why a low satellite is hard to keep low: it is at the bottom of the energy ladder, moving fastest, and any energy it loses pushes it further down and speeds it up again.",
    ],
    prove: {
      route: "/orbits",
      params: "panel=higher-orbit&confirm=grav-higher-orbit-more-energy",
      steps: [
        "Open the higher-orbit-slower-but-more-energy panel and drag the orbit radius outwards.",
        "Watch the speed readout fall and the KE bar shrink at the same time.",
        "Watch the Total energy bar rise towards zero, showing energy has to be supplied to get there.",
      ],
    },
    trap: "Assuming more energy means more speed, when a higher orbit is both slower and higher in total energy.",
  },
  {
    slug: "grav-drag-speeds-up",
    topic: "gravitation",
    section: "Circular orbits",
    title: "Why a satellite meeting air resistance speeds up",
    verbatim: false,
    claim:
      "Drag does *negative work*, so *total energy decreases (more negative)*. Since *TE = −GMm/2r*, a more negative TE means *r decreases*. But *KE = +GMm/2r*, so as r falls *KE increases and the satellite speeds up*.",
    explain: [
      "Counterintuitive and heavily examined, so learn the chain as four linked statements rather than trying to reason it out under pressure.",
      "Step one: air resistance opposes motion, so it does negative work, so total energy decreases and becomes more negative. Step two: TE = −GMm/2r, and TE more negative forces r smaller, so the satellite spirals inwards. Step three: KE = +GMm/2r, and r smaller makes KE larger. Step four: therefore the satellite speeds up.",
      "Energy is still conserved, which is the part markers want addressed. As the satellite drops, the GPE released is −GMm/r, twice as sensitive to r as the KE term. That GPE loss pays for BOTH the KE gain and the energy dumped into the atmosphere as heat.",
      "Language matters here. Say 'total energy becomes more negative' rather than 'total energy is lost', and never say 'the satellite loses speed because of friction'. The friction is real and does slow it momentarily, but the orbit adjusts and the net effect over many orbits is a faster satellite.",
      "This is also the mechanism behind orbital decay and re-entry: lower orbit, denser air, more drag, faster spiral. It runs away, which is why low satellites need periodic reboosts.",
    ],
    prove: {
      route: "/orbits",
      params: "panel=energy&confirm=grav-drag-speeds-up",
      steps: [
        "Use the orbit radius slider to step the orbit inwards, mimicking a satellite losing total energy.",
        "Watch the Total energy bar go more negative while the KE bar grows.",
        "Read the speed value at each step and confirm the smaller orbit is the faster one.",
      ],
    },
    trap: "Concluding the satellite slows down because friction opposes motion, without arguing through the energy equations.",
  },
  {
    slug: "grav-weightlessness",
    topic: "gravitation",
    section: "Circular orbits",
    title: "True vs apparent weightlessness",
    verbatim: false,
    claim:
      "*True weightlessness* is when *the resultant gravitational force on a body is zero* (at infinity, or at a neutral point). *Apparent weightlessness* is when a body *exerts no contact force on its support*, which happens when *body and support have the same acceleration g*, as in free fall or in orbit.",
    formula: "In orbit: mg − N = ma with a = g  ⇒  N = 0",
    explain: [
      "An astronaut in the ISS is NOT beyond gravity. At 400 km up, g is about 8.7 N kg⁻¹, roughly 89% of the surface value. If gravity had switched off, the station would fly off in a straight line instead of orbiting.",
      "The real explanation is a two-line Newton's-second-law argument. For the whole vehicle, gravity is the only external force, so a = g. For the astronaut alone, mg − N = ma, and since a = g, N = 0. By Newton's third law, the astronaut pushes on the balance with zero force, so the balance reads zero.",
      "So apparent weightlessness means no CONTACT force, not no weight. What a weighing scale reads is always the normal contact force, not your weight, and the two only agree when you are not accelerating.",
      "True weightlessness is much rarer: it needs the resultant gravitational force itself to be zero. That happens at infinity, or at the neutral point between two bodies where the fields cancel exactly.",
      "The same logic explains the lift questions from Dynamics and the equator-versus-pole reading. At the equator part of your weight goes into providing centripetal force for the Earth's spin, so N = mg − F_c and the scale reads slightly low.",
    ],
    prove: {
      route: "/orbits",
      params: "panel=forces&confirm=grav-weightlessness",
      steps: [
        "Set a low Earth orbit and read the g value at that radius, confirming it is still close to the surface value.",
        "Confirm the only force arrow drawn on the satellite is gravity, with nothing supporting it.",
        "Compare the satellite's centripetal acceleration readout with g at that radius and see they are equal, which is why N would be zero.",
      ],
    },
    trap: "Explaining weightlessness by saying there is no gravity in orbit, rather than that there is no contact force.",
  },

  // ─────────────────────────────────────────────────────────────
  // E · ANALOGY
  // ─────────────────────────────────────────────────────────────
  {
    slug: "grav-electric-analogy",
    topic: "gravitation",
    section: "Analogy",
    title: "The gravitational ↔ electric field analogy",
    verbatim: false,
    claim:
      "Gravitational and electric fields share the same *inverse-square* structure with *mass replaced by charge* and *G replaced by 1/4πε₀*. Both use *field = force per unit (mass/charge)*, *potential = work per unit (mass/charge) from infinity*, and *field = minus potential gradient*. Key difference: *gravity is only attractive so φ is always negative*, while *electric forces can attract or repel so V can be either sign*.",
    formula:
      "F = Gm₁m₂/r² ↔ F = Q₁Q₂/4πε₀r²  ·  g = GM/r² ↔ E = Q/4πε₀r²  ·  φ = −GM/r ↔ V = Q/4πε₀r  ·  g = −dφ/dr ↔ E = −dV/dr",
    explain: [
      "Syllabus LO (b) asks you to recognise this analogy in both qualitative and quantitative terms, so it can be examined directly, usually as a compare-and-contrast.",
      "The quantitative map is mechanical. Swap m for Q, swap G for 1/4πε₀, and every gravitational equation becomes its electric twin. Force, field, potential and potential energy all carry over untouched, and so does the inverse-square distance dependence.",
      "The qualitative map is just as tidy. Field lines start on the source and show direction; line density means field strength; equipotentials are perpendicular to field lines; no work is done moving along an equipotential; and field is minus the potential gradient in both.",
      "Now the differences, which is where the marks actually sit. Gravity acts on mass and is ONLY attractive, so g always points inwards and φ is always negative. Electric fields act on charge and can attract or repel, so E can point either way and V can be positive or negative.",
      "Two more contrasts worth having ready. Gravity cannot be shielded, while electric fields can be screened by a conductor. And gravity is fantastically weaker: between two protons the electric repulsion beats the gravitational attraction by about 10³⁶, which is why gravity only matters for astronomical masses.",
      "Practical payoff for revision: learn the gravitation definitions properly now and you get the electric ones nearly free later, since the sentences are word-for-word identical with charge in place of mass.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "view=graphs&confirm=grav-electric-analogy",
      steps: [
        "Display the φ–r and g–r graphs and note φ sits entirely below the axis because gravity only attracts.",
        "Use the live tangent to confirm g = −dφ/dr, the same gradient relationship that gives E = −dV/dr.",
        "Compare the 1/r shape of φ with the 1/r² shape of g, the identical pair of shapes you will meet for V and E.",
      ],
    },
    trap: "Claiming gravitational potential can be positive by over-extending the analogy with electric potential.",
  },

  // ─────────────────────────────────────────────────────────────
  // F · TRAPS
  // ─────────────────────────────────────────────────────────────
  {
    slug: "grav-trap-mgh-large-h",
    topic: "gravitation",
    section: "Traps",
    title: "ΔU = mgh only works near the surface",
    verbatim: false,
    claim:
      "*ΔU = mgh applies only where g is approximately constant*, i.e. *h ≪ R*. For large h use *ΔU = (−GMm/r_f) − (−GMm/r_i)*. Using mgh over a large height *overestimates* the change, because g is smaller up there.",
    formula: "h ≪ R: ΔU = mgh   ·   large h: ΔU = GMm(1/r_i − 1/r_f)",
    explain: [
      "The decision rule is one comparison: is h small next to R = 6400 km? A 1000 m climb is, a 1000 km climb is not. Make that comparison explicitly in your working and the method mark is yours before any arithmetic.",
      "See the size of the error. For a 3.0 kg mass raised 1000 m, mgh gives 29 kJ and the exact formula agrees. Raise it 1000 km and mgh claims 29 MJ while the correct answer is about 25 MJ, a 16% overestimate.",
      "Overestimate, not underestimate, and you should be able to say why. mgh assumes the full surface value of g all the way up, but g weakens with height, so the real work needed is less than mgh suggests.",
      "The two formulae also use different zeros. mgh measures from wherever you called the ground, −GMm/r measures from infinity. Never mix a mgh value and a −GMm/r value in the same energy equation.",
      "Anything involving satellites, orbits, escape or another planet is automatically a full-formula question. mgh is only for laboratory-scale heights on the surface of a single planet.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "tool=work&confirm=grav-trap-mgh-large-h",
      steps: [
        "Use the work-done two-marker tool for a small height above the surface and compare the reading with mgh.",
        "Now separate the markers by roughly a sixth of an Earth radius and compare again.",
        "Confirm the exact reading falls below the mgh estimate, and that the gap widens as the separation grows.",
      ],
    },
    trap: "Reaching for mgh whenever a height appears, without checking h against R.",
  },
  {
    slug: "grav-trap-orbital-mass-irrelevant",
    topic: "gravitation",
    section: "Traps",
    title: "Orbital radius and period do not depend on satellite mass",
    verbatim: false,
    claim:
      "Since *m cancels* in GMm/r² = mrω², *v, ω and T depend only on M and r*. *Two satellites with the same period must have the same radius*, whatever their masses. Doubling a satellite's mass at fixed period leaves the radius *unchanged*.",
    explain: [
      "The trap version is almost always MCQ: 'a 24-hour satellite is replaced by one of twice the mass, also with a 24-hour period, find the ratio of the new radius to the old.' The answer is 1 : 1, and the reason is that m cancelled.",
      "It feels wrong because a heavier satellite is pulled harder. It is, but it also needs proportionally more centripetal force to turn on the same circle. The two effects scale identically with m, so they cancel exactly.",
      "There is only ONE geostationary radius, for the same reason. Every geostationary satellite ever launched, from a small comms relay to a heavy weather platform, sits on the same 4.23 × 10⁷ m circle.",
      "Be careful where mass DOES matter: KE = GMm/2r, GPE = −GMm/r and TE = −GMm/2r are all proportional to m, as is the gravitational force itself. Kinematic quantities are mass-free, energy quantities are not.",
      "Answer template that scores: 'Since the satellite's mass cancels from GMm/r² = mrω², the period depends only on the orbital radius and the mass of the Earth. Same period means same radius, so the ratio is 1 : 1.'",
    ],
    prove: {
      route: "/orbits",
      params: "panel=kepler&confirm=grav-trap-orbital-mass-irrelevant",
      steps: [
        "Set an orbit and note its period, then change the satellite mass and confirm the period readout does not move.",
        "Check the point sits at the same place on the T² vs r³ line regardless of satellite mass.",
        "Now open the energy bars and confirm KE, PE and TE all DO scale with satellite mass.",
      ],
    },
    trap: "Assuming a heavier satellite needs a different radius for the same period.",
  },
  {
    slug: "grav-trap-escape-independent",
    topic: "gravitation",
    section: "Traps",
    title: "Escape velocity depends only on the planet",
    verbatim: false,
    claim:
      "*v_esc = √(2GM/r) = √(2gr)* contains *no property of the escaping object*. It is *independent of the object's mass* (m cancels) and *independent of launch direction* (energy is a scalar). It depends only on *M and r of the planet*.",
    explain: [
      "Both independences come straight out of the derivation, so quote the derivation rather than asserting the result. ½mv² = GMm/r, m cancels, therefore mass-independent. Energy is a scalar with no direction, therefore direction-independent.",
      "The direction claim surprises people. Fire straight up, or fire at 45°, and the minimum SPEED is the same, because the energy equation never mentions angle. In practice you would aim to avoid hitting the ground, but the threshold speed is unchanged.",
      "Do state the assumptions if asked: no air resistance and no help from the planet's rotation. Real launches do exploit the Earth's spin by firing eastwards from near the equator, which is why launch sites cluster there.",
      "The classic application: 'explain why the Moon has no atmosphere'. Escape speed at the Moon's surface is only about 2.4 km s⁻¹, comparable with the mean speed of gas molecules, so gas molecules escape over time. Earth's 11 km s⁻¹ is far above molecular speeds, so our atmosphere stays.",
      "It is also worth saying it is a SPEED. Calling it a velocity is standard usage, but if a question asks you to comment on the name, the point is that direction is irrelevant.",
    ],
    prove: {
      route: "/gravity-potential",
      params: "tool=launcher&confirm=grav-trap-escape-independent",
      steps: [
        "In the escape-velocity launcher, find the threshold launch speed that first gives the escape outcome.",
        "Change the projectile mass and confirm the threshold speed is exactly the same.",
        "Switch to a different planet preset and confirm the threshold DOES move, since it depends on M and r.",
      ],
    },
    trap: "Claiming a heavier rocket, or a rocket launched vertically rather than at an angle, needs a different escape speed.",
  },


  // ==========================================================
  // SUPERPOSITION — Topic 12
  // ==========================================================
  {
    slug: "sup-principle-of-superposition",
    topic: "superposition",
    section: "Principle of superposition",
    title: "Principle of superposition",
    verbatim: true,
    claim: "When two or more waves of the *same kind* meet at a point, the *resultant displacement* at that point is the *vector sum of the individual displacements* that each wave would produce at that point on its own.",
    formula: "y = y₁ + y₂ + y₃ + …   (displacements added with their signs)",
    explain: [
      "The mark-earning word is displacement. Not amplitude, not intensity, not energy. If wave 1 gives +3 mm and wave 2 gives −5 mm at that instant, the resultant is −2 mm. Signs are the whole point.",
      "Same kind matters. Sound superposes with sound, light with light, water ripples with water ripples. A sound wave and a light wave crossing at the same point do absolutely nothing to each other.",
      "It is a point-by-point, instant-by-instant rule. You apply it at one position at one moment. To draw a whole resultant waveform you repeat the addition at every position along the axis.",
      "In sketch questions, do not eyeball an average. Pick the easy positions first (where one wave is zero, where a crest sits on a crest, where a crest sits on a trough), add the ordinates there, then join them smoothly.",
      "Everything later in this topic is this single rule in different geometries. Stationary waves are superposition of two opposite-travelling waves. Interference is superposition of coherent sources. Single-slit diffraction is superposition of Huygens wavelets. Nothing new gets bolted on."
    ],
    prove: {
      route: "/superposition",
      params: "mode=pulses&confirm=sup-principle-of-superposition",
      steps: [
        "Set the mode selector to two pulses and launch them towards each other.",
        "Pause at the frame where they half overlap and read the resultant trace against the two individual traces.",
        "Check by hand that the resultant ordinate at any x equals the sum of the two dashed ordinates, signs included."
      ]
    },
    trap: "Adding amplitudes instead of instantaneous displacements, so you claim 2A everywhere instead of a resultant that varies with position and time."
  },
  {
    slug: "sup-pulses-pass-through",
    topic: "superposition",
    section: "Principle of superposition",
    title: "Pulses pass through each other unchanged",
    verbatim: false,
    claim: "While two pulses overlap their displacements add, but afterwards each pulse *carries on with its original shape, amplitude, speed and direction*. At the instant two equal and opposite pulses fully cancel, the medium is *momentarily flat but the particles are still moving*, so the energy is entirely kinetic and nothing has been destroyed.",
    explain: [
      "Waves are not billiard balls. They do not bounce off each other or lose anything in the collision. The overlap is temporary bookkeeping; each pulse is unaffected once it has passed.",
      "The flat moment scares students because it looks like energy vanished. It has not. At that instant every particle is at zero displacement but moving at maximum speed, so the whole energy is kinetic. A frame later the pulses reappear.",
      "This is exactly why the fully destructive point of an interference pattern is not a violation of conservation of energy. Energy is redistributed from the minima into the maxima, not removed.",
      "A favourite exam sketch is two pulses of the same shape but opposite sign meeting head on. Draw three frames: before, at full overlap (a flat line), and after (both pulses restored, still travelling apart).",
      "If the pulses have different shapes, the overlap frame is just the point-by-point sum, which usually looks lumpy and asymmetric. That is fine. It does not need to be a neat shape."
    ],
    prove: {
      route: "/superposition",
      params: "mode=pulses&polarity=opposite&confirm=sup-pulses-pass-through",
      steps: [
        "Choose the two-pulse mode and set the second pulse to be inverted.",
        "Step frame by frame to the full-cancellation instant and confirm the resultant trace is flat.",
        "Continue stepping and confirm both pulses re-emerge with their original height and width."
      ]
    },
    trap: "Saying the pulses are destroyed or cancel permanently, instead of saying they cancel only at that instant and then pass through unchanged."
  },
  {
    slug: "sup-resultant-amplitude-two-waves",
    topic: "superposition",
    section: "Principle of superposition",
    title: "Resultant amplitude of two waves",
    verbatim: false,
    claim: "For two waves of the *same frequency and equal amplitude A* meeting with phase difference Δφ, the resultant amplitude is *2A cos(Δφ/2)*: it is *2A when Δφ = 0* and *zero when Δφ = π*. If the amplitudes differ, the resultant runs from *A₁ + A₂ (in phase)* down to *|A₁ − A₂| (antiphase)*.",
    formula: "A_R = 2A cos(Δφ/2)   ·   in phase: A₁ + A₂   ·   antiphase: |A₁ − A₂|   ·   I ∝ A_R²",
    explain: [
      "Amplitudes add, intensities do not. Two equal sources in phase give amplitude 2A, so intensity 4I, not 2I. Examiners love this because the factor of four catches people every time.",
      "Work in amplitude first, then square at the very end to get intensity. Going the other way (adding intensities) is the single most common numerical error in this topic.",
      "The cos(Δφ/2) form is not on the formula sheet and you are not asked to derive it, but knowing it explains why intensity fades smoothly between a bright fringe and a dark fringe rather than switching abruptly.",
      "Unequal amplitudes are why contrast matters. If A₁ = 3A₂, the minima have amplitude 2A₂ rather than zero, so the dark fringes are grey rather than black and the pattern looks washed out.",
      "For the ratio-of-intensities questions, write I_max/I_min = (A₁ + A₂)²/(A₁ − A₂)². That one line usually earns the whole calculation."
    ],
    prove: {
      route: "/superposition",
      params: "mode=sines&amplitude=equal&confirm=sup-resultant-amplitude-two-waves",
      steps: [
        "Switch to the two-sines mode and set both amplitudes equal.",
        "Sweep the Δφ slider from 0 to 2π and watch the resultant amplitude readout track 2A cos(Δφ/2).",
        "Stop at Δφ = π and confirm the resultant is a flat line, then at Δφ = 2π and confirm it is back to 2A."
      ]
    },
    trap: "Adding intensities instead of amplitudes, giving 2I at a maximum instead of 4I."
  },
  {
    slug: "sup-interference-defined",
    topic: "superposition",
    section: "Interference & coherence",
    title: "Interference (definition)",
    verbatim: true,
    claim: "Interference is the *superposition of two or more coherent waves* to give a resultant wave whose amplitude is given by the *principle of superposition*, producing a *fixed pattern* of points of maximum and minimum intensity.",
    explain: [
      "The word coherent is compulsory. Superposition happens whenever any two waves meet; interference is the name for the steady, observable pattern you get only when the sources hold a constant phase relationship.",
      "The second compulsory idea is that the pattern is fixed in space. If the phase relationship drifts, the maxima and minima keep moving and the eye (or the detector) averages them into uniform brightness.",
      "Constructive interference at a point means the waves arrive in phase and the resultant amplitude is the sum. Destructive interference means they arrive in antiphase and the resultant amplitude is the difference.",
      "Interference does not create or destroy energy. It redistributes it: energy that does not appear at the minima turns up at the maxima, so the total across the pattern is unchanged.",
      "Do not describe interference as waves cancelling. Say waves superpose to give a resultant of larger or smaller amplitude. Cancelling implies destruction and reads badly to a marker."
    ],
    prove: {
      route: "/interference",
      params: "coherent=true&confirm=sup-interference-defined",
      steps: [
        "Open the two-source field with coherence on and note the fixed pattern of maxima and minima.",
        "Turn on the randomise-phase toggle and watch the screen intensity profile flatten to uniform brightness.",
        "Turn coherence back on and confirm the same fringe positions return."
      ]
    },
    trap: "Defining interference without the word coherent, which loses the mark because it then describes ordinary superposition."
  },
  {
    slug: "sup-coherence-defined",
    topic: "superposition",
    section: "Interference & coherence",
    title: "Coherence (definition)",
    verbatim: true,
    claim: "Two waves or sources are *coherent* if there is a *constant phase difference* between them. This requires them to have the *same frequency* (and hence the same wavelength in a given medium). Coherent does *not* mean in phase, and does *not* require equal amplitudes.",
    explain: [
      "Constant, not zero. Two sources with a permanent phase difference of π/2 are perfectly coherent. Students who write coherent means in phase throw away the mark.",
      "Same frequency follows automatically: if the frequencies differed, the phase difference would grow steadily with time and could not be constant.",
      "Two independent lamps, or two independent lasers, are not coherent. Light from an ordinary source undergoes a random phase change roughly every 10⁻⁸ s, so any interference pattern reshuffles far faster than the eye can follow and averages out.",
      "The standard fix is to make both beams come from the same original wave. Division of wavefront (a single slit feeding a double slit) or division of amplitude (a partly reflecting mirror) both work.",
      "Two loudspeakers wired to one signal generator are coherent because both are driven by the same oscillation. Two separate signal generators set to the same nominal frequency are not, because they drift."
    ],
    prove: {
      route: "/interference",
      params: "coherent=false&confirm=sup-coherence-defined",
      steps: [
        "Use the coherence-breaking toggle to randomise the phase of the second source.",
        "Watch the screen intensity profile lose its fringes and settle into a uniform glow.",
        "Set a fixed non-zero phase offset instead and confirm sharp fringes return, just shifted sideways."
      ]
    },
    trap: "Writing that coherent sources must be in phase, when the requirement is only a constant phase difference."
  },
  {
    slug: "sup-phase-difference-defined",
    topic: "superposition",
    section: "Interference & coherence",
    title: "Phase difference (definition)",
    verbatim: true,
    claim: "Phase difference is a measure of the *fraction of a cycle* by which one oscillation *leads or lags* another, expressed as an *angle*, where one complete cycle corresponds to *2π rad (360°)*.",
    formula: "Δφ = 2π × (fraction of a cycle) = 2π (Δt/T) = 2π (Δx/λ)",
    explain: [
      "Phase difference is an angle, so it needs rad or degrees. Writing a bare number loses the unit mark.",
      "It works both between two separate waves at one point, and between two points on the same wave. The formula is the same: convert the offset into a fraction of a cycle, then multiply by 2π.",
      "Phase differences are only defined modulo 2π. A phase difference of 3π is physically the same as π, so waves 3π apart are antiphase, not something new.",
      "In phase means Δφ = 0, 2π, 4π …, and antiphase (out of phase) means Δφ = π, 3π, 5π …. Anything between is just a partial reinforcement.",
      "When the question gives a time offset, use Δt/T. When it gives a distance along the same wave, use Δx/λ. When it gives a path difference from two sources, use path difference divided by λ."
    ],
    prove: {
      route: "/superposition",
      params: "mode=sines&confirm=sup-phase-difference-defined",
      steps: [
        "In the two-sines mode, set Δφ to π/2 with the slider and read the shift between the two curves.",
        "Confirm that shift is a quarter of a wavelength on the position axis.",
        "Set Δφ to 3π and confirm the traces look identical to Δφ = π."
      ]
    },
    trap: "Quoting a phase difference as a plain number or as a distance instead of an angle in rad or degrees."
  },
  {
    slug: "sup-path-difference-defined",
    topic: "superposition",
    section: "Interference & coherence",
    title: "Path difference (definition)",
    verbatim: true,
    claim: "Path difference is the *difference in the distances travelled* by two waves from their *respective sources* to the *point where they meet*.",
    formula: "Δ = |S₂P − S₁P|",
    explain: [
      "It is a length, so it carries a unit (m, or often expressed as a multiple of λ). Two sources, one meeting point, subtract the two distances.",
      "Path difference is what makes the phase difference at a point different from the phase difference at the sources. Two sources that start perfectly in phase can still arrive antiphase somewhere on the screen purely because one wave travelled half a wavelength further.",
      "In geometry questions the distances are usually a Pythagoras job. Draw the triangle, find both distances to 3 or 4 significant figures, then subtract. Rounding too early kills the answer because you are taking a small difference of two large numbers.",
      "Expressing the answer in wavelengths is the fastest route to the verdict. Δ = 2.0 m with λ = 1.0 m is Δ = 2λ, so constructive if the sources are in phase.",
      "For a single source plus a reflector, the two paths are the direct path and the reflected path from the same source. The same rules apply, provided you are told there is no phase change on reflection."
    ],
    prove: {
      route: "/interference",
      params: "probe=on&confirm=sup-path-difference-defined",
      steps: [
        "Drag the path-difference probe to a point off the central axis.",
        "Read the two source distances and confirm the displayed path difference is their subtraction.",
        "Move the probe until the path difference reads exactly 1.00λ and check the verdict flips to BRIGHT."
      ]
    },
    trap: "Adding the two distances, or measuring both from the same source, instead of subtracting the two source-to-point distances."
  },
  {
    slug: "sup-phase-path-link",
    topic: "superposition",
    section: "Interference & coherence",
    title: "Converting path difference to phase difference",
    verbatim: false,
    claim: "For waves that leave their sources *in phase*, the phase difference on arrival is set entirely by the path difference: *Δφ = (2π/λ) × path difference*. One whole wavelength of extra path corresponds to *2π rad*, and half a wavelength to *π rad*.",
    formula: "Δφ = (2π/λ) Δ    ·    Δ = (Δφ/2π) λ",
    explain: [
      "This is the translator between the two languages the syllabus uses. Questions about light usually speak in path difference; questions about oscillating sources usually speak in phase difference. Convert freely.",
      "The proportionality is the useful bit: phase difference is proportional to path difference, with λ setting the exchange rate. Double the path difference, double the phase difference.",
      "If the sources themselves have a phase difference φ₀, the total on arrival is Δφ = φ₀ + (2π/λ)Δ. Antiphase sources have φ₀ = π, which is exactly why their bright and dark positions swap over.",
      "Once you have Δφ, reduce it modulo 2π before judging. A path difference of 2.5λ gives 5π, which reduces to π, so destructive.",
      "In microwave and radio questions the wavelength is often centimetres or metres, so path differences of several wavelengths are common. Keep everything in the same units before dividing."
    ],
    prove: {
      route: "/superposition",
      params: "mode=translator&confirm=sup-phase-path-link",
      steps: [
        "Open the path-difference translator panel.",
        "Enter a path difference of 0.5λ and confirm the phase difference reads π rad.",
        "Enter 2.5λ and confirm it reads 5π rad, and that the reduced value shown is π rad."
      ]
    },
    trap: "Forgetting to add the sources' own phase difference, so antiphase sources are analysed as if they were in phase."
  },
  {
    slug: "sup-constructive-condition",
    topic: "superposition",
    section: "Interference & coherence",
    title: "Condition for constructive interference",
    verbatim: false,
    claim: "Constructive interference occurs where the two waves *arrive in phase*, that is *Δφ = 2nπ*. For *sources emitting in phase* this means a *path difference of nλ* (n = 0, 1, 2, …), and the resultant amplitude is the *sum of the two amplitudes*.",
    formula: "Δφ = 2nπ   ⇔   path difference = nλ   (sources in phase, n = 0, 1, 2, …)",
    explain: [
      "Always answer in two steps: state what happens to phase, then state the path condition. A good answer reads the waves meet in phase, so constructive interference occurs and a maximum is detected.",
      "The clause for sources in phase is doing real work. If the sources are antiphase, this same path difference of nλ gives destructive interference instead.",
      "n = 0 is the central maximum, sitting on the perpendicular bisector of the two sources where both paths are equal. It is a maximum for every wavelength, which is why the central grating fringe is white.",
      "Name the observable to match the wave type. Light gives a bright fringe, sound gives a loud sound, water gives a large-amplitude ripple, microwaves give a maximum reading on the detector or a strong signal.",
      "Do not say the waves add to give double the amplitude unless the amplitudes really are equal. Safer phrasing: the resultant amplitude is the sum of the individual amplitudes, so the intensity is a maximum."
    ],
    prove: {
      route: "/interference",
      params: "probe=on&target=constructive&confirm=sup-constructive-condition",
      steps: [
        "Drag the path-difference probe along the screen until the readout shows an integer number of wavelengths.",
        "Confirm the verdict panel reads BRIGHT and the intensity profile shows a peak at that position.",
        "Repeat for 2λ and 3λ and check each lands on a peak."
      ]
    },
    trap: "Quoting path difference = nλ without stating that the sources must be in phase, so the antiphase case is answered wrongly."
  },
  {
    slug: "sup-destructive-condition",
    topic: "superposition",
    section: "Interference & coherence",
    title: "Condition for destructive interference",
    verbatim: false,
    claim: "Destructive interference occurs where the two waves *arrive in antiphase*, that is *Δφ = (2n + 1)π*. For *sources emitting in phase* this means a *path difference of (n + ½)λ* (n = 0, 1, 2, …), and the resultant amplitude is the *difference of the two amplitudes*, which is zero if they are equal.",
    formula: "Δφ = (2n + 1)π   ⇔   path difference = (n + ½)λ   (sources in phase)",
    explain: [
      "Half-integer multiples: 0.5λ, 1.5λ, 2.5λ and so on. A path difference of exactly 1λ or 2λ is constructive, never destructive.",
      "The first minimum (n = 0) sits at 0.5λ, so a path difference of half a wavelength is the closest destructive point to the centre. There is no destructive point at zero path difference.",
      "Say resultant amplitude is the difference of the amplitudes, not resultant is zero, unless you have been told the amplitudes are equal. Real double-slit and speaker setups rarely give perfect cancellation.",
      "For antiphase sources everything flips: path difference nλ becomes destructive and (n + ½)λ becomes constructive. Check the wording of the stem before you commit.",
      "Convert to wavelengths early. A path difference of 1.0 m with λ = 2.0 m is 0.5λ, which is destructive, and you can say so in one line without any further working."
    ],
    prove: {
      route: "/interference",
      params: "probe=on&target=destructive&confirm=sup-destructive-condition",
      steps: [
        "Drag the path-difference probe until the readout shows 0.5λ.",
        "Confirm the verdict reads DARK and the intensity profile shows a minimum there.",
        "Step out to 1.5λ and 2.5λ and confirm both are also minima, while 1.0λ and 2.0λ are maxima."
      ]
    },
    trap: "Using nλ/2 for destructive interference, which wrongly includes the whole-number multiples that are actually maxima."
  },
  {
    slug: "sup-conditions-observable-fringes",
    topic: "superposition",
    section: "Interference & coherence",
    title: "Conditions for observable two-source fringes",
    verbatim: true,
    claim: "To observe a steady two-source interference pattern: (1) the sources must be *coherent*, that is have a *constant phase difference* and therefore the same frequency; (2) the waves must be of the *same type and must overlap* in the region of observation; (3) the amplitudes should be *approximately equal*, for good contrast; (4) for electromagnetic waves, they must be *unpolarised or polarised in the same plane*. For light in particular the *slit separation must be small enough* that the fringes are wide enough to see.",
    explain: [
      "Coherence is the condition that actually decides whether a pattern exists. The others decide whether you can see it clearly, which is why the question usually says observed fringes rather than interference.",
      "Amplitude matching controls contrast. Equal amplitudes give completely dark minima. If one slit is partly covered, the bright fringes dim slightly and the dark fringes become grey, so contrast falls even though the spacing is unchanged.",
      "The polarisation condition only bites for transverse waves. Two beams polarised at 90° to each other superpose but produce no intensity variation, so no fringes. Never quote this condition for sound.",
      "Overlap sounds trivial until you meet the question where the two beams have diverged so far apart that they no longer share a region of space. No overlap, no pattern.",
      "For light, if a is too large then x = λD/a becomes microscopically small and the fringes merge. This is why you cannot do Young's experiment with two slits a centimetre apart. Sources must also be separated by more than one wavelength."
    ],
    prove: {
      route: "/interference",
      params: "coherence=toggle&amplitude=unequal&confirm=sup-conditions-observable-fringes",
      steps: [
        "Start with coherent, equal-amplitude sources and note the high-contrast fringes on the screen intensity profile.",
        "Use the coherence-breaking toggle to randomise phase and watch the fringes disappear.",
        "Restore coherence but reduce the second source amplitude, and confirm the minima lift off zero so contrast drops while spacing stays the same."
      ]
    },
    trap: "Listing polarisation as a condition for sound waves, which are longitudinal and cannot be polarised."
  },
  {
    slug: "sup-stationary-wave-defined",
    topic: "superposition",
    section: "Stationary waves",
    title: "Stationary wave (definition)",
    verbatim: true,
    claim: "A stationary (standing) wave is formed by the *superposition of two progressive waves of the same type, amplitude, frequency and speed* (hence the same wavelength) travelling *along the same line in opposite directions*.",
    explain: [
      "Five conditions and every one is examined: same type, same amplitude, same frequency, same speed, opposite directions along the same line. Miss one and you lose a mark.",
      "Same amplitude is the one people drop. If the amplitudes differ, the nodes never reach zero and what you get is a partial stationary wave, not a proper one.",
      "In practice the second wave is almost always the reflection of the first. That is why every real demonstration in this topic (string, pipe, microwave and reflector) is a source plus a boundary.",
      "The frequency of the stationary wave equals that of the component progressive waves. The wavelength of the stationary wave is also that of the components, which is why node spacing is λ/2 and not λ.",
      "Do not say the wave stands still because it has no speed. Say the wave profile does not propagate, so no net energy is transported along the medium."
    ],
    prove: {
      route: "/stationary-waves",
      params: "mode=graphical&confirm=sup-stationary-wave-defined",
      steps: [
        "Open the graphical formation view showing the two component progressive waves.",
        "Confirm the two components have equal amplitude, equal wavelength and opposite travel directions.",
        "Play the animation and watch the resultant envelope stay fixed in position while the components keep moving."
      ]
    },
    trap: "Omitting equal amplitude from the list of conditions, which is the mark most often lost on this definition."
  },
  {
    slug: "sup-graphical-formation",
    topic: "superposition",
    section: "Stationary waves",
    title: "Formation by the graphical method",
    verbatim: false,
    claim: "Draw the two opposite-travelling waves at *t = 0, T/8, T/4, 3T/8, T/2* and add them point by point. At *t = 0 and t = T/2* the components coincide and the resultant has *twice the amplitude*; at *t = T/4 and 3T/4* the components are *exactly antiphase everywhere* and the resultant is *zero at every position*. The positions of the *zeros never move*, and these fixed zeros are the *nodes*.",
    explain: [
      "The method is mechanical: shift one wave a distance λ/8 to the right and the other λ/8 to the left for each T/8 step, then add ordinates. Do not try to guess the resultant.",
      "The moment everyone misreads is t = T/4. The whole string is flat, so students conclude the stationary wave has vanished. It has not. Every particle is passing through equilibrium at maximum speed, and a moment later the pattern reappears inverted.",
      "The give-away that this is stationary and not progressive is that the zero crossings sit at the same x for every frame. In a progressive wave the zeros march along.",
      "When you sketch the finished stationary wave, draw the two extreme profiles (solid and dashed) forming the envelope, and mark N and A on the axis. Markers want the envelope, not one snapshot.",
      "Take the wavelength from the component waves, not from the envelope. Each loop of the envelope is only half a wavelength wide."
    ],
    prove: {
      route: "/stationary-waves",
      params: "mode=graphical&snap=T/4&confirm=sup-graphical-formation",
      steps: [
        "Use the time snap buttons to step through t = 0, T/8, T/4, 3T/8, T/2.",
        "At t = T/4 confirm the resultant trace is completely flat while the two components are still drawn and still moving.",
        "Step back to t = 0 and confirm the same zero positions are unchanged in every frame."
      ]
    },
    trap: "Concluding the stationary wave has disappeared at the flat instant, instead of saying every particle is momentarily at zero displacement but moving at maximum speed."
  },
  {
    slug: "sup-nodes-antinodes",
    topic: "superposition",
    section: "Stationary waves",
    title: "Nodes and antinodes (definitions)",
    verbatim: true,
    claim: "A *node* is a point on a stationary wave where the *amplitude is zero*; the two component waves always arrive there *in antiphase*. An *antinode* is a point where the *amplitude is a maximum* (equal to twice the amplitude of one component wave); the two component waves always arrive there *in phase*.",
    explain: [
      "Amplitude, not displacement. A node is not a point that happens to be at zero displacement right now. It is a point whose amplitude is permanently zero, so the particle there is always at rest.",
      "Every other particle on the stationary wave does oscillate. The amplitude simply varies with position, from zero at the nodes up to 2a at the antinodes.",
      "The phase explanation is what earns the second mark. At a node the path difference from the two component waves is always a half-integer number of wavelengths; at an antinode it is always a whole number.",
      "Boundaries fix where nodes go. A fixed end of a string and a closed end of a pipe must be displacement nodes; a free end of a string and an open end of a pipe must be displacement antinodes.",
      "For sound in a pipe, a displacement node is a pressure antinode and vice versa. That is why the microphone in a resonance tube picks up the loudest signal at the closed end where the air is not moving."
    ],
    prove: {
      route: "/stationary-waves",
      params: "system=string&n=3&markers=on&confirm=sup-nodes-antinodes",
      steps: [
        "Select the string system and mode n = 3 so three loops are visible.",
        "Turn on the N and A markers and confirm the marked nodes never move while the antinodes swing through the largest displacement.",
        "Place the probe exactly on a node and confirm the displacement readout stays at zero for a full cycle."
      ]
    },
    trap: "Defining a node as a point of zero displacement, which is true of every particle twice a cycle. It must be zero amplitude."
  },
  {
    slug: "sup-node-spacing",
    topic: "superposition",
    section: "Stationary waves",
    title: "Node and antinode spacing",
    verbatim: false,
    claim: "Adjacent *nodes* are *λ/2* apart, and so are adjacent *antinodes*. A node and the *next* antinode are *λ/4* apart. Here λ is the wavelength of the *component progressive waves*, so *λ = 2 × (node-to-node distance)*.",
    formula: "N–N = A–A = λ/2   ·   N–A = λ/4   ·   v = fλ = f × 2(N–N)",
    explain: [
      "This one relation carries most of the numerical marks in stationary waves. Measure a node-to-node distance, double it to get λ, then use v = fλ.",
      "Measure across several loops and divide, not just one gap. If a detector passes through 20 antinodes over 1.90 m, that is 10 wavelengths, so λ = 0.190 m. Averaging over many gaps kills the reading error.",
      "The factor of two exists because the two component waves are moving in opposite directions, so their relative phase changes twice as fast with position as it would for one wave alone.",
      "Adjacent-node distance and loop length are the same thing. One loop of the envelope is half a wavelength, which is why a fundamental on a string of length L has λ = 2L.",
      "The wavelength you get is that of the progressive waves. Saying the stationary wave has wavelength equal to the node spacing is wrong and is punished."
    ],
    prove: {
      route: "/stationary-waves",
      params: "system=string&n=4&brackets=on&confirm=sup-node-spacing",
      steps: [
        "Select the string system with mode n = 4 and switch on the measurement brackets.",
        "Read the N–N bracket and confirm it equals half the wavelength shown for the component waves.",
        "Read the N–A bracket and confirm it is exactly half of the N–N value."
      ]
    },
    trap: "Taking the distance between adjacent nodes as a whole wavelength, which halves every speed and frequency you calculate."
  },
  {
    slug: "sup-phase-across-nodes",
    topic: "superposition",
    section: "Stationary waves",
    title: "Phase within and across loops",
    verbatim: false,
    claim: "All particles *between two adjacent nodes* oscillate *in phase* with each other, reaching their extremes and passing through equilibrium at the *same instant*, although their *amplitudes differ*. Particles in *adjacent loops* oscillate in *antiphase*, that is *π rad out of phase*.",
    explain: [
      "This is the fastest way to tell a stationary wave from a progressive wave on a diagram. In a progressive wave, phase changes continuously with position. In a stationary wave, phase only takes two values, and it flips as you cross a node.",
      "Only two answers are ever possible in an exam: 0 rad or π rad. Count how many nodes lie between the two points. Even number of nodes means in phase, odd number means antiphase.",
      "In phase does not mean equal amplitude. Two particles in the same loop, one near the node and one at the antinode, move together but with very different sizes of swing. Students confuse the two constantly.",
      "The reason for the flip is the sign of the envelope. The standing-wave amplitude term changes sign every half wavelength, so particles on either side of a node are always moving in opposite directions.",
      "A neat way to see it: pick the instant of maximum displacement and look at the snapshot. Particles in one loop are all above the axis while all those in the next loop are below it."
    ],
    prove: {
      route: "/stationary-waves",
      params: "system=string&n=3&probe=cross-node&confirm=sup-phase-across-nodes",
      steps: [
        "Select the string with mode n = 3 and place the two probes inside the same loop.",
        "Confirm the phase readout says 0 rad and both traces peak at the same instant.",
        "Drag one probe across a node into the next loop and confirm the readout jumps to π rad with the traces mirrored."
      ]
    },
    trap: "Saying particles between adjacent nodes have the same amplitude because they are in phase. Same phase, different amplitude."
  },
  {
    slug: "sup-stationary-vs-progressive",
    topic: "superposition",
    section: "Stationary waves",
    title: "Stationary versus progressive waves",
    verbatim: false,
    claim: "Stationary wave: *wave profile does not move*, *no net energy transported*, amplitude *varies with position from zero at nodes to maximum at antinodes*, particles in a loop are *in phase* and adjacent loops *antiphase*, adjacent nodes *λ/2* apart. Progressive wave: profile *moves with the wave speed*, energy *is transported in the direction of propagation*, *every particle has the same amplitude*, particles within one wavelength have *continuously varying phase*, adjacent in-phase particles are *λ* apart. Both have the *same frequency* as the component waves.",
    explain: [
      "Answer this as a table, one row per property. Markers award per compared pair, and a wall of prose usually misses one of them.",
      "Energy is the row people fumble. Say no net energy is transported along the stationary wave, because energy still sloshes between kinetic and potential within each loop. Saying it carries no energy at all is wrong.",
      "Amplitude is the strongest discriminator on a diagram. Uniform amplitude with a moving profile means progressive. Fixed zeros and varying amplitude means stationary.",
      "Frequency is a trap because it is the same for both. Never write that stationary waves have a different frequency from the progressive waves that form them.",
      "The wavelength row is worth memorising in the comparative form: for a stationary wave the distance between adjacent nodes is λ/2, while for a progressive wave the distance between adjacent particles in phase is λ."
    ],
    prove: {
      route: "/stationary-waves",
      params: "compare=progressive&confirm=sup-stationary-vs-progressive",
      steps: [
        "Run the graphical formation view and watch one component wave travelling while the resultant envelope stays put.",
        "Use the probe to compare the amplitude at two positions on the component wave (equal) and at two positions on the resultant (different).",
        "Check the frequency readout is identical for the component wave and the stationary wave."
      ]
    },
    trap: "Claiming a stationary wave carries no energy, instead of no net energy transfer along the wave."
  },
  {
    slug: "sup-string-harmonics",
    topic: "superposition",
    section: "Stationary waves",
    title: "Stationary waves on a stretched string",
    verbatim: false,
    claim: "A string fixed at both ends must have a *node at each end*, so *L = n(λ/2)*. This gives *λₙ = 2L/n* and *fₙ = nv/2L = n f₁*, with *all* harmonics n = 1, 2, 3, … present. The *fundamental (first harmonic)* is a single loop with λ = 2L.",
    formula: "λₙ = 2L/n   ·   fₙ = nv/(2L) = n f₁   ·   v = √(T/μ)",
    explain: [
      "Start every one of these questions by drawing the loops and marking the boundary conditions. Node at each fixed end, then fit a whole number of loops between them. The algebra falls out of the picture.",
      "All harmonics are allowed here, so the series is f₁, 2f₁, 3f₁, 4f₁ …. Do not carry the closed-pipe odd-only rule across to strings.",
      "Watch the naming. The nth harmonic is the (n − 1)th overtone. The second harmonic and the first overtone are the same thing, and questions switch between the two languages deliberately.",
      "v = √(T/μ) is not on the 9749 formula sheet as a required equation, but you should know that tightening the string or using a lighter string raises v and therefore raises every resonant frequency. Changing frequency does not change v.",
      "Number the loops, not the nodes. A string in its third harmonic has three loops and four nodes including the two ends."
    ],
    prove: {
      route: "/stationary-waves",
      params: "system=string&n=1&confirm=sup-string-harmonics",
      steps: [
        "Select the 3D string and step the mode selector through n = 1 to n = 5.",
        "Confirm every integer mode exists and that mode n always shows exactly n loops with a node at each end.",
        "Check that the frequency readout for each mode is n times the n = 1 value."
      ]
    },
    trap: "Counting loops as wavelengths, giving λ = L for the fundamental instead of λ = 2L."
  },
  {
    slug: "sup-open-pipe-harmonics",
    topic: "superposition",
    section: "Stationary waves",
    title: "Stationary waves in an open pipe",
    verbatim: false,
    claim: "A pipe open at *both* ends has a *displacement antinode at each end*, so *L = n(λ/2)*, giving *λₙ = 2L/n* and *fₙ = nv/2L = n f₁* with *all* harmonics present. The fundamental has *one node at the centre* and λ = 2L.",
    formula: "λₙ = 2L/n   ·   fₙ = nv/(2L) = n f₁   (n = 1, 2, 3, …)",
    explain: [
      "The boundary condition is the only thing that differs from the string, and it inverts: antinodes at the ends rather than nodes. The mathematics comes out identical, so an open pipe and a string of the same length have the same harmonic series.",
      "The physical reason for the antinode is that air molecules at an open end are free to move, and the pressure there is fixed at atmospheric. Free to move means large displacement, so a displacement antinode and a pressure node.",
      "The reflection is easy to forget. Even though nothing solid is there, a sound wave partially reflects at an open end because of the sudden change in the medium's effective cross-section, and it is that reflected wave which forms the stationary wave.",
      "Sketching in displacement is fine and expected, but add a note that sound is longitudinal and the transverse-looking graph only shows the amplitude of the longitudinal vibration.",
      "Count the loops carefully. An open pipe in its third harmonic holds three half-wavelengths, so it has three loops, four antinodes (two of them at the open ends) and three nodes inside."
    ],
    prove: {
      route: "/stationary-waves",
      params: "system=open-pipe&n=1&confirm=sup-open-pipe-harmonics",
      steps: [
        "Select the 3D open pipe and set the mode selector to n = 1.",
        "Confirm antinodes are drawn at both open ends with one node at the centre.",
        "Step up through n = 2 to n = 5 and confirm every integer mode is available, unlike the closed pipe."
      ]
    },
    trap: "Putting nodes at the open ends by copying the string diagram, which halves every wavelength you calculate."
  },
  {
    slug: "sup-closed-pipe-harmonics",
    topic: "superposition",
    section: "Stationary waves",
    title: "Stationary waves in a closed pipe (odd harmonics only)",
    verbatim: false,
    claim: "A pipe closed at one end has a *displacement node at the closed end* and a *displacement antinode at the open end*, so *L = (2n − 1)λ/4*. This gives *λ = 4L/(2n − 1)* and *f = (2n − 1)v/4L*, so *only the odd harmonics exist* (f₁, 3f₁, 5f₁ …). The fundamental is *λ = 4L*, exactly *one octave below* an open pipe of the same length.",
    formula: "λ = 4L/(2n − 1)   ·   f = (2n − 1) v/(4L)   ·   odd harmonics only",
    explain: [
      "The odd-only result is not a rule to memorise, it is forced by the geometry. You need a node at one end and an antinode at the other, and the shortest such pattern is a quarter of a wavelength. Every extra half wavelength you add keeps the pattern legal, hence quarter, three-quarters, five-quarters and so on.",
      "So there is no second harmonic and no fourth harmonic in a closed pipe. If a question offers you a frequency of exactly 2f₁ for a closed pipe, it is wrong.",
      "Careful with overtone numbering: the first overtone of a closed pipe is the third harmonic, at 3f₁, not 2f₁. This is the single most common closed-pipe mistake.",
      "A closed pipe of length L sounds an octave lower than an open pipe of the same length, because 4L is twice 2L. That is why closing off a pipe on a wind instrument drops the pitch so dramatically.",
      "For sound, the closed end is a displacement node but a pressure antinode, which is why the pressure variation is largest exactly where the air is not moving."
    ],
    prove: {
      route: "/stationary-waves",
      params: "system=closed-pipe&n=1&confirm=sup-closed-pipe-harmonics",
      steps: [
        "Select the 3D closed pipe and set the mode selector to n = 1, confirming a node at the closed end and an antinode at the open end.",
        "Try to select the even harmonics and confirm the mode selector skips them as impossible.",
        "Step to the next available mode and confirm it is the third harmonic at 3f₁, with λ = 4L/3."
      ]
    },
    trap: "Calling the first overtone of a closed pipe the second harmonic at 2f₁, when it is the third harmonic at 3f₁."
  },
  {
    slug: "sup-end-correction",
    topic: "superposition",
    section: "Stationary waves",
    title: "End correction",
    verbatim: false,
    claim: "The displacement antinode at an open end actually lies a *short distance c beyond the physical end* of the pipe, so the *effective length* is *L + c* for a pipe with one open end and *L + 2c* for a pipe open at both ends. The correction is *eliminated* by taking the *difference between two successive resonance lengths*, which is exactly *λ/2*.",
    formula: "closed: L + c = (2n − 1)λ/4   ·   open: L + 2c = nλ/2   ·   L₂ − L₁ = λ/2",
    explain: [
      "The air just outside the open end is still being pushed around by the vibration, so the antinode does not sit exactly at the rim. c is typically a few per cent of the pipe length and depends on the pipe radius.",
      "The exam use is almost always experimental. A resonance tube gives its first loud sound at L₁ and its next at L₂. Do not set L₁ = λ/4, because that ignores c. Instead use L₂ − L₁ = λ/2, which cancels c completely, and then v = fλ.",
      "Once you have λ from the difference, you can go back and find c from the first resonance: c = λ/4 − L₁. That is the standard second part of the question.",
      "A worked example worth memorising: f = 250 Hz, resonances at 0.30 m and 0.96 m. Then λ/2 = 0.66 m, λ = 1.32 m, v = 330 m s⁻¹, and c = 0.33 − 0.30 = 0.03 m.",
      "If a question says assume end corrections are negligible, then and only then may you use L = λ/4 directly."
    ],
    trap: "Using the first resonance length as exactly λ/4, which builds the end correction straight into your value for the speed of sound.",
    prove: {
      route: "/stationary-waves",
      params: "confirm=sup-end-correction",
      steps: [
        "Open the resonance-tube mode and set a driving frequency",
        "Slide the air-column length until it resonates, and mark that length; do it again for the next resonance",
        "Read λ = 2(L₂ − L₁) and check it against λ = v/f — they agree even though c was never measured",
        "Now compare the naive λ = 4L₁ answer: it is wrong, and the lab shows by what percentage",
        "The tube also reports c = (L₂ − 3L₁)/2, and the antinode is drawn sitting outside the pipe mouth",
      ],
    },
  },
  {
    slug: "sup-microwave-demo",
    topic: "superposition",
    section: "Stationary waves",
    title: "Demonstrating stationary waves with microwaves",
    verbatim: false,
    claim: "A microwave transmitter faces a *metal reflector*. The reflected wave has the *same type, amplitude, frequency and speed* as the incident wave but travels in the *opposite direction* along the same line, so they superpose to form a *stationary wave*. Moving a small *detector* along the line between them gives *alternating maxima and minima*; the distance between *adjacent minima is λ/2*, and *f = c/λ*.",
    formula: "λ = 2 × (distance between adjacent minima)   ·   c = fλ, c = 3.00 × 10⁸ m s⁻¹",
    explain: [
      "This is the cleanest of the three required demonstrations because you can see the geometry: one source, one mirror, one probe between them.",
      "Describe it in the mark-scheme order. First say the metal plate reflects the wave, second say the reflected wave has the same amplitude, frequency and speed but opposite direction, third say superposition of the two forms the stationary wave, fourth say the detector locates the nodes and antinodes.",
      "Measure across several minima and divide. Individual minima are broad and easy to misplace, so quoting λ from a single gap gives a poor value.",
      "Because microwaves are electromagnetic, you get the frequency for free from c = fλ. A typical lab microwave has λ around 3 cm, giving f around 10 GHz.",
      "Language matters here. Do not write bright and dark or loud and soft for microwaves. Write maximum and minimum detector reading, or strong and weak signal."
    ],
    prove: {
      route: "/stationary-waves",
      params: "system=string&brackets=on&probe=on&confirm=sup-microwave-demo",
      steps: [
        "Use the graphical formation view to confirm that a wave plus its opposite-travelling reflection gives a fixed node pattern.",
        "Switch on the measurement brackets and confirm adjacent nodes are λ/2 apart, which is exactly what the microwave detector measures.",
        "Move the probe along the axis and confirm the amplitude readout cycles between zero and maximum, matching the detector's minima and maxima."
      ]
    },
    trap: "Writing bright and dark fringes for a microwave stationary wave instead of maximum and minimum detector readings."
  },
  {
    slug: "sup-string-demo",
    topic: "superposition",
    section: "Stationary waves",
    title: "Demonstrating stationary waves on a stretched string",
    verbatim: false,
    claim: "A string runs from a *mechanical vibrator* over a *pulley* to a hanging mass that sets the tension. A *node exists at the pulley because the string is fixed there*, and *approximately at the vibrator because its amplitude of vibration is very small* compared with that of an antinode. Observable stationary waves only appear at *resonance*, when *L = n(λ/2) = n(v/2f)*, so you must adjust either the *frequency* of the vibrator or the *length* of the string.",
    formula: "L = n(λ/2) = n v/(2f)   with v = √(T/μ) fixed by the load",
    explain: [
      "The pulley node answer is short: the string cannot move where it is held, so its amplitude there is zero. Do not overwrite it.",
      "The vibrator node answer needs the comparison. The vibrator does move, so it is not a true node. Say its amplitude is very small compared with the antinode amplitude, so it is effectively a node.",
      "For the adjust f or L question the logic is: the load fixes the tension, so v is constant; a stationary wave needs a whole number of half wavelengths to fit the length; λ = v/f; therefore only certain (f, L) combinations satisfy the condition. Off resonance the reflected waves do not reinforce and the amplitude stays tiny.",
      "Changing the frequency does not change the wave speed on the string. Only changing the tension or swapping the string for a different mass per unit length does that. Students routinely get this backwards.",
      "The tell-tale in the lab is that the amplitude grows dramatically as you creep up on a resonant frequency and collapses again as you pass it. That is resonance, not a change in wave speed."
    ],
    prove: {
      route: "/stationary-waves",
      params: "system=string&n=2&confirm=sup-string-demo",
      steps: [
        "Select the string system and step the mode selector across n = 1 to n = 5.",
        "Confirm that only these discrete modes give a clean node-and-loop pattern with a node forced at each end.",
        "Read the frequency for each mode and confirm it goes as n v/2L, so a fixed length only resonates at a discrete set of frequencies."
      ]
    },
    trap: "Saying the wave speed on the string changes when you change the vibrator frequency. Tension and mass per unit length set the speed."
  },
  {
    slug: "sup-air-column-demo",
    topic: "superposition",
    section: "Stationary waves",
    title: "Demonstrating stationary waves in an air column",
    verbatim: false,
    claim: "A loudspeaker of *fixed frequency* is held over a tube whose *effective air column length is varied* by a plunger or by raising the water level. A *loud sound* is heard whenever *resonance* occurs, first at *L₁ ≈ λ/4*, next at *L₂ ≈ 3λ/4*, so *L₂ − L₁ = λ/2* and the *speed of sound is v = fλ = 2f(L₂ − L₁)*. A *node forms at the closed end* and an *antinode at the open end*.",
    formula: "v = fλ = 2f (L₂ − L₁)",
    explain: [
      "Two ways to run it and both are examined. Either fix the length and sweep the frequency, or fix the frequency and slide the plunger. The resonance-tube version fixes f and varies L, which is the safer one to describe.",
      "Use the difference of the two resonance lengths, never a single length, because that difference is exactly λ/2 and cancels the end correction automatically.",
      "The loud sound is the observable. Say the amplitude of vibration of the air column becomes large at resonance, so a much louder sound is heard, and the sound dies away again on either side.",
      "Removing the plunger turns it into a both-ends-open pipe with antinodes at each end, which changes the harmonic series to all integers. Questions do sometimes switch mid-way.",
      "The physical reason for the closed-end node is that the air at a rigid surface cannot be displaced along the tube. The open-end antinode exists because air there is free to move."
    ],
    prove: {
      route: "/stationary-waves",
      params: "system=closed-pipe&n=1&brackets=on&confirm=sup-air-column-demo",
      steps: [
        "Select the closed pipe with mode n = 1 and confirm the pattern is a quarter of a wavelength with a node at the closed end.",
        "Step to the next available mode and confirm it is three quarters of a wavelength.",
        "Read the N–N bracket and confirm the extra length added between the two modes is λ/2, which is the quantity the resonance tube measures."
      ]
    },
    trap: "Using the first resonance length alone as λ/4 rather than taking the difference of two resonance lengths, which leaves the end correction in your answer."
  },
  {
    slug: "sup-diffraction-defined",
    topic: "superposition",
    section: "Diffraction",
    title: "Diffraction (definition)",
    verbatim: true,
    claim: "Diffraction is the *spreading of a wave* into the region beyond an obstacle, or after it passes through an *aperture*, so that the wave *does not travel only in straight lines*. The *wavelength, frequency and speed are unchanged*; only the *shape of the wavefronts* changes.",
    explain: [
      "Spreading, not bending in the refraction sense. Refraction changes speed and wavelength. Diffraction changes neither, which is exactly why examiners test the two together.",
      "Explain it with Huygens if a why is asked. Every point on the wavefront in the aperture acts as a source of secondary wavelets; the envelope of those wavelets curves at the edges because the wavelets beyond the aperture have been removed.",
      "The everyday example the syllabus likes is hearing someone around a corner without seeing them. Sound has a wavelength of about a metre, comparable with a doorway, so it spreads widely. Light has a wavelength of 5 × 10⁻⁷ m, far smaller than the doorway, so it barely spreads.",
      "That comparison is the whole of the answer to why do we not see diffraction of light every day. It is a wavelength-to-aperture ratio argument, nothing else.",
      "Diffraction happens at every aperture, including at each slit of a double slit and at the lens of every telescope. That is why the double-slit pattern sits inside a single-slit envelope and why telescopes have a resolution limit."
    ],
    prove: {
      route: "/diffraction",
      params: "mode=ripple&gap=narrow&confirm=sup-diffraction-defined",
      steps: [
        "Open the ripple tank view and set the gap width to narrow.",
        "Confirm the wavefronts fan out into the region beyond the barrier instead of continuing straight.",
        "Check the wavelength readout is identical before and after the gap."
      ]
    },
    trap: "Saying the wavelength decreases after passing through a narrow gap. Diffraction leaves λ, f and v unchanged."
  },
  {
    slug: "sup-ripple-tank-gaps",
    topic: "superposition",
    section: "Diffraction",
    title: "Ripple tank: wide gap versus narrow gap",
    verbatim: false,
    claim: "In a ripple tank with a straight-wave generator, a *wide gap (b ≫ λ)* lets the wavefronts pass through *still almost straight*, with *slight curving only at the edges* and a clear shadow region either side. A *narrow gap (b ≈ λ)* produces *almost semicircular wavefronts spreading through the whole region* beyond the barrier. In both cases the *wavelength is unchanged*.",
    formula: "spreading is significant when b ≈ λ; negligible when b ≫ λ",
    explain: [
      "Two diagrams, one sentence each. Wide gap: straight wavefronts continue as a beam of about the gap width, curving only near the two edges. Narrow gap: circular wavefronts centred on the gap, filling the space behind.",
      "The controlling quantity is the ratio b/λ, not b alone. A 3 cm gap is wide for light and narrow for sound. Always frame your answer as a comparison.",
      "When you draw it, the spacing of the wavefronts after the gap must be identical to the spacing before. Drawing them closer together after the gap is the classic sketch error and it is heavily penalised.",
      "The intensity falls as the wave spreads, because the same energy is now spread over a wider region. So the narrow gap gives more spreading but a dimmer, lower-amplitude wave.",
      "In the tank you change the ratio either by moving the barriers closer together or by changing the frequency of the dipper, which changes λ since the water depth fixes the speed."
    ],
    prove: {
      route: "/diffraction",
      params: "mode=ripple&confirm=sup-ripple-tank-gaps",
      steps: [
        "In the ripple tank view, set the gap much wider than the wavelength and note the b/λ verdict and the near-straight wavefronts.",
        "Narrow the gap until b ≈ λ and watch the wavefronts become semicircular.",
        "Confirm the wavefront spacing readout is unchanged between the two cases."
      ]
    },
    trap: "Drawing the diffracted wavefronts with a shorter wavelength or a different spacing after the gap."
  },
  {
    slug: "sup-single-slit-minimum",
    topic: "superposition",
    section: "Diffraction",
    title: "First minimum of single-slit diffraction",
    verbatim: false,
    claim: "For a single slit of width *b*, the *first diffraction minimum* lies at the angle given by *sin θ = λ/b*. The mth minimum is at *sin θ = mλ/b*. The result comes from splitting the wavefront in the slit into *two halves* so that every wavelet in the top half is cancelled by a partner *b/2 below it* with a path difference of *λ/2*.",
    formula: "sin θ = λ/b   (first minimum)   ·   sin θₘ = mλ/b,  m = 1, 2, 3, …",
    explain: [
      "Notice this equation gives a minimum, while d sin θ = nλ for a grating gives a maximum. Same-looking algebra, opposite meaning. Label which one you are using every time.",
      "The pairing argument is the derivation the syllabus expects if asked. Divide the slit into two halves of width b/2. Pair each point in the upper half with the point b/2 below it. If those pairs differ by λ/2 they cancel, and since every point is in some pair, the whole slit cancels. That gives (b/2) sin θ = λ/2, hence sin θ = λ/b.",
      "Narrower slit, wider pattern. Since sin θ = λ/b, halving b doubles sin θ, so the central maximum spreads out. This inverse relationship is the point of nearly every single-slit exam question.",
      "The secondary maxima between the minima are much dimmer, under 5% of the central peak for the first one, and they get narrower as well as fainter.",
      "Small angles are usual for light, so sin θ ≈ tan θ = y/D can be used. For a very narrow slit, or for sound and microwaves, angles can be large and you must keep the sine."
    ],
    prove: {
      route: "/diffraction",
      params: "mode=single-slit&confirm=sup-single-slit-minimum",
      steps: [
        "Switch to the single-slit sinc² pattern and read off the angle of the first zero of intensity.",
        "Compare it with the predicted sin θ = λ/b value shown alongside.",
        "Halve the slit width b and confirm the first minimum moves out to roughly double the angle."
      ]
    },
    trap: "Treating sin θ = λ/b as the position of a maximum, when it locates the first minimum."
  },
  {
    slug: "sup-central-maximum-width",
    topic: "superposition",
    section: "Diffraction",
    title: "Width of the single-slit central maximum",
    verbatim: false,
    claim: "The central maximum runs from the first minimum on one side to the first minimum on the other, so its *angular width is 2λ/b* and its *width on a screen a distance D away is approximately 2λD/b*. It is *twice as wide* as each secondary maximum and *much brighter*.",
    formula: "half-width: sin θ₁ = λ/b   ·   full width on screen ≈ 2λD/b",
    explain: [
      "The factor of two is the whole trap. sin θ = λ/b gives one edge only. Doubling is needed for the full width, and it is the most common lost mark in this section.",
      "Worked pattern: λ = 580 nm, b = 0.310 mm, D = 2.00 m gives sin θ₁ = 1.87 × 10⁻³, so the half-width on the screen is 3.74 mm and the full central maximum is about 7.5 mm across.",
      "The secondary maxima are only λD/b wide because they sit between consecutive minima that are λD/b apart. That is why the central peak stands out so clearly.",
      "Everything scales inversely with b. A narrower slit gives a wider and dimmer central maximum, because less light gets through and it is spread over a larger area.",
      "With white light the central maximum stays white in the middle but its edges show colour, because the red minima lie further out than the violet ones."
    ],
    prove: {
      route: "/diffraction",
      params: "mode=single-slit&measure=width&confirm=sup-central-maximum-width",
      steps: [
        "In the single-slit view, mark the first minimum either side of the centre.",
        "Confirm the measured span between them is twice the λD/b half-width.",
        "Compare that span with the spacing of the next pair of minima and confirm the central peak is twice as wide."
      ]
    },
    trap: "Quoting λD/b as the width of the central maximum when that is only its half-width."
  },
  {
    slug: "sup-rayleigh-criterion",
    topic: "superposition",
    section: "Diffraction",
    title: "Rayleigh criterion",
    verbatim: true,
    claim: "Two images are *just resolved* when the *central maximum of the diffraction pattern of one* coincides with the *first minimum of the diffraction pattern of the other*. For an aperture of width b this gives a *minimum angular separation θ ≈ λ/b*; sources separated by *more* than this are *well resolved*, and by *less* are *unresolved*.",
    formula: "θ_min ≈ λ/b   ·   just resolved when angular separation = θ_min   ·   linear separation y ≈ D θ_min",
    explain: [
      "Learn the statement word for word: central maximum of one falls on the first minimum of the other. Vague answers about the patterns just overlapping earn nothing.",
      "It follows directly from sin θ = λ/b with the small-angle approximation, so it is not a new physics idea, only a new use of the single-slit result.",
      "Resolution improves with a larger aperture or a shorter wavelength. That is why research telescopes have huge mirrors and why electron microscopes beat optical ones: the de Broglie wavelength of an electron is thousands of times smaller than that of visible light.",
      "The standard calculation compares two angles. Work out θ_min = λ/b, then work out the actual angular separation of the sources as y/D, then say whether the actual separation is greater or less than θ_min and conclude.",
      "For a circular aperture the true constant is 1.22λ/D, but the 9749 syllabus treats all apertures as rectangular slits, so use θ ≈ λ/b unless told otherwise."
    ],
    prove: {
      route: "/diffraction",
      params: "mode=rayleigh&confirm=sup-rayleigh-criterion",
      steps: [
        "Open the Rayleigh criterion view showing two overlapping diffraction patterns.",
        "Slide the sources together until the alignment marker shows the central maximum of one sitting on the first minimum of the other, and read the angle.",
        "Confirm that angle equals λ/b, then reduce b and watch the just-resolved angle grow."
      ]
    },
    trap: "Describing just resolved as the two patterns merely overlapping, without naming the central maximum and first minimum."
  },
  {
    slug: "sup-young-double-slit",
    topic: "superposition",
    section: "Two-source interference",
    title: "Young's double-slit experiment",
    verbatim: false,
    claim: "Monochromatic light passes through a *single slit*, which acts as a *point source* so that the light reaching the double slit is *coherent* across both slits. *Diffraction at each of the two slits* provides *two coherent sources*, and the diffracted beams *overlap* and interfere, giving *evenly spaced bright and dark fringes* on a screen a distance D away.",
    explain: [
      "The single slit is the part people cannot justify. Its job is to make both slits receive light from the same wavefront, so the two emerging beams keep a constant phase difference. Without it, different parts of an extended source feed the two slits independently and the pattern washes out.",
      "Diffraction is essential, not incidental. If the slits did not diffract, the two beams would never overlap and there would be nothing to interfere. This is why the slits must be narrow.",
      "A laser makes the single slit unnecessary because the beam is already spatially coherent across the double slit, which is how the experiment is usually done in a school lab now.",
      "The central bright fringe sits on the perpendicular bisector, where both paths are equal, and the fringes on either side correspond to path differences of 1λ, 2λ, 3λ and so on.",
      "The fringes are not all the same brightness. They are modulated by the single-slit diffraction envelope of each individual slit, so outer fringes are dimmer, and any fringe that lands on a diffraction minimum is missing altogether."
    ],
    prove: {
      route: "/interference",
      params: "source=light&confirm=sup-young-double-slit",
      steps: [
        "Open the computed two-source field and note the anti-nodal lines fanning out from the two slits.",
        "Read the screen intensity profile and confirm evenly spaced maxima about the central peak.",
        "Use the coherence-breaking toggle to simulate removing the single slit and watch the fringes disappear."
      ]
    },
    trap: "Saying the single slit is there to make the light monochromatic. It is there to make the two slits coherent."
  },
  {
    slug: "sup-fringe-separation-formula",
    topic: "superposition",
    section: "Two-source interference",
    title: "Double-slit fringe separation λ = ax/D",
    verbatim: true,
    claim: "For double-slit interference, *λ = ax/D*, where *a* is the *slit separation*, *x* is the *fringe separation* (the distance between the centres of adjacent bright fringes) and *D* is the *slit-to-screen distance*. It is valid only when *D ≫ a* so the rays are effectively parallel, and *a ≫ λ* so the angles are small and *sin θ ≈ tan θ*.",
    formula: "λ = ax/D   ⇔   x = λD/a   ·   nth maximum at xₙ = nλD/a",
    explain: [
      "Know what each symbol means, because a and x are the two most swapped letters in the whole syllabus. a is between the slits (small, sub-millimetre); x is between the fringes on the screen (millimetres).",
      "The derivation is three lines. Path difference is a sin θ, constructive needs a sin θ = nλ, and for small angles sin θ ≈ tan θ = xₙ/D. Rearranging gives xₙ = nλD/a, and subtracting successive terms gives x = λD/a.",
      "Never measure just one fringe gap. Measure across ten fringes and divide by ten, or measure from the first to the fifth bright fringe and divide by four. Note it is four gaps, not five, between the first and fifth fringe.",
      "The dependencies are worth reciting: fringes get wider if you increase λ or D, or decrease a. Blue light gives narrower fringes than red for the same setup.",
      "The approximations really do fail at large angles. Far from the centre the fringes get slightly wider than λD/a predicts, which is exactly why this formula must not be reused on a grating."
    ],
    prove: {
      route: "/interference",
      params: "measure=fringe-spacing&confirm=sup-fringe-separation-formula",
      steps: [
        "Set a slit separation and screen distance, then measure the fringe spacing on the screen intensity profile.",
        "Compare the measured value with the λD/a readout and confirm they agree.",
        "Double D and confirm the measured spacing doubles, then halve a and confirm it doubles again."
      ]
    },
    trap: "Swapping a and x, or dividing by the number of fringes instead of the number of gaps between them."
  },
  {
    slug: "sup-two-source-demonstrations",
    topic: "superposition",
    section: "Two-source interference",
    title: "Two-source interference: the four demonstrations",
    verbatim: false,
    claim: "*Water*: two dippers on one bar in a *ripple tank* give anti-nodal lines of large amplitude and nodal lines of calm water. *Sound*: two loudspeakers on *one signal generator*, walk along a line in front and hear *alternating loud and soft*. *Light*: *Young's double slit*, giving bright and dark fringes on a screen. *Microwaves*: a transmitter feeding *two slits cut in an aluminium plate*, with a detector and meter reading *alternating maxima and minima* as it moves along a line.",
    explain: [
      "One shared setup runs through all four: a single source split into two, then a detector swept along a line in the overlap region. Describe it that way and the marks come easily.",
      "In every case say explicitly how coherence is achieved: one vibrating bar for the two dippers, one signal generator for the two speakers, one single slit or laser for the two slits, one transmitter for the two gaps.",
      "Match the observable to the wave. Water gives large-amplitude and calm regions; sound gives loud and soft; light gives bright and dark fringes; microwaves give maximum and minimum detector readings.",
      "The wording trap is real. For microwaves you must not write bright and dark or loud and soft. For sound you must not write bright and dark either. Markers do take those off.",
      "Sound and microwaves have conveniently large wavelengths (about a metre and a few centimetres) so maxima can be metres apart and easy to walk between. Light needs a screen a metre away and slits half a millimetre apart to get fringes you can see at all."
    ],
    prove: {
      route: "/interference",
      params: "source=switchable&confirm=sup-two-source-demonstrations",
      steps: [
        "Set the source wavelength to the microwave range and note how far apart the maxima are on the screen profile.",
        "Switch the wavelength to visible light with the same slit separation and confirm the fringes crowd together.",
        "In each case drag the path-difference probe to a maximum and check it reads a whole number of wavelengths."
      ]
    },
    trap: "Describing microwave or sound interference using the words bright and dark fringes."
  },
  {
    slug: "sup-changing-double-slit-variables",
    topic: "superposition",
    section: "Two-source interference",
    title: "What changes the fringes and what changes the contrast",
    verbatim: false,
    claim: "*Fringe separation* depends only on *λ, D and a*. Increasing D or λ, or decreasing a, *widens* the fringes. *Contrast* depends on how *equal the two amplitudes* are: covering one slit partly makes the bright fringes *less bright* and the dark fringes *brighter* because destructive interference is now *incomplete*, so contrast falls *with no change in spacing*. Increasing the *source intensity* changes *neither the spacing nor the contrast*, only the overall brightness.",
    formula: "x = λD/a   ·   contrast set by A₁ vs A₂   ·   I ∝ A²",
    explain: [
      "Split every one of these questions into two answers: what happens to spacing (use x = λD/a) and what happens to contrast or brightness (use amplitude reasoning). Doing both is what earns full marks.",
      "Increasing D widens the fringes but also dims them, because the light is spread over a bigger area and intensity falls with distance. Say both.",
      "Reducing the light through one slit is the classic contrast question. Answer it as: the two amplitudes are now unequal, so destructive interference is incomplete, so the dark fringes are no longer completely dark and contrast is reduced. Spacing is unchanged.",
      "Making both slits narrower (keeping a fixed) reduces the amplitude from each slit so the whole pattern dims, but the extra diffraction widens the envelope so more fringes become visible. Spacing is still unchanged.",
      "Putting a thin transparent sheet over one slit shifts the whole pattern sideways without changing the spacing, because it adds a constant extra optical path to one beam only."
    ],
    prove: {
      route: "/interference",
      params: "vary=amplitude&confirm=sup-changing-double-slit-variables",
      steps: [
        "Note the fringe spacing and the depth of the minima with both sources at equal amplitude.",
        "Reduce one source amplitude and confirm the minima rise off zero while the spacing readout is unchanged.",
        "Increase D and confirm the spacing grows while the peak intensity falls."
      ]
    },
    trap: "Saying reduced intensity through one slit changes the fringe spacing. It changes only the contrast."
  },
  {
    slug: "sup-grating-equation",
    topic: "superposition",
    section: "Diffraction grating",
    title: "The grating equation d sin θ = nλ",
    verbatim: true,
    claim: "For a diffraction grating with *slit separation d*, the *principal maxima* occur at angles given by *d sin θ = nλ*, where *n = 0, 1, 2, …* is the *order*. If the grating is specified as *N lines per metre*, then *d = 1/N*. Every pair of *adjacent* slits contributes a path difference of *d sin θ*, so at these angles *all* the slits are in phase.",
    formula: "d sin θ = nλ   ·   d = 1/N",
    explain: [
      "The condition is between adjacent slits, and that is enough. If neighbouring slits differ by exactly nλ, then slits two apart differ by 2nλ, three apart by 3nλ, and so on, so every one of the thousands of beams arrives in phase.",
      "Get d right first. A grating marked 600 lines per mm has N = 6.00 × 10⁵ lines per metre, so d = 1.67 × 10⁻⁶ m. Converting per-mm to per-metre is where most grating marks are lost.",
      "Angles are large here, often tens of degrees, so you must use sin θ. Never approximate sin θ ≈ tan θ ≈ θ on a grating problem.",
      "This gives maxima, not minima. Compare with sin θ = λ/b for a single slit, which gives minima. Different letters (d versus b) for exactly that reason.",
      "The angular gaps between orders are not equal. From the RI worked example with λ = 656 nm and d = 2.50 µm, the orders sit at 15.2°, 31.7° and 51.9°, so the gaps grow: 15.2°, then 16.5°, then 20.2°."
    ],
    prove: {
      route: "/grating",
      params: "N=600&lambda=656&confirm=sup-grating-equation",
      steps: [
        "Set the grating to 600 lines per mm and the wavelength to 656 nm.",
        "Read the true ray angles for n = 1, 2 and 3 and check each against d sin θ = nλ by hand.",
        "Confirm from the order table that the angular gap between consecutive orders increases with n."
      ]
    },
    trap: "Leaving d in lines per millimetre, or using tan θ instead of sin θ because the small-angle habit carried over from double slits."
  },
  {
    slug: "sup-grating-max-order",
    topic: "superposition",
    section: "Diffraction grating",
    title: "Maximum observable order",
    verbatim: false,
    claim: "Because *sin θ ≤ 1*, the grating equation requires *n ≤ d/λ*. The *highest observable order* is the *largest whole number* not exceeding d/λ, so you *round down, never up*. The *total number of maxima* seen is *2n_max + 1*, counting the central maximum once and each order on both sides.",
    formula: "n ≤ d/λ   ·   n_max = floor(d/λ)   ·   total maxima = 2n_max + 1",
    explain: [
      "The physical statement is that the diffracted beam cannot leave the grating at more than 90° to the normal. Beyond that angle the order simply does not exist.",
      "Rounding is the mark. If d/λ = 2.63, then n_max = 2, not 3. Write since n must be a whole number, the maximum order is 2. Rounding up is an automatic loss.",
      "The count then follows: orders 0, ±1, ±2 give five maxima in total. Students who answer two or five without explaining which they mean risk the mark, so state it as the central maximum plus two orders on each side.",
      "Strictly, an order at exactly 90° grazes along the grating surface and is not observable, so if d/λ comes out as an exact integer the highest visible order is one less. Say so if the numbers work out that way.",
      "Note this is the opposite behaviour to a double slit. A finer grating (smaller d, more lines per mm) spreads the orders further apart but gives you fewer of them."
    ],
    prove: {
      route: "/grating",
      params: "N=600&lambda=633&confirm=sup-grating-max-order",
      steps: [
        "Set 600 lines per mm with λ = 633 nm and read d/λ from the panel.",
        "Check the order table and confirm the orders above the calculated limit are greyed out as non-existent.",
        "Count the visible rays and confirm the total is 2n_max + 1."
      ]
    },
    trap: "Rounding d/λ up to the next whole number, or forgetting to double the orders when counting total maxima."
  },
  {
    slug: "sup-grating-measure-lambda",
    topic: "superposition",
    section: "Diffraction grating",
    title: "Using a grating to measure wavelength",
    verbatim: false,
    claim: "Shine the light *normally* on a grating of *known d*, measure the *angle θ* of a chosen order n, and calculate *λ = d sin θ / n*. Measure the *same order on both sides of the normal* and take *half the angle between them* to remove any error in locating the normal. *Higher orders* give a *larger θ and therefore a smaller percentage uncertainty*, but are *dimmer* and so harder to locate.",
    formula: "λ = (d sin θ)/n   ·   θₙ = ½(θ_right − θ_left)",
    explain: [
      "The method is three steps: know d from the lines-per-mm marking, measure θ for a known order, substitute. That is the whole of learning outcome (m); the structure of a spectrometer is not required.",
      "Measuring both sides and halving is the standard precision improvement, and it is worth a mark. It cancels any systematic error in setting the zero of the angular scale.",
      "Justify the higher-order choice properly. A fixed absolute uncertainty of, say, 0.1° is a much smaller fraction of 50° than of 15°, so the percentage uncertainty in θ and therefore in λ falls.",
      "The counter-argument is intensity. Higher orders sit lower on the single-slit diffraction envelope, so they are fainter and the crosswire is harder to centre. State both sides if the question says discuss.",
      "A grating beats a double slit for this job because its maxima are far sharper and sit at large, easily measured angles, so the position of each maximum is pinned down much more precisely."
    ],
    prove: {
      route: "/grating",
      params: "mode=measure&confirm=sup-grating-measure-lambda",
      steps: [
        "Switch to the measure-λ grading mode with the wavelength hidden.",
        "Read the angle of the first-order maximum on both sides and take half the difference.",
        "Compute λ = d sin θ / n and check your value against the graded answer, then repeat with the second order and compare the uncertainties."
      ]
    },
    trap: "Measuring the angle from the grating surface instead of from the normal, or forgetting to divide by the order n."
  },
  {
    slug: "sup-grating-white-light",
    topic: "superposition",
    section: "Diffraction grating",
    title: "White light through a grating",
    verbatim: false,
    claim: "The *zero order is white*, because *all wavelengths have zero path difference* there. Every *higher order* is a *continuous spectrum*, with *violet closest to the centre* and *red furthest out*, since d sin θ = nλ means *longer wavelength deviates more*. *Higher orders can overlap*, for example the red end of the second order can fall beyond the violet end of the third order.",
    formula: "sin θ = nλ/d, so θ increases with λ at fixed n",
    explain: [
      "This is the opposite way round from a glass prism, where violet is deviated most. A grating disperses by path difference, a prism by refractive index, so the colour order reverses. Examiners love this contrast.",
      "Explain the white centre properly: at n = 0 the path difference is zero for every wavelength, so all colours interfere constructively at the same place and recombine to white.",
      "For the overlap question, compute the extreme angles. With d = 1.67 µm, the second order red (700 nm) is at 57.1° while the third order violet (450 nm) is at 54.1°, so the third order violet appears before the second order red has finished. That is a genuine overlap.",
      "Each spectrum also gets wider with order, because the angular gap between violet and red grows with n. The first order might span 11°, the second 24°.",
      "Draw it as a fan, symmetric about the centre: white line in the middle, then violet-to-red spectra spreading outwards on both sides, getting broader and fainter."
    ],
    prove: {
      route: "/grating",
      params: "source=white&confirm=sup-grating-white-light",
      steps: [
        "Switch the source to white light and observe the fanned spectra.",
        "Confirm the central maximum is white and that in every higher order violet sits closest to the centre.",
        "Increase the order and confirm the second and third order spectra begin to overlap."
      ]
    },
    trap: "Putting red nearest the centre by copying the prism spectrum. On a grating the longest wavelength deviates most."
  },
  {
    slug: "sup-grating-vs-double-slit",
    topic: "superposition",
    section: "Diffraction grating",
    title: "Why grating maxima are sharper than double-slit fringes",
    verbatim: false,
    claim: "For a given d, the *positions* of the maxima are the *same* for two slits and for a grating, but as the *number of slits increases* the maxima become *much narrower and brighter*, separated by *broad dark regions*. Just off the exact angle, the *many beams get progressively further out of phase* and *cancel*, so the intensity collapses almost immediately. This makes grating maxima *far easier to locate precisely*.",
    explain: [
      "The intuition: with only two beams, a small angular error only makes them slightly out of step, so the brightness fades gradually. With a thousand beams, the same small error means the beam from slit 500 is antiphase with the beam from slit 1, and everything cancels in pairs.",
      "So more slits means the same maxima positions, narrower peaks, higher peak intensity and much better contrast. Say all four in a describe-and-explain answer.",
      "This is why the grating is the instrument of choice for measuring wavelength. Sharper maxima mean a smaller uncertainty in θ, and therefore a smaller uncertainty in λ.",
      "One consequence people forget: on a grating there is no useful equally spaced fringe pattern to talk about. The maxima are widely and unevenly spaced, so fringe separation is not a meaningful quantity.",
      "The single-slit diffraction envelope still applies, set by the width of each individual ruling, so higher orders remain dimmer even though they are just as sharp."
    ],
    prove: {
      route: "/grating",
      params: "compare=double-slit&confirm=sup-grating-vs-double-slit",
      steps: [
        "Open the sharper-than-double-slit comparison view with the same d for both.",
        "Confirm the maxima sit at identical angles in both patterns.",
        "Increase the number of slits and watch the peaks narrow and brighten while the dark gaps between them broaden."
      ]
    },
    trap: "Claiming a grating moves the maxima to different angles from a double slit of the same d. It only sharpens them."
  },
  {
    slug: "sup-trap-wavelength-unchanged",
    topic: "superposition",
    section: "Traps",
    title: "Trap: diffraction does not change the wavelength",
    verbatim: false,
    claim: "When a wave diffracts at a gap or an edge, its *speed, frequency and wavelength are all unchanged*. Only the *shape of the wavefronts and the amplitude* change. The same is true for *superposition and interference*: the component waves keep their own λ, f and v throughout.",
    explain: [
      "In ripple-tank sketches, the wavefronts after the gap must be drawn with exactly the same spacing as before. Squeezing them up is a guaranteed lost mark.",
      "The thing that changes is direction of travel and amplitude. The wave spreads, and because the energy is spread wider the amplitude falls.",
      "Compare with refraction, which is the process that does change speed and wavelength (frequency stays fixed). Examiners set diffraction and refraction side by side precisely to catch the confusion.",
      "Same logic in a stationary wave: the component progressive waves keep their original wavelength, which is why node spacing is λ/2 of that original wavelength.",
      "If you are ever asked what happens to the frequency in any of these processes, the answer is always that it is unchanged, because frequency is set by the source."
    ],
    prove: {
      route: "/diffraction",
      params: "mode=ripple&confirm=sup-trap-wavelength-unchanged",
      steps: [
        "In the ripple tank view, read the wavefront spacing before the barrier.",
        "Narrow the gap until the spreading is dramatic, then read the spacing after the barrier.",
        "Confirm the two spacings are identical while the wavefront curvature and amplitude have changed."
      ]
    },
    trap: "Drawing shorter wavelengths after a narrow gap, or writing that the wave slows down when it diffracts."
  },
  {
    slug: "sup-trap-grating-fringe-formula",
    topic: "superposition",
    section: "Traps",
    title: "Trap: x = λD/a does not work on a grating",
    verbatim: false,
    claim: "The double-slit result *x = λD/a* relies on *small angles* (sin θ ≈ tan θ), which holds because a is *much larger than λ*. On a grating, d is *comparable to λ*, the angles are *large*, and the maxima are *not evenly spaced*, so you must use *d sin θ = nλ* and work in *angles*, never in fringe separations.",
    explain: [
      "Check the numbers. A double slit has a ≈ 0.5 mm, so sin θ ≈ 0.001 and the small-angle approximation is superb. A grating has d ≈ 2 µm, so sin θ for the first order can be 0.26 or more and tan θ is nowhere near sin θ.",
      "Because the angular gaps grow with order, there is no single fringe separation. From the worked example, consecutive orders sat 15.2°, 16.5° and 20.2° apart. A formula predicting equal spacing simply cannot describe that.",
      "The safe rule: if the question mentions lines per mm, work in angles. If it gives a slit separation in tenths of a millimetre and a screen distance, work in fringe separations.",
      "The one exception is a question that explicitly shows the grating maxima are close to the centre and evenly spaced, which effectively means small angles again. That is rare and will be signposted.",
      "The same warning applies in reverse: do not use d sin θ = nλ with an angle you got from tan θ = x/D on a grating unless you compute the angle properly first."
    ],
    prove: {
      route: "/grating",
      params: "compare=double-slit&confirm=sup-trap-grating-fringe-formula",
      steps: [
        "Read the true ray angles for the first three orders on the grating.",
        "Convert each to a position on a screen and confirm the spacings are unequal and grow with order.",
        "Compare against the evenly spaced double-slit profile in the comparison view."
      ]
    },
    trap: "Using x = λD/a on a grating problem, which underestimates the positions of every order beyond the first."
  },
  {
    slug: "sup-trap-superposition-not-interference",
    topic: "superposition",
    section: "Traps",
    title: "Trap: superposition always happens, interference needs coherence",
    verbatim: false,
    claim: "*Superposition happens whenever any two waves of the same type meet*, coherent or not. What coherence buys you is a *pattern that stays fixed*, so it can be observed. Two independent lamps do superpose, but their phase relationship changes randomly every *10⁻⁸ s or so*, so the maxima and minima reshuffle far faster than the eye or detector can follow and *average out to uniform illumination*.",
    explain: [
      "So the correct answer to why do two lamps not produce fringes is not that no interference occurs. It is that the interference pattern is not sustained because the sources are incoherent, so no stable pattern is observed.",
      "Attach a timescale if you can. Random phase changes about every 10⁻⁸ s means the pattern changes about 10⁸ times a second, while the eye integrates over about 0.1 s. That is a compelling one-line answer.",
      "The fix is always to derive both beams from one original wave: a single slit before a double slit (division of wavefront) or a half-silvered mirror (division of amplitude).",
      "Two lasers are still not coherent with each other, even though each is individually very coherent. Independent sources cannot be relied on to hold a fixed phase relationship.",
      "Sound is different in practice only because it is easy to drive two speakers from one generator, which makes them coherent by construction."
    ],
    prove: {
      route: "/superposition",
      params: "mode=coherence&confirm=sup-trap-superposition-not-interference",
      steps: [
        "Run the coherent versus randomised-phase demonstration with both sources on.",
        "In the randomised mode, confirm the instantaneous resultant is still a genuine superposition at every frame.",
        "Confirm the time-averaged intensity trace is flat, showing why no pattern is observed."
      ]
    },
    trap: "Writing that incoherent waves do not superpose, rather than that they produce no observable, sustained pattern."
  },
  {
    slug: "sup-trap-order-counting",
    topic: "superposition",
    section: "Traps",
    title: "Trap: counting orders, fringes and gaps",
    verbatim: false,
    claim: "Between the *1st and 5th bright fringe* there are *4 gaps*, not 5, so *x = (separation)/4*. A grating showing orders up to *n_max* gives *2n_max + 1 maxima* in total. The *nth bright fringe* corresponds to path difference *nλ*, but the *nth dark fringe* corresponds to path difference *(n − ½)λ*.",
    formula: "x = (distance between mth and pth bright fringe)/(p − m)   ·   total grating maxima = 2n_max + 1",
    explain: [
      "Count gaps, not fringes. This single habit fixes most double-slit arithmetic errors. From the first to the fifth fringe is four gaps, so a 2.5 mm span gives x = 0.625 mm.",
      "For the number of fringes fitting into a region of width W, use W/x and then round down, because a partial fringe does not count.",
      "For gratings the central maximum is shared, so do not double it. Orders 0, ±1, ±2, ±3 give seven maxima, not eight.",
      "The dark-fringe indexing catches people out. The first dark fringe sits at 0.5λ, the second at 1.5λ, the third at 2.5λ. So the nth minimum is at (n − ½)λ, which is the same set as (n + ½)λ starting from n = 0.",
      "When a question asks how many maxima are detected as a probe moves from one point to another, work out the path difference at each end in wavelengths and count the whole numbers strictly between them."
    ],
    prove: {
      route: "/interference",
      params: "measure=fringe-count&confirm=sup-trap-order-counting",
      steps: [
        "Mark the first and fifth bright fringes on the screen intensity profile.",
        "Confirm the measured span divided by four, not five, matches the λD/a readout.",
        "Drag the path-difference probe from the centre outwards and count how many whole-number wavelength crossings occur before a chosen point."
      ]
    },
    trap: "Dividing by the number of fringes instead of the number of gaps, or double-counting the central maximum on a grating."
  },
];
