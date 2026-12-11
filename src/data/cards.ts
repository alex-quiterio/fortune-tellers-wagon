/* The 78 cards of the Rider-Waite-Smith deck: name, riddle (what the picture shows), upright and reversed meaning. */
export interface Card {
  name: string;
  /** What the picture shows, in the card's own voice. */
  riddle: string;
  up: string;
  rev: string;
  /** -1 for a Major Arcana card, else 0 wands, 1 cups, 2 swords, 3 pentacles. */
  suit: number;
  img: string;
}
export interface Suit {
  key: string;
  name: string;
  el: string;
  say: string;
  /** Ace to King: [riddle, upright, reversed]. */
  cards: [string, string, string][];
}

const MAJ: [string, string, string, string][] = [
  [
    "The Fool",
    "A cliff edge, a white rose, a small dog barking at my heels. I have packed almost nothing.",
    "A beginning that asks for trust before proof. Step off, and the road appears under your foot.",
    "A leap taken without looking, or refused out of fear. Check the ground, then go anyway.",
  ],
  [
    "The Magician",
    "One hand points to the sky, one to the earth, and four tools lie on my table.",
    "Everything you need is already on the table. Name the thing and start making it.",
    "Talent scattered, or spent on show. Ask who the trick is really for.",
  ],
  [
    "The High Priestess",
    "I sit between a black pillar and a white one, with a scroll half hidden in my robe.",
    "You know more than you are saying. Be still and let the quiet answer.",
    "A secret kept too long, or a gut feeling overruled. Listen again.",
  ],
  [
    "The Empress",
    "Twelve stars crown me and ripe wheat grows at my feet.",
    "A season of growth and plenty. Tend what you love and it feeds you back.",
    "Giving until you are empty, or smothering what needs room. Tend yourself first.",
  ],
  [
    "The Emperor",
    "My throne is stone, rams guard its arms, and armour shows under my red robe.",
    "Structure and a firm line. Build the wall that protects what matters.",
    "Control gripping too hard, or no rule at all. Loosen the fist, or pick up the reins.",
  ],
  [
    "The Hierophant",
    "Two keys cross at my feet and two shaved heads bow before me.",
    "Tradition, teachers, a path others have walked. Learn the form before you break it.",
    "A rule that no longer fits you. Trust your own rite.",
  ],
  [
    "The Lovers",
    "An angel spreads its wings above us; a serpent climbs one tree and flames fill the other.",
    "A union, and a choice made with the whole heart. Choose what you could stand behind with nothing to hide.",
    "Values pulling apart, a choice dodged. Say out loud what you want.",
  ],
  [
    "The Chariot",
    "Two sphinxes pull me, one black and one white, and I hold no reins.",
    "Victory by will. Point both beasts the same way and drive.",
    "Pulled two ways with the wheels spinning. Stop and choose one direction.",
  ],
  [
    "Strength",
    "I close a lion's jaws with bare and gentle hands.",
    "Soft courage. Patience tames what force cannot.",
    "Doubt roaring, temper loose. Be kind to the animal in you.",
  ],
  [
    "The Hermit",
    "On a snowy peak I hold up a lantern with a star inside.",
    "Step back to see clearly. The light you carry is enough for the next step.",
    "Alone too long, or afraid of your own company. Come down, or go up.",
  ],
  [
    "Wheel of Fortune",
    "A sphinx sits on top of me, a snake slides down my side, and four winged creatures read in the corners.",
    "The wheel turns your way. Luck, cycles, a change you did not arrange.",
    "A turn you are resisting. Hold the hub, not the rim, and it comes round.",
  ],
  [
    "Justice",
    "A sword upright in one hand, scales in the other, and I do not blink.",
    "Truth and consequence. What is fair will be weighed, so be honest.",
    "A scale tipped, a blame dodged. Own your part of it.",
  ],
  [
    "The Hanged Man",
    "I hang by one foot from a living tree, and my face is calm.",
    "Pause and surrender. Seen upside down, the problem has another shape.",
    "Stalling that calls itself patience. The waiting has done its work.",
  ],
  [
    "Death",
    "I ride a white horse and carry a black flag with a white rose. A king lies fallen before me.",
    "An ending that clears the ground. Let it go; the sun is already rising between the towers.",
    "Clinging to what is over. The door only sticks because you lean on it.",
  ],
  [
    "Temperance",
    "One foot on land, one in the water, I pour between two cups and spill nothing.",
    "Blend, balance, the right measure. Mix slowly.",
    "Too much of one thing. Find the measure again.",
  ],
  [
    "The Devil",
    "Two figures wear loose chains below my perch. They could lift them off.",
    "A bond, a craving, a shadow with your own face. Notice that the chain is loose.",
    "Breaking free. The hook loses its hold once you name it.",
  ],
  [
    "The Tower",
    "Lightning knocks off my crown and two people fall from my windows.",
    "Sudden upheaval. What was built on a false floor comes down fast; let it.",
    "A collapse delayed or narrowly dodged. Take the hint and walk down the stairs yourself.",
  ],
  [
    "The Star",
    "I kneel under eight stars and pour water onto the land and into the pool.",
    "Hope after the storm. Healing, quietly, in the open.",
    "Faith running low. Pour a little anyway.",
  ],
  [
    "The Moon",
    "A dog and a wolf howl up at me while a crayfish crawls out of the pool.",
    "Dreams, fog, things half seen. Walk the path slowly; not everything that howls bites.",
    "The fog lifts. A fear turns out smaller in daylight.",
  ],
  [
    "The Sun",
    "A child rides a white horse beneath me, in front of a wall of sunflowers.",
    "Joy, warmth, plain success. The answer is yes.",
    "Joy dimmed or delayed, not denied. Let yourself be seen.",
  ],
  [
    "Judgement",
    "An angel blows a trumpet and grey figures rise from their coffins with open arms.",
    "A calling. Rise, forgive the old self, and answer.",
    "A call heard and ignored, or a harsh verdict on yourself. Answer it kindly.",
  ],
  [
    "The World",
    "I dance inside a wreath with a wand in each hand while four creatures watch from the corners.",
    "Completion. The circle closes and you are whole in it. Celebrate before the next road.",
    "Nearly done, with one loose thread. Tie it off.",
  ],
];
export const SUITS: Suit[] = [
  {
    key: "wands",
    name: "Wands",
    el: "fire",
    say: "Fire runs through this spread: it is a matter of will, appetite and nerve.",
    cards: [
      [
        "A hand comes out of a cloud holding a branch in fresh leaf.",
        "A spark. Fresh desire and the urge to begin; say yes to it.",
        "A spark that will not catch. Wait for dry wood.",
      ],
      [
        "I hold the globe in one hand and look out from a castle wall.",
        "Planning from the battlement. The world is bigger than your wall; choose a direction.",
        "Fear of leaving the wall. The plan is good. Go.",
      ],
      [
        "My back is to you. I watch my ships cross a golden sea.",
        "The ships you sent out are coming in. Look further still.",
        "Delays at sea. Patience, or better maps.",
      ],
      [
        "Four staffs hold up a garland, and two people wave flowers in welcome.",
        "Homecoming and celebration. A solid floor to dance on.",
        "A welcome that feels unsteady. Mend the home before the party.",
      ],
      [
        "Five youths swing sticks at one another, and nobody is hurt.",
        "Scrappy competition, noise and friction. Play the game; do not mistake it for war.",
        "A quarrel avoided or ended. Call the truce.",
      ],
      [
        "I ride through the crowd with a laurel wreath tied to my staff.",
        "A public win. Be seen and take the praise.",
        "A win nobody noticed, or pride before a wobble. Applaud yourself quietly.",
      ],
      [
        "I stand on a hill with one staff against six, wearing odd shoes.",
        "Hold your ground. You have the height; defend it.",
        "Worn out by defending. Choose which hill is worth it.",
      ],
      [
        "Eight staffs fly through an open sky, and there is no one in the picture.",
        "Speed. News, travel, things landing all at once.",
        "Delays and crossed messages. Slow down and send it again.",
      ],
      [
        "Bandaged head, one staff in my grip, eight more behind me like a fence.",
        "Tired but standing. One more push; you have held the line this far.",
        "A guard kept up past its use. Rest; the siege is over.",
      ],
      [
        "I carry ten staffs in my arms and cannot see the town I am walking to.",
        "Too much carried alone. Put some of it down.",
        "A burden dropped, or about to break you. Hand it over.",
      ],
      [
        "A youth in a tunic of salamanders studies a staff taller than himself, in a desert.",
        "Eager news and a curious spark. Try the thing.",
        "All talk and no start. Pick one thing.",
      ],
      [
        "My horse rears, my plume is flame, and I ride past pyramids.",
        "Charge. Passion in motion, an adventure.",
        "Haste and temper. Rein in.",
      ],
      [
        "A sunflower in one hand, a staff in the other, and a black cat at my feet.",
        "Warm confidence. Be magnetic and hold court.",
        "Jealousy, or a fire dimmed. Feed your own flame.",
      ],
      [
        "Lions and salamanders decorate my throne, and a small lizard sits by my foot.",
        "Vision with command. Lead boldly.",
        "Bossy and impatient. Lead by lighting, not by burning.",
      ],
    ],
  },
  {
    key: "cups",
    name: "Cups",
    el: "water",
    say: "Water runs through this spread: this is the heart's business, feeling before fact.",
    cards: [
      [
        "A hand holds a cup with five streams running over, and a dove dives into it.",
        "The heart opens. New love, new feeling; let it overflow.",
        "A feeling held back. Unblock the spring.",
      ],
      [
        "Two people trade cups under a winged lion's head.",
        "A meeting of equals. A bond, a pact, a mutual pull.",
        "A bond out of balance. Talk across the gap.",
      ],
      [
        "Three women lift their cups in a dance among pumpkins and fruit.",
        "Friends, celebration, a harvest shared.",
        "Too much party, or a circle gone sour. Find your true three.",
      ],
      [
        "I sit under a tree with my arms crossed while a cloud offers me a fourth cup.",
        "Bored and turned inward. An offer is hanging in the air; look up.",
        "Waking from the sulk. Take the cup.",
      ],
      [
        "Black cloak. Three cups spilled in front of me, two still standing behind.",
        "Grief over what spilled. Mourn it, then turn around: two are still full.",
        "Turning around. Acceptance; cross the bridge.",
      ],
      [
        "A child hands a smaller child a cup filled with white flowers, in an old courtyard.",
        "Memory, sweetness, a gift from the past.",
        "Stuck in yesterday. Bring the flower forward with you.",
      ],
      [
        "Seven cups float in a cloud holding a snake, a castle, jewels, a wreath, a dragon, a face and a shrouded figure.",
        "Many dreams, many illusions. Choose the one that is real.",
        "The fog clears. A choice gets made.",
      ],
      [
        "Under an eclipsed moon I walk away from eight stacked cups, leaning on a staff.",
        "Leaving what no longer fills you. Walk; something deeper is calling.",
        "Afraid to leave, or drifting. Ask what is missing.",
      ],
      [
        "I sit pleased with my arms folded, nine cups on a curved shelf behind me.",
        "The wish card. Contentment; you get what you asked for.",
        "The wish granted and still hungry. What did you really want?",
      ],
      [
        "A rainbow of ten cups, two parents with arms raised, two children dancing.",
        "Lasting happiness. Family, and home in the heart.",
        "A pretty picture with a crack in it. Mend the real thing.",
      ],
      [
        "A fish pops out of my cup and I seem to be talking to it.",
        "A tender message, a playful surprise from the feelings.",
        "Moody and sulking. Let the fish speak.",
      ],
      [
        "My horse walks slowly; I hold out a cup, and wings adorn my helmet and heels.",
        "An offer, a romance, someone arriving with their heart in their hand.",
        "Charm without follow-through. Look for deeds.",
      ],
      [
        "I gaze at a closed, ornate cup with angels for handles, my throne at the sea's edge.",
        "Deep feeling, intuition, care. Trust the tide.",
        "Drowning in other people's feelings. Close the lid for a while.",
      ],
      [
        "My throne floats on a rough sea; a fish leaps behind me and a ship sails by.",
        "A calm heart in rough water. Feel all of it and steer anyway.",
        "Feeling bottled up, or leaking sideways. Name it.",
      ],
    ],
  },
  {
    key: "swords",
    name: "Swords",
    el: "air",
    say: "Air runs through this spread: it turns on thought, on words, on what is true.",
    cards: [
      [
        "A hand from a cloud lifts a blade through a crown hung with olive and palm.",
        "Clarity. A truth cuts through; say it.",
        "Muddled thinking and sharp words. Sheathe it and think.",
      ],
      [
        "Blindfolded, I cross two blades over my heart, with the sea and the moon behind me.",
        "Stalemate. A decision avoided; take off the blindfold.",
        "The stalemate breaks. What you needed to know arrives.",
      ],
      [
        "A red heart, three blades through it, and rain.",
        "Heartbreak, plainly. Let it rain; the blade names what hurt.",
        "Healing. The blades are coming out.",
      ],
      [
        "I lie in stone with my hands in prayer; three blades hang on the wall and one lies beneath me.",
        "Rest. Retreat and recover before the next round.",
        "Restless, or rest long overdue. Get up, or truly lie down.",
      ],
      [
        "I smirk and gather up blades while two others walk away toward the water.",
        "A win that costs too much. Ask whether it is worth it.",
        "Making peace and dropping the grudge.",
      ],
      [
        "A ferryman poles a huddled woman and child toward calmer water, six blades standing in the boat.",
        "Passage to calmer water. Leaving, and slowly healing.",
        "Baggage carried along. A leaving not yet finished.",
      ],
      [
        "I tiptoe from the camp with five blades in my arms and leave two behind.",
        "Stealth and strategy, something taken on the sly. Who is fooling whom?",
        "Coming clean. A secret gets out.",
      ],
      [
        "Bound and blindfolded, I stand among eight blades with the path open in front of me.",
        "Trapped, mostly by thought. The bindings are loose; step forward.",
        "Release. You see the gap.",
      ],
      [
        "I sit up in bed with my face in my hands; nine blades hang on the dark wall.",
        "The three-in-the-morning card. Worry louder than the facts.",
        "Dawn. Fears spoken aloud shrink.",
      ],
      [
        "Face down, ten blades in my back, and dawn breaking gold on the horizon.",
        "Rock bottom, an ending. It cannot get worse, and the dawn is there.",
        "Getting up. The worst is over.",
      ],
      [
        "On a windy hill I hold my blade up and look over my shoulder as birds wheel.",
        "A curious, watchful mind. Ask questions.",
        "Gossip and a sharp tongue. Think first.",
      ],
      [
        "My horse gallops flat out into the wind, blade high, trees bending.",
        "Charging in with the mind made up. Fast and sharp.",
        "Reckless words. Slow down.",
      ],
      [
        "I sit in profile with a blade upright in one hand, the other raised, butterflies on my crown.",
        "Clear-eyed honesty. Boundaries, said kindly.",
        "Cold and bitter. Let the heart advise the head.",
      ],
      [
        "I face you squarely from a throne of butterflies, my blade tilted a little.",
        "Fair judgement and a clear head. Decide by principle.",
        "The tyranny of logic. Listen before you rule.",
      ],
    ],
  },
  {
    key: "pents",
    name: "Pentacles",
    el: "earth",
    say: "Earth runs through this spread: it concerns the body, the work, the bread and the coin.",
    cards: [
      [
        "A hand from a cloud holds a gold coin above a garden with an arch in the hedge.",
        "A seed of prosperity. A real opportunity; plant it.",
        "A chance missed, or poorly planned. Look again.",
      ],
      [
        "I juggle two coins in a looping ribbon while ships ride tall waves behind me.",
        "Juggling. Stay light and keep moving.",
        "Dropping things. Put one of them down.",
      ],
      [
        "I am a mason at work in a church while two others show me the plan.",
        "Skilled work and teamwork. Build it together.",
        "Shoddy work, or nobody listening. Check the plan.",
      ],
      [
        "A coin on my head, one in my arms, one under each foot. I am not moving.",
        "Holding tight. Is it security, or only grip?",
        "Loosening the grip. Spend a little; share.",
      ],
      [
        "Two beggars pass through the snow beneath a lit church window.",
        "Hard times and feeling left out. Help is nearer than you think; look up at the window.",
        "Recovery. Coming in from the cold.",
      ],
      [
        "I hold scales in one hand and drop coins to kneeling beggars with the other.",
        "Giving and receiving. Be generous, and check the balance.",
        "Gifts with strings attached. Mind the debts.",
      ],
      [
        "I lean on my hoe and stare at seven coins growing on a bush.",
        "Patience with slow growth. Ask whether to keep tending.",
        "Impatience, effort wasted. Prune it or move on.",
      ],
      [
        "I sit at a bench hammering a coin; six finished ones hang on the post and one lies at my feet.",
        "Craft. Practice, repetition, getting good.",
        "Perfectionism, or a dull grind. Remember why you began.",
      ],
      [
        "A hooded falcon on my glove, grapes all round me, and a snail at my feet.",
        "Ease you earned yourself. Enjoy your garden, alone and content.",
        "Overwork, or comfort put on for show. What is enough?",
      ],
      [
        "An old man in a robe of grapes pets two white dogs under an arch while a family passes by.",
        "Legacy, family, foundations that last.",
        "Family money trouble, a shaky inheritance.",
      ],
      [
        "I stand in a green field holding a coin at eye level, as if it might fly away.",
        "A student of practical things. A new skill, an offer; study it.",
        "Daydreaming. Do the homework.",
      ],
      [
        "My heavy black horse stands still in a ploughed field while I look at the coin in my hand.",
        "Steady, reliable effort. Slow and sure.",
        "Stuck and plodding. Move the horse.",
      ],
      [
        "I cradle a coin in my lap under a bower of roses, and a rabbit hops by my throne.",
        "Nurture, good sense, a warm home. Care for the body.",
        "Smothering, or neglecting yourself. Feed yourself too.",
      ],
      [
        "Bull heads on my throne, grapevines on my robe, a castle behind me and a coin on my knee.",
        "Abundance and mastery of material things. Be a generous steward.",
        "Greed and stubbornness. Wealth is meant to flow.",
      ],
    ],
  },
];
export const RANKS = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];
export const CARDS: Card[] = [];
MAJ.forEach((m, i) =>
  CARDS.push({ name: m[0], riddle: m[1], up: m[2], rev: m[3], suit: -1, img: "cards/m" + String(i).padStart(2, "0") + ".jpg" }),
);
SUITS.forEach((s, si) =>
  s.cards.forEach((c, i) =>
    CARDS.push({
      name: RANKS[i] + " of " + s.name,
      riddle: c[0],
      up: c[1],
      rev: c[2],
      suit: si,
      img: "cards/" + s.key + String(i + 1).padStart(2, "0") + ".jpg",
    }),
  ),
);

export const MAJORS = 22;
export const isMajor = (i: number): boolean => i < MAJORS;
/** Rank of a suit card: Ace 1 … King 14. */
export const rankOf = (i: number): number => ((i - MAJORS) % 14) + 1;
