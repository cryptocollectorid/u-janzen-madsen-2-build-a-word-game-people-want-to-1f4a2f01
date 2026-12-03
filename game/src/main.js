// Blendsmith's entry point: boots the UI. A `?shot=play` or `?shot=end`
// query shows a fixed scene of the real game (a round in progress, or the
// finished game) so screenshots can be taken of those states; without it
// the game opens on its start screen.

import { boot } from './ui.js';

const params = new URLSearchParams(window.location.search);
boot(params.get('shot'));
