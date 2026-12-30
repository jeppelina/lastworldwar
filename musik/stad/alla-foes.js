// Alla världars monster, per land (level.land). En ny värld läggs till här, i LAND (strid.js) och i VARLDAR (banor.js).
import { FOES } from './monster.js';
import { OKENFOES } from './oken-monster.js';
import { BUNKERFOES } from './bunker-monster.js';
import { NATFOES } from './nat-monster.js';
import { TORNFOES } from './torn-monster.js';
import { SJUNKFOES } from './sjunk-monster.js';
import { FROSTFOES } from './frost-monster.js';
import { ROTFOES } from './rot-monster.js';
import { TIVOLIFOES } from './tivoli-monster.js';
import { BORGFOES } from './borg-monster.js';
import { MITTFOES } from './mitt-monster.js';
import { FIGURFOES } from './figurer.js';
export const ALLA_FOES = { stad: FOES, oken: OKENFOES, bunker: BUNKERFOES, nat: NATFOES, torn: TORNFOES, sjunk: SJUNKFOES, frost: FROSTFOES, rot: ROTFOES, tivoli: TIVOLIFOES, borg: BORGFOES };
export const VARJE_FOE = Object.assign({}, ...Object.values(ALLA_FOES), MITTFOES, FIGURFOES);
