// Läser in alla trådar på en gång, för ett skal som vill ha hela biblioteket (till exempel staden):
//   import { EarQuiz, level, TRADAR } from '../ovning/alla.js';
//   const bana = level({ ora: [0, 8], rytm: [0, 6] });      // en bana pekar på ett fönster i en eller flera trådar
// Provsidan läser i stället modulerna en i taget efter moduler.json, så att en trasig modul inte stoppar resten.
// Håll listan här lika med moduler.json.
import './klang.js';
import './keys.js';
import './staff.js';
import './guitar.js';
import './rytm.js';
import './beat.js';
import './scale.js';
import './chord.js';
import './melody.js';
import './band.js';
import './meter.js';
import './hem.js';
import './andring.js';
import './form.js';
import './uttryck.js';
import './lager.js';
export { EarQuiz, Quiz, STAGES, LEVELS, TYNGD, prewarm, loadVoice } from './ear.js';
export { level, lage, klarat, rapport, TRADAR, SORTS, T, lang } from './bas.js';
