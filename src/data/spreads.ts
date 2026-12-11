/* ---------- the arrangements: [x, y, place, what it asks] in card-cell units ---------- */
/** [x, y, place, what the place asks, 1 when the card lies crossways] in card-cell units. */
export type Position = [x: number, y: number, place: string, asks: string, crossing?: number];
export interface Spread {
  name: string;
  blurb: string;
  pos: Position[];
}
export const SPREADS: Record<string, Spread> = {
  candle: {
    name: "The Candle",
    blurb: "One card by one flame. A quick answer, or the shape of the day.",
    pos: [[0, 0, "The flame", "what wants your attention now"]],
  },
  road: {
    name: "The Road",
    blurb: "Three cards in a line: where you came from, where you stand, where it leads.",
    pos: [
      [0, 0, "Behind you", "what brought you here"],
      [1, 0, "Where you stand", "the truth of this moment"],
      [2, 0, "Ahead", "where this is heading"],
    ],
  },
  crossroads: {
    name: "The Crossroads",
    blurb: "Five cards for a choice between two paths.",
    pos: [
      [1, 0.6, "You at the fork", "how you stand before the choice"],
      [0, 0, "The left-hand road", "what the first path holds"],
      [2, 0, "The right-hand road", "what the second path holds"],
      [0, 1.2, "What you cannot see", "the thing hidden from you"],
      [2, 1.2, "The counsel", "how to choose"],
    ],
  },
  horseshoe: {
    name: "The Horseshoe",
    blurb: "Seven cards hung like a lucky shoe. A full telling of one matter.",
    pos: [
      [0, 0, "What has passed", "the history that still speaks"],
      [0, 1, "What is now", "the matter as it stands"],
      [1, 1.7, "What is hidden", "the thing working unseen"],
      [2, 1.8, "What stands in the way", "the obstacle"],
      [3, 1.7, "Those around you", "how others bear on this"],
      [4, 1, "What to do", "the advice"],
      [4, 0, "Where it leads", "the likely end"],
    ],
  },
  celtic: {
    name: "The Celtic Cross",
    blurb: "Ten cards, the old long reading. For a question with roots.",
    pos: [
      [1.25, 1.5, "The heart of it", "the matter itself"],
      [1.25, 1.5, "What crosses you", "the challenge laid across it", 1],
      [1.25, 2.5, "The root beneath", "what this grows from"],
      [0, 1.5, "Behind you", "what is passing away"],
      [1.25, 0.5, "The crown above", "what you are reaching for"],
      [2.5, 1.5, "Before you", "what comes next"],
      [3.75, 3, "Yourself", "how you stand in this"],
      [3.75, 2, "Your house", "the people and place around you"],
      [3.75, 1, "Hopes and fears", "what you wish and dread"],
      [3.75, 0, "The outcome", "where it all tends"],
    ],
  },
};
export const CX = 1.14,
  CY = 1.84,
  RATIO = 1.72;
