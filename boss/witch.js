// The Mumbling Witch: grafik och film till en vanlig frågestrid (hon har ingen egen mekanik än, förslaget står i
// docs/research/bossar.md 3.3). dur: slagens längd i sekunder. winMs: hur länge segerscenen får stå innan resultatet.
import { WitchLayer } from './witch-layer.js';
import { playWitchFilm } from './witch-film.js';
export const WITCH = { hd: (bt) => new WitchLayer(bt, bt.boom), film: playWitchFilm, dur: [2.0, 2.2], winMs: 5600 };
