// Alla världars monster, per land (level.land). En ny värld läggs till här, i LAND (strid.js) och i VARLDAR (banor.js).
import { FOES } from './monster.js';
import { OKENFOES } from './oken-monster.js';
import { BUNKERFOES } from './bunker-monster.js';
import { NATFOES } from './nat-monster.js';
import { TORNFOES } from './torn-monster.js';
import { MITTFOES } from './mitt-monster.js';
export const ALLA_FOES = { stad: FOES, oken: OKENFOES, bunker: BUNKERFOES, nat: NATFOES, torn: TORNFOES };
export const VARJE_FOE = Object.assign({}, ...Object.values(ALLA_FOES), MITTFOES);
