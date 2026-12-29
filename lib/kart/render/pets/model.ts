import type { PetId } from "../../pets";
import { moonRabbit } from "./bunny";
import { jadeDragon } from "./dragon";
import { snowFox } from "./fox";
import { pilotPanda } from "./panda";
import { sunBird } from "./phoenix";
import { Studio } from "./studio";
import { starWhale } from "./whale";

const sculpt = { fox: snowFox, dragon: jadeDragon, phoenix: sunBird, whale: starWhale, panda: pilotPanda, bunny: moonRabbit };

export function petModel(id: PetId, lowDetail = false) {
  const studio = new Studio(lowDetail);
  sculpt[id](studio);
  return studio.finish();
}
