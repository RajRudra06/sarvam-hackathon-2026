import type { Place } from "@/lib/scene/spec";
import { rng, type Lighting } from "@/lib/scene/paint";
import { Desert, Farm, Field, Forest, Garden, Jungle, Mountain, Plain, Snowland, type LandProps } from "./nature";
import { Beach, Pond, River, Sea, Underwater, Well } from "./water";
import { City, Market, Palace, Road, School, Temple, Village } from "./built";
import { Cave, Home, SkyHigh, Space } from "./inside";

const PLACES: Partial<Record<Place, (p: LandProps) => React.JSX.Element>> = {
  forest: Forest, jungle: Jungle, field: Field, farm: Farm, garden: Garden, mountain: Mountain, desert: Desert, snowland: Snowland,
  river: River, pond: Pond, well: Well, sea: Sea, beach: Beach, underwater: Underwater,
  village: Village, city: City, market: Market, road: Road, school: School, temple: Temple, palace: Palace,
  home: Home, cave: Cave, sky: SkyHigh, space: Space,
};

/** The place itself, between the sky and the characters. Its layout comes from the card's own text. */
export function Land({ place, lit, seed, id, windy, hot }: { place: Place; lit: Lighting; seed: string; id: string; windy: boolean; hot: boolean }) {
  const Draw = PLACES[place] ?? Plain;
  return <g data-testid="land">{Draw({ rand: rng(`${seed}|land`), lit, windy, hot, id })}</g>;
}
