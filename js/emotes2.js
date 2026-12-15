// Hundreds of emotes: 64 hand-made animations, each also comes in special effect versions
// (Golden, Groovy, Blazing, Frosty, Neon, Cosmic...). Same list on every device, so online works.
const S = Math.sin, C = Math.cos, A = Math.abs, PI = Math.PI;
const M = (a) => [a[0], -a[1], -a[2]]; // mirror right arm -> left arm
const pos = (x) => Math.max(0, x);
const ease = (x) => x * x * (3 - 2 * x);
const cl = (x) => Math.max(0, Math.min(1, x));
// o: rR,rL arms [x,y,z] · lR,lL legs (x) · lRz,lLz leg spread · by,bx,bz body move · bry,brx,brz body turn · ux upper bend · hx,hy,hz head
// flags: d = dance (plays a beat), s = spin (direct y), f = flip (direct x), r = roll (direct z)
export const BASE_EMOTES = [
  ['floss', 'Floss', '🧵', 40, 'd', (t, o) => { const b = S(t * 7); o.rR = [0.45 * C(t * 7), 0, 0.25 + 0.45 * b]; o.rL = [-0.45 * C(t * 7), 0, -0.25 + 0.45 * b]; o.bx = -0.1 * b; o.brz = 0.07 * b; o.hy = -0.15 * b; }],
  ['dab', 'Dab', '😎', 25, '', (t, o) => { const p = (t % 1.6) / 1.6, k = cl((p - 0.1) * 8) * cl((0.85 - p) * 8); o.rR = [1.2 * k, 0, 0.1 + 2.1 * k]; o.rL = [1.45 * k, 0.9 * k, -0.15 + 0.5 * k]; o.hx = 0.4 * k; o.hy = -0.5 * k; o.brz = 0.1 * k; o.ux = 0.15 * k; }],
  ['hype', 'Hype', '🔥', 45, 'd', (t, o) => { const j = A(S(t * 5)); o.by = j * 0.45; o.rR = [0, 0, 2.5 + 0.4 * pos(S(t * 10))]; o.rL = [0, 0, -2.5 - 0.4 * pos(-S(t * 10))]; o.lR = o.lL = -j * 0.5; o.hx = -0.2; }],
  ['headbang', 'Headbanger', '🤘', 35, 'd', (t, o) => { const b = A(S(t * 9)); o.hx = -0.2 + b * 0.7; o.ux = 0.25 * b; o.rR = [1.3, 0, 0.5]; o.rL = [1.3, 0, -0.5]; o.by = -0.08; o.lRz = 0.2; o.lLz = -0.2; }],
  ['airguitar', 'Air Guitar', '🎸', 45, 'd', (t, o) => { o.rL = [1.35, 0.6, -0.25]; o.rR = [0.85, -0.5, 0.2 + 0.35 * S(t * 18)]; o.hx = 0.25 + 0.15 * S(t * 9); o.brx = -0.12; o.lR = -0.25; o.by = -0.06 + 0.05 * A(S(t * 9)); }],
  ['drums', 'Drum Solo', '🥁', 50, 'd', (t, o) => { o.rR = [1.0 + 0.45 * S(t * 13), 0, 0.3]; o.rL = [1.0 + 0.45 * S(t * 13 + PI), 0, -0.3]; o.by = -0.78; o.lR = o.lL = -1.55; o.hx = 0.12 * A(S(t * 13)); o.hy = 0.2 * S(t * 2); }],
  ['dj', 'DJ Scratch', '🎧', 45, 'd', (t, o) => { o.rR = [1.3, 0.25 * S(t * 11), 0.2 + 0.15 * S(t * 11)]; o.rL = [2.3, 0, -1.0]; o.hx = 0.25 * A(S(t * 6)); o.hz = -0.25; o.by = 0.05 * S(t * 12); o.lR = -0.15 * A(S(t * 6)); }],
  ['swim', 'Land Swim', '🏊', 35, '', (t, o) => { o.rR = [PI + 2.6 * S(t * 6), 0, 0.15]; o.rL = [PI + 2.6 * S(t * 6 + PI), 0, -0.15]; o.ux = 0.5; o.lR = 0.3 * S(t * 12); o.lL = -0.3 * S(t * 12); o.hy = 0.5 * S(t * 3); }],
  ['nap', 'Power Nap', '😴', 30, '', (t, o) => { o.brx = -1.5; o.by = 0.22; o.rR = [2.8, 0, -0.6]; o.rL = [2.8, 0, 0.6]; o.ux = 0.03 * S(t * 2); o.lR = -0.05; o.lL = 0.1; o.hy = 0.3; }],
  ['pushups', 'Push-Ups', '💪', 40, '', (t, o) => { const a = 1.25 + 0.14 * S(t * 4); o.brx = a; o.by = 0.18; o.rR = [a + 0.1, 0, 0.25]; o.rL = [a + 0.1, 0, -0.25]; o.hx = -0.4; }],
  ['jacks', 'Jumping Jacks', '⭐', 30, '', (t, o) => { const p = A(S(t * 5)); o.rR = [0, 0, 0.2 + 2.7 * p]; o.rL = [0, 0, -0.2 - 2.7 * p]; o.lRz = 0.4 * p; o.lLz = -0.4 * p; o.by = 0.14 * A(S(t * 10)); }],
  ['karate', 'Karate Kick', '🥋', 45, '', (t, o) => { const p = (t % 1.2) / 1.2, k = cl((p - 0.25) * 6) * cl((0.7 - p) * 6), r = Math.floor(t / 1.2) % 2; o.rR = [1.4, 0.3, 0.4]; o.rL = [1.2, -0.3, -0.4]; if (r) o.lR = -1.8 * k; else o.lL = -1.8 * k; o.brx = -0.25 * k; o.by = -0.1; o.hx = 0.1; }],
  ['boxing', 'Shadow Boxing', '🥊', 40, '', (t, o) => { o.rR = [0.9 + 0.75 * pos(S(t * 9)), 0.3, 0.35]; o.rL = [0.9 + 0.75 * pos(S(t * 9 + PI)), -0.3, -0.35]; o.by = -0.08 + 0.05 * A(S(t * 9)); o.bry = 0.22 * S(t * 9); o.hx = 0.15; o.lR = -0.2; o.lL = 0.2; }],
  ['hula', 'Hula Hoop', '⭕', 35, 'd', (t, o) => { o.bx = 0.12 * S(t * 8); o.bz = 0.12 * C(t * 8); o.rR = [0.2 * S(t * 4), 0, 1.5 + 0.2 * S(t * 4)]; o.rL = M(o.rR); o.brz = 0.05 * S(t * 8); o.hy = 0.2 * S(t * 2); }],
  ['sway', 'Hip Sway', '💃', 30, 'd', (t, o) => { const b = S(t * 4); o.bx = 0.1 * b; o.brz = -0.07 * b; o.rR = [0.5, 0, 0.3 + 0.25 * b]; o.rL = [0.5, 0, -0.3 + 0.25 * b]; o.hy = 0.2 * b; o.hz = 0.1 * b; o.lR = -0.15 * pos(b); o.lL = -0.15 * pos(-b); }],
  ['moonwalk', 'Moon Glide', '🌙', 55, 'd', (t, o) => { o.bz = 0.5 * S(t * 1.4); o.lR = 0.35 * S(t * 6); o.lL = -0.35 * S(t * 6); o.rR = [0.3 * S(t * 6), 0, 0.15]; o.rL = [-0.3 * S(t * 6), 0, -0.15]; o.brx = -0.06; o.hy = 0.1 * S(t * 3); o.by = 0.04 * A(S(t * 6)); }],
  ['chicken', 'Chicken Dance', '🐔', 30, 'd', (t, o) => { const f = A(S(t * 11)); o.rR = [-0.4, 0, 0.3 + 0.7 * f]; o.rL = [-0.4, 0, -0.3 - 0.7 * f]; o.hx = 0.35 * S(t * 11); o.ux = 0.2; o.by = -0.1 + 0.06 * f; o.lR = 0.2 * S(t * 5.5); o.lL = -0.2 * S(t * 5.5); }],
  ['fly', 'Take Flight', '🦅', 60, '', (t, o) => { o.rR = [0, 0, 1.2 + 0.9 * S(t * 6)]; o.rL = M(o.rR); o.by = 0.7 + 0.25 * S(t * 6 - 1); o.lR = 0.25; o.lL = 0.15; o.brx = 0.15; o.hx = -0.2; }],
  ['zombie', 'Zombie Walk', '🧟', 35, '', (t, o) => { o.rR = [1.6, 0, 0.05 + 0.1 * S(t * 2)]; o.rL = [1.6, 0, -0.05 + 0.1 * S(t * 2)]; o.hx = 0.35; o.hy = 0.25 * S(t * 1.5); o.hz = 0.3; o.brz = 0.08 * S(t * 2); o.lR = 0.3 * S(t * 2); o.lL = -0.3 * S(t * 2); o.bz = -0.15 * S(t * 2); }],
  ['cheer', 'Cheerleader', '📣', 35, 'd', (t, o) => { o.rR = [0, 0, 2.8 * A(S(t * 6))]; o.rL = [0, 0, -2.8 * A(C(t * 6))]; o.by = 0.16 * A(S(t * 12)); o.lR = -0.7 * pos(S(t * 3)); o.lL = -0.7 * pos(-S(t * 3)); o.hx = -0.2; }],
  ['facepalm', 'Facepalm', '🤦', 20, '', (t, o) => { o.rR = [2.3, 0, -0.55]; o.hx = 0.35; o.hy = 0.15 * S(t * 7); o.ux = 0.15; o.rL = [0.2, 0, -0.1]; }],
  ['shrug', 'Shrug', '🤷', 20, '', (t, o) => { const b = A(S(t * 3)); o.rR = [0.5, -0.6, 0.6 + 0.25 * b]; o.rL = M(o.rR); o.hz = 0.25; o.by = 0.04 * b; o.hx = -0.05; }],
  ['think', 'Big Brain', '🤔', 25, '', (t, o) => { o.rR = [2.1, 0, -0.55]; o.rL = [0.9, 0, 0.45]; o.hx = -0.15; o.hy = 0.25; o.hz = 0.2; o.lR = -0.15 * pos(S(t * 7)); }],
  ['cry', 'Crybaby', '😭', 25, '', (t, o) => { o.rR = [2.4, 0, -0.35]; o.rL = M(o.rR); o.ux = 0.25; o.by = 0.03 * S(t * 22); o.hx = 0.2 + 0.05 * S(t * 11); }],
  ['rage', 'Rage Quit', '😡', 35, '', (t, o) => { o.lR = -0.7 * pos(S(t * 7)); o.lL = -0.7 * pos(-S(t * 7)); o.rR = [0.2, 0, 2.4 + 0.35 * S(t * 24)]; o.rL = [0.2, 0, -2.4 + 0.35 * S(t * 24)]; o.hx = -0.25; o.by = 0.05 * A(S(t * 7)); o.ux = -0.1; }],
  ['bow', 'Gentle Bow', '🙇', 20, '', (t, o) => { const p = (t % 2.4) / 2.4, k = ease(cl(p * 4)) * ease(cl((1 - p) * 3)); o.ux = 0.95 * k; o.rR = [0.9 * k, 0, -0.35]; o.rL = [-0.5 * k, 0, -0.1]; o.hx = 0.2 * k; }],
  ['propose', 'Proposal', '💍', 40, '', (t, o) => { o.by = -0.45; o.lR = -1.5; o.lL = 1.0; o.rR = [1.5, 0, 0.05]; o.rL = [0.4, 0, -0.1]; o.hx = -0.25 + 0.05 * S(t * 3); }],
  ['heart', 'Heart Hands', '🫶', 35, '', (t, o) => { o.rR = [2.35, 0, -0.65]; o.rL = M(o.rR); o.by = 0.05 * A(S(t * 4)); o.hz = 0.2 * S(t * 2); o.bx = 0.05 * S(t * 2); }],
  ['kiss', 'Blow a Kiss', '😘', 30, '', (t, o) => { const p = (t % 1.6) / 1.6, k = p < 0.4 ? 0 : ease(cl((p - 0.4) * 3)); o.rR = [2.1 - 0.5 * k, 0, -0.5 + 1.2 * k]; o.hz = 0.2; o.hx = -0.1 * k; o.lL = -0.3; o.rL = [0.1, 0, -0.1]; }],
  ['pointlaugh', 'Point & Laugh', '🤣', 30, '', (t, o) => { const b = S(t * 15); o.rR = [1.6, 0, 0.05]; o.rL = [0.9, 0, 0.35]; o.ux = 0.18 + 0.06 * b; o.hx = -0.25 + 0.1 * b; o.by = 0.02 * b; }],
  ['stretch', 'Big Stretch', '🥱', 20, '', (t, o) => { const p = (S(t * 1.6) + 1) / 2; o.rR = [3.0, 0, 0.15 + 0.35 * p]; o.rL = M(o.rR); o.brx = -0.12 * p; o.hx = -0.35; o.by = 0.04 * p; o.brz = 0.08 * S(t * 0.8); }],
  ['tornado', 'Tornado', '🌪️', 70, 's', (t, o) => { o.bry = t * 14; o.by = 0.3 + 0.2 * S(t * 3); o.rR = [0, 0, 1.6]; o.rL = [0, 0, -1.6]; o.lR = 0.1; o.lL = -0.1; }],
  ['cartwheel', 'Cartwheel', '🤸', 70, 'r', (t, o) => { const p = (t % 1.3) / 1.3; o.brz = -p * 2 * PI; o.by = S(p * PI) * 1.9; o.bx = (p - 0.5) * 1.2; o.rR = [0, 0, 2.9]; o.rL = [0, 0, -2.9]; o.lRz = 0.5; o.lLz = -0.5; }],
  ['frontflip', 'Front Flip', '🔄', 75, 'f', (t, o) => { const p = Math.min(1, (t % 1.6) / 0.9); o.brx = p * PI * 2; o.by = S(p * PI) * 1.7; o.rR = [0, 0, 2.6]; o.rL = [0, 0, -2.6]; o.lR = o.lL = -S(p * PI) * 1.3; }],
  ['helicopter', 'Helicopter', '🚁', 65, 's', (t, o) => { o.bry = t * 18; o.by = 0.5 + 0.35 * S(t * 2); o.rR = [0, 0, 1.57]; o.rL = [0, 0, -1.57]; o.lR = 0.15; o.lL = -0.15; o.hx = -0.1; }],
  ['windmill', 'Windmill', '🌬️', 80, 's', (t, o) => { o.bry = t * 9; o.brx = 1.15; o.by = 0.35; o.lRz = 0.9; o.lLz = -0.9; o.rR = [1.65, 0, 0.3]; o.rL = [1.65, 0, -0.3]; o.hx = -0.3; }],
  ['headspin', 'Headspin', '🙃', 90, 'sf', (t, o) => { o.brx = PI; o.by = 2.08; o.bry = t * 13; o.lRz = 0.6; o.lLz = -0.6; o.rR = [0, 0, 0.5]; o.rL = [0, 0, -0.5]; }],
  ['meditate', 'Meditate', '🧘', 45, '', (t, o) => { o.by = 0.1 + 0.08 * S(t * 2); o.lR = o.lL = -1.55; o.lRz = 0.55; o.lLz = -0.55; o.rR = [0.6, 0, 0.55]; o.rL = M(o.rR); o.hx = 0.1; }],
  ['victory', 'Victory', '✌️', 25, '', (t, o) => { o.rR = [0, 0, 2.5]; o.rL = [0, 0, -2.5]; o.hx = -0.25; o.by = 0.06 * A(S(t * 4)); o.bx = 0.04 * S(t * 2); }],
  ['trophy', 'Trophy Lift', '🏆', 50, '', (t, o) => { const a = 2.7 + 0.35 * S(t * 3); o.rR = [a, 0, 0.12]; o.rL = [a, 0, -0.12]; o.hx = -0.35; o.by = 0.04 * A(S(t * 3)); o.brx = -0.08; }],
  ['conductor', 'Maestro', '🎼', 40, 'd', (t, o) => { o.rR = [1.3 + 0.5 * S(t * 4), 0.4 * C(t * 4), 0.45 + 0.3 * S(t * 8)]; o.rL = [1.0 + 0.3 * S(t * 2), 0, -0.45]; o.hy = 0.25 * S(t * 2); o.hx = -0.1; o.brx = -0.05; }],
  ['row', 'Row the Boat', '🚣', 35, '', (t, o) => { const r = S(t * 4); o.by = -0.78; o.lR = o.lL = -1.5; o.rR = [1.25 + 0.6 * r, 0, 0.2]; o.rL = [1.25 + 0.6 * r, 0, -0.2]; o.ux = 0.3 * r; }],
  ['penguin', 'Penguin Waddle', '🐧', 30, 'd', (t, o) => { const w = S(t * 6); o.rR = [0, 0, 0.4]; o.rL = [0, 0, -0.4]; o.brz = 0.16 * w; o.lR = 0.2 * w; o.lL = -0.2 * w; o.by = 0.04 * A(w); o.hz = -0.15 * w; }],
  ['sprinkler', 'Sprinkler', '💦', 35, 'd', (t, o) => { o.rL = [2.6, 0, -1.0]; o.rR = [1.57, 0, 0.2]; o.bry = -0.8 + ((Math.floor(t * 6) % 8) / 8) * 1.6; o.lR = -0.2 * A(S(t * 12)); o.by = 0.03 * A(S(t * 12)); }],
  ['lasso', 'Lasso', '🤠', 40, '', (t, o) => { o.rR = [2.8 + 0.2 * S(t * 10), 0, 0.4 + 0.25 * C(t * 10)]; o.rL = [1.0, 0, -0.2]; o.by = 0.06 * A(S(t * 5)); o.lR = -0.2 * A(S(t * 5)); o.hx = -0.1; }],
  ['bunny', 'Bunny Hop', '🐰', 30, 'd', (t, o) => { const j = A(S(t * 5)); o.by = 0.35 * j; o.rR = [2.6, 0, -0.1]; o.rL = M(o.rR); o.lR = o.lL = -0.35 * j; o.hz = 0.15 * S(t * 2.5); }],
  ['shuffle2', 'Side Shuffle', '🦀', 30, 'd', (t, o) => { o.bx = 0.3 * S(t * 3); o.lRz = 0.3 * A(S(t * 6)); o.lLz = -0.3 * A(S(t * 6)); o.rR = [0.5, 0, 0.3 + 0.3 * S(t * 6)]; o.rL = [0.5, 0, -0.3 + 0.3 * S(t * 6)]; o.by = 0.04 * A(S(t * 6)); }],
  ['tap', 'Tap Dance', '👞', 45, 'd', (t, o) => { o.lR = -0.45 * pos(S(t * 14)); o.lL = -0.45 * pos(S(t * 14 + PI)); o.rR = [0.3, 0, 0.9]; o.rL = M(o.rR); o.by = 0.03 * A(S(t * 14)); o.hy = 0.15 * S(t * 3.5); }],
  ['disco', 'Disco Fever', '🕺', 45, 'd', (t, o) => { const p = S(t * 4); o.rR = [1.0 + 1.4 * pos(p), 0, 0.55 - 0.7 * pos(-p)]; o.rL = [0.2, 0, -0.35]; o.bx = 0.08 * p; o.brz = -0.08 * p; o.hy = 0.3 * p; o.lR = -0.2 * pos(p); }],
  ['slowclap', 'Slow Clap', '👏', 20, '', (t, o) => { const c = A(S(t * 3)); o.rR = [1.45, 0.5 - c * 0.5, 0]; o.rL = [1.45, -0.5 + c * 0.5, 0]; o.hx = 0.1; o.hy = -0.2; }],
  ['fingerguns', 'Finger Guns', '👉', 30, '', (t, o) => { const r = pos(S(t * 8)); o.rR = [1.5 + 0.3 * r, 0, 0.1]; o.rL = [1.5 + 0.3 * pos(S(t * 8 + PI)), 0, -0.1]; o.hy = 0.25 * S(t * 2); o.hz = 0.1; o.by = 0.03 * r; }],
  ['powerup', 'Power Up', '⚡', 55, '', (t, o) => { o.by = -0.15; o.ux = 0.25; o.rR = [0.4, 0, 0.6 + 0.08 * S(t * 30)]; o.rL = [0.4, 0, -0.6 - 0.08 * S(t * 30)]; o.bx = 0.02 * S(t * 40); o.hx = -0.2; o.lRz = 0.25; o.lLz = -0.25; }],
  ['horse', 'Horse Ride', '🏇', 40, 'd', (t, o) => { o.lRz = 0.35; o.lLz = -0.35; o.by = -0.25 + 0.12 * A(S(t * 6)); o.rR = [1.3, 0.3, -0.25]; o.rL = [1.3, -0.3, 0.25]; o.bx = 0.12 * S(t * 3); o.hy = 0.15 * S(t * 3); }],
  ['dizzy', 'Dizzy', '😵', 25, '', (t, o) => { o.hx = 0.2 * S(t * 4); o.hz = 0.25 * C(t * 4); o.bx = 0.1 * S(t * 2); o.brz = 0.1 * S(t * 3); o.rR = [0.3 * S(t * 3), 0, 0.5]; o.rL = [0.3 * S(t * 3 + 1), 0, -0.5]; o.lR = 0.15 * S(t * 2); }],
  ['ninja', 'Ninja Stance', '🥷', 45, '', (t, o) => { o.by = -0.3; o.lR = -0.9; o.lL = 0.55; o.rR = [1.57, 0, -0.18]; o.rL = [1.57, 0, 0.18]; o.hy = 0.1 * S(t * 1.5); o.ux = 0.1 + 0.03 * S(t * 2); }],
  ['hero', 'Hero Landing', '🦸', 65, '', (t, o) => { const p = (t % 2.2) / 2.2; if (p < 0.3) { const k = p / 0.3; o.by = 1.4 * (1 - k * k); o.rR = [0, 0, 2.4]; o.rL = [0, 0, -2.4]; o.lR = -0.4; } else { o.by = -0.45; o.lR = -1.2; o.lL = 0.65; o.rR = [0.4, 0, 0.5]; o.rL = [0.6, 0, -1.3]; o.ux = 0.5; o.hx = -0.3; } }],
  ['noodle', 'Noodle Arms', '🍜', 30, 'd', (t, o) => { o.rR = [0.5 * S(t * 6), 0, 1.4 + 0.5 * S(t * 6 + 1)]; o.rL = [0.5 * S(t * 6 + 2), 0, -1.4 - 0.5 * S(t * 6 + 3)]; o.brz = 0.1 * S(t * 6); o.bx = 0.08 * S(t * 3); o.hz = 0.15 * S(t * 6 + 1); }],
  ['roof', 'Raise the Roof', '🏠', 35, 'd', (t, o) => { const b = A(S(t * 8)); o.rR = [2.75 + 0.35 * b, 0, 0.3]; o.rL = M(o.rR); o.by = 0.06 * b; o.hx = -0.2 * b; o.lR = -0.15 * b; }],
  ['salsa', 'Salsa', '🌶️', 45, 'd', (t, o) => { const b = S(t * 6); o.lR = -0.3 * b; o.lL = 0.3 * b; o.bx = 0.1 * b; o.bry = 0.3 * S(t * 3); o.rR = [0.6, 0, 1.0 + 0.3 * b]; o.rL = [0.6, 0, -1.0 + 0.3 * b]; o.hy = -0.25 * S(t * 3); }],
  ['twist', 'The Twist', '🌀', 35, 'd', (t, o) => { o.bry = 0.5 * S(t * 8); o.rR = [0.9, 0, 0.5]; o.rL = [0.9, 0, -0.5]; o.by = -0.12 + 0.08 * A(S(t * 8)); o.ux = 0.12; o.hy = -0.4 * S(t * 8); }],
  ['hello', 'Big Hello', '🙌', 20, '', (t, o) => { o.rR = [0, 0, 2.7 + 0.4 * S(t * 9)]; o.rL = [0, 0, -2.7 - 0.4 * S(t * 9)]; o.by = 0.05 * A(S(t * 4.5)); o.hz = 0.1 * S(t * 4.5); }],
  ['yoga', 'Tree Pose', '🌳', 35, '', (t, o) => { o.lR = -0.45; o.lRz = 1.0; o.rR = [3.0, 0, -0.15]; o.rL = [3.0, 0, 0.15]; o.brz = 0.04 * S(t * 2); o.hx = -0.1; }],
  ['ballet', 'Ballerina', '🩰', 55, 's', (t, o) => { o.bry = t * 6; o.rR = [2.6, 0, -0.45]; o.rL = M(o.rR); o.lR = -0.5; o.by = 0.08 + 0.04 * S(t * 6); o.hx = -0.15; }],
  ['sumo', 'Sumo Stomp', '🤼', 40, '', (t, o) => { const p = S(t * 3); o.by = -0.3; o.lRz = 0.6 + 0.6 * pos(p); o.lLz = -0.6 - 0.6 * pos(-p); o.rR = [0.6, 0, 0.45]; o.rL = M(o.rR); o.brz = -0.12 * p; o.ux = 0.2; }],
  ['gorilla', 'Gorilla', '🦍', 40, '', (t, o) => { o.rR = [1.4 + 0.35 * S(t * 12), 0, -0.45]; o.rL = [1.4 + 0.35 * S(t * 12 + PI), 0, 0.45]; o.ux = 0.3; o.by = -0.2; o.lRz = 0.35; o.lLz = -0.35; o.hx = -0.3; }],
];
// special versions: effect + name + extra price + speed
export const EMOTE_FX = {
  gold: { n: 'Golden', p: 120, e: '✨' }, love: { n: 'Lovely', p: 60, e: '💗' }, music: { n: 'Groovy', p: 50, e: '🎵' },
  fire: { n: 'Blazing', p: 150, e: '🔥', sp: 1.15 }, frost: { n: 'Frosty', p: 120, e: '❄️', sp: 0.9 }, neon: { n: 'Neon', p: 200, e: '🌈' },
  cosmic: { n: 'Cosmic', p: 420, e: '🌌', sp: 0.85 }, storm: { n: 'Electric', p: 180, e: '⚡', sp: 1.25 }, party: { n: 'Party', p: 90, e: '🎉' },
  shadow: { n: 'Shadow', p: 160, e: '🌑' }, toxic: { n: 'Toxic', p: 100, e: '☢️' }, bubble: { n: 'Bubbly', p: 70, e: '🫧' },
};
// some emotes have their own effect even in the normal version
const OWN_FX = { nap: 'zzz', cry: 'tears', rage: 'steam', dizzy: 'stars', heart: 'love', kiss: 'love', propose: 'love', conductor: 'music', meditate: 'gold', powerup: 'storm', trophy: 'party' };
const FX_KEYS = Object.keys(EMOTE_FX);
export const GEN_EMOTES = [];
export const EMOTE_DEF = {};
BASE_EMOTES.forEach(([k, name, emoji, price, flags, fn], i) => {
  const base = { id: 'em_' + k, name, price, keys: true, emoji };
  GEN_EMOTES.push(base);
  EMOTE_DEF[base.id] = { fn, flags, sp: 1, fx: OWN_FX[k] || null, dance: flags.includes('d') };
  for (let j = 0; j < 5; j++) {
    const fk = FX_KEYS[(i * 5 + j * 7) % FX_KEYS.length];
    const f = EMOTE_FX[fk], id = `em_${k}_${fk}`;
    if (EMOTE_DEF[id]) continue;
    GEN_EMOTES.push({ id, name: `${f.n} ${name}`, price: price + f.p, keys: true, emoji, fxe: f.e });
    EMOTE_DEF[id] = { fn, flags, sp: f.sp || 1, fx: fk, dance: flags.includes('d') };
  }
});
