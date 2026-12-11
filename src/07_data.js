/* =====================================================================
   Styles, abilities, Flows, Lawless items, rarities, ranks
   ===================================================================== */
const RARITIES = ['Rare', 'Epic', 'Legendary', 'Mythic', 'Generational'];
const RARITY_ODDS = [55, 28, 12, 4.5, 0.5];
const RARITY_HEX = { Rare: '#4aa8ff', Epic: '#b65cff', Legendary: '#ffc53a', Mythic: '#ff3d52', Generational: '#ffffff' };
const NEED_BALL = 'NEED THE BALL';
const GK_ONLY = 'KEEPERS ONLY: PLAY IN GOAL';

const STYLES = {
  ROOKIE: { name: 'ROOKIE', rarity: 'Rare', hair: '#3b2a22', hairShape: 'short', aura: '#3fd6ff', blurb: 'Reads the whole pitch. The free starter, and it can still win games.', abilities: ['vision', 'quickShot', 'burst'], awaken: { move: { name: 'PERFECT VISION', kind: 'vision', desc: 'See every passing lane for 8s and burst away.' }, name: 'FIRST LIGHT', desc: '+12% speed and shot power.', mods: { speed: 1.12, shot: 1.12 } } },
  SPRINTER: { name: 'SPRINTER', rarity: 'Rare', hair: '#c8323e', hairShape: 'long', aura: '#ff5a3c', blurb: 'Raw pace. Burns past the back line, then bends it in.', abilities: ['turbo', 'cutInside', 'curler'], awaken: { move: { name: 'LIGHT SPEED', kind: 'lightspeed', desc: 'A huge dash forward that nobody can tackle.' }, name: 'RED LINE', desc: '+18% speed, and sprinting costs no stamina.', mods: { speed: 1.18, stamDrain: 0 } } },
  PHANTOM: { name: 'PHANTOM', rarity: 'Epic', hair: '#17151f', hairShape: 'bob', aura: '#9a6bff', blurb: 'A slippery dribbler that leaves black feathers and frozen defenders behind.', abilities: ['zigzag', 'feint', 'shadowStep'], awaken: { move: { name: 'SHADOW STEP', kind: 'shadow', desc: 'Flash forward and freeze every defender near you.' }, name: 'NIGHTFALL', desc: 'Your feint recharges three times as fast, and you are 10% faster.', perk: 'dodge', mods: { speed: 1.1 } } },
  TRICKSTER: { name: 'TRICKSTER', rarity: 'Epic', hair: '#ff5fb0', hairShape: 'messy', aura: '#ff5fb0', blurb: 'Flicks, nutmegs and snap feints. Makes defenders look silly.', abilities: ['rainbow', 'nutmeg', 'whiplash'], awaken: { move: { name: 'ANKLE STORM', kind: 'storm', desc: 'Every opponent near you loses their footing.' }, name: 'SHOWTIME', desc: 'Your feint recharges three times as fast and tricks recharge even faster.', perk: 'dodge', mods: { cdRate: 1.5 } } },
  ENFORCER: { name: 'ENFORCER', rarity: 'Epic', hair: '#8a1f33', hairShape: 'swept', aura: '#ffb02e', blurb: 'Midfield general. Flattens attackers and threads perfect through balls.', abilities: ['armSwipe', 'pinpointPass', 'shoulderCharge'], awaken: { move: { name: 'SHOCKWAVE', kind: 'shockwave', desc: 'Knock down every opponent near you.' }, name: 'IRON WALL', desc: 'Tackles reach 60% further and come back twice as fast, and nobody can tackle you.', perk: 'tank', mods: { tackleRange: 1.6, tackleCd: 0.5 } } },
  SHAMBLER: { name: 'SHAMBLER', rarity: 'Legendary', hair: '#a6c49c', hairShape: 'messy', aura: '#7dff6a', blurb: 'An undead dribble nobody can tackle, and long arms that steal anything.', abilities: ['undeadShuffle', 'graveGrab', 'lurch'], awaken: { move: { name: 'GRAVE PULL', kind: 'pull', desc: 'Pull the ball to your feet from up to 14 blocks away.' }, name: 'RISEN', desc: 'Nobody can tackle you, and you are 12% faster.', perk: 'tank', mods: { speed: 1.12 } } },
  PROWLER: { name: 'PROWLER', rarity: 'Legendary', hair: '#2b2f3a', hairShape: 'swept', aura: '#ff9d2e', blurb: 'A predator in the box. Smells loose balls first and finishes them first time.', abilities: ['scent', 'pounce', 'oneTouch'], awaken: { move: { name: 'APEX POUNCE', kind: 'pounce', desc: 'Leap onto the ball from up to 16 blocks away.' }, name: 'APEX', desc: '+22% speed when you do not have the ball, and +20% shot power.', mods: { huntSpeed: 1.22, shot: 1.2 } } },
  MAGNET: { name: 'MAGNET', rarity: 'Mythic', hair: '#eef2f7', hairShape: 'fluffy', aura: '#8fd4ff', blurb: 'Kills any high ball dead on the boot, then finishes it in the air.', abilities: ['skyTrap', 'volley', 'magnetPull'], awaken: { move: { name: 'SKY CANNON', kind: 'skycannon', desc: 'Pop the ball up and volley it at full power.' }, name: 'GRAVITY', desc: '+22% shot power and 10% faster.', mods: { shot: 1.22, speed: 1.1 } } },
  THUNDER: { name: 'THUNDER', rarity: 'Mythic', hair: '#f2f2f2', hairShape: 'flattop', aura: '#ffe14d', blurb: 'A long-range bomber. Shots from 30 blocks out that dip, wobble and burn keepers.', abilities: ['longBomb', 'loaded', 'knuckle'], awaken: { move: { name: 'THUNDERBOLT', kind: 'bolt', desc: 'A straight shot so hard the keeper cannot catch it.' }, name: 'STORM', desc: '+30% shot power.', mods: { shot: 1.3 } } },
  WARDEN: { name: 'WARDEN', rarity: 'Epic', hair: '#3a3f4a', hairShape: 'crop', aura: '#5fb0ff', blurb: 'A wall at the back. Blocks shots, clears danger and shuts the best striker out of the game.', abilities: ['bodyBlock', 'sweepKick', 'lockdown'],
    awaken: { move: { name: 'FORTRESS', kind: 'fortress', desc: 'Every opponent near you slows right down for 3s.' }, name: 'BULWARK', desc: 'Tackles reach further and come back faster, and nobody can tackle you.', perk: 'tank', mods: { tackleRange: 1.5, tackleCd: 0.6 } } },
  MAESTRO: { name: 'MAESTRO', rarity: 'Legendary', hair: '#5a3a22', hairShape: 'ponytail', aura: '#e6c35c', blurb: 'Runs the game. One-twos, perfect through balls and a whole team that plays faster.', abilities: ['oneTwo', 'pinpointPass', 'tempo'],
    awaken: { move: { name: 'SYMPHONY', kind: 'symphony', desc: 'Your whole team bursts away, and you see every passing lane.' }, name: 'CONDUCTOR', desc: 'Abilities recharge even faster and you are 10% quicker.', mods: { cdRate: 1.3, speed: 1.1 } } },
  BLITZ: { name: 'BLITZ', rarity: 'Legendary', hair: '#ff3b2f', hairShape: 'undercut', aura: '#ff3b5c', blurb: 'Never stops running. Hunts the ball down and pokes it away without leaving the ground.', abilities: ['hunt', 'poke', 'burst'],
    awaken: { move: { name: 'RED ALERT', kind: 'steal', desc: 'Lunge at a carrier up to 10 blocks away and take the ball.' }, name: 'FRENZY', desc: '+15% speed, and tackles come back twice as fast.', mods: { speed: 1.15, tackleCd: 0.5 } } },
  COMET: { name: 'COMET', rarity: 'Mythic', hair: '#bde8ff', hairShape: 'afro', aura: '#7cf2ff', blurb: 'Lives in the air. Rocket jumps, overheads and volleys from anywhere.', abilities: ['rocketJump', 'overhead', 'meteorStrike'],
    awaken: { move: { name: 'STARFALL', kind: 'starfall', desc: 'Leap sky high and crash down, knocking over everyone near you.' }, name: 'ORBIT', desc: '+20% shot power, 15% faster, and abilities recharge faster.', mods: { shot: 1.2, speed: 1.15, cdRate: 1.3 } } },
  RAILGUN: { name: 'RAILGUN', rarity: 'Generational', hair: '#f2d35a', hairShape: 'spiky', aura: '#4c7dff', blurb: 'The striker of a generation. Shots fly dead straight from anywhere.', abilities: ['impactShot', 'call', 'overhead'], awaken: { move: { name: 'RAILSHOT', kind: 'bolt', desc: 'Dead straight, top power, from anywhere.' }, name: 'OVERDRIVE', desc: '+25% shot power, 10% faster, and abilities recharge faster.', mods: { shot: 1.25, speed: 1.1, cdRate: 1.3 } } },
  KESTREL: { name: 'KESTREL', rarity: 'Rare', hair: '#d9a53a', hairShape: 'spiky', aura: '#7fe0ff', blurb: 'Never stops running. Fresh legs, quick passes and quick shots.', abilities: ['secondWind', 'snapPass', 'skyPass'],
    awaken: { move: { name: 'SLIPSTREAM', kind: 'lightspeed', desc: 'A huge dash forward that nobody can tackle.' }, name: 'TAILWIND', desc: '+12% speed, and sprinting costs half the stamina.', mods: { speed: 1.12, stamDrain: 0.5 } } },
  ANCHOR: { name: 'ANCHOR', rarity: 'Rare', hair: '#2d2a28', hairShape: 'crop', aura: '#4fd0a0', blurb: 'A tidy defender. Wins the ball back, clears it long and never runs out of legs.', abilities: ['lurch', 'anchorDrop', 'secondWind'],
    awaken: { move: { name: 'DEEP WATER', kind: 'fortress', desc: 'Every opponent near you slows right down for 3s.' }, name: 'BEDROCK', desc: 'Tackles come back faster, and nobody can tackle you.', perk: 'tank', mods: { tackleCd: 0.6 } } },
  FEATHER: { name: 'FEATHER', rarity: 'Epic', hair: '#f4f0e6', hairShape: 'bob', aura: '#ffb8e6', blurb: 'A soft touch. Chips the keeper and floats the ball over tackles.', abilities: ['chipShot', 'rainbow', 'dropShot'],
    awaken: { move: { name: 'UPDRAFT', kind: 'skycannon', desc: 'Pop the ball up and volley it at full power.' }, name: 'WEIGHTLESS', desc: '+12% speed and +15% shot power.', mods: { speed: 1.12, shot: 1.15 } } },
  CAPTAIN: { name: 'CAPTAIN', rarity: 'Legendary', hair: '#7a4a24', hairShape: 'swept', aura: '#ff7043', blurb: 'Leads from the front. Shields the team, keeps everyone running and threads the killer ball.', abilities: ['rally', 'pinpointPass', 'command'],
    awaken: { move: { name: 'ARMBAND', kind: 'symphony', desc: 'Your whole team bursts away, and you see every passing lane.' }, name: 'LEADER', desc: 'Abilities recharge faster and you are 10% quicker.', mods: { cdRate: 1.25, speed: 1.1 } } },
  GLACIER: { name: 'GLACIER', rarity: 'Mythic', hair: '#cfefff', hairShape: 'long', aura: '#9fe8ff', blurb: 'Freezes the game around the ball, then picks the corner with a wobbling shot.', abilities: ['frost', 'bodyBlock', 'knuckle'],
    awaken: { move: { name: 'WHITEOUT', kind: 'shadow', desc: 'Flash forward and freeze every defender near you.' }, name: 'DEEP FREEZE', desc: '+18% shot power, and tackles reach 30% further.', mods: { shot: 1.18, tackleRange: 1.3 } } },
  SPARK: { name: 'SPARK', rarity: 'Rare', hair: '#e8ff5a', hairShape: 'bun', aura: '#c6ff3d', blurb: 'Quick feet and a short fuse. Zaps the nearest defender, then snaps a pass or a shot.', abilities: ['zap', 'sparkDash', 'quickShot'],
    awaken: { move: { name: 'LIGHTNING STEP', kind: 'lightspeed', desc: 'A huge dash forward that nobody can tackle.' }, name: 'OVERLOAD', desc: '+12% speed, and abilities recharge faster.', mods: { speed: 1.12, cdRate: 1.3 } } },
  TITAN: { name: 'TITAN', rarity: 'Legendary', hair: '#4a2c1a', hairShape: 'mohawk', aura: '#ff8a2a', blurb: 'A battering ram at the back. Charges through anyone in the way, blocks shots and boots the ball clear.', abilities: ['ram', 'bodyBlock', 'clearance'],
    awaken: { move: { name: 'EARTHQUAKE', kind: 'shockwave', desc: 'Knock down every opponent near you.' }, name: 'JUGGERNAUT', desc: 'Nobody can tackle you, abilities recharge faster and you are 10% faster.', perk: 'tank', mods: { speed: 1.1, cdRate: 1.3 } } },
  // the content pack (owner, Nov 2026: "make way more content"): six more characters, made from tried and tested powers
  VORTEX: { name: 'VORTEX', rarity: 'Epic', hair: '#1f8fff', hairShape: 'swept', aura: '#4dd8ff', blurb: 'Spins defenders dizzy. Zigzags through, cuts inside and bends it into the corner.', abilities: ['tornadoSpin', 'cutInside', 'curler'],
    awaken: { move: { name: 'CYCLONE', kind: 'lightspeed', desc: 'A huge dash forward that nobody can tackle.' }, name: 'WHIRLWIND', desc: '+12% speed and +10% shot power.', mods: { speed: 1.12, shot: 1.1 } } },
  NOVA: { name: 'NOVA', rarity: 'Legendary', hair: '#ffe9a3', hairShape: 'fluffy', aura: '#ffd84d', blurb: 'A shooting star. Rockets into the air, kills high balls dead and chips the keeper.', abilities: ['rocketJump', 'supernova', 'chipShot'],
    awaken: { move: { name: 'SUPERNOVA', kind: 'starfall', desc: 'Leap sky high and crash down, knocking over everyone near you.' }, name: 'STARLIGHT', desc: '+15% shot power, and abilities recharge faster.', mods: { shot: 1.15, cdRate: 1.3 } } },
  SENTINEL: { name: 'SENTINEL', rarity: 'Rare', hair: '#3a3f55', hairShape: 'crop', aura: '#9aa6ff', blurb: 'Reads every pass. Steps in, pokes it away and sends it long.', abilities: ['poke', 'bodyBlock', 'intercept'],
    awaken: { move: { name: 'NO ENTRY', kind: 'fortress', desc: 'Every opponent near you slows right down for 3s.' }, name: 'WATCHTOWER', desc: 'Tackles reach 25% further and come back faster.', mods: { tackleRange: 1.25, tackleCd: 0.75 } } },
  JESTER: { name: 'JESTER', rarity: 'Epic', hair: '#ff9ad8', hairShape: 'afro', aura: '#ff5fd2', blurb: 'Pure showtime. Rainbow flicks, fake shots and feints that leave defenders on the floor.', abilities: ['rainbow', 'fakeVolley', 'jokerSwap'],
    awaken: { move: { name: 'GRAND FINALE', kind: 'shadow', desc: 'Flash forward and freeze every defender near you.' }, name: 'SHOWTIME', desc: '+10% speed, and abilities recharge faster.', perk: 'dodge', mods: { speed: 1.1, cdRate: 1.25 } } },
  TEMPEST: { name: 'TEMPEST', rarity: 'Mythic', hair: '#2a1f4f', hairShape: 'long', aura: '#7a5cff', blurb: 'A storm in boots. Zaps the nearest defender, locks down their best attacker and hits a wobbling knuckleball.', abilities: ['zap', 'gale', 'knuckle'],
    awaken: { move: { name: 'THUNDERCLAP', kind: 'storm', desc: 'Every opponent near you loses their footing.' }, name: 'SUPERCELL', desc: '+15% shot power, and tackles reach 30% further.', mods: { shot: 1.15, tackleRange: 1.3 } } },
  ACE: { name: 'ACE', rarity: 'Legendary', hair: '#c4161c', hairShape: 'messy', aura: '#ff3d3d', blurb: 'Never wastes a touch. Quick shots, first-time finishes and fresh legs when everyone else is tired.', abilities: ['quickShot', 'oneTouch', 'aceShot'],
    awaken: { move: { name: 'ACE SHOT', kind: 'bolt', desc: 'A straight shot so hard the keeper cannot catch it.' }, name: 'IN THE ZONE', desc: '+12% speed and +12% shot power.', mods: { speed: 1.12, shot: 1.12 } } },
  // keeper styles (owner, Nov 2026): spun, kept and equipped like any style; their powers work when you play in goal (in goal any other style's moves work too). Bots never get them
  FORTRESS: { name: 'FORTRESS', rarity: 'Rare', gk: true, hair: '#2b2b33', hairShape: 'flattop', aura: '#ffb02e', blurb: 'A keeper built like a wall. Giant gloves, hands of iron and a kick that reaches the other box. Its powers work in goal.', abilities: ['bigGloves', 'ironHands', 'cannonKick'],
    awaken: { move: { name: 'GROUND SLAM', kind: 'shockwave', desc: 'Knock down every opponent near you.' }, name: 'THE WALL', desc: '+15% shot power, and tackles reach 30% further.', mods: { shot: 1.15, tackleRange: 1.3 } } },
  LYNX: { name: 'LYNX', rarity: 'Epic', gk: true, hair: '#d9d2c5', hairShape: 'spiky', aura: '#7dff9a', blurb: 'Springy reflexes. Leaps right across the goal, slows shots down and throws it out in a flash. Its powers work in goal.', abilities: ['catLeap', 'slowShot', 'quickThrow'],
    awaken: { move: { name: 'NINE LIVES', kind: 'lightspeed', desc: 'A huge dash forward that nobody can tackle.' }, name: 'CAT REFLEXES', desc: '+12% speed, and abilities recharge faster.', mods: { speed: 1.12, cdRate: 1.3 } } },
  // Nov 2026 (owner: "add another generational person", "add more content"): a second Generational (a winger, with a power of
  // its own: FLASH STEP), a defender and a third keeper
  ZENITH: { name: 'ZENITH', rarity: 'Generational', hair: '#f3eeff', hairShape: 'undercut', aura: '#d65cff', blurb: 'The winger of a generation. Blinks past defenders in a flash of light, then bends it into the top corner.', abilities: ['flashStep', 'zigzag', 'curler'],
    awaken: { move: { name: 'WORLD STOP', kind: 'worldstop', desc: 'Every opponent within 12 blocks freezes for 1.5s while you burst away.' }, name: 'HIGHEST POINT', desc: '+15% speed, +15% shot power, and abilities recharge faster.', mods: { speed: 1.15, shot: 1.15, cdRate: 1.3 } } },
  BASTION: { name: 'BASTION', rarity: 'Epic', hair: '#1d1d24', hairShape: 'flattop', aura: '#ff6b3d', blurb: 'A defender who never gives an inch. Swipes attackers off the ball, keeps the whole back line standing and sends it long.', abilities: ['armSwipe', 'rally', 'shieldBash'],
    awaken: { move: { name: 'LAST STAND', kind: 'steal', desc: 'Lunge at a carrier up to 10 blocks away and take the ball.' }, name: 'IMMOVABLE', desc: 'Nobody can tackle you, and tackles reach 40% further.', perk: 'tank', mods: { tackleRange: 1.4 } } },
  AEGIS: { name: 'AEGIS', rarity: 'Legendary', gk: true, hair: '#e9e4d8', hairShape: 'long', aura: '#ffe066', blurb: 'A keeper like a golden shield. Holds every shot, leaps right across the goal and slows shots down. Its powers work in goal.', abilities: ['ironHands', 'catLeap', 'lastStand'],
    awaken: { move: { name: 'SHIELD WALL', kind: 'fortress', desc: 'Every opponent near you slows right down for 3s.' }, name: 'GUARDIAN', desc: '+12% speed, and abilities recharge faster.', mods: { speed: 1.12, cdRate: 1.3 } } },
};
/* content pack 2 (owner, Nov 30 2026: "more content!!!"): four more characters, one for each outfield spot, each with a move
   nobody else has (DRILL SHOT, AFTERIMAGE, HEARTBEAT, TETHER) */
Object.assign(STYLES, {
  AUGER: { name: 'AUGER', rarity: 'Legendary', hair: '#3a2a1e', hairShape: 'topknot', aura: '#ff8c42', blurb: 'A striker who goes straight through. Spinning shots bore through every defender in the way.', abilities: ['drillShot', 'quickShot', 'scent'],
    awaken: { move: { name: 'BREAKTHROUGH', kind: 'bolt', desc: 'A straight shot so hard the keeper cannot catch it.' }, name: 'CORE DRILL', desc: '+20% shot power and 8% faster.', mods: { shot: 1.2, speed: 1.08 } } },
  MIRAGE: { name: 'MIRAGE', rarity: 'Mythic', hair: '#f6d28b', hairShape: 'curtains', aura: '#ffd27a', blurb: 'A winger made of heat haze. Defenders chase a copy while the real one is already gone.', abilities: ['afterimage', 'cutInside', 'zigzag'],
    awaken: { move: { name: 'HEAT HAZE', kind: 'shadow', desc: 'Flash forward and freeze every defender near you.' }, name: 'SHIMMER', desc: '+15% speed, and your feint recharges three times as fast.', perk: 'dodge', mods: { speed: 1.15 } } },
  PULSE: { name: 'PULSE', rarity: 'Rare', hair: '#c2185b', hairShape: 'braids', aura: '#ff4d8d', blurb: 'The heartbeat of the team. Keeps everyone running and gets the moves ready again.', abilities: ['heartbeat', 'snapPass', 'rally'],
    awaken: { move: { name: 'ADRENALINE', kind: 'symphony', desc: 'Your whole team bursts away, and you see every passing lane.' }, name: 'RHYTHM', desc: 'Abilities recharge faster, and sprinting costs half the stamina.', mods: { cdRate: 1.3, stamDrain: 0.5 } } },
  LATCH: { name: 'LATCH', rarity: 'Epic', hair: '#20242c', hairShape: 'wolf', aura: '#9cff57', blurb: 'A defender who never lets go. Chains the attacker down, then pokes the ball away.', abilities: ['tether', 'poke', 'clearance'],
    awaken: { move: { name: 'LOCKJAW', kind: 'steal', desc: 'Lunge at a carrier up to 10 blocks away and take the ball.' }, name: 'GRIP', desc: 'Tackles reach 35% further, and nobody can tackle you.', perk: 'tank', mods: { tackleRange: 1.35 } } },
});
/* content pack 3 (owner, Dec 2026: "add more content"): four more characters, one for each outfield spot, each with a move
   nobody else has (SKYFALL, BLINK, SWAP, REWIND) */
Object.assign(STYLES, {
  CASCADE: { name: 'CASCADE', rarity: 'Epic', hair: '#5ec8ff', hairShape: 'swept', aura: '#5ec8ff', blurb: 'A striker whose shots fall out of the sky. Up over everyone, then straight down into the net.', abilities: ['skyfall', 'skyTrap', 'burst'],
    awaken: { move: { name: 'WATERFALL', kind: 'skycannon', desc: 'Pop the ball up and volley it at full power.' }, name: 'HIGH TIDE', desc: '+18% shot power and 8% faster.', mods: { shot: 1.18, speed: 1.08 } } },
  FLICKER: { name: 'FLICKER', rarity: 'Legendary', hair: '#ecebff', hairShape: 'spiky', aura: '#c38bff', blurb: 'A winger who is never where you think. Blinks past defenders and is gone.', abilities: ['blink', 'cutInside', 'zigzag'],
    awaken: { move: { name: 'AFTERGLOW', kind: 'lightspeed', desc: 'A huge dash forward that nobody can tackle.' }, name: 'STROBE', desc: '+15% speed, and your feint recharges three times as fast.', perk: 'dodge', mods: { speed: 1.15 } } },
  RELAY: { name: 'RELAY', rarity: 'Rare', hair: '#1f5c3a', hairShape: 'short', aura: '#3ddc84', blurb: 'A midfielder who is everywhere at once. Swaps places with a teammate in a flash.', abilities: ['swap', 'snapPass', 'burst'],
    awaken: { move: { name: 'FULL CIRCUIT', kind: 'symphony', desc: 'Your whole team bursts away, and you see every passing lane.' }, name: 'CONNECTED', desc: 'Abilities recharge faster, and 10% faster.', mods: { cdRate: 1.3, speed: 1.1 } } },
  CHRONO: { name: 'CHRONO', rarity: 'Mythic', hair: '#d9c27a', hairShape: 'long', aura: '#ffd166', blurb: 'A defender who can turn back time. Beaten for pace? Two seconds later, back in the way.', abilities: ['rewind', 'poke', 'clearance'],
    awaken: { move: { name: 'TIME LOCK', kind: 'worldstop', desc: 'Every opponent near you freezes for 1.5s, and you burst away.' }, name: 'PARADOX', desc: 'Tackles reach 30% further, and nobody can tackle you.', perk: 'tank', mods: { tackleRange: 1.3 } } },
});
/* STORY characters (owner, Nov 25 2026: "one time only characters"): you only get them by finishing a STORY chapter. Never in
   spins, never on bots, never for blueprints (story: true) */
Object.assign(STYLES, {
  ROGUE: { name: 'ROGUE', rarity: 'Epic', story: true, hair: '#2b2b33', hairShape: 'swept', aura: '#3dffb0', blurb: 'A street winger from the back pitches. Cuts inside, nutmegs anyone and never stops running.', abilities: ['cutInside', 'nutmeg', 'streetSpin'],
    awaken: { move: { name: 'STREET DASH', kind: 'lightspeed', desc: 'A huge dash forward that nobody can tackle.' }, name: 'BACK PITCH', desc: '+14% speed, and abilities recharge faster.', mods: { speed: 1.14, cdRate: 1.3 } } },
  IRONCLAD: { name: 'IRONCLAD', rarity: 'Legendary', story: true, hair: '#8a8f9e', hairShape: 'flattop', aura: '#9fb4ff', blurb: 'The wall of the City League. Nothing gets past, and every clearance lands at a teammate\'s feet.', abilities: ['bodyBlock', 'ironWall', 'lockdown'],
    awaken: { move: { name: 'IRON GATE', kind: 'fortress', desc: 'Every opponent near you slows right down for 3s.' }, name: 'UNBREAKABLE', desc: 'Nobody can tackle you, and tackles reach 40% further.', perk: 'tank', mods: { tackleRange: 1.4 } } },
  NIMBUS: { name: 'NIMBUS', rarity: 'Mythic', story: true, hair: '#dff3ff', hairShape: 'fluffy', aura: '#8fd8ff', blurb: 'The captain of Stormhaven. Passes so fast they leave thunder behind, and nobody ever cuts them out.', abilities: ['stormPass', 'tempo', 'snapPass'], // STORY chapter 5 (Nov 30 2026)
    awaken: { move: { name: 'STORM FRONT', kind: 'symphony', desc: 'Your whole team bursts away, and you see every passing lane.' }, name: 'EYE OF THE STORM', desc: '+12% speed, and abilities recharge faster.', mods: { speed: 1.12, cdRate: 1.3 } } },
  SOLARIS: { name: 'SOLARIS', rarity: 'Generational', story: true, hair: '#ffd23d', hairShape: 'spiky', aura: '#ff9d2e', blurb: 'The champion of the Voxel Cup. Shots burn like the sun, and keepers never see them coming.', abilities: ['impactShot', 'solarFlare', 'loaded'],
    awaken: { move: { name: 'SOLAR FLARE', kind: 'worldstop', desc: 'Every opponent within 12 blocks freezes for 1.5s while you burst away.' }, name: 'SUPERNOVA HEART', desc: '+15% speed, +20% shot power, and abilities recharge faster.', mods: { speed: 1.15, shot: 1.2, cdRate: 1.3 } } },
});
/** each character's role (owner, Nov 2026: "place each character's role so one defender one winger"): shown in the Locker,
    where you start a match (until you pick another spot for that style) and where bots play it */
const ROLES = { ST: { name: 'STRIKER', spots: ['ST', 'FW'] }, WING: { name: 'WINGER', spots: ['LW', 'RW'] }, MID: { name: 'MIDFIELD', spots: ['MID'] }, DEF: { name: 'DEFENDER', spots: ['DEF', 'DEF2'] }, GK: { name: 'KEEPER', spots: ['GK'] } };
const ROLE_WHERE = { ST: 'STARTS UP FRONT', WING: 'STARTS ON THE WING', MID: 'STARTS IN MIDFIELD', DEF: 'STARTS AT THE BACK', GK: 'STARTS IN GOAL' };
const STYLE_ROLE = {
  ROOKIE: 'ST', PROWLER: 'ST', MAGNET: 'ST', THUNDER: 'ST', COMET: 'ST', RAILGUN: 'ST', NOVA: 'ST', ACE: 'ST', SOLARIS: 'ST', ROGUE: 'WING', IRONCLAD: 'DEF',
  AUGER: 'ST', MIRAGE: 'WING', PULSE: 'MID', LATCH: 'DEF', NIMBUS: 'MID',
  CASCADE: 'ST', FLICKER: 'WING', RELAY: 'MID', CHRONO: 'DEF',
  SPRINTER: 'WING', PHANTOM: 'WING', TRICKSTER: 'WING', FEATHER: 'WING', SPARK: 'WING', VORTEX: 'WING', JESTER: 'WING', ZENITH: 'WING',
  ENFORCER: 'MID', MAESTRO: 'MID', BLITZ: 'MID', KESTREL: 'MID', CAPTAIN: 'MID', TEMPEST: 'MID',
  SHAMBLER: 'DEF', WARDEN: 'DEF', ANCHOR: 'DEF', GLACIER: 'DEF', TITAN: 'DEF', SENTINEL: 'DEF', BASTION: 'DEF',
};
for (const k in STYLES) STYLES[k].role = STYLES[k].gk ? 'GK' : STYLE_ROLE[k] || 'MID';
/** the spot a style starts in, and whether a spot suits it */
const roleSpot = (id) => ROLES[(STYLES[id] || STYLES.ROOKIE).role].spots[0];
const roleFits = (id, spot) => !!STYLES[id] && ROLES[STYLES[id].role].spots.includes(spot);
const STYLE_IDS = Object.keys(STYLES);
const GK_IDS = STYLE_IDS.filter((k) => STYLES[k].gk); // keeper styles
// how each character moves when it uses a move (Player.moveAnim): picked from MOVE_ANIMS so that two characters with the same move
// never do it the same way (owner, Nov 26 2026: "if you can't, at least change their animation")
const MOVE_ANIMS = ['cross', 'point', 'spin', 'leap', 'stomp', 'swipe', 'burst', 'flex', 'salute', 'roar'];
const STYLE_ANIM = (() => {
  const out = {};
  for (const id of STYLE_IDS) {
    let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const taken = new Set(STYLE_IDS.filter((o) => out[o] && STYLES[o].abilities.some((a) => STYLES[id].abilities.includes(a))).map((o) => out[o]));
    out[id] = MOVE_ANIMS.map((_, i) => MOVE_ANIMS[(h + i) % MOVE_ANIMS.length]).find((k) => !taken.has(k)) || MOVE_ANIMS[h % MOVE_ANIMS.length];
  }
  return out;
})();
/** a bot's style: common styles most of the time, the rare ones now and then (like the spins) */
const BOT_STYLE_ODDS = { Rare: 40, Epic: 30, Legendary: 15, Mythic: 10, Generational: 5 };
function botStyle(spot) {
  let r = Math.random() * 100;
  const fit = spot && spot !== 'GK' && Math.random() < 0.8; // most bots play a character made for their spot (a defender at the back, a winger on the wing)
  for (const rar of RARITIES) {
    r -= BOT_STYLE_ODDS[rar];
    if (r < 0) {
      const pool = STYLE_IDS.filter((k) => STYLES[k].rarity === rar && !STYLES[k].gk && !STYLES[k].story), mine = fit ? pool.filter((k) => roleFits(k, spot)) : pool; // bots never play a keeper style
      if (mine.length) return pick(mine);
      if (pool.length) return pick(pool);
    }
  }
  return 'ROOKIE';
}

function nearBall(p, m, r = 1.9) {
  const b = m.ball;
  if (b.owner === p) return true;
  if (b.owner) return false;
  return dist2D(b.pos, p.pos) < r && b.pos.y - p.pos.y < 2.4;
}
/** where an ability shot goes: your aim, or a bot's pick. corner: a power shot that bots place into a corner, like a real player would */
function aimFor(p, m, corner = false) { return p.isHuman ? (p.aimV || m.aim).clone() : AI.shotTarget(p, m, null, corner); }

const ABILITIES = {
  /* signature moves (owner, Nov 26 2026: "actual new moves, not a different person with a combo of some random moves"): every
     character that only had moves other characters have too gets one of its own (anim: how its user moves, Player.moveAnim) */
  shadowStep: { // PHANTOM
    name: 'SHADOW STEP', cd: 12, icon: 'dash', big: true, anim: 'cross',
    desc: 'With the ball: vanish and appear right behind the defender in front of you, the ball still at your feet.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const t = m.opponentInFront(p, 6, 0.9); if (!t) return 'NOBODY IN FRONT';
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      FX.sparks(p.pos.x, 1, p.pos.z, '#2a1d3a', 24, 4, 0.2, 0.6); FX.sparks(p.pos.x, 1, p.pos.z, p.aura, 10, 3);
      p.pos.set(clamp(t.pos.x + fx * 1.8, -F.W + 1, F.W - 1), 0, clamp(t.pos.z + fz * 1.8, -F.L + 1.5, F.L - 1.5));
      m.ball.pos.set(p.pos.x + fx * 0.6, BALL_R, p.pos.z + fz * 0.6);
      p.tackleProof = 0.5; t.pickBlock = Math.max(t.pickBlock, 0.6);
      FX.sparks(p.pos.x, 1, p.pos.z, '#2a1d3a', 24, 4, 0.2, 0.6); FX.ring(p.pos.x, 0.2, p.pos.z, p.aura, 1.4, 20); Sfx.dodge();
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.oppInFront && c.dGoal < 40; },
  },
  shoulderCharge: { // ENFORCER
    name: 'SHOULDER CHARGE', cd: 13, icon: 'grab', big: true, anim: 'roar',
    desc: 'Off the ball: charge at the opponent in front. If you reach them, they go flying and drop the ball.',
    use(p, m) {
      if (m.ball.owner === p) return 'ONLY OFF THE BALL';
      const t = m.opponentInFront(p, 7, 0.8); if (!t) return 'NO TARGET IN RANGE';
      const dx = t.pos.x - p.pos.x, dz = t.pos.z - p.pos.z, l = len2D(dx, dz) || 1;
      p.yaw = Math.atan2(dx, dz);
      m.dashP(p, dx / l, dz / l, 16, clamp(l / 16, 0.15, 0.42), { onEnd: () => {
        if (dist2D(t.pos, p.pos) < 2.3 && t.state !== 'down' && m.knockDown(t, 1.4, dx / l, dz / l, 6, p)) { Sfx.punch(); FX.sparks(t.pos.x, 1.2, t.pos.z, p.aura, 16, 5); if (m.involvesHuman(p, t)) Shake.add(0.35); }
      } });
      Sfx.dodge(); return true;
    },
    ai(p, m, c) { return !c.hasBall && c.carrierOpp && c.carrierDist < 6 && c.carrierDist > 2; },
  },
  magnetPull: { // MAGNET
    name: 'MAGNET PULL', cd: 10, icon: 'trap', anim: 'point',
    desc: 'A loose ball up to 12 blocks away flies straight to your feet.',
    use(p, m) {
      const b = m.ball; if (b.owner) return 'ONLY A LOOSE BALL';
      const dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d > 12) return 'TOO FAR AWAY'; if (d < 1.2) return 'IT IS AT YOUR FEET';
      const T = clamp(d / 18, 0.25, 0.6);
      b.vel.set(dx / T, (BALL_R - b.pos.y + 0.5 * BALL_G * T * T) / T, dz / T); b.curve.set(0, 0, 0); b.gMul = 1; b.straightT = 0;
      b.kick = { by: p, type: 'pass', to: p, t: m.time, trail: p.aura, special: null, counted: false, aerial: false, curved: false, fx: b.pos.x, fz: b.pos.z }; b.touch(p);
      FX.ring(b.pos.x, b.pos.y, b.pos.z, p.aura, 1, 16); FX.ring(p.pos.x, 0.3, p.pos.z, p.aura, 1.4, 20); Sfx.zap();
      return true;
    },
    ai(p, m, c) { return !m.ball.owner && c.looseDist > 3 && c.looseDist < 11; },
  },
  sweepKick: { // WARDEN
    name: 'SWEEP KICK', cd: 12, icon: 'boot', anim: 'spin',
    desc: 'A spinning low sweep: everyone close to you loses their footing, and a ball they carry pops loose.',
    use(p, m) {
      const near = m.opponents(p).filter((o) => !o.isGK && o.state !== 'down' && dist2D(o.pos, p.pos) < 2.8);
      if (!near.length) return 'NOBODY CLOSE ENOUGH';
      for (const o of near) { const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, l = len2D(dx, dz) || 1; m.knockDown(o, 0.9, dx / l, dz / l, 2.5, p); }
      FX.ring(p.pos.x, 0.2, p.pos.z, p.aura, 2.8, 30); FX.dirt(p.pos.x, p.pos.z, 0, 0, 14, 1.2); Sfx.slide();
      return true;
    },
    ai(p, m, c) { return c.carrierOpp && c.carrierDist < 2.6; },
  },
  meteorStrike: { // COMET
    name: 'METEOR STRIKE', cd: 9, icon: 'shot', big: true, anim: 'leap',
    desc: 'With the ball close: leap high and smash it down at goal in a trail of fire. Hard for keepers to read.',
    use(p, m) {
      if (!nearBall(p, m)) return NEED_BALL;
      const b = m.ball;
      if (b.owner === p) { b.release(); b.pos.set(p.pos.x + Math.sin(p.yaw) * 0.5, BALL_R, p.pos.z + Math.cos(p.yaw) * 0.5); } // from your boot
      b.vel.set(Math.sin(p.yaw) * 0.6, 8, Math.cos(p.yaw) * 0.6); b.kick = { by: p, type: 'flick', t: m.time, trail: '#ff7a2e' }; b.touch(p); p.pickBlock = 0.5;
      p.vel.y = 7.5; p.onGround = false;
      p.pending = { t: 0.36, fn: () => {
        if (dist2D(b.pos, p.pos) < 3 && (!b.owner || b.owner === p)) { m.shootAt(p, aimFor(p, m, true), 1, { mult: 1.22, trail: '#ff7a2e', special: 'volley', keepPos: true, aerial: true }); FX.sparks(b.pos.x, b.pos.y, b.pos.z, '#ff7a2e', 24, 7); }
      } };
      FX.ring(p.pos.x, 0.2, p.pos.z, '#ff7a2e', 1.6, 22); Sfx.boing();
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.dGoal < 24 && c.angleOK; },
  },
  skyPass: { // KESTREL
    name: 'SKY PASS', cd: 9, icon: 'pass', big: true, anim: 'salute',
    desc: 'With the ball: a high hanging pass that drops onto your teammate furthest up the pitch.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      let best = null; for (const t of m.teams[p.team]) if (t !== p && !t.isGK && (!best || m.prog(p.team, t.pos) > m.prog(p.team, best.pos))) best = t;
      if (!best || m.prog(p.team, best.pos) < m.prog(p.team, p.pos) - 2) return 'NOBODY UP AHEAD';
      m.passTo(p, best, { lob: true }); FX.ring(p.pos.x, 0.3, p.pos.z, p.aura, 1.2, 18);
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.pressure < 5 && c.dGoal > 25; },
  },
  anchorDrop: { // ANCHOR
    name: 'ANCHOR DROP', cd: 14, icon: 'wall', anim: 'stomp',
    desc: 'Stamp the ground: every opponent within 5 blocks slows right down for 2.5s.',
    use(p, m) {
      const near = m.opponents(p).filter((o) => !o.isGK && dist2D(o.pos, p.pos) < 5);
      if (!near.length) return 'NOBODY CLOSE ENOUGH';
      for (const o of near) { o.fx.slowed = Math.max(o.fx.slowed || 0, 2.5); FX.ring(o.pos.x, 0.2, o.pos.z, '#9fb4ff', 0.9, 14); }
      FX.ring(p.pos.x, 0.15, p.pos.z, p.aura, 5, 40); FX.dust(p.pos.x, p.pos.z, 10); if (m.involvesHuman(p, ...near)) Shake.add(0.3); Sfx.boom();
      return true;
    },
    ai(p, m, c) { return c.defending && c.carrierDist < 4.5; },
  },
  dropShot: { // FEATHER
    name: 'DROP SHOT', cd: 10, icon: 'shot', big: true, anim: 'swipe',
    desc: 'A shot that floats up over the keeper and drops hard under the bar.',
    use(p, m) {
      if (!nearBall(p, m)) return NEED_BALL;
      const t = aimFor(p, m), b = m.ball; t.y = clamp(t.y, 1.2, F.GH - 0.5);
      const from = b.owner === p ? V3(p.pos.x + Math.sin(p.yaw) * 0.6, BALL_R, p.pos.z + Math.cos(p.yaw) * 0.6) : b.pos.clone();
      const d = dist2D(from, t), T = clamp(d / 15, 0.6, 1.9), g = BALL_G * 1.7;
      p.stats.shots++;
      return m.kick(p, (t.x - from.x) / T, (t.y - from.y + 0.5 * g * T * T) / T, (t.z - from.z) / T, { type: 'shot', gMul: 1.7, trail: p.aura, kickStyle: 'strike', kickDur: 0.36, special: 'chip' }) || NEED_BALL;
    },
    ai(p, m, c) { return c.hasBall && c.dGoal > 12 && c.dGoal < 28 && c.angleOK; },
  },
  command: { // CAPTAIN
    name: 'COMMAND', cd: 18, icon: 'call', anim: 'point',
    desc: 'Rally your team: every teammate\'s moves are 5 seconds closer to ready, and their stamina fills right up.',
    use(p, m) {
      for (const q of m.teams[p.team]) { if (q === p) continue; for (const a of q.abil) a.cd = Math.max(0, a.cd - 5); q.stamina = 100; q.exhausted = false; FX.ring(q.pos.x, 0.25, q.pos.z, p.aura, 1.2, 16); }
      FX.ring(p.pos.x, 0.25, p.pos.z, p.aura, 2.4, 28); Sfx.cutin();
      return true;
    },
    ai(p, m, c) { return m.teams[p.team].some((q) => q !== p && q.abil.some((a) => a.cd > 6)); },
  },
  sparkDash: { // SPARK
    name: 'SPARK DASH', cd: 11, icon: 'bolt', big: true, anim: 'burst',
    desc: 'With the ball: an electric dash 9 blocks ahead. Anyone you pass close to is shocked for a moment.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      for (const o of m.opponents(p)) {
        if (o.isGK) continue;
        const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
        if (along > -0.5 && along < 9.5 && side < 1.8 && m.stun(o, 0.7)) FX.sparks(o.pos.x, 1.2, o.pos.z, '#ffe14d', 10, 4);
      }
      m.dashP(p, fx, fz, 20, 0.45); p.tackleProof = 0.5;
      for (let i = 0; i < 9; i++) FX.trail(p.pos.x + fx * i, 0.6 + Math.random(), p.pos.z + fz * i, '#ffe14d', 0.2, 0.4);
      Sfx.zap(); return true;
    },
    ai(p, m, c) { return c.hasBall && c.oppInFront && c.dGoal < 35; },
  },
  tornadoSpin: { // VORTEX
    name: 'TORNADO SPIN', cd: 12, icon: 'flip', big: true, anim: 'spin',
    desc: 'Spin like a tornado: everyone within 3 blocks is blown away, and nobody can tackle you while you spin.',
    use(p, m) {
      const near = m.opponents(p).filter((o) => !o.isGK && o.state !== 'down' && dist2D(o.pos, p.pos) < 3.2);
      if (!near.length) return 'NOBODY CLOSE ENOUGH';
      for (const o of near) { const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, l = len2D(dx, dz) || 1; m.knockDown(o, 0.6, dx / l, dz / l, 7, p); }
      p.tackleProof = 0.8; FX.ring(p.pos.x, 0.3, p.pos.z, '#ffffff', 2.2, 26); FX.ring(p.pos.x, 1.0, p.pos.z, p.aura, 3, 30); Sfx.swoosh();
      return true;
    },
    ai(p, m, c) { return (c.hasBall || c.carrierOpp) && c.pressure < 2.6; },
  },
  supernova: { // NOVA
    name: 'SUPERNOVA', cd: 15, icon: 'eye', big: true, anim: 'burst',
    desc: 'A blinding flash of light: opponents within 9 blocks who are looking your way freeze for a moment.',
    use(p, m) {
      const hit = m.opponents(p).filter((o) => { if (o.isGK) return false; const dx = p.pos.x - o.pos.x, dz = p.pos.z - o.pos.z, d = Math.hypot(dx, dz); return d < 9 && (dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw)) / (d || 1) > -0.2; });
      if (!hit.length) return 'NOBODY TO DAZZLE';
      for (const o of hit) m.stun(o, 0.9);
      FX.sparks(p.pos.x, 1.6, p.pos.z, '#ffffff', 60, 12, 0.22, 0.5); FX.ring(p.pos.x, 1, p.pos.z, '#fff6c0', 3, 30); Sfx.zap();
      if (m.involvesHuman(...hit) && typeof Hud !== 'undefined' && Hud.flash) Hud.flash('#ffffff');
      return true;
    },
    ai(p, m, c) { return c.nearOpp < 7; },
  },
  intercept: { // SENTINEL
    name: 'INTERCEPT', cd: 12, icon: 'eye', anim: 'salute',
    desc: 'For 4s you read their passes: any pass of theirs that comes within 4 blocks of you is yours.',
    use(p) { p.fx.intercept = 4; FX.ring(p.pos.x, 0.25, p.pos.z, p.aura, 4, 34); return true; },
    ai(p, m, c) { return c.carrierOpp && c.carrierDist < 14 && c.carrierDist > 4; },
  },
  jokerSwap: { // JESTER
    name: 'JOKER SWAP', cd: 12, icon: 'fake', big: true, anim: 'flex',
    desc: 'Swap places with your teammate furthest up the pitch in a puff of confetti. If you had the ball, it comes with you.',
    use(p, m) {
      let best = null; for (const t of m.teams[p.team]) if (t !== p && !t.isGK && t.state === 'free' && (!best || m.prog(p.team, t.pos) > m.prog(p.team, best.pos))) best = t;
      if (!best) return 'NOBODY TO SWAP WITH';
      const b = m.ball, had = b.owner === p, mateHad = b.owner === best, a = p.pos.clone();
      for (const q of [p, best]) for (let i = 0; i < 18; i++) FX.lit.spawn(q.pos.x, 1 + Math.random(), q.pos.z, rand(-3, 3), rand(1, 5), rand(-3, 3), 0.12, 1, col(pick(['#ff5fb0', '#ffe14d', '#3dd8ff', '#7dff6a'])), 0.5, 1);
      p.pos.copy(best.pos); best.pos.copy(a); p.vel.set(0, 0, 0); best.vel.set(0, 0, 0);
      if (had) b.pos.set(p.pos.x, BALL_R, p.pos.z); if (mateHad) b.pos.set(best.pos.x, BALL_R, best.pos.z);
      Sfx.boing(); return true;
    },
    ai(p, m, c) { return c.hasBall && c.pressure < 2.5 && c.dGoal > 20; },
  },
  gale: { // TEMPEST
    name: 'GALE', cd: 13, icon: 'dash', big: true, anim: 'swipe',
    desc: 'A gust of wind blows everyone in front of you back, and a loose ball in front flies on the way you face.',
    use(p, m) {
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), b = m.ball, bd = dist2D(b.pos, p.pos);
      const hits = m.opponents(p).filter((o) => { if (o.isGK) return false; const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz); return d < 8 && (dx * fx + dz * fz) / (d || 1) > 0.5; });
      const ballHit = !b.owner && bd < 8 && ((b.pos.x - p.pos.x) * fx + (b.pos.z - p.pos.z) * fz) / (bd || 1) > 0.5;
      if (!hits.length && !ballHit) return 'NOTHING IN FRONT';
      for (const o of hits) m.knockDown(o, 0.7, fx, fz, 8, p);
      if (ballHit) { b.vel.x += fx * 14; b.vel.z += fz * 14; b.vel.y += 3; b.touch(p); }
      for (let i = 0; i < 26; i++) { const k = rand(0.5, 8), sd = rand(-2.5, 2.5); FX.trail(p.pos.x + fx * k + fz * sd, rand(0.3, 2), p.pos.z + fz * k - fx * sd, '#dff6ff', 0.14, 0.5); }
      Sfx.swoosh(); return true;
    },
    ai(p, m, c) { return !c.hasBall && c.carrierOpp && c.carrierDist < 6; },
  },
  aceShot: { // ACE
    name: 'ACE SHOT', cd: 11, icon: 'shot', big: true, anim: 'point',
    desc: 'A low, hard shot that picks the corner furthest from the keeper by itself.',
    use(p, m) {
      if (!nearBall(p, m)) return NEED_BALL;
      const k = m.keeperOf(1 - p.team), side = k ? (k.pos.x > 0 ? -1 : 1) : (Math.random() < 0.5 ? -1 : 1);
      return m.shootAt(p, V3(side * (F.GW - 0.9), 0.7, m.oppGoalZ(p.team)), 0.95, { trail: p.aura, exact: true }) || NEED_BALL;
    },
    ai(p, m, c) { return c.hasBall && c.dGoal < 24 && c.angleOK; },
  },
  shieldBash: { // BASTION
    name: 'SHIELD BASH', cd: 12, icon: 'shield', anim: 'roar',
    desc: 'Bash into the opponent with the ball within 4 blocks and take it cleanly, no slide needed.',
    use(p, m) {
      const o = m.ball.owner; if (!o || o.team === p.team || o.isGK) return 'NOBODY TO BASH';
      const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, l = len2D(dx, dz) || 1; if (l > 4.2) return 'TOO FAR AWAY';
      p.yaw = Math.atan2(dx, dz);
      m.dashP(p, dx / l, dz / l, 14, clamp(l / 14, 0.1, 0.3), { onEnd: () => { if (m.ball.owner === o && dist2D(o.pos, p.pos) < 2.2 && m.steal(p, o)) { FX.ring(p.pos.x, 0.3, p.pos.z, p.aura, 1.6, 20); Sfx.punch(); } } });
      return true;
    },
    ai(p, m, c) { return c.carrierOpp && c.carrierDist < 4 && c.carrierDist > 1.2; },
  },
  lastStand: { // AEGIS
    name: 'LAST STAND', cd: 16, icon: 'glove', anim: 'flex',
    desc: 'For 6s your dives reach 50% further and you are back on your feet at once.',
    use(p) { if (!p.isGK) return GK_ONLY; p.fx.stand = 6; FX.ring(p.pos.x, 0.25, p.pos.z, p.aura, 2.4, 28); return true; },
    ai() { return false; },
  },
  streetSpin: { // ROGUE
    name: 'STREET SPIN', cd: 12, icon: 'flip', big: true, anim: 'spin',
    desc: 'With the ball: spin round the defender in front of you and come out on their other side.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const t = m.opponentInFront(p, 3.6, 1.0); if (!t) return 'NOBODY IN FRONT';
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), sd = (t.pos.x - p.pos.x) * fz - (t.pos.z - p.pos.z) * fx > 0 ? -1 : 1; // round the side they are not on
      const ax = t.pos.x + fz * sd * 1.5 - p.pos.x, az = t.pos.z - fx * sd * 1.5 - p.pos.z, la = len2D(ax, az) || 1; // first beside them...
      m.dashP(p, ax / la, az / la, la / 0.2, 0.2, { onEnd: () => { // ...then round behind them
        const bx = t.pos.x + fx * 1.8 - p.pos.x, bz = t.pos.z + fz * 1.8 - p.pos.z, lb = len2D(bx, bz) || 1;
        m.dashP(p, bx / lb, bz / lb, lb / 0.2, 0.2, { onEnd: () => { p.yaw = Math.atan2(fx, fz); } }); p.tackleProof = Math.max(p.tackleProof, 0.3);
      } });
      p.tackleProof = 0.5; t.pickBlock = Math.max(t.pickBlock, 0.6); Sfx.dodge();
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.oppInFront; },
  },
  ironWall: { // IRONCLAD
    name: 'IRON WALL', cd: 14, icon: 'wall', anim: 'stomp',
    desc: 'For 4s nobody dribbles past you: the first opponent who comes within 2 blocks with the ball loses it to you.',
    use(p) { p.fx.ironwall = 4; FX.ring(p.pos.x, 0.25, p.pos.z, '#9fb4ff', 2.3, 28); return true; },
    ai(p, m, c) { return c.carrierOpp && c.carrierDist < 9; },
  },
  solarFlare: { // SOLARIS
    name: 'SOLAR FLARE', cd: 11, icon: 'beam', big: true, anim: 'burst',
    desc: 'A blazing shot that knocks aside every defender between you and the goal on its way in.',
    use(p, m) {
      if (!nearBall(p, m)) return NEED_BALL;
      const t = aimFor(p, m), dx = t.x - p.pos.x, dz = t.z - p.pos.z, l = len2D(dx, dz) || 1, ux = dx / l, uz = dz / l;
      for (const o of m.opponents(p)) {
        if (o.isGK) continue;
        const ox = o.pos.x - p.pos.x, oz = o.pos.z - p.pos.z, along = ox * ux + oz * uz, side = ox * uz - oz * ux, sg = Math.sign(side) || 1;
        if (along > 0 && along < l && Math.abs(side) < 2) m.knockDown(o, 1, uz * sg, -ux * sg, 6, p);
      }
      const ok = m.shootAt(p, t, 1, { mult: 1.25, trail: '#ffb02e', exact: true });
      FX.sparks(p.pos.x, 1, p.pos.z, '#ffb02e', 30, 9); Sfx.boom();
      return ok || NEED_BALL;
    },
    ai(p, m, c) { return c.hasBall && c.dGoal < 30 && c.angleOK; },
  },
  /* keeper characters: only work in goal (bots never have them) */
  bigGloves: {
    name: 'GIANT GLOVES', cd: 14, icon: 'glove',
    desc: 'For 6s your hands reach much further, so shots you could only touch, you catch.',
    use(p) { if (!p.isGK) return GK_ONLY; p.fx.gloves = 6; return true; },
    ai() { return false; },
  },
  ironHands: {
    name: 'IRON HANDS', cd: 16, icon: 'fist',
    desc: 'For 6s you hold every shot you touch, even the hardest ones that would knock your hands away.',
    use(p) { if (!p.isGK) return GK_ONLY; p.fx.iron = 6; return true; },
    ai() { return false; },
  },
  cannonKick: {
    name: 'CANNON KICK', cd: 8, icon: 'boot',
    desc: 'With the ball: a huge kick to your teammate furthest up the pitch.',
    use(p, m) { if (!p.isGK) return GK_ONLY; if (m.ball.owner !== p) return NEED_BALL; return m.cannonKick(p) || 'NOBODY TO KICK IT TO'; },
    ai() { return false; },
  },
  catLeap: {
    name: 'CAT LEAP', cd: 9, icon: 'jump',
    desc: 'A huge dive right across the goal to where the ball is going, much further than a normal dive.',
    use(p, m) { if (!p.isGK) return GK_ONLY; if (m.ball.owner === p) return 'NOT WITH THE BALL'; return m.keeperDive(p, p.mx, false, true, true) || 'NOT NOW'; },
    ai() { return false; },
  },
  slowShot: {
    name: 'SLOW SHOT', cd: 16, icon: 'hourglass',
    desc: 'For 6s, a shot that comes into your box slows right down.',
    use(p) { if (!p.isGK) return GK_ONLY; p.fx.slowShot = 6; return true; },
    ai() { return false; },
  },
  quickThrow: {
    name: 'QUICK THROW', cd: 6, icon: 'pass',
    desc: 'With the ball: it flies straight to your most open teammate.',
    use(p, m) { if (!p.isGK) return GK_ONLY; if (m.ball.owner !== p) return NEED_BALL; AI.distribute(m, p); return true; },
    ai() { return false; },
  },
  vision: {
    name: 'VISION', cd: 14, icon: 'eye',
    desc: '4s of light slow-mo. Glowing block paths show your open teammates and the best shooting lane.',
    use(p) { p.fx.vision = 4; if (p.isHuman) TimeCtl.slowMo(0.7, 4); FX.ring(p.pos.x, 0.25, p.pos.z, p.aura, 1.6, 26); return true; },
    ai(p, m, c) { return c.hasBall && c.pressure > 4 && c.dGoal > 12; },
  },
  quickShot: {
    name: 'QUICK SHOT', cd: 10, icon: 'shot',
    desc: 'An instant low shot with no wind-up. Uses your aim.',
    use(p, m) { if (!nearBall(p, m)) return NEED_BALL; const t = aimFor(p, m); t.y = Math.min(t.y, 0.8); m.shootAt(p, t, 0.85, { trail: p.aura, kickDur: 0.2 }); return true; },
    ai(p, m, c) { return c.hasBall && c.dGoal < 22 && c.angleOK; },
  },
  burst: {
    name: 'BURST', cd: 12, icon: 'buff',
    desc: '2 seconds of +45% speed.',
    use(p) { p.fx.burst = 2; FX.ring(p.pos.x, 0.2, p.pos.z, p.aura, 1, 14); return true; },
    ai(p, m, c) { return (c.hasBall && c.spaceAhead && c.dGoal > 12) || (c.chasing && c.chaseDist > 9) || (c.defending && c.carrierDist > 9 && c.carrierDist < 20); },
  },
  turbo: {
    name: 'TURBO', cd: 16, icon: 'dash',
    desc: '2.5 seconds of +30% speed with a dust trail.',
    use(p) { p.fx.turbo = 2.5; return true; },
    ai(p, m, c) { return (c.hasBall && c.spaceAhead && c.dGoal > 14) || (c.chasing && c.chaseDist > 10) || (c.defending && c.carrierDist > 10 && c.carrierDist < 24); },
  },
  cutInside: {
    name: 'CUT INSIDE', cd: 16, icon: 'dash',
    desc: 'A sharp dash with the ball toward the middle. Beats one tackle.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const s = m.dir(p.team);
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      const side = p.pos.x > 0 ? -1 : 1;
      let dx = fx * 0.55 + side * 0.85, dz = fz * 0.55 + s * 0.35;
      const l = len2D(dx, dz); dx /= l; dz /= l;
      m.dashP(p, dx, dz, 13, 0.28); p.tackleProof = 0.35; // just long enough to get past the one tackle
      FX.dust(p.pos.x, p.pos.z, 6); Sfx.dodge();
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 3.4 && c.oppInFront && c.dGoal < 24 && c.dGoal > 10; }, // bots: to get a shot away, not to escape anywhere
  },
  flashStep: { // ZENITH (Nov 2026): a blink, a very fast short dash with the ball and a flash of light
    name: 'FLASH STEP', cd: 11, icon: 'dash',
    desc: 'With the ball: blink about 6 blocks the way you face in a flash of light. Nobody can tackle you on the way.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      FX.ring(p.pos.x, 0.2, p.pos.z, p.aura, 1.4, 20); FX.sparks(p.pos.x, 1, p.pos.z, '#ffffff', 14, 6, 0.15);
      m.dashP(p, fx, fz, 34, 0.18, { onEnd: () => { p.vel.x *= 0.3; p.vel.z *= 0.3; } }); p.tackleProof = Math.max(p.tackleProof, 0.45); // a blink: it stops sharp, no long slide after
      Sfx.dodge();
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 3.6 && c.oppInFront && c.dGoal > 8; },
  },
  curler: {
    name: 'CURLER', cd: 20, icon: 'shot', big: true,
    desc: 'A shot that starts wide and bends hard back in around the keeper.',
    use(p, m) { if (!nearBall(p, m)) return NEED_BALL; m.curlShot(p, aimFor(p, m)); return true; },
    ai(p, m, c) { return c.hasBall && c.dGoal < 21 && c.dGoal > 8; },
  },
  zigzag: {
    name: 'ZIGZAG', cd: 13, icon: 'dash', big: true,
    desc: 'A rapid zig-zag dash past the defender in front. Tackle-proof while dashing. Leaves black feathers.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      m.dashP(p, Math.sin(p.yaw), Math.cos(p.yaw), 14.5, 0.62, { zig: true });
      p.tackleProof = 0.45; p.fx.feathers = 0.55; Sfx.swoosh();
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 4.2 && c.oppInFront; },
  },
  feint: {
    name: 'FAKE SHOT', cd: 8, icon: 'fake',
    desc: 'Fake a shot. Defenders near you freeze for a moment and the keeper may dive the wrong way.',
    use(p, m) { if (!nearBall(p, m)) return NEED_BALL; p.kickT = 0; p.kickDur = 0.3; m.feint(p, 5, 0.45); return true; },
    ai(p, m, c) { return c.hasBall && (c.nearOpp < 4.5 || (c.dGoal < 16 && c.angleOK)); },
  },
  snapPass: {
    name: 'SNAP PASS', cd: 10, icon: 'pass',
    desc: 'An instant laser-straight pass to the teammate you aim at.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const mate = p.isHuman ? m.pickPassTarget(p) : (AI.bestPass(m, p, m.skill(p)) || {}).mate;
      if (!mate) return 'NO TEAMMATE';
      m.passTo(p, mate, { snap: true }); return true;
    },
    ai(p, m, c) { return c.hasBall && c.goodPass && c.pressure < 3.5; },
  },
  armSwipe: {
    name: 'ARM SWIPE', cd: 14, icon: 'grab',
    desc: 'Off the ball only. Shove the opponent in front to the floor for 1.5s, so they are easy to rob.',
    use(p, m) {
      if (m.ball.owner === p) return 'ONLY OFF THE BALL';
      const t = m.opponentInFront(p, 3.4, 1.1);
      if (!t) return 'NO TARGET IN RANGE';
      const dx = t.pos.x - p.pos.x, dz = t.pos.z - p.pos.z, l = len2D(dx, dz) || 1;
      p.kickT = 0; p.yaw = Math.atan2(dx, dz);
      m.knockDown(t, 1.5, dx / l, dz / l, 5, p);
      Sfx.punch(); FX.sparks(t.pos.x, 1.2, t.pos.z, p.aura, 10, 4);
      return true;
    },
    ai(p, m, c) { return !c.hasBall && c.carrierOpp && c.carrierDist < 3.1; },
  },
  pinpointPass: {
    name: 'PINPOINT PASS', cd: 10, icon: 'pass', big: true,
    desc: 'A perfect curling through ball into the space ahead of a teammate.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const mate = p.isHuman ? m.pickPassTarget(p) : AI.bestRunner(m, p);
      if (!mate) return 'NO TEAMMATE';
      m.throughBall(p, mate); return true;
    },
    ai(p, m, c) { return c.hasBall && c.runnerAhead; },
  },
  lockdown: {
    name: 'LOCKDOWN', cd: 16, icon: 'shield',
    desc: '4s of a huge tackle hitbox. Your slide tackles reach more than twice as far.',
    use(p) { p.fx.lockdown = 4; return true; },
    ai(p, m, c) { return c.defending && c.carrierDist < 9; },
  },
  undeadShuffle: {
    name: 'UNDEAD SHUFFLE', cd: 16, icon: 'dash', big: true,
    desc: '3s extended dribble with arms stretched out, swaying and auto-dodging every tackle.',
    use(p, m) { if (m.ball.owner !== p) return NEED_BALL; p.fx.shuffle = 3; p.tackleProof = 3; Sfx.swoosh(); return true; },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 5; },
  },
  graveGrab: {
    name: 'GRAVE GRAB', cd: 12, icon: 'grab', big: true,
    desc: 'A long-reach lunge that steals the ball from a nearby carrier, or snatches a loose ball.',
    use(p, m) {
      if (m.ball.owner === p) return 'ALREADY ON THE BALL';
      const b = m.ball;
      if (m.safeGK(b.owner)) return 'THE KEEPER HAS IT';
      if (b.owner && b.owner.team !== p.team && dist2D(b.owner.pos, p.pos) < 7.5) { m.graveGrab(p, b.owner); return true; }
      if (!b.owner && dist2D(b.pos, p.pos) < 6.5 && b.pos.y < 2.2) { m.graveGrab(p, null); return true; }
      return 'NO TARGET IN RANGE';
    },
    ai(p, m, c) { return !c.hasBall && ((c.carrierOpp && c.carrierDist < 6.5) || (c.looseDist < 5.5)); },
  },
  lurch: {
    name: 'LURCH', cd: 12, icon: 'dash',
    desc: 'Burst straight at the nearest ball carrier.',
    use(p, m) {
      const c = m.ball.owner;
      if (!c || c.team === p.team) return 'NO CARRIER TO CHASE';
      const d = dist2D(c.pos, p.pos);
      if (d > 24) return 'TOO FAR';
      const dx = (c.pos.x - p.pos.x) / d, dz = (c.pos.z - p.pos.z) / d;
      m.dashP(p, dx, dz, 18, Math.min(0.8, d / 18), { home: c });
      FX.feathers(p.pos.x, 0.5, p.pos.z, p.aura, 6);
      return true;
    },
    ai(p, m, c) { return c.carrierOpp && c.carrierDist > 4 && c.carrierDist < 11; },
  },
  skyTrap: {
    name: 'SKY TRAP', cd: 6, icon: 'trap',
    desc: 'For 5s, the next high ball you touch dies dead on your boot, even mid-air.',
    use(p) { p.fx.skyTrap = 5; FX.ring(p.pos.x, 0.3, p.pos.z, p.aura, 1.4, 20); return true; },
    ai(p, m, c) { return c.highBallNear; },
  },
  volley: {
    name: 'VOLLEY', cd: 6, icon: 'shot', big: true,
    desc: 'A huge volley while airborne. On the ground it flicks the ball up and volleys it for you.',
    use(p, m) { return m.volley(p); },
    ai(p, m, c) { return (c.hasBall && c.dGoal < 17 && c.angleOK) || (c.highBallNear && c.dGoal < 24); },
  },
  fakeVolley: {
    name: 'FAKE VOLLEY', cd: 8, icon: 'fake',
    desc: 'Fake the volley, freeze defenders around you, then cut the ball the other way.',
    use(p, m) { return m.fakeVolley(p); },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 4; },
  },
  impactShot: {
    name: 'IMPACT SHOT', cd: 9, icon: 'beam', big: true,
    desc: 'Infinite range, max power, zero arc. The ball flies dead straight as a glowing beam.',
    use(p, m) { if (!nearBall(p, m, 2.1)) return NEED_BALL; m.impactShot(p, aimFor(p, m, true)); return true; },
    ai(p, m, c) { return c.hasBall && c.dGoal < 30 && c.angleOK; }, // from further out it rarely goes in
  },
  call: {
    name: 'CALL', cd: 10, icon: 'call',
    desc: 'Demand the ball. Teammates instantly pass to you if you are open.',
    use(p, m) { if (m.ball.owner === p) return 'YOU HAVE THE BALL'; p.fx.call = 3; m.callNow(p); return true; },
    ai(p, m, c) { return c.mateHasBall && c.open > 4.5 && c.progAhead > 2; },
  },
  overhead: {
    name: 'OVERHEAD', cd: 8, icon: 'flip', big: true,
    desc: 'A bicycle kick off any high ball. On the ground it pops the ball up and flips into it.',
    use(p, m) { return m.overhead(p); },
    ai(p, m, c) { return (c.hasBall && c.dGoal < 14 && c.angleOK) || (c.highBallNear && c.dGoal < 20); },
  },
  /* WARDEN */
  bodyBlock: {
    name: 'BODY BLOCK', cd: 12, icon: 'wall',
    desc: 'For 2.5s, any shot or pass that comes close to you stops dead at your feet.',
    use(p) { p.fx.block = 2.5; FX.ring(p.pos.x, 0.2, p.pos.z, p.aura, 1.7, 20); return true; },
    ai(p, m, c) { return c.defending && c.carrierDist < 12; },
  },
  clearance: {
    name: 'CLEARANCE', cd: 9, icon: 'boot',
    desc: 'Boot the ball high and long up the pitch, out of danger.',
    use(p, m) { if (!nearBall(p, m)) return NEED_BALL; m.clearance(p); return true; },
    ai(p, m, c) { return c.hasBall && c.pressure < 3 && m.prog(p.team, p.pos) < -8; },
  },
  /* MAESTRO */
  oneTwo: {
    name: 'ONE-TWO', cd: 9, icon: 'pass', big: true,
    desc: 'Pass to the nearest teammate, who plays it straight back into your run.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      let mate = null, best = 24;
      for (const q of m.teams[p.team]) { if (q === p || q.isGK || q.state !== 'free') continue; const d = dist2D(q.pos, p.pos); if (d < best) { best = d; mate = q; } }
      if (!mate) return 'NO TEAMMATE NEAR';
      m.oneTwo(p, mate); return true;
    },
    ai(p, m, c) { return c.hasBall && c.pressure < 3.5 && c.dGoal < 38; },
  },
  tempo: {
    name: 'TEMPO', cd: 16, icon: 'buff',
    desc: 'Your whole team gets 6s of +25% speed.',
    use(p, m) { for (const q of m.teams[p.team]) if (!q.isGK) q.fx.tempo = 6; FX.ring(p.pos.x, 0.2, p.pos.z, p.aura, 3, 30); return true; },
    ai(p, m, c) { return (c.hasBall && c.spaceAhead) || (c.defending && c.carrierDist > 8 && c.carrierDist < 22); },
  },
  /* BLITZ */
  hunt: {
    name: 'HUNT', cd: 14, icon: 'dash',
    desc: '3s of +20% speed while you do not have the ball, and sprinting costs nothing.',
    use(p) { p.fx.hunt = 3; return true; },
    ai(p, m, c) { return c.defending && c.carrierDist > 4 && c.carrierDist < 18; },
  },
  poke: {
    name: 'POKE', cd: 12, icon: 'grab',
    desc: 'Flick the ball off a carrier up to 2 blocks away without sliding. You stay on your feet.',
    use(p, m) {
      const b = m.ball, o = b.owner;
      if (!o || o.team === p.team) return 'NO CARRIER NEAR';
      if (m.safeGK(o)) return 'THE KEEPER HAS IT';
      if (dist2D(o.pos, p.pos) > 2) return 'TOO FAR';
      if (o.tackleProof > 0 || o.iframes > 0 || o.protect > 0 || o.fx.bubble > 0) return 'THEY KEPT IT';
      b.release(); o.pickBlock = 0.5; m.possess(p); m.label(p, 'POKED', p.aura); Sfx.touch();
      return true;
    },
    ai(p, m, c) { return c.defending && c.carrierDist < 2; },
  },
  /* COMET */
  rocketJump: {
    name: 'ROCKET JUMP', cd: 8, icon: 'jump', combo: true, // bots can volley or overhead straight after
    desc: 'A huge leap to win any high ball. Land running 45% faster, and land next to the ball carrier to knock it loose.',
    use(p) { if (!p.onGround || p.state !== 'free') return 'ON THE GROUND ONLY'; p.vel.y = 13; p.onGround = false; p.rocketing = true; p.fx.burst = Math.max(p.fx.burst || 0, 5); FX.dust(p.pos.x, p.pos.z, 8); FX.ring(p.pos.x, 0.2, p.pos.z, p.aura, 1.2, 16); return true; },
    ai(p, m, c) { return (c.highBallNear && c.ballDist < 3.5) || (c.carrierOpp && c.carrierDist > 2.5 && c.carrierDist < 16); }, // bots: right under the ball, or at a carrier: land on them to knock it loose, or land running after one who got away
  },
  /* PROWLER */
  scent: {
    name: 'SCENT', cd: 12, icon: 'eye',
    desc: 'For 5s you read loose balls: a glowing mark shows where you can win it, and you run 20% faster while it is loose.',
    use(p) { p.fx.scent = 5; FX.ring(p.pos.x, 0.25, p.pos.z, p.aura, 1.3, 18); return true; },
    ai(p, m, c) { return !c.hasBall && !m.ball.owner && c.looseDist < 18; },
  },
  pounce: {
    name: 'POUNCE', cd: 10, icon: 'dash', big: true, combo: true, // bots can follow it at once (with ONE TOUCH while the ball is fresh)
    desc: 'Lunge onto a loose ball up to 12 blocks away and take it.',
    use(p, m) {
      if (m.ball.owner) return 'NO LOOSE BALL';
      const ip = AI.interceptPoint(m, p, 2.2), dx = ip.x - p.pos.x, dz = ip.z - p.pos.z, d = len2D(dx, dz);
      if (d > 12) return 'TOO FAR';
      if (d > 0.3) m.dashP(p, dx / d, dz / d, 24, Math.max(0.12, d / 24));
      p.pickBlock = 0; FX.feathers(p.pos.x, 0.5, p.pos.z, p.aura, 6); Sfx.swoosh();
      return true;
    },
    ai(p, m, c) { return !c.hasBall && c.looseDist < 11 && c.looseDist > 2.5; },
  },
  oneTouch: {
    name: 'ONE TOUCH', cd: 8, icon: 'shot', big: true,
    desc: 'A first-time finish. On a loose ball, or within 1.5s of it reaching you, it flies 40% harder.',
    use(p, m) {
      if (!nearBall(p, m)) return NEED_BALL;
      const fresh = !m.ball.owner || m.time - (p.gotBallT == null ? -9 : p.gotBallT) < 1.5;
      m.shootAt(p, aimFor(p, m), 1, { mult: fresh ? 1.4 : 1.05, trail: p.aura, kickDur: 0.2, keepPos: !m.ball.owner, special: fresh ? 'onetouch' : null });
      return true;
    },
    ai(p, m, c) { return (c.hasBall || c.looseDist < 1.8) && c.dGoal < 27 && c.angleOK; },
  },
  /* TRICKSTER */
  rainbow: {
    name: 'RAINBOW FLICK', cd: 10, icon: 'flip', big: true,
    desc: 'Flick the ball up over your head and the defender in front, then run onto it.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const b = m.ball, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      b.release(); b.vel.set(fx * 7.5 + p.vel.x * 0.3, 9.5, fz * 7.5 + p.vel.z * 0.3);
      b.kick = { by: p, type: 'flick', t: m.time, trail: p.aura }; b.touch(p); b.ignore = p; b.ignoreT = 0.45;
      p.pickBlock = 0.45; p.kickT = 0; p.kickDur = 0.35; p.kickStyle = 'backheel'; p.tackleProof = 0.9;
      const o = m.opponentInFront(p, 4.5, 0.9);
      if (o && !o.isGK) m.stun(o, 0.7);
      if (!p.isHuman) { p.ai.runTo = V3(p.pos.x + fx * 8, 0, p.pos.z + fz * 8); p.ai.runT = 1.2; }
      Sfx.swoosh();
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 3.8 && c.oppInFront; },
  },
  nutmeg: {
    name: 'NUTMEG', cd: 12, icon: 'pass', big: true,
    desc: 'Slip the ball through the legs of the defender in front and spin round him to collect it.',
    use(p, m) { return m.nutmeg(p); },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 4 && c.oppInFront; },
  },
  whiplash: {
    name: 'WHIPLASH', cd: 9, icon: 'fake',
    desc: 'Snap the ball one way and back the other. Defenders close by lose their footing.',
    use(p, m) { return m.whiplash(p); },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 3; },
  },
  /* THUNDER */
  longBomb: {
    name: 'LONG BOMB', cd: 10, icon: 'beam', big: true,
    desc: 'A full-power strike that dips late. Keepers can only punch it away. Best from 20 to 30 blocks out.',
    use(p, m) {
      if (!nearBall(p, m)) return NEED_BALL;
      const t = aimFor(p, m, true); t.y = Math.min(t.y + 0.8, 3.6);
      m.shootAt(p, t, 1, { mult: 1.3, trail: p.aura, special: 'bomb' });
      if (m.involvesHuman(p)) Shake.add(0.35);
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.dGoal > 16 && c.dGoal < 30 && c.angleOK; }, // bots: not from so far that it just gives the ball away
  },
  loaded: {
    name: 'LOADED', cd: 12, icon: 'buff',
    desc: 'For 9s you run 25% faster, and every shot leaves at full power the moment you shoot, 20% harder.',
    use(p) { p.fx.loaded = 9; FX.ring(p.pos.x, 0.25, p.pos.z, p.aura, 1.2, 18); return true; },
    ai(p, m, c) { return (c.hasBall && c.dGoal < 30) || (c.defending && c.carrierDist > 6 && c.carrierDist < 20); },
  },
  knuckle: {
    name: 'KNUCKLEBALL', cd: 8, icon: 'shot', big: true,
    desc: 'A spinless shot that wobbles in the air. Keepers misread it.',
    use(p, m) { if (!nearBall(p, m)) return NEED_BALL; m.shootAt(p, aimFor(p, m, true), 0.9, { trail: p.aura, special: 'knuckle' }); return true; },
    ai(p, m, c) { return c.hasBall && c.dGoal < 28 && c.angleOK; },
  },
  secondWind: {
    name: 'SECOND WIND', cd: 23, icon: 'buff',
    desc: 'Your stamina fills up at once, and for 3s sprinting costs half as much.',
    use(p) { p.stamina = 100; p.exhausted = false; p.fx.wind = 3; FX.ring(p.pos.x, 0.25, p.pos.z, p.aura, 1.2, 18); return true; },
    ai(p, m, c) { return p.stamina < 35; },
  },
  chipShot: {
    name: 'CHIP SHOT', cd: 12, icon: 'shot', big: true,
    desc: 'A soft lob that floats over the keeper and drops in under the bar.',
    use(p, m) { if (!nearBall(p, m)) return NEED_BALL; m.chipShot(p, aimFor(p, m)); return true; },
    ai(p, m, c) { if (!(c.hasBall && c.dGoal > 8 && c.dGoal < 24 && c.angleOK)) return false; const gk = m.keeperOf(1 - p.team); return !gk || Math.abs(gk.pos.z - m.oppGoalZ(p.team)) > 1.0 || (c.dGoal < 18 && chance(0.2)); }, // bots chip a keeper who has come off the line, and now and then from the edge of the box
  },
  rally: {
    name: 'RALLY', cd: 16, icon: 'shield',
    desc: 'You and every teammate within 10 blocks cannot be tackled for 2.5s.',
    use(p, m) { for (const t of m.teams[p.team]) if (dist2D(t.pos, p.pos) < 10) { t.tackleProof = Math.max(t.tackleProof, 2.5); FX.ring(t.pos.x, 0.25, t.pos.z, p.aura, 1, 12); } return true; },
    ai(p, m, c) { return (c.hasBall && c.pressure < 4) || (c.mateHasBall && chance(0.3)); },
  },
  frost: {
    name: 'FROST', cd: 12, icon: 'snow',
    desc: 'A blast of cold: opponents within 7 blocks slow right down for 3s.',
    use(p, m) {
      for (const o of m.opponents(p)) if (!o.isGK && dist2D(o.pos, p.pos) < 7) o.fx.slimed = Math.max(o.fx.slimed || 0, 3);
      FX.ring(p.pos.x, 0.3, p.pos.z, '#bfe9ff', 7, 40); FX.sparks(p.pos.x, 1, p.pos.z, '#e8f8ff', 24, 6);
      return true;
    },
    ai(p, m, c) { return (c.hasBall && c.nearOpp < 4) || (c.defending && c.carrierDist < 5); },
  },
  /* SPARK */
  zap: {
    name: 'ZAP', cd: 18, icon: 'bolt',
    desc: 'A spark jumps to the nearest opponent within 4 blocks and stuns them for half a second.',
    use(p, m) {
      let o = null, best = 4;
      for (const q of m.opponents(p)) { const d = dist2D(q.pos, p.pos); if (!q.isGK && q.state !== 'down' && d < best) { best = d; o = q; } }
      if (!o) return 'NOBODY CLOSE';
      if (o.iframes > 0 || o.tackleProof > 0 || o.fx.bubble > 0) return 'THEY DODGED IT';
      if (!m.stun(o, 0.5)) return 'THEY DODGED IT';
      for (let k = 1; k <= 4; k++) FX.sparks(lerp(p.pos.x, o.pos.x, k / 4), 1.1, lerp(p.pos.z, o.pos.z, k / 4), p.aura, 5, 3, 0.12, 0.3);
      FX.ring(o.pos.x, 0.3, o.pos.z, p.aura, 1.2, 16); m.label(o, 'ZAPPED', p.aura); Sfx.touch();
      return true;
    },
    ai(p, m, c) { return (c.defending && c.carrierDist < 3.5) || (c.hasBall && c.nearOpp < 2.6); },
  },
  /* TITAN */
  ram: {
    name: 'RAM', cd: 17, icon: 'dash',
    desc: 'Charge 6 blocks straight ahead. Anyone in the way gets knocked over, and nobody can tackle you while you charge.',
    use(p, m) {
      let dx = Math.sin(p.yaw), dz = Math.cos(p.yaw);
      const c = m.ball.owner;
      if (!p.isHuman && c && c.team !== p.team) { const d = dist2D(c.pos, p.pos) || 1; dx = (c.pos.x - p.pos.x) / d; dz = (c.pos.z - p.pos.z) / d; } // bots charge at the carrier
      m.dashP(p, dx, dz, 17, 0.36, { ram: true });
      p.tackleProof = Math.max(p.tackleProof, 0.5);
      FX.dust(p.pos.x, p.pos.z, 8); Sfx.dodge();
      return true;
    },
    ai(p, m, c) { return (c.hasBall && c.nearOpp < 3.5 && c.oppInFront && c.dGoal > 6) || (c.carrierOpp && c.carrierDist > 2 && c.carrierDist < 6); },
  },
  /* content pack 2 (Nov 30 2026) */
  stormPass: { // NIMBUS (STORY chapter 5)
    name: 'THUNDER PASS', cd: 12, icon: 'pass', big: true, anim: 'point',
    desc: 'A pass faster than lightning that flies through every opponent in the way. The teammate who gets it bursts away for 2s.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const mate = p.isHuman ? m.pickPassTarget(p) : AI.bestRunner(m, p);
      if (!mate) return 'NO TEAMMATE';
      if (!m.passTo(p, mate, { snap: true })) return NEED_BALL;
      m.ball.kick.pierce = true; mate.fx.burst = Math.max(mate.fx.burst || 0, 2); // only the teammate it is for can take it (Match.ballContacts)
      for (let k = 1; k <= 6; k++) FX.sparks(lerp(p.pos.x, mate.pos.x, k / 6), 1, lerp(p.pos.z, mate.pos.z, k / 6), '#8fd8ff', 3, 1.4, 0.12, 0.4);
      Sfx.zap(); return true;
    },
    ai(p, m, c) { return c.hasBall && (c.runnerAhead || c.nearOpp < 3); },
  },
  drillShot: { // AUGER
    name: 'DRILL SHOT', cd: 12, icon: 'shot', big: true, anim: 'burst',
    desc: 'A spinning shot that bores straight through every defender in its way. Only the keeper can stop it.',
    use(p, m) {
      if (!nearBall(p, m)) return NEED_BALL;
      const ok = m.shootAt(p, aimFor(p, m), 0.95, { trail: '#ff8c42' });
      if (!ok) return NEED_BALL;
      m.ball.kick.pierce = true; // Match.ballContacts and updateBlocks let it through outfield players while it is fast
      FX.sparks(p.pos.x, 0.6, p.pos.z, '#ff8c42', 18, 6, 0.15, 0.5); Sfx.zap();
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.dGoal < 26 && c.angleOK && c.oppInFront; },
  },
  afterimage: { // MIRAGE
    name: 'AFTERIMAGE', cd: 12, icon: 'dash', big: true, anim: 'swipe',
    desc: 'With the ball: dash to the side and leave a copy of yourself behind. Defenders within 6 blocks chase the copy and lose a second.',
    use(p, m) {
      if (m.ball.owner !== p) return NEED_BALL;
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), near = m.opponents(p).filter((o) => !o.isGK && dist2D(o.pos, p.pos) < 6);
      let side = Math.random() < 0.5 ? -1 : 1;
      if (near.length) { const o = near.reduce((a, q) => (dist2D(q.pos, p.pos) < dist2D(a.pos, p.pos) ? q : a)); side = (o.pos.x - p.pos.x) * fz - (o.pos.z - p.pos.z) * fx > 0 ? -1 : 1; } // away from the closest one
      let sx = fz * side, sz = -fx * side;
      if (Math.abs(p.pos.x + sx * 4) > F.W - 1.5) { sx = -sx; sz = -sz; } // not off the pitch
      const gx = p.pos.x, gz = p.pos.z;
      FX.sparks(gx, 1, gz, p.aura, 26, 1.2, 0.18, 0.9); FX.sparks(gx, 1.6, gz, '#ffffff', 10, 0.8, 0.14, 0.7); FX.ring(gx, 0.2, gz, p.aura, 1.1, 18); // the copy flickers where you were (no FX.after: the server never runs FX timers)
      m.dashP(p, sx * 0.85 + fx * 0.5, sz * 0.85 + fz * 0.5, 18, 0.24);
      for (const o of near) { o.pickBlock = Math.max(o.pickBlock, 1); if (o.state === 'free' && m.stun(o, 0.9)) m.label(o, 'FOOLED', p.aura); }
      p.tackleProof = Math.max(p.tackleProof, 0.6); Sfx.dodge();
      return true;
    },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 4; },
  },
  heartbeat: { // PULSE
    name: 'HEARTBEAT', cd: 20, icon: 'buff', anim: 'flex',
    desc: 'You and every teammate within 14 blocks get full stamina, and their other moves are 3 seconds closer to ready.',
    use(p, m) {
      for (const t of m.teams[p.team]) {
        if (dist2D(t.pos, p.pos) > 14) continue;
        t.stamina = 100; t.exhausted = false;
        if (t.abil) for (const a of t.abil) if (a.cd > 0 && a.id !== 'heartbeat') a.cd = Math.max(0, a.cd - 3);
        FX.ring(t.pos.x, 0.25, t.pos.z, '#ff4d8d', 1.1, 14);
      }
      FX.ring(p.pos.x, 0.2, p.pos.z, '#ff4d8d', 6, 30); FX.ring(p.pos.x, 0.3, p.pos.z, '#ffffff', 12, 40); // two rings: a heartbeat
      Sfx.coin(); return true;
    },
    ai(p, m, c) { return p.stamina < 40 || m.teams[p.team].filter((t) => !t.isGK && t.stamina < 40 && dist2D(t.pos, p.pos) < 14).length >= 2; },
  },
  tether: { // LATCH
    name: 'TETHER', cd: 14, icon: 'grab', anim: 'point',
    desc: 'A chain of light locks onto the opponent with the ball within 9 blocks: for 3s they are 40% slower and you are 25% faster.',
    use(p, m) {
      const o = m.ball.owner; if (!o || o.team === p.team || o.isGK) return 'NOBODY TO CATCH';
      if (dist2D(o.pos, p.pos) > 9) return 'TOO FAR AWAY';
      if (o.iframes > 0 || o.fx.bubble > 0) return 'THEY DODGED IT';
      o.fx.tethered = 3; p.fx.chase = 3;
      for (let k = 1; k <= 6; k++) FX.sparks(lerp(p.pos.x, o.pos.x, k / 6), 1.1, lerp(p.pos.z, o.pos.z, k / 6), '#9cff57', 4, 1.5, 0.12, 0.5);
      FX.ring(o.pos.x, 0.3, o.pos.z, '#9cff57', 1.3, 18); m.label(o, 'TETHERED', '#9cff57'); Sfx.zap();
      return true;
    },
    ai(p, m, c) { return c.carrierOpp && c.carrierDist > 3 && c.carrierDist < 9; },
  },
  /* content pack 3 (Dec 2026) */
  skyfall: { // CASCADE
    name: 'SKYFALL', cd: 11, icon: 'shot', big: true, anim: 'burst',
    desc: 'A shot that climbs high over everyone, then drops almost straight down onto the goal. Keepers read it late.',
    use(p, m) { if (!nearBall(p, m)) return NEED_BALL; if (Math.abs(m.oppGoalZ(p.team) - p.pos.z) < 7) return 'TOO CLOSE'; m.skyfall(p, aimFor(p, m)); return true; },
    ai(p, m, c) { return c.hasBall && c.dGoal > 12 && c.dGoal < 32 && c.angleOK && (c.oppInFront || chance(0.3)); },
  },
  blink: { // FLICKER
    name: 'BLINK', cd: 10, icon: 'dash', big: true, anim: 'swipe',
    desc: 'With the ball: vanish and appear 5 blocks ahead with it. Nobody can tackle you for half a second.',
    use(p, m) { if (m.ball.owner !== p) return NEED_BALL; return m.blink(p, BLINK_DIST); },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 3.5 && c.oppInFront && c.dGoal > 8; },
  },
  swap: { // RELAY
    name: 'SWAP', cd: 14, icon: 'flip', anim: 'point',
    desc: 'Trade places with a teammate in a flash (the one you point at). If you have the ball, it comes with you.',
    use(p, m) { const t = m.swapTarget(p); if (!t) return 'NOBODY TO SWAP WITH'; m.swapPlaces(p, t); return true; },
    ai(p, m, c) { return c.hasBall && c.nearOpp < 4 && !!m.swapTarget(p); },
  },
  rewind: { // CHRONO
    name: 'REWIND', cd: 13, icon: 'hourglass', big: true, anim: 'flex',
    desc: 'Jump back to where you were 2 seconds ago, then 1.5s of burst speed. Beaten for pace? Not any more.',
    use(p, m) { return m.rewind(p); },
    ai(p, m, c) { // beaten: the carrier is past me, and two seconds ago I was nearer my own goal
      const o = m.ball.owner, h = p.rw; if (!o || o.team === p.team || o.isGK || !h || h.length < 15) return false;
      const gz = m.oppGoalZ(1 - p.team), mine = Math.abs(p.pos.z - gz), s = h[Math.max(0, h.length - 20)];
      return Math.abs(o.pos.z - gz) + 3 < mine && Math.abs(s.z - gz) + 3 < mine;
    },
  },
};

const FLOWS = {
  SECOND_WIND: { name: 'SECOND WIND', rarity: 'Rare', color: '#7dffb0', fx: 'wind', desc: 'Your stamina refills at once. Then stamina comes back twice as fast and sprinting costs half. Green wind swirls around you.', start: { stamina: true }, mods: { stamRegen: 2.2, stamDrain: 0.5 } },
  OVERCLOCK: { name: 'OVERCLOCK', rarity: 'Epic', color: '#ff6a3c', fx: 'speed', desc: '+22% speed with and without the ball, and sprinting costs less. You leave an orange afterimage.', mods: { speed: 1.22, stamDrain: 0.75 } },
  VIPER: { name: 'VIPER', rarity: 'Epic', color: '#5dff7a', fx: 'venom', desc: 'Tackles reach 60% further (a green ring shows how far) and come back twice as fast.', mods: { tackleRange: 1.6, tackleCd: 0.5 } },
  GAMBLE: { name: 'GAMBLE', rarity: 'Legendary', color: '#ffcb3d', fx: 'coins', desc: 'A random boost: +25% speed, +25% shot power or huge stamina. 10% chance of all three. Gold coins spin over your head.', gamble: true, mods: {} },
  BLUE_FLAME: { name: 'BLUE FLAME', rarity: 'Mythic', color: '#3d8bff', fx: 'flame', desc: 'All your ability cooldowns reset at once, then run 25% faster. Blue fire burns on your head.', start: { resetCd: true }, mods: { cdRate: 1 / 0.75 } },
  IRON_NERVE: { name: 'IRON NERVE', rarity: 'Rare', color: '#c9d3e6', fx: 'aura', desc: '+12% shot power, and tackles come back 30% faster. A cool silver glow.', mods: { shot: 1.12, tackleCd: 0.7 } },
  WILDFIRE: { name: 'WILDFIRE', rarity: 'Epic', color: '#ff7a2e', fx: 'flame', desc: '+15% speed and +10% shot power, but sprinting costs 30% more. Orange fire on your head.', mods: { speed: 1.15, shot: 1.1, stamDrain: 1.3 } },
  FROSTBITE: { name: 'FROSTBITE', rarity: 'Legendary', color: '#9fe8ff', fx: 'venom', desc: 'Cooldowns 20% shorter, and tackles reach 30% further. Icy drops fall off you.', mods: { cdRate: 1 / 0.8, tackleRange: 1.3 } },
  MONARCH: { name: 'MONARCH', rarity: 'Generational', color: '#ffffff', fx: 'crown', desc: '+20% shot power, +12% speed and cooldowns 15% shorter. A crown of light floats over your head.', mods: { shot: 1.2, speed: 1.12, cdRate: 1 / 0.85 } },
};
Object.assign(FLOWS, { // the content pack: three more Flows
  STAMPEDE: { name: 'STAMPEDE', rarity: 'Rare', color: '#d69a5a', fx: 'wind', desc: '+10% speed, and sprinting costs 20% less. Dust swirls around you.', mods: { speed: 1.1, stamDrain: 0.8 } },
  ECLIPSE: { name: 'ECLIPSE', rarity: 'Epic', color: '#a66bff', fx: 'aura', desc: '+15% shot power, and cooldowns 10% shorter. A dark purple glow.', mods: { shot: 1.15, cdRate: 1 / 0.9 } },
  PHOENIX: { name: 'PHOENIX', rarity: 'Mythic', color: '#ff4d2e', fx: 'flame', desc: 'Your stamina refills at once, then +15% speed and +15% shot power. Red fire on your head.', start: { stamina: true }, mods: { speed: 1.15, shot: 1.15 } },
});
Object.assign(FLOWS, { // content pack 3 (Dec 2026): two more Flows
  RIPTIDE: { name: 'RIPTIDE', rarity: 'Rare', color: '#3fa9ff', fx: 'wind', desc: '+8% speed and +8% shot power. A blue wind swirls around you.', mods: { speed: 1.08, shot: 1.08 } },
  HALO: { name: 'HALO', rarity: 'Legendary', color: '#fff1a8', fx: 'aura', desc: 'Cooldowns 20% shorter, and sprinting costs 15% less. A soft gold glow.', mods: { cdRate: 1 / 0.8, stamDrain: 0.85 } },
});
const FLOW_IDS = Object.keys(FLOWS);
/** Awakening: a style's own transformation. It comes by itself at random moments; big plays make it come much sooner.
    For AWAKEN_TIME seconds: cooldowns reset and recharge twice as fast, ability effects last 50% longer, plus the style's own power */
const AWAKEN_TIME = 20;
/** owner: "animations for the awakening, like SPRINTER remembering his past, how he lost a race and saying he will not
    give up": a flashback before each Awakening. [the memory's scene, what happened, what they say now] */
const AWAKEN_STORY = {
  ROOKIE: ['park', 'EVERYONE PICKED ME LAST AT THE PARK', 'NOT ANYMORE. WATCH ME!'],
  SPRINTER: ['race', 'I LOST THE BIG RACE BY ONE STEP', 'I WILL NOT GIVE UP. NOT THIS TIME!'],
  PHANTOM: ['crowd', 'THEY SAID I WAS TOO SMALL TO PLAY', 'NOW THEY CANNOT EVEN SEE ME.'],
  TRICKSTER: ['crowd', 'THE WHOLE CROWD LAUGHED WHEN I FELL', 'NOW THEY LAUGH AT YOUR DEFENDERS!'],
  ENFORCER: ['goal', 'WE LOST BECAUSE I STEPPED BACK', 'I WILL NEVER STEP BACK AGAIN!'],
  SHAMBLER: ['rain', 'I GOT KNOCKED DOWN AGAIN AND AGAIN', 'AND EVERY TIME I GOT BACK UP.'],
  PROWLER: ['goal', 'I MISSED AN OPEN GOAL IN THE FINAL', 'I HAVE NOT MISSED SINCE.'],
  MAGNET: ['park', 'THE BALL ALWAYS BOUNCED AWAY FROM ME', 'NOW IT COMES TO ME!'],
  THUNDER: ['goal', 'COACH SAID: NEVER SHOOT FROM THERE', 'WATCH THIS ONE, COACH!'],
  WARDEN: ['goal', 'I LET IN THE GOAL THAT LOST THE CUP', 'NOBODY GETS PAST ME AGAIN!'],
  MAESTRO: ['crowd', 'NOBODY PASSED TO ME FOR A WHOLE SEASON', 'NOW EVERYTHING GOES THROUGH ME.'],
  BLITZ: ['race', 'I WAS ALWAYS ONE SECOND TOO LATE', 'NEVER AGAIN. I GET THERE FIRST!'],
  COMET: ['night', 'I DREAMED OF FLYING SINCE I WAS SMALL', 'TODAY I FLY!'],
  RAILGUN: ['rain', 'I PRACTISED ONE SHOT TEN THOUSAND TIMES', 'THIS IS NUMBER TEN THOUSAND AND ONE!'],
  KESTREL: ['rain', 'I RAN MY LAPS ALONE IN THE RAIN', 'MY LEGS NEVER GET TIRED NOW!'],
  ANCHOR: ['park', 'THEY CALLED ME SLOW AND HEAVY', 'GOOD LUCK MOVING ME!'],
  FEATHER: ['crowd', 'THEY SAID I WAS TOO SOFT FOR THIS GAME', 'A SOFT TOUCH. AND YOU CANNOT STOP IT.'],
  CAPTAIN: ['crowd', 'MY TEAM LOOKED AT ME WHEN WE WERE LOSING', 'FOLLOW ME. WE DO THIS TOGETHER!'],
  GLACIER: ['night', 'I FROZE IN MY FIRST BIG MATCH', 'NOW THE GAME FREEZES FOR ME.'],
  SPARK: ['crowd', 'MY TEMPER GOT ME SENT OFF', 'NOW IT GOES INTO EVERY TOUCH!'],
  TITAN: ['park', 'I WAS THE KID NOBODY WANTED ON THEIR TEAM', 'NOW NOTHING CAN STOP ME!'],
  FORTRESS: ['goal', 'A SHOT WENT RIGHT THROUGH MY HANDS', 'NEVER AGAIN. THIS IS MY GOAL!'],
  LYNX: ['goal', 'I DIVED THE WRONG WAY IN THE BIG GAME', 'I WILL NOT GUESS. I WILL KNOW!'],
  VORTEX: ['night', 'I SPUN IN CIRCLES, LOST AND DIZZY', 'NOW YOU ARE THE ONES SPINNING!'],
  NOVA: ['night', 'I WATCHED SHOOTING STARS EVERY NIGHT', 'TONIGHT I AM THE STAR!'],
  SENTINEL: ['goal', 'I TURNED MY BACK FOR ONE SECOND', 'I WILL NEVER LOOK AWAY AGAIN.'],
  JESTER: ['crowd', 'THEY TOLD ME FOOTBALL IS NOT A SHOW', 'THEN WHY IS EVERYONE WATCHING?'],
  TEMPEST: ['rain', 'I WAS SCARED OF STORMS', 'NOW I AM THE STORM!'],
  ACE: ['race', 'I WASTED THE LAST CHANCE OF THE FINAL', 'EVERY CHANCE COUNTS NOW!'],
  ZENITH: ['night', 'I TRAINED ALONE UNDER THE LIGHTS EVERY NIGHT', 'NOW I STAND AT THE TOP. ALONE.'],
  ROGUE: ['park', 'NOBODY PICKED ME FOR THEIR TEAM ON THE BACK PITCH', 'NOW EVERYONE WANTS ME.'],
  IRONCLAD: ['rain', 'WE LOST THE CITY DERBY 5 TO 0 IN THE POURING RAIN', 'NOBODY GETS PAST ME AGAIN.'],
  SOLARIS: ['crowd', 'I WATCHED THE VOXEL CUP FINAL FROM THE TOP SEAT', 'TODAY I PLAY IN IT.'],
  BASTION: ['rain', 'THEY RAN PAST ME LIKE I WAS NOT THERE', 'NOT ONE STEP FURTHER!'],
  AEGIS: ['goal', 'I PROMISED MY TEAM I WOULD KEEP THEM SAFE', 'NOTHING GETS THROUGH MY SHIELD!'],
  AUGER: ['rain', 'EVERY SHOT I TOOK HIT A DEFENDER', 'NOW THEY GO STRAIGHT THROUGH!'],
  MIRAGE: ['race', 'I WAS ALWAYS ONE STEP BEHIND THE FASTEST KID', 'NOW YOU CANNOT EVEN TELL WHERE I AM.'],
  PULSE: ['crowd', 'MY TEAM GAVE UP WHEN WE WERE 3 GOALS DOWN', 'NOT TODAY. KEEP RUNNING. ALL OF YOU!'],
  LATCH: ['park', 'THE BEST STRIKER IN TOWN RAN RINGS ROUND ME', 'THIS TIME YOU ARE NOT GETTING AWAY.'],
  CASCADE: ['rain', 'THE KEEPER CAUGHT EVERY SHOT I HIT AT HIM', 'THEN CATCH ONE THAT FALLS FROM THE SKY!'],
  FLICKER: ['night', 'THEY SAID I WAS TOO SLOW TO PLAY ON THE WING', 'YOU CANNOT STOP WHAT YOU CANNOT SEE.'],
  RELAY: ['park', 'I ALWAYS PASSED AND NEVER GOT THE BALL BACK', 'NOW I AM WHEREVER THE BALL NEEDS ME.'],
  CHRONO: ['race', 'ONE SECOND TOO LATE. EVERY SINGLE TIME', 'NOT TODAY. I AM TAKING THAT SECOND BACK.'],
  NIMBUS: ['rain', 'LIGHTNING HIT OUR PITCH WHEN I WAS SMALL. I WAS NOT SCARED', 'I WANTED TO BE THAT FAST. NOW I AM.'],
};
/** the feint (C): a step-over cut nobody can tackle you through, once every FEINT_CD seconds */
const FEINT_CD = 5;
const BOX_FREE = 5; // owner's rule: once you are in their box, their defenders wait outside it this many seconds (bot matches)
const KEEP_HOLD = 6; // you in goal: seconds you can hold the ball before it goes to a teammate by itself
/** SLOW-MO (C twice within SLOWMO_TAP seconds): with the ball, opponents within SLOWMO_RANGE (not keepers) move at SLOWMO_SLOW
    speed and nobody can tackle you, for SLOWMO_TIME or until the ball leaves you. Once every SLOWMO_CD seconds */
const SLOWMO_CD = 20, SLOWMO_TIME = 2.5, SLOWMO_RANGE = 8, SLOWMO_SLOW = 0.45, SLOWMO_TAP = 0.4;
// your shots are not lasers (owner, Nov 26 2026: "it is way too easy to score"): how far off a shot can go, in radians. A little
// always, more from far (8 to 30 blocks out), sprinting, with a defender close and with a full blast. Close in it stays sharp
const SHOT_ERR = { base: 0.012, far: 0.06, run: 0.03, press: 0.045, blast: 0.025 };
const SWITCH_SLOW = 0.45; // switching to the teammate with the ball: time slows to this for a moment
const AWAKEN_ALL = 'It comes by itself at random moments, sooner after big plays. Cooldowns reset and recharge twice as fast, and ability effects last 50% longer. Press Z for its signature move, once.';
const RAW_FLOW_DESC = 'No Flow equipped: +8% speed. Equip one from Flow Spins for a bigger buff.';

const ITEMS = {
  fist: { name: 'ROCKET FIST', icon: 'fist', desc: 'Fires a glove at the nearest opponent in front. Knocks them flat.', use(p, m) { return m.fireProjectile(p, 'fist'); }, ai(p, m, c) { return c.carrierOpp && c.carrierDist < 13 && c.carrierInFront; } },
  boom: { name: 'BOOM BLOCK', icon: 'boom', desc: 'Lob an explosive block. Blasts everyone nearby off their feet.', use(p, m) { return m.fireProjectile(p, 'boom'); }, ai(p, m, c) { return c.oppNearBall >= 2 && c.ballDist < 14 && c.ballDist > 4; } },
  slime: { name: 'SLIME SPILL', icon: 'slime', desc: 'Drops a slime puddle. Opponents who run through it slip over.', use(p, m) { return m.dropHazard(p, 'slime'); }, ai(p, m, c) { return c.chasedBy && c.hasBall; } },
  jet: { name: 'JETPACK', icon: 'jet', desc: '3.5s of flight. Hold jump to rise. +25% speed.', use(p) { p.fx.jetpack = 3.5; return true; }, ai(p, m, c) { return c.chasing && c.chaseDist > 10; } },
  snow: { name: 'SNOWBALL', icon: 'snow', desc: 'A fast snowball. Freezes the first opponent it hits for 2s.', use(p, m) { return m.fireProjectile(p, 'snow'); }, ai(p, m, c) { return c.carrierOpp && c.carrierDist < 16 && c.carrierInFront; } },
  magnet: { name: 'MAGNET', icon: 'magnet', desc: 'For 2.5s, pulls a loose ball to you and yanks it off nearby carriers.', use(p) { p.fx.magnet = 2.5; return true; }, ai(p, m, c) { return (!c.hasBall && c.looseDist < 12) || (c.carrierOpp && c.carrierDist < 7); } },
  bubble: { name: 'BUBBLE', icon: 'bubble', desc: '4s forcefield. Tackles, shoves and items bounce off you.', use(p) { p.fx.bubble = 4; return true; }, ai(p, m, c) { return c.hasBall && c.nearOpp < 3.5; } },
  wall: { name: 'BLOCK WALL', icon: 'wall', desc: 'Drops a 4-block stone wall in front of you for 6s.', use(p, m) { return m.dropHazard(p, 'wall'); }, ai(p, m, c) { return c.defending && c.carrierDist < 10 && c.carrierDist > 4 && c.dOwnGoal < 22; } },
  mine: { name: 'LANDMINE', icon: 'mine', desc: 'Plants a mine. The first opponent to step on it gets launched.', use(p, m) { return m.dropHazard(p, 'mine'); }, ai(p, m, c) { return c.chasedBy; } },
  // guns (owner, Nov 25 2026: "add guns to lawless"): toy blasters that fire energy shots; a hit knocks you over, like the other items
  blaster: { name: 'BLASTER', icon: 'blaster', desc: 'Three quick shots. Each one knocks over the first opponent it hits.', use(p) { p.gun = { left: 3, t: 0 }; return true; }, ai(p, m, c) { return (c.carrierOpp && c.carrierDist < 20 && c.carrierInFront) || (c.hasBall && c.nearOpp < 5); } },
  scatter: { name: 'SCATTER BLASTER', icon: 'scatter', desc: 'Six shots in a spread up close. Knocks over everyone in front of you.', use(p, m) { return m.fireScatter(p); }, ai(p, m, c) { return c.nearOpp < 6 && (c.carrierOpp || c.hasBall); } },
  bolt: { name: 'SUPERCHARGE', icon: 'bolt', desc: '4s of +50% speed with free sprinting.', use(p) { p.fx.supercharge = 4; return true; }, ai(p, m, c) { return (c.hasBall && c.spaceAhead) || (c.chasing && c.chaseDist > 8); } },
};
const ITEM_IDS = Object.keys(ITEMS);

/* ---------- skins: looks only, they never change stats ----------
   Every slot has a free base skin that everyone owns. The rest come from Skin Spins (and later the game pass). */
const SKIN_SLOTS = [
  { id: 'face', name: 'FACE', base: 'FACE_CALM' }, { id: 'hair', name: 'HAIR', base: 'STYLE_HAIR' }, { id: 'color', name: 'COLOUR', base: 'STYLE_COLOR' }, { id: 'kit', name: 'KIT', base: 'TEAM_KIT' },
  { id: 'boots', name: 'BOOTS', base: 'TEAM_BOOTS' }, { id: 'gloves', name: 'GLOVES', base: 'NO_GLOVES' },
  { id: 'acc', name: 'EXTRA', base: 'NO_ACC' }, { id: 'celeb', name: 'GOAL', base: 'JUMP' }, { id: 'ball', name: 'BALL', base: 'CLASSIC_BALL' },
];
const SKINS = {
  // faces (owner, Nov 2026: "add different faces"): every one is free, so everyone can look different from day one
  FACE_CALM: { slot: 'face', name: 'CALM', rarity: 'Rare', base: true, face: 'calm', desc: 'The face everyone starts with.' },
  FACE_SMILE: { slot: 'face', name: 'SMILE', rarity: 'Rare', base: true, face: 'smile', desc: 'Happy to be here.' },
  FACE_GRIN: { slot: 'face', name: 'BIG GRIN', rarity: 'Rare', base: true, face: 'grin', desc: 'All teeth.' },
  FACE_FIERCE: { slot: 'face', name: 'GAME FACE', rarity: 'Rare', base: true, face: 'fierce', desc: 'Angry eyebrows. Means business.' },
  FACE_WINK: { slot: 'face', name: 'WINK', rarity: 'Rare', base: true, face: 'wink', desc: 'One eye shut, one on the ball.' },
  FACE_FRECKLES: { slot: 'face', name: 'FRECKLES', rarity: 'Rare', base: true, face: 'freckles', desc: 'A row of freckles.' },
  FACE_STACHE: { slot: 'face', name: 'MOUSTACHE', rarity: 'Rare', base: true, face: 'stache', desc: 'A proper moustache in your hair colour.' },
  FACE_BEARD: { slot: 'face', name: 'BEARD', rarity: 'Rare', base: true, face: 'beard', desc: 'A full beard in your hair colour.' },
  FACE_BLUSH: { slot: 'face', name: 'BLUSH', rarity: 'Rare', base: true, face: 'blush', desc: 'Rosy cheeks.' },
  FACE_WIDE: { slot: 'face', name: 'WIDE EYES', rarity: 'Rare', base: true, face: 'wide', desc: 'Big surprised eyes.' },
  FACE_SLEEPY: { slot: 'face', name: 'SLEEPY', rarity: 'Rare', base: true, face: 'sleepy', desc: 'Half asleep, still scoring.' },
  FACE_CHEEKY: { slot: 'face', name: 'CHEEKY', rarity: 'Rare', base: true, face: 'cheeky', desc: 'Tongue out.' },
  STYLE_HAIR: { slot: 'hair', name: 'STYLE CUT', rarity: 'Rare', base: true, desc: 'The haircut that comes with your style.' },
  CROP: { slot: 'hair', name: 'CROP', rarity: 'Rare', shape: 'crop' },
  MANE: { slot: 'hair', name: 'MANE', rarity: 'Rare', shape: 'long' },
  BOB: { slot: 'hair', name: 'BOB', rarity: 'Rare', shape: 'bob' },
  TOP_BUN: { slot: 'hair', name: 'TOP BUN', rarity: 'Rare', shape: 'bun' },
  SWEEP: { slot: 'hair', name: 'SWEEP', rarity: 'Epic', shape: 'swept' },
  BED_HEAD: { slot: 'hair', name: 'BED HEAD', rarity: 'Epic', shape: 'messy' },
  FLAT_TOP: { slot: 'hair', name: 'FLAT TOP', rarity: 'Epic', shape: 'flattop' },
  CLOUD: { slot: 'hair', name: 'CLOUD', rarity: 'Legendary', shape: 'fluffy' },
  SPIKES: { slot: 'hair', name: 'SPIKES', rarity: 'Legendary', shape: 'spiky' },
  MOHAWK: { slot: 'hair', name: 'MOHAWK', rarity: 'Mythic', shape: 'mohawk' },
  PONYTAIL: { slot: 'hair', name: 'PONYTAIL', rarity: 'Rare', shape: 'ponytail' },
  UNDERCUT: { slot: 'hair', name: 'UNDERCUT', rarity: 'Epic', shape: 'undercut' },
  AFRO: { slot: 'hair', name: 'AFRO', rarity: 'Legendary', shape: 'afro' },
  // eight more hairstyles (owner, Nov 26 2026: "new content like hairstyles")
  FADE: { slot: 'hair', name: 'FADE', rarity: 'Rare', shape: 'fade' },
  TOP_KNOT: { slot: 'hair', name: 'TOP KNOT', rarity: 'Rare', shape: 'topknot' },
  CURTAINS: { slot: 'hair', name: 'CURTAINS', rarity: 'Rare', shape: 'curtains' },
  BRAIDS: { slot: 'hair', name: 'BRAIDS', rarity: 'Epic', shape: 'braids' },
  TWIN_TAILS: { slot: 'hair', name: 'TWIN TAILS', rarity: 'Epic', shape: 'twintails' },
  WOLF_CUT: { slot: 'hair', name: 'WOLF CUT', rarity: 'Legendary', shape: 'wolf' },
  DREADS: { slot: 'hair', name: 'DREADS', rarity: 'Legendary', shape: 'dreads' },
  BLAZE_CUT: { slot: 'hair', name: 'BLAZE CUT', rarity: 'Mythic', shape: 'blaze' },
  STYLE_COLOR: { slot: 'color', name: 'STYLE COLOUR', rarity: 'Rare', base: true, desc: 'The hair colour that comes with your style.' },
  JET: { slot: 'color', name: 'JET', rarity: 'Rare', hex: '#15131b' },
  CHESTNUT: { slot: 'color', name: 'CHESTNUT', rarity: 'Rare', hex: '#6b3e22' },
  SANDY: { slot: 'color', name: 'SANDY', rarity: 'Rare', hex: '#d8b06a' },
  SNOW: { slot: 'color', name: 'SNOW', rarity: 'Epic', hex: '#eef1f7' },
  CRIMSON: { slot: 'color', name: 'CRIMSON', rarity: 'Epic', hex: '#c8283a' },
  OCEAN: { slot: 'color', name: 'OCEAN', rarity: 'Epic', hex: '#2a64ff' },
  MINT: { slot: 'color', name: 'MINT', rarity: 'Legendary', hex: '#4fe3a1' },
  VIOLET: { slot: 'color', name: 'VIOLET', rarity: 'Legendary', hex: '#9150e8' },
  SUNSET: { slot: 'color', name: 'SUNSET', rarity: 'Mythic', hex: '#ff7a2a' },
  PRISM: { slot: 'color', name: 'PRISM', rarity: 'Generational', hex: '#b65cff', prism: true },
  SILVER: { slot: 'color', name: 'SILVER', rarity: 'Epic', hex: '#cfd6e0' },
  GINGER: { slot: 'color', name: 'GINGER', rarity: 'Rare', hex: '#d9682b' },
  TEAL: { slot: 'color', name: 'TEAL', rarity: 'Legendary', hex: '#2ec4b6' },
  BUBBLEGUM: { slot: 'color', name: 'BUBBLEGUM', rarity: 'Epic', hex: '#ff8fc8' },
  LEMON: { slot: 'color', name: 'LEMON', rarity: 'Rare', hex: '#ffe45c' },
  LILAC: { slot: 'color', name: 'LILAC', rarity: 'Epic', hex: '#c9a0ff' },
  TEAM_BOOTS: { slot: 'boots', name: 'TEAM BOOTS', rarity: 'Rare', base: true, desc: 'Plain boots in your team colours.' },
  GRIND_BOOTS: { slot: 'boots', name: 'GRINDER', rarity: 'Legendary', hex: '#ff7a1a', sparkle: true, obj: true, desc: 'From GOALS: win 25 matches.' },
  // the RANK ROAD's skins: only from reaching a new rank in RANKED (owner, Nov 27 2026: rewards you can see and fight for)
  RANK_STONE: { slot: 'boots', name: 'STONE BOOTS', rarity: 'Rare', hex: '#9a9fb0', obj: true, rank: 1, desc: 'From the RANK ROAD: reach STONE in RANKED.' },
  RANK_IRON: { slot: 'acc', name: 'IRON BAND', rarity: 'Epic', acc: 'band', hex: '#c9ced8', glow: 0.15, obj: true, rank: 2, desc: 'From the RANK ROAD: reach IRON in RANKED.' },
  RANK_GOLD: { slot: 'gloves', name: 'GOLD GLOVES', rarity: 'Legendary', hex: '#ffcb3d', obj: true, rank: 3, desc: 'From the RANK ROAD: reach GOLD in RANKED.' },
  RANK_DIAMOND: { slot: 'kit', name: 'DIAMOND KIT', rarity: 'Mythic', pattern: 'checker', trim: '#8fe9ff', obj: true, rank: 4, desc: 'From the RANK ROAD: reach DIAMOND in RANKED.' },
  RANK_OBSIDIAN: { slot: 'acc', name: 'OBSIDIAN CHAIN', rarity: 'Generational', acc: 'chain', hex: '#b65cff', glow: 0.6, obj: true, rank: 5, desc: 'From the RANK ROAD: reach OBSIDIAN in RANKED.' },
  CHALK: { slot: 'boots', name: 'CHALK', rarity: 'Rare', hex: '#f4efe0' },
  BLACKOUT: { slot: 'boots', name: 'BLACKOUT', rarity: 'Rare', hex: '#121217' },
  LIME: { slot: 'boots', name: 'LIME', rarity: 'Epic', hex: '#a6ff2e' },
  MAGMA: { slot: 'boots', name: 'MAGMA', rarity: 'Epic', hex: '#ff4a1c' },
  ICE: { slot: 'boots', name: 'ICE', rarity: 'Legendary', hex: '#8fe6ff' },
  GOLDEN: { slot: 'boots', name: 'GOLDEN', rarity: 'Mythic', hex: '#ffcc33' },
  STARDUST: { slot: 'boots', name: 'STARDUST', rarity: 'Generational', hex: '#241a5a', sparkle: true },
  ROYAL: { slot: 'boots', name: 'ROYAL', rarity: 'Rare', hex: '#2f3fd6' },
  CHERRY: { slot: 'boots', name: 'CHERRY', rarity: 'Rare', hex: '#b0202e' },
  NEON_PINK: { slot: 'boots', name: 'NEON PINK', rarity: 'Epic', hex: '#ff3dbb' },
  TOXIC: { slot: 'boots', name: 'TOXIC', rarity: 'Epic', hex: '#7dff3a', sparkle: true },
  FROST: { slot: 'boots', name: 'FROST', rarity: 'Legendary', hex: '#d6f4ff', sparkle: true },
  SUNFIRE: { slot: 'boots', name: 'SUNFIRE', rarity: 'Legendary', hex: '#ff8a3d', sparkle: true },
  VOID: { slot: 'boots', name: 'VOID', rarity: 'Mythic', hex: '#1a0f2e', sparkle: true },
  BUMBLEBEE: { slot: 'boots', name: 'BUMBLEBEE', rarity: 'Epic', hex: '#ffd21f' },
  GALAXY: { slot: 'boots', name: 'GALAXY', rarity: 'Mythic', hex: '#3a1f7a', sparkle: true },
  NO_GLOVES: { slot: 'gloves', name: 'BARE HANDS', rarity: 'Rare', base: true, desc: 'No gloves.' },
  AWAKE_GLOVES: { slot: 'gloves', name: 'AWAKENED', rarity: 'Mythic', hex: '#c9b8ff', obj: true, desc: 'From GOALS: awaken 10 times.' },
  BLACK_GLOVES: { slot: 'gloves', name: 'NIGHT GLOVES', rarity: 'Rare', hex: '#1a1a22' },
  WHITE_GLOVES: { slot: 'gloves', name: 'CHALK GLOVES', rarity: 'Rare', hex: '#f2f2ea' },
  RED_GLOVES: { slot: 'gloves', name: 'RED GLOVES', rarity: 'Epic', hex: '#d8262e' },
  GOLD_GLOVES: { slot: 'gloves', name: 'GOLD GLOVES', rarity: 'Legendary', hex: '#ffc93d' },
  BLUE_GLOVES: { slot: 'gloves', name: 'COBALT GLOVES', rarity: 'Rare', hex: '#2f6bff' },
  LIME_GLOVES: { slot: 'gloves', name: 'LIME GLOVES', rarity: 'Epic', hex: '#a6ff2e' },
  VOID_GLOVES: { slot: 'gloves', name: 'VOID GLOVES', rarity: 'Mythic', hex: '#2a1748' },
  ORANGE_GLOVES: { slot: 'gloves', name: 'TANGERINE GLOVES', rarity: 'Rare', hex: '#ff8a1f' },
  PINK_GLOVES: { slot: 'gloves', name: 'PINK GLOVES', rarity: 'Epic', hex: '#ff5fb0' },
  ICE_GLOVES: { slot: 'gloves', name: 'FROST GLOVES', rarity: 'Legendary', hex: '#9fe8ff' },
  EMERALD_GLOVES: { slot: 'gloves', name: 'EMERALD GLOVES', rarity: 'Mythic', hex: '#2ee38f' },
  SKY_GLOVES: { slot: 'gloves', name: 'SKY GLOVES', rarity: 'Rare', hex: '#7cc8ff' },
  GALAXY_GLOVES: { slot: 'gloves', name: 'GALAXY GLOVES', rarity: 'Mythic', hex: '#3a1f7a' },
  NO_ACC: { slot: 'acc', name: 'NOTHING', rarity: 'Rare', base: true, desc: 'No extra.' },
  ANKLE_BAND: { slot: 'acc', name: 'ANKLE TAKER', rarity: 'Legendary', acc: 'band', hex: '#9a6bff', glow: 0.5, obj: true, desc: 'From GOALS: break 75 ankles.' },
  RED_BAND: { slot: 'acc', name: 'RED HEADBAND', rarity: 'Rare', acc: 'band', hex: '#e0302a' },
  WHITE_BAND: { slot: 'acc', name: 'WHITE HEADBAND', rarity: 'Rare', acc: 'band', hex: '#f4f1e8' },
  BLACK_BAND: { slot: 'acc', name: 'BLACK HEADBAND', rarity: 'Epic', acc: 'band', hex: '#17171d' },
  FACE_MASK: { slot: 'acc', name: 'FACE MASK', rarity: 'Epic', acc: 'mask', hex: '#22242e' },
  SILVER_CHAIN: { slot: 'acc', name: 'SILVER CHAIN', rarity: 'Epic', acc: 'chain', hex: '#d9dde4' },
  GOLD_CHAIN: { slot: 'acc', name: 'GOLD CHAIN', rarity: 'Legendary', acc: 'chain', hex: '#ffc93d' },
  CHROME_MASK: { slot: 'acc', name: 'CHROME MASK', rarity: 'Mythic', acc: 'mask', hex: '#b8c4d6', glow: 0.35 },
  ICE_CHAIN: { slot: 'acc', name: 'ICE CHAIN', rarity: 'Generational', acc: 'chain', hex: '#7ff6ff', glow: 0.8 },
  BLUE_BAND: { slot: 'acc', name: 'BLUE HEADBAND', rarity: 'Rare', acc: 'band', hex: '#2f6bff' },
  GOLD_BAND: { slot: 'acc', name: 'GOLD HEADBAND', rarity: 'Legendary', acc: 'band', hex: '#ffd54a', glow: 0.3 },
  NEON_MASK: { slot: 'acc', name: 'NEON MASK', rarity: 'Legendary', acc: 'mask', hex: '#3dffb0', glow: 0.5 },
  SHADES: { slot: 'acc', name: 'SHADES', rarity: 'Rare', acc: 'shades', hex: '#17171f' },
  GOLD_SHADES: { slot: 'acc', name: 'GOLD SHADES', rarity: 'Legendary', acc: 'shades', hex: '#ffcc33', glow: 0.3 },
  NEON_SHADES: { slot: 'acc', name: 'NEON SHADES', rarity: 'Mythic', acc: 'shades', hex: '#3dffe0', glow: 0.6 },
  // kits: a pattern (and trim) on your team's colours, so teammates can still tell the sides apart
  TEAM_KIT: { slot: 'kit', name: 'CLUB KIT', rarity: 'Rare', base: true, desc: 'Your club kit, just as it is.' },
  PINSTRIPE: { slot: 'kit', name: 'PINSTRIPE', rarity: 'Rare', pattern: 'pinstripe', desc: 'Thin stripes in your team colours.' },
  CHEVRON: { slot: 'kit', name: 'CHEVRON', rarity: 'Rare', pattern: 'chevron', desc: 'Arrows pointing up the shirt.' },
  CHECKER: { slot: 'kit', name: 'CHECKER', rarity: 'Epic', pattern: 'checker', desc: 'A checkerboard shirt.' },
  LIGHTNING: { slot: 'kit', name: 'LIGHTNING', rarity: 'Epic', pattern: 'bolt', trim: '#ffe14d', desc: 'A bolt across the chest and yellow trim.' },
  BLAZE: { slot: 'kit', name: 'BLAZE', rarity: 'Legendary', pattern: 'flames', trim: '#ffb02e', desc: 'Flames up from the hem and orange trim.' },
  GOLD_TRIM: { slot: 'kit', name: 'GOLD TRIM', rarity: 'Legendary', pattern: 'plain', trim: '#ffd54a', desc: 'Your club kit with a gold collar, cuffs and number.' },
  STRIPES_KIT: { slot: 'kit', name: 'CLASSIC STRIPES', rarity: 'Rare', pattern: 'stripes', desc: 'Old-school stripes in your team colours.' },
  HOOPS_KIT: { slot: 'kit', name: 'HOOPS', rarity: 'Rare', pattern: 'hoops', desc: 'Bands round the shirt.' },
  HALVES_KIT: { slot: 'kit', name: 'HALF AND HALF', rarity: 'Epic', pattern: 'halves', desc: 'One half each colour.' },
  SASH_KIT: { slot: 'kit', name: 'GOLD SASH', rarity: 'Legendary', pattern: 'sash', trim: '#ffd54a', desc: 'A sash across the chest and gold trim.' },
  VETERAN_KIT: { slot: 'kit', name: 'VETERAN', rarity: 'Legendary', pattern: 'hoops', trim: '#ffd54a', obj: true, desc: 'From GOALS: win 150 matches.' },
  LEGEND_KIT: { slot: 'kit', name: 'LEGEND', rarity: 'Mythic', pattern: 'stars', trim: '#ffd54a', obj: true, desc: 'From GOALS: play 300 matches.' },
  STARFIELD: { slot: 'kit', name: 'STARFIELD', rarity: 'Mythic', pattern: 'stars', trim: '#ffffff', desc: 'A shirt full of stars, with white trim.' },
  // owner: "make it so you can change the ball": the ball's two colours [main, patches]; your ball in your matches
  CLASSIC_BALL: { slot: 'ball', name: 'CLASSIC', rarity: 'Rare', base: true, ball: ['#f3f3ef', '#1b1c22'], desc: 'The ball everyone starts with.' },
  NEON_BALL: { slot: 'ball', name: 'NEON', rarity: 'Rare', ball: ['#39ff8a', '#0b3d1f'], desc: 'Bright green, easy to spot.' },
  ICE_BALL: { slot: 'ball', name: 'ICE', rarity: 'Rare', ball: ['#d8f6ff', '#2a7ab8'], desc: 'Frosty white and blue.' },
  PINK_BALL: { slot: 'ball', name: 'BUBBLEGUM', rarity: 'Rare', ball: ['#ff9ad8', '#7a1a5a'], desc: 'Pink and plum.' },
  GOLD_BALL: { slot: 'ball', name: 'GOLDEN', rarity: 'Epic', ball: ['#ffd54a', '#6b4200'], desc: 'A golden ball, like a trophy.' },
  NIGHT_BALL: { slot: 'ball', name: 'MIDNIGHT', rarity: 'Epic', ball: ['#1d1f2e', '#ffcb3d'], desc: 'Black with gold patches.' },
  FIRE_BALL: { slot: 'ball', name: 'FIREBALL', rarity: 'Legendary', ball: ['#ff7a1a', '#5a1000'], desc: 'Orange and ember red.' },
  GALAXY_BALL: { slot: 'ball', name: 'GALAXY', rarity: 'Mythic', ball: ['#6b4dff', '#f4f0ff'], desc: 'Deep purple with starry patches.' },
  JUMP: { slot: 'celeb', name: 'BIG JUMP', rarity: 'Rare', base: true, celeb: 'jump', desc: 'Jump for joy with both arms up.' },
  AIRPLANE: { slot: 'celeb', name: 'AIRPLANE', rarity: 'Rare', celeb: 'plane', desc: 'Arms out wide, tilting side to side.' },
  SHUSH: { slot: 'celeb', name: 'SHUSH', rarity: 'Epic', celeb: 'shush', desc: 'A finger to the lips for the away fans.' },
  ROBOT: { slot: 'celeb', name: 'ROBOT', rarity: 'Epic', celeb: 'robot', desc: 'Stiff, stepped robot dance moves.' },
  KNEE_SLIDE: { slot: 'celeb', name: 'KNEE SLIDE', rarity: 'Legendary', celeb: 'knees', desc: 'Drop to the knees, lean back and soak it in.' },
  BACKFLIP: { slot: 'celeb', name: 'BACKFLIP', rarity: 'Mythic', celeb: 'flip', desc: 'Backflip after backflip.' },
  METEOR: { slot: 'celeb', name: 'METEOR', rarity: 'Generational', celeb: 'meteor', desc: 'Leap sky high, then slam down in a ring of light.' },
  WAVE: { slot: 'celeb', name: 'FAN WAVE', rarity: 'Rare', celeb: 'wave', desc: 'A big wave to the crowd.' },
  APPLAUSE: { slot: 'celeb', name: 'APPLAUSE', rarity: 'Rare', celeb: 'clap', desc: 'Clap for the fans, and for yourself.' },
  FLEX: { slot: 'celeb', name: 'FLEX', rarity: 'Epic', celeb: 'flex', desc: 'Show off the muscles.' },
  SKY_POINT: { slot: 'celeb', name: 'SKY POINT', rarity: 'Legendary', celeb: 'point', desc: 'Point to the sky and hold it.' },
  SALUTE: { slot: 'celeb', name: 'SALUTE', rarity: 'Rare', celeb: 'salute', desc: 'Stand tall and salute the fans.' },
  BOW: { slot: 'celeb', name: 'TAKE A BOW', rarity: 'Rare', celeb: 'bow', desc: 'A deep bow, like the end of a show.' },
  AIR_DRUMS: { slot: 'celeb', name: 'AIR DRUMS', rarity: 'Epic', celeb: 'drums', desc: 'Play a wild drum solo on nothing at all.' },
  FIST_PUMP: { slot: 'celeb', name: 'FIST PUMP', rarity: 'Epic', celeb: 'pump', desc: 'Punch the air again and again.' },
  CHILL: { slot: 'celeb', name: 'CHILL', rarity: 'Legendary', celeb: 'chill', desc: 'Sit down, lean back and relax. Easy.' },
  FIREWORKS: { slot: 'celeb', name: 'FIREWORKS', rarity: 'Mythic', celeb: 'fireworks', desc: 'Arms up while fireworks burst over your head.' },
  // game pass only: never in spins
  SEASON_GOLD: { slot: 'color', name: 'SEASON GOLD', rarity: 'Legendary', hex: '#e9c14a', pass: true },
  CHAMP_BOOTS: { slot: 'boots', name: 'CHAMPION BOOTS', rarity: 'Legendary', hex: '#f6f2e6', sparkle: true, pass: true },
  TROPHY: { slot: 'celeb', name: 'TROPHY LIFT', rarity: 'Mythic', celeb: 'trophy', pass: true, desc: 'Hoist an invisible trophy over your head, again and again.' },
};
Object.assign(SKINS, { // the content pack: fifteen more skins
  NEON_PINK: { slot: 'color', name: 'NEON PINK', rarity: 'Rare', hex: '#ff4fd8' },
  ICE_BLUE: { slot: 'color', name: 'ICE BLUE', rarity: 'Rare', hex: '#9fe4ff' },
  LIME: { slot: 'color', name: 'LIME', rarity: 'Epic', hex: '#a8ff3d' },
  MINT_BOOTS: { slot: 'boots', name: 'MINT', rarity: 'Rare', hex: '#6dffc4' },
  LAVA_BOOTS: { slot: 'boots', name: 'LAVA', rarity: 'Epic', hex: '#ff4d1a', sparkle: true },
  GALAXY_BOOTS: { slot: 'boots', name: 'GALAXY', rarity: 'Legendary', hex: '#6b4dff', sparkle: true },
  NEON_GLOVES: { slot: 'gloves', name: 'NEON', rarity: 'Rare', hex: '#39ff8a' },
  GOLD_GLOVES: { slot: 'gloves', name: 'GOLDEN GLOVES', rarity: 'Epic', hex: '#ffcb3d' },
  NIGHT_MASK: { slot: 'acc', name: 'NIGHT MASK', rarity: 'Rare', acc: 'mask', hex: '#1a1a22' },
  GOLD_BAND: { slot: 'acc', name: 'GOLD HEADBAND', rarity: 'Epic', acc: 'band', hex: '#ffcb3d', glow: 0.3 },
  STAR_SHADES: { slot: 'acc', name: 'STAR SHADES', rarity: 'Legendary', acc: 'shades', hex: '#ff5fd2', glow: 0.4 },
  NEON_SASH: { slot: 'kit', name: 'NEON SASH', rarity: 'Rare', pattern: 'sash', trim: '#39ff8a', desc: 'A sash across the shirt with neon green trim.' },
  GOLD_HOOPS: { slot: 'kit', name: 'GOLD HOOPS', rarity: 'Epic', pattern: 'hoops', trim: '#ffcb3d', desc: 'Hoops in your team colours with gold trim.' },
  MIDNIGHT: { slot: 'kit', name: 'MIDNIGHT STARS', rarity: 'Legendary', pattern: 'stars', trim: '#b6a6ff', desc: 'Stars on your team colours, lilac trim.' },
  SPIN_CELEB: { slot: 'celeb', name: 'SPIN', rarity: 'Epic', celeb: 'spin', desc: 'Spin round and round with your arms out.' },
  DANCE_CELEB: { slot: 'celeb', name: 'DANCE', rarity: 'Rare', celeb: 'dance', desc: 'A side to side dance with your arms in the air.' },
  HEART_CELEB: { slot: 'celeb', name: 'HEART', rarity: 'Legendary', celeb: 'heart', desc: 'Make a heart over your head for the fans. Pink hearts pop up.' },
});
Object.assign(SKINS, { // content pack 2 (owner, Nov 30 2026: "more content", "new skins and emotes"): 23 more skins
  POMPADOUR: { slot: 'hair', name: 'POMPADOUR', rarity: 'Epic', shape: 'pomp' },
  SPACE_BUNS: { slot: 'hair', name: 'SPACE BUNS', rarity: 'Legendary', shape: 'spacebuns' },
  MULLET: { slot: 'hair', name: 'MULLET', rarity: 'Rare', shape: 'mullet' },
  CORAL: { slot: 'color', name: 'CORAL', rarity: 'Rare', hex: '#ff6f61' },
  NAVY: { slot: 'color', name: 'NAVY', rarity: 'Epic', hex: '#1f2f6b' },
  ROSE_GOLD: { slot: 'color', name: 'ROSE GOLD', rarity: 'Legendary', hex: '#e8a39b' },
  COBALT_BOOTS: { slot: 'boots', name: 'COBALT', rarity: 'Rare', hex: '#2050ff' },
  COPPER_BOOTS: { slot: 'boots', name: 'COPPER', rarity: 'Epic', hex: '#c46a2b' },
  AURORA_BOOTS: { slot: 'boots', name: 'AURORA', rarity: 'Mythic', hex: '#5effc8', sparkle: true },
  COPPER_GLOVES: { slot: 'gloves', name: 'COPPER GLOVES', rarity: 'Rare', hex: '#c46a2b' },
  CANDY_GLOVES: { slot: 'gloves', name: 'CANDY GLOVES', rarity: 'Epic', hex: '#ff7ad9' },
  EMBER_BAND: { slot: 'acc', name: 'EMBER HEADBAND', rarity: 'Legendary', acc: 'band', hex: '#ff5a1f', glow: 0.45 },
  FROST_MASK: { slot: 'acc', name: 'FROST MASK', rarity: 'Legendary', acc: 'mask', hex: '#bfe9ff', glow: 0.4 },
  BRONZE_CHAIN: { slot: 'acc', name: 'BRONZE CHAIN', rarity: 'Rare', acc: 'chain', hex: '#c98a3b' },
  HEART_SHADES: { slot: 'acc', name: 'HEART SHADES', rarity: 'Epic', acc: 'shades', hex: '#ff4d8d', glow: 0.25 },
  TIDE_KIT: { slot: 'kit', name: 'TIDE', rarity: 'Epic', pattern: 'waves', trim: '#7fe0ff', desc: 'Waves across the shirt in your team colours, with sea blue trim.' },
  ARGYLE_KIT: { slot: 'kit', name: 'ARGYLE', rarity: 'Legendary', pattern: 'diamonds', trim: '#ffffff', desc: 'Rows of diamonds in your team colours, with white trim.' },
  LAVA_BALL: { slot: 'ball', name: 'LAVA', rarity: 'Legendary', ball: ['#2a0e06', '#ff5a1f'], desc: 'Black rock with glowing orange cracks.' },
  MINT_BALL: { slot: 'ball', name: 'MINT', rarity: 'Rare', ball: ['#b8ffe0', '#0f6b4a'], desc: 'Fresh mint and dark green.' },
  CARTWHEEL: { slot: 'celeb', name: 'CARTWHEEL', rarity: 'Epic', celeb: 'cartwheel', desc: 'Cartwheel after cartwheel across the grass.' },
  MOONWALK: { slot: 'celeb', name: 'MOONWALK', rarity: 'Legendary', celeb: 'moonwalk', desc: 'Glide on the spot like the floor is made of ice.' },
  KARATE: { slot: 'celeb', name: 'KARATE', rarity: 'Rare', celeb: 'karate', desc: 'High kicks and chops, left and right.' },
  LASSO: { slot: 'celeb', name: 'LASSO', rarity: 'Mythic', celeb: 'lasso', desc: 'Spin an invisible rope over your head, a hand on your hip.' },
});
Object.assign(SKINS, { // content pack 3 (owner, Dec 2026: "add more content"): 18 more skins
  PLATINUM: { slot: 'color', name: 'PLATINUM', rarity: 'Legendary', hex: '#e5e4e2' },
  MAROON: { slot: 'color', name: 'MAROON', rarity: 'Rare', hex: '#6d1a2e' },
  PERIWINKLE: { slot: 'color', name: 'PERIWINKLE', rarity: 'Epic', hex: '#9fa8ff' },
  VOLT_BOOTS: { slot: 'boots', name: 'VOLT', rarity: 'Rare', hex: '#d4ff00' },
  SAND_BOOTS: { slot: 'boots', name: 'SAND', rarity: 'Rare', hex: '#d8b26e' },
  NEBULA_BOOTS: { slot: 'boots', name: 'NEBULA', rarity: 'Mythic', hex: '#7a3cff', sparkle: true },
  MINT_GLOVES: { slot: 'gloves', name: 'MINT GLOVES', rarity: 'Rare', hex: '#7dffc4' },
  LAVA_GLOVES: { slot: 'gloves', name: 'LAVA GLOVES', rarity: 'Epic', hex: '#ff5a1f' },
  STORM_MASK: { slot: 'acc', name: 'STORM MASK', rarity: 'Epic', acc: 'mask', hex: '#5a6bff', glow: 0.3 },
  MINT_BAND: { slot: 'acc', name: 'MINT HEADBAND', rarity: 'Rare', acc: 'band', hex: '#3ddc84' },
  SUN_SHADES: { slot: 'acc', name: 'SUN SHADES', rarity: 'Legendary', acc: 'shades', hex: '#ffb02e', glow: 0.35 },
  ROSE_CHAIN: { slot: 'acc', name: 'ROSE CHAIN', rarity: 'Epic', acc: 'chain', hex: '#ff8fb1' },
  GOLD_CHECK_KIT: { slot: 'kit', name: 'GOLD CHECK', rarity: 'Legendary', pattern: 'checker', trim: '#ffcf3d', desc: 'A checkerboard in your team colours, with gold trim.' },
  SKY_CHEVRON_KIT: { slot: 'kit', name: 'SKY CHEVRON', rarity: 'Epic', pattern: 'chevron', trim: '#7fd1ff', desc: 'Arrows down the shirt in your team colours, with sky blue trim.' },
  CITRUS_BALL: { slot: 'ball', name: 'CITRUS', rarity: 'Rare', ball: ['#ffe14d', '#2aa34a'], desc: 'Lemon yellow with lime green patches.' },
  NEBULA_BALL: { slot: 'ball', name: 'NEBULA', rarity: 'Mythic', ball: ['#1b0f3b', '#ff5fb0'], desc: 'Deep space purple with pink star clouds.' },
  SURF: { slot: 'celeb', name: 'SURF', rarity: 'Epic', celeb: 'surf', desc: 'Ride an invisible wave, arms out, swaying side to side.' },
  ROCKET: { slot: 'celeb', name: 'ROCKET', rarity: 'Legendary', celeb: 'rocket', desc: 'Crouch down, then blast off into the air with sparks under your feet.' },
  SPRINKLER: { slot: 'celeb', name: 'SPRINKLER', rarity: 'Rare', celeb: 'sprinkler', desc: 'One hand behind your head, the other arm sweeping round in little steps.' },
});
const SKIN_IDS = Object.keys(SKINS).filter((k) => !SKINS[k].base && !SKINS[k].pass && !SKINS[k].obj); // what spins can give (not pass or GOALS rewards)
const LOCKER_SKIN_IDS = Object.keys(SKINS).filter((k) => !SKINS[k].base);
/** the concrete colours and shapes a player model is built from: the style's defaults with skins on top */
function lookFor(styleId, look = {}) {
  const st = STYLES[styleId] || STYLES.ROOKIE, S = (slot) => SKINS[look[slot]] || {};
  const acc = S('acc');
  return {
    face: S('face').face || 'calm',
    hairShape: S('hair').shape || st.hairShape, hair: S('color').hex || st.hair, prism: !!S('color').prism,
    boots: S('boots').hex || null, sparkle: !!S('boots').sparkle, gloves: S('gloves').hex || null,
    kitPattern: S('kit').pattern || null, kitTrim: S('kit').trim || null,
    acc: acc.acc ? { kind: acc.acc, hex: acc.hex, glow: acc.glow || 0 } : null, celeb: S('celeb').celeb || 'jump',
  };
}
/** a MY TEAM outfit as the skins a player wears (anything not picked: the character's own) */
function squadLookIds(sl) { return { face: sl.face || null, hair: sl.hair || null, color: sl.color || null, kit: sl.kit || null, boots: sl.boots || null, gloves: sl.gloves || null, acc: sl.acc || null, celeb: null }; }
/** bots wear a few skins too, so matches show them off */
const FACE_IDS = Object.keys(SKINS).filter((k) => SKINS[k].slot === 'face');
function botLook() {
  const any = (slot, p) => (chance(p) ? pick(SKIN_IDS.filter((k) => SKINS[k].slot === slot)) : null);
  return { face: pick(FACE_IDS), boots: any('boots', 0.4), color: any('color', 0.2), kit: any('kit', 0.15), acc: any('acc', 0.22), gloves: any('gloves', 0.15), celeb: any('celeb', 0.6) };
}

/* ---------- clubs and kits ----------
   A kit: shirt + alt colour in a pattern (stripes, hoops, sash, halves or plain), sleeves with cuffs, collar,
   number colour, shorts with a side stripe, socks with a band. Crest: [main colour, symbol colour, symbol]. */
const mkKit = (shirt, alt, pattern, sleeve, cuff, collar, number, shorts, shortsTrim, socks, sockTrim) => ({ shirt, alt, pattern, sleeve, cuff, collar, number, shorts, shortsTrim, socks, sockTrim });
const CLUBS = {
  ROVERS: {
    name: 'BLOCKTOWN ROVERS', nick: 'ROVERS', short: 'BTR', crest: ['#2f6bff', '#ffffff', 'star'],
    home: mkKit('#2f6bff', '#f4f1e8', 'sash', '#f4f1e8', '#2f6bff', '#0f2a7a', '#ffffff', '#f4f1e8', '#2f6bff', '#2f6bff', '#f4f1e8'),
    away: mkKit('#f4f1e8', '#2f6bff', 'sash', '#2f6bff', '#f4f1e8', '#2f6bff', '#16245e', '#16245e', '#f4f1e8', '#f4f1e8', '#2f6bff'),
    keeper: mkKit('#22b866', '#14804a', 'hoops', '#14804a', '#0b3d22', '#0b3d22', '#0b3d22', '#0b3d22', '#22b866', '#22b866', '#0b3d22'),
  },
  EMBER: {
    name: 'EMBER CITY', nick: 'EMBER', short: 'EMB', crest: ['#ff7a1a', '#1d1f2e', 'flame'],
    home: mkKit('#ff7a1a', '#1d1f2e', 'halves', '#1d1f2e', '#ff7a1a', '#1d1f2e', '#ffffff', '#1d1f2e', '#ff7a1a', '#ff7a1a', '#1d1f2e'),
    away: mkKit('#18a999', '#ff7a1a', 'plain', '#ff7a1a', '#18a999', '#ff7a1a', '#ffffff', '#1d1f2e', '#18a999', '#18a999', '#ff7a1a'),
    keeper: mkKit('#8e4bd6', '#5d2a9e', 'plain', '#5d2a9e', '#ffffff', '#ffffff', '#ffffff', '#3a1d66', '#8e4bd6', '#8e4bd6', '#ffffff'),
  },
  MOSSWOOD: {
    name: 'MOSSWOOD UNITED', nick: 'MOSSWOOD', short: 'MSW', crest: ['#2f9a44', '#f4f1e8', 'leaf'],
    home: mkKit('#2f9a44', '#f4f1e8', 'hoops', '#2f9a44', '#f4f1e8', '#f4f1e8', '#ffffff', '#f4f1e8', '#2f9a44', '#2f9a44', '#f4f1e8'),
    away: mkKit('#f2c94c', '#2f9a44', 'plain', '#2f9a44', '#f2c94c', '#2f9a44', '#1b4a26', '#1b4a26', '#f2c94c', '#f2c94c', '#2f9a44'),
    keeper: mkKit('#ff8a2a', '#c95c14', 'sash', '#c95c14', '#1d1f2e', '#1d1f2e', '#1d1f2e', '#1d1f2e', '#ff8a2a', '#ff8a2a', '#1d1f2e'),
  },
  HARBOUR: {
    name: 'RUBY HARBOUR', nick: 'HARBOUR', short: 'RBH', crest: ['#d8262e', '#ffffff', 'anchor'],
    home: mkKit('#d8262e', '#f4f1e8', 'stripes', '#d8262e', '#f4f1e8', '#f4f1e8', '#1a1a22', '#1a1a22', '#d8262e', '#d8262e', '#f4f1e8'),
    away: mkKit('#8d96a6', '#d8262e', 'sash', '#8d96a6', '#d8262e', '#d8262e', '#16213e', '#16213e', '#d8262e', '#8d96a6', '#d8262e'),
    keeper: mkKit('#ffd23d', '#d9a512', 'plain', '#1a1a22', '#ffd23d', '#1a1a22', '#1a1a22', '#1a1a22', '#ffd23d', '#ffd23d', '#1a1a22'),
  },
  NIGHTFALL: {
    name: 'NIGHTFALL FC', nick: 'NIGHTFALL', short: 'NFC', crest: ['#6c3cd6', '#dcd2ff', 'moon'],
    home: mkKit('#6c3cd6', '#141218', 'stripes', '#141218', '#6c3cd6', '#141218', '#ffffff', '#141218', '#6c3cd6', '#141218', '#6c3cd6'),
    away: mkKit('#c9ced8', '#6c3cd6', 'sash', '#c9ced8', '#6c3cd6', '#6c3cd6', '#2a1659', '#2a1659', '#c9ced8', '#c9ced8', '#6c3cd6'),
    keeper: mkKit('#a6ff2e', '#6cc214', 'hoops', '#6cc214', '#141218', '#141218', '#141218', '#141218', '#a6ff2e', '#a6ff2e', '#141218'),
  },
  SUNSPIRE: {
    name: 'SUNSPIRE', nick: 'SUNSPIRE', short: 'SUN', crest: ['#ffcb3d', '#141218', 'sun'],
    home: mkKit('#ffcb3d', '#141218', 'plain', '#141218', '#ffcb3d', '#141218', '#141218', '#141218', '#ffcb3d', '#ffcb3d', '#141218'),
    away: mkKit('#f4f1e8', '#141218', 'plain', '#141218', '#ffcb3d', '#ffcb3d', '#141218', '#141218', '#ffcb3d', '#f4f1e8', '#141218'),
    keeper: mkKit('#4aa8ff', '#1f6fd0', 'stripes', '#1f6fd0', '#f4f1e8', '#f4f1e8', '#f4f1e8', '#103a78', '#4aa8ff', '#4aa8ff', '#f4f1e8'),
  },
  // six more clubs (owner, Nov 26 2026: "add more clubs")
  FROSTPEAK: {
    name: 'FROSTPEAK', nick: 'FROSTPEAK', short: 'FRP', crest: ['#8fd8ff', '#1d3b5c', 'snow'],
    home: mkKit('#8fd8ff', '#ffffff', 'chevron', '#ffffff', '#8fd8ff', '#1d3b5c', '#1d3b5c', '#ffffff', '#8fd8ff', '#8fd8ff', '#ffffff'),
    away: mkKit('#1d3b5c', '#8fd8ff', 'plain', '#1d3b5c', '#8fd8ff', '#8fd8ff', '#ffffff', '#1d3b5c', '#8fd8ff', '#1d3b5c', '#8fd8ff'),
    keeper: mkKit('#c6ff3d', '#8fc414', 'plain', '#8fc414', '#1a1a22', '#1a1a22', '#1a1a22', '#1a1a22', '#c6ff3d', '#c6ff3d', '#1a1a22'),
  },
  STORMHAVEN: {
    name: 'STORMHAVEN', nick: 'STORM', short: 'STH', crest: ['#1b2340', '#ffe14d', 'bolt'],
    home: mkKit('#1b2340', '#ffe14d', 'bolt', '#1b2340', '#ffe14d', '#ffe14d', '#ffe14d', '#1b2340', '#ffe14d', '#1b2340', '#ffe14d'),
    away: mkKit('#ffe14d', '#1b2340', 'bolt', '#ffe14d', '#1b2340', '#1b2340', '#1b2340', '#ffe14d', '#1b2340', '#ffe14d', '#1b2340'),
    keeper: mkKit('#ff5a3d', '#c93a20', 'plain', '#c93a20', '#ffffff', '#ffffff', '#ffffff', '#5a1a10', '#ff5a3d', '#ff5a3d', '#ffffff'),
  },
  TIDEWATER: {
    name: 'TIDEWATER BAY', nick: 'TIDE', short: 'TDW', crest: ['#14b8a6', '#f4f1e8', 'wave'],
    home: mkKit('#14b8a6', '#f4f1e8', 'hoops', '#14b8a6', '#f4f1e8', '#0b4f49', '#ffffff', '#0b4f49', '#14b8a6', '#14b8a6', '#f4f1e8'),
    away: mkKit('#f4f1e8', '#14b8a6', 'pinstripe', '#f4f1e8', '#14b8a6', '#14b8a6', '#0b4f49', '#14b8a6', '#f4f1e8', '#f4f1e8', '#14b8a6'),
    keeper: mkKit('#ff8a2a', '#c95c14', 'plain', '#c95c14', '#1d1f2e', '#1d1f2e', '#1d1f2e', '#1d1f2e', '#ff8a2a', '#ff8a2a', '#1d1f2e'),
  },
  KINGSBRIDGE: {
    name: 'KINGSBRIDGE', nick: 'KINGS', short: 'KBR', crest: ['#7a1d3a', '#ffcf3a', 'crown'],
    home: mkKit('#7a1d3a', '#ffcf3a', 'plain', '#7a1d3a', '#ffcf3a', '#ffcf3a', '#ffcf3a', '#f4f1e8', '#7a1d3a', '#7a1d3a', '#ffcf3a'),
    away: mkKit('#f4f1e8', '#7a1d3a', 'sash', '#f4f1e8', '#7a1d3a', '#7a1d3a', '#7a1d3a', '#7a1d3a', '#f4f1e8', '#f4f1e8', '#7a1d3a'),
    keeper: mkKit('#3dd8ff', '#1f9fd0', 'plain', '#1f9fd0', '#0a2a3a', '#0a2a3a', '#0a2a3a', '#0a2a3a', '#3dd8ff', '#3dd8ff', '#0a2a3a'),
  },
  PALMS: {
    name: 'PIXEL PALMS', nick: 'PALMS', short: 'PXP', crest: ['#ff5fb0', '#2ee3c4', 'palm'],
    home: mkKit('#ff5fb0', '#2ee3c4', 'sash', '#2ee3c4', '#ff5fb0', '#2ee3c4', '#ffffff', '#2ee3c4', '#ff5fb0', '#ff5fb0', '#2ee3c4'),
    away: mkKit('#2ee3c4', '#ff5fb0', 'plain', '#2ee3c4', '#ff5fb0', '#ff5fb0', '#1a1a22', '#ff5fb0', '#2ee3c4', '#2ee3c4', '#ff5fb0'),
    keeper: mkKit('#f4f1e8', '#ff5fb0', 'plain', '#f4f1e8', '#ff5fb0', '#ff5fb0', '#ff5fb0', '#1a1a22', '#f4f1e8', '#f4f1e8', '#ff5fb0'),
  },
  COPPERHILL: {
    name: 'COPPERHILL', nick: 'COPPER', short: 'CPH', crest: ['#9a5a2e', '#f2e3c6', 'ring'],
    home: mkKit('#9a5a2e', '#f2e3c6', 'sash', '#9a5a2e', '#f2e3c6', '#f2e3c6', '#f2e3c6', '#3a2214', '#9a5a2e', '#9a5a2e', '#f2e3c6'),
    away: mkKit('#2a1a10', '#c8743a', 'checker', '#2a1a10', '#c8743a', '#c8743a', '#f2e3c6', '#2a1a10', '#c8743a', '#2a1a10', '#c8743a'),
    keeper: mkKit('#3d7dff', '#1f4fd0', 'hoops', '#1f4fd0', '#f4f1e8', '#f4f1e8', '#f4f1e8', '#102a78', '#3d7dff', '#3d7dff', '#f4f1e8'),
  },
};
const CLUB_IDS = Object.keys(CLUBS);
const KEEPER_SPARES = [
  mkKit('#ff5fb0', '#d13f8c', 'plain', '#d13f8c', '#1a1a22', '#1a1a22', '#1a1a22', '#1a1a22', '#ff5fb0', '#ff5fb0', '#1a1a22'),
  mkKit('#5a5f78', '#3a3f4f', 'hoops', '#3a3f4f', '#ffcb3d', '#ffcb3d', '#ffcb3d', '#2c3150', '#5a5f78', '#5a5f78', '#ffcb3d'),
  mkKit('#ff6a1a', '#c94a0a', 'plain', '#c94a0a', '#1a1a22', '#1a1a22', '#1a1a22', '#1a1a22', '#ff6a1a', '#ff6a1a', '#1a1a22'), // more clubs, more colours to stay clear of
  mkKit('#1a1a22', '#3a3a44', 'plain', '#1a1a22', '#c6ff3d', '#c6ff3d', '#c6ff3d', '#1a1a22', '#c6ff3d', '#1a1a22', '#c6ff3d'),
];
/** the colours that fill most of a shirt: patterned shirts count both */
const kitColours = (k) => (k.pattern === 'plain' || k.pattern === 'sash' ? [k.shirt] : [k.shirt, k.alt]);
function kitClash(a, b) {
  for (const x of kitColours(a)) for (const y of kitColours(b)) {
    const p = hexRGB(x), q = hexRGB(y);
    if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 110) return true;
  }
  return false;
}
/** a colour from the kit that reads well on the dark UI */
function kitUiHex(k) {
  const lum = (h) => { const c = hexRGB(h); return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255; };
  return lum(k.shirt) >= 0.22 ? k.shirt : lum(k.alt) >= 0.22 ? k.alt : '#a4a9cf';
}
/** one team's look for a match: club, kit worn (home or away), keeper kit, UI colour */
function sideFor(clubId, away = false) {
  const c = CLUBS[clubId] || CLUBS.ROVERS, k = away ? c.away : c.home;
  return { club: clubId, name: c.nick, full: c.name, short: c.short, crest: c.crest, kit: k, keeper: c.keeper, away, hex: kitUiHex(k) };
}
/** pick both kits for a match: the away club changes if the home kits clash, keepers change if theirs clash */
function matchSides(homeId, awayId) {
  const H = CLUBS[homeId] || CLUBS.ROVERS, A = CLUBS[awayId] || CLUBS.ROVERS;
  // the first that you can tell apart: both home kits, the away club in its away kit, the home club in its away kit, both away
  const pick = [[false, false], [false, true], [true, false], [true, true]].find(([h, a]) => !kitClash(h ? H.away : H.home, a ? A.away : A.home)) || [false, true];
  const home = sideFor(homeId, pick[0]), away = sideFor(awayId, pick[1]);
  for (const [s, o] of [[home, away], [away, home]]) {
    if (kitClash(s.keeper, s.kit) || kitClash(s.keeper, o.kit)) s.keeper = KEEPER_SPARES.find((k) => !kitClash(k, s.kit) && !kitClash(k, o.kit)) || KEEPER_SPARES[0];
  }
  return [home, away];
}

/* ---------- team sizes: casual modes are 3v3; ranked grows as you climb ---------- */
/** who plays where. 3v3: a keeper, a defender and a midfielder; 4v4 adds a striker; 5v5 picks a setup at random for
    each team: ultra defensive (two defenders) or ultra attacking (two strikers). FW is the second striker */
/** the tutorial: one thing at a time, each done when you do it. k: keyboard and mouse, pad: controller, touch: phone */
/** the first thing a new player does (they land in it on their first visit, CrazyGames onboarding): only the core, with
    pictures of the keys (TutHud). Sprint, feint and abilities are taught by tips in the first matches (MatchTips).
    Dec 2026 (owner: "the start should have 2 players and teach about the pass and then the you control mechanic", "when
    you lose the ball you should be able to get it"): just you and a teammate at first; your pass makes you the one who
    gets it (PASS AND SWITCH) and back; then the defender shows up with the ball and you win it back with a tackle */
const TUT_STEPS = [
  { id: 'move', title: 'MOVE', k: 'RUN TO THE GOLD SQUARE', pad: 'LEFT STICK: RUN TO THE GOLD SQUARE', touch: 'LEFT THUMB: RUN TO THE GOLD SQUARE' },
  { id: 'ball', title: 'GET THE BALL', k: 'RUN INTO THE BALL', pad: 'RUN INTO THE BALL', touch: 'RUN INTO THE BALL' },
  { id: 'pass', title: 'PASS', k: 'RIGHT CLICK PASSES TO YOUR TEAMMATE', pad: 'LT PASSES TO YOUR TEAMMATE', touch: 'TAP PASS' },
  { id: 'switch', title: 'NOW YOU ARE HIM', k: 'YOU PLAY WHOEVER GETS YOUR PASS. PASS IT BACK', pad: 'YOU PLAY WHOEVER GETS YOUR PASS. LT TO PASS IT BACK', touch: 'YOU PLAY WHOEVER GETS YOUR PASS. TAP PASS TO GIVE IT BACK' },
  { id: 'tackle', title: 'WIN IT BACK', k: 'THEY HAVE THE BALL. GET CLOSE AND PRESS F TO SLIDE TACKLE', pad: 'THEY HAVE THE BALL. GET CLOSE AND PRESS X TO SLIDE TACKLE', touch: 'THEY HAVE THE BALL. GET CLOSE AND TAP TACKLE' },
  { id: 'shoot', title: 'SCORE!', k: 'AIM WITH THE MOUSE. HOLD LEFT CLICK, LET GO TO SHOOT', pad: 'AIM WITH THE RIGHT STICK. HOLD RT, LET GO', touch: 'DRAG TO AIM. HOLD SHOOT, LET GO' },
  { id: 'done', title: 'YOU ARE READY', k: 'NOW YOUR FIRST MATCH!', pad: 'NOW YOUR FIRST MATCH!', touch: 'NOW YOUR FIRST MATCH!' },
];
const TUT_REWARD = 100; // emeralds, the first time you finish it
/** free kicks: how many in practice, and the three kick types. sp: speed at no and full power, curve: how hard
    full spin bends it (blocks/s/s), g: gravity (DIP has topspin, so it drops fast) */
const FK_KICKS = 10;
const FK_TYPES = {
  curve: { name: 'CURVE', sp: [19, 29], curve: 11, g: 1, desc: 'BENDS AROUND THE WALL' },
  power: { name: 'POWER', sp: [28, 39], curve: 2.5, g: 1.4, desc: 'FAST, WOBBLES AND DROPS' },
  dip: { name: 'DIP', sp: [19, 27], curve: 4, g: 1.75, desc: 'UP OVER THE WALL, THEN DOWN' },
};
const FK_TYPE_IDS = Object.keys(FK_TYPES);
/** curve shots in open play: hold A/D (the stick) while you charge. The ball starts out to one side and bends back to
    where you aimed. CURVE_ANGLE: how far out it starts at full curve (radians), CURVE_SLOW: speed lost at full curve,
    CURVE_MIN: less input than this is a straight shot (a stick that wobbles a little) */
const CURVE_ANGLE = 0.26, CURVE_SLOW = 0.08, CURVE_MIN = 0.2;
const FK_TOL = 0.08; // how far from the perfect power you can be (the green zone on the power bar)
/** the perfect power for a distance: further out needs more */
const fkIdeal = (D) => clamp(0.42 + (D - 16) / 12 * 0.36, 0.4, 0.86);
const ROSTERS = { 2: ['GK', 'ST'], 3: ['GK', 'DEF', 'ST'], 4: ['GK', 'DEF', 'MID', 'ST'], 5: ['GK', 'DEF', 'DEF2', 'MID', 'ST'] };
const SETUPS_5 = { defensive: { name: 'ULTRA DEFENSIVE', roles: ['GK', 'DEF', 'DEF2', 'MID', 'ST'] }, attacking: { name: 'ULTRA ATTACKING', roles: ['GK', 'DEF', 'MID', 'ST', 'FW'] }, wide: { name: 'WIDE', roles: ['GK', 'DEF', 'LW', 'RW', 'ST'] } };
/** 4v4: the usual line-up, or WIDE with a left winger instead of the midfielder (your team plays it when you are a winger) */
const SETUPS_4 = { classic: { name: 'CLASSIC', roles: ['GK', 'DEF', 'MID', 'ST'] }, wide: { name: 'WIDE', roles: ['GK', 'DEF', 'LW', 'ST'] } };
/** the most attacking role first: you play it, and it takes the kickoff */
const ROLE_ORDER = ['ST', 'FW', 'MID', 'LW', 'RW', 'DEF', 'DEF2'];
/** what each outfield spot is called on the position picker (the match intro), and what you do there */
// outfit presets in the Locker (owner, Nov 2026: "infinite or 20 like presets", "type any way u want")
const PRESET_MAX = 20, PRESET_NAME_MAX = 18;
const ROLE_INFO = { GK: ['KEEPER', 'SAVE THEIR SHOTS'], ST: ['STRIKER', 'SCORE GOALS'], FW: ['FORWARD', 'SECOND STRIKER'], MID: ['MIDFIELD', 'PASS AND RUN'], LW: ['LEFT WING', 'RUN THE LEFT SIDE'], RW: ['RIGHT WING', 'RUN THE RIGHT SIDE'], DEF: ['DEFENDER', 'STOP THEIR ATTACKS'], DEF2: ['SIDE DEFENDER', 'GUARD THE SIDE'] };
const leadRole = (roles) => roles.filter((r) => r !== 'GK').sort((a, b) => ROLE_ORDER.indexOf(a) - ROLE_ORDER.indexOf(b))[0];
const teamSizeFor = (mode, rp) => { if (mode === 'duel') return 2; if (mode === 'quick') return 4; if (mode !== 'ranked' && mode !== 'rankedsolo') return 3; const t = tierOf(rp); return t >= 4 ? 5 : t >= 2 ? 4 : 3; };
/* the featured mode changes every 3 hours on a fixed schedule from the clock (UTC), so everyone sees the same one */
const FEATURED = ['power', 'hot', 'heist', 'koth', 'mega', 'volleys', 'duel', 'lawless'], FEATURED_MS = 3 * 3600 * 1000;
/** how each mode looks in the menus (owner, Nov 25 2026: "make the ui better especially the mode choosers"): its pixel icon
    (ICON_MAPS, drawn in its colour), its colour, one plain line, and its group in MORE MODES (none: not listed there) */
const MODE_ART = {
  quick: { icon: 'ball', hex: '#3d7dff', line: 'A normal match.' },
  lawless: { icon: 'blaster', hex: '#ff8a2a', group: 'party', line: 'Item blocks drop on the pitch: blasters, rocket fists, slime and jetpacks. Gives rewards.' },
  chaos: { icon: 'dice', hex: '#ff5fb0', group: 'new', line: 'The rules change every 25 seconds: moon ball, turbo, giants and more.' },
  bomb: { icon: 'bomb', hex: '#ff8a2a', group: 'new', line: 'The ball is a bomb. If it goes off in your half, they score.' },
  hot: { icon: 'flame', hex: '#ff5a1f', group: 'new', line: 'The ball is red hot. Hold it for more than 2 seconds and it burns loose. Pass, pass, shoot!' },
  power: { icon: 'bolt', hex: '#ffcf3d', group: 'new', line: 'Every 30 seconds the ball turns gold for 10. Score with the gold ball and the goal counts twice.' },
  tiny: { icon: 'goal', hex: '#7ff5bd', group: 'new', line: 'Tiny goals and no keepers. Aim carefully.' },
  heist: { icon: 'core', hex: '#b65cff', group: 'party', line: 'Score to take their cores and powers. Win and snap them away.' },
  mega: { icon: 'full', hex: '#2ee38f', group: 'party', line: 'The goal is as wide as the whole pitch.' },
  koth: { icon: 'crown', hex: '#ffcb3d', group: 'party', line: 'Hold the ball in the ring for points. Goals are worth 3.' },
  volleys: { icon: 'jump', hex: '#4aa8ff', group: 'party', line: 'Only volleys and headers count.' },
  golden: { icon: 'goal', hex: '#ffcb3d', group: 'party', line: 'The next goal wins the match.' },
  nokeep: { icon: 'shot', hex: '#ff5a3c', group: 'party', line: 'No keepers. Shoot from anywhere.' },
  turbo: { icon: 'dash', hex: '#3fd6ff', group: 'party', line: 'Everything is faster, the clock too.' },
  moon: { icon: 'moon', hex: '#c9d2ff', group: 'party', line: 'The ball floats like on the moon.' },
  duel: { icon: 'fist', hex: '#ff4d5e', group: 'party', line: 'You and a keeper against one. First to 3 goals.' },
  fkkeeper: { icon: 'glove', hex: '#9fd4ff', group: 'practice', line: 'You in goal. Save their 10 free kicks.' },
  freekick: { icon: 'boot', hex: '#ffcb3d', group: 'practice', line: 'Practise free kicks: aim, curve and power.' },
  tutorial: { icon: 'smile', hex: '#a4a9cf', group: 'practice', line: 'Learn the controls step by step.' },
};
const MODE_GROUPS = [['new', 'NEW'], ['party', 'PARTY MODES'], ['practice', 'PRACTICE']];
const modeIcon = (k) => iconURL(MODE_ART[k].icon, MODE_ART[k].hex);

/* ---------- STORY mode (owner, Nov 25 2026: "a story mode where you progress through a story of events that give you
   emeralds, blueprints and one time only characters", "pass to one guy who now you can control", "customise your team").
   Chapters of events played in order. Each event is a match with its own mode, size, opponent, bot skill and goal; meet the
   goal the first time and you get its reward. In story matches you take control of whoever you pass to (Match.switchTo),
   and your team plays the characters you picked (Save.data.squad, SQUAD_SLOTS) ---------- */
const STORY = [
  { name: 'THE BACK PITCH', events: [
    { id: 'bp1', place: 'backpitch', intro: [["COACH", "So you are the new kid. Our club is last in the league. Nobody even comes to watch."], ["YOU", "Then I will give them a reason to come."], ["COACH", "Big words. Win a two on two against Mosswood and you get a shirt."], ["RIVAL", "A two on two against the worst club in town? This will take five minutes."]], outro: [["COACH", "Not bad. Not bad at all. Here. This shirt is yours now."], ["YOU", "This is only the start, coach."]], title: 'FIRST TOUCH', mode: 'quick', size: 2, skill: 0.08, foe: 'MOSSWOOD', goal: { win: true }, reward: { em: 150 }, text: 'Your club is bottom of the league and nobody knows your name. Coach Brick gives you one chance: win a two on two on the back pitch.' },
    { id: 'bp2', place: 'backpitch', intro: [["COACH", "Anyone can pass. Strikers score. I want two goals from YOU today."], ["RIVAL", "Ruby Harbour never lets a new kid score twice."], ["YOU", "Then watch closely."]], outro: [["COACH", "Two goals! People at the shop are starting to say your name."]], title: 'MAKE A NAME', mode: 'quick', size: 3, skill: 0.15, foe: 'HARBOUR', goal: { win: true, mine: 2 }, reward: { bp: 2 }, text: 'The coach wants goals, not excuses. Win, and score at least two of them yourself.' },
    { id: 'bp3', place: 'street', intro: [["RIVAL", "On our street the ball is a bomb. Lose it in your half and BOOM."], ["COACH", "Keep it moving. Never hold it in our half."], ["YOU", "Then I will blow up their half."]], outro: [["RIVAL", "You beat us at our own game..."], ["YOU", "Next time bring a bigger bomb."]], title: 'THE BOMB ON THE BLOCK', mode: 'bomb', size: 3, skill: 0.2, foe: 'EMBER', goal: { win: true }, reward: { em: 250 }, text: 'Ember City play a wild game on their street: the ball is a bomb. Keep it out of your half and beat them.' },
    { id: 'bp4', place: 'stadium', intro: [["COACH", "The cup. Real crowds, real pressure. Do not freeze."], ["ROGUE", "So you are the kid everyone talks about. Show me something."], ["YOU", "If we win by two, you join us?"], ["ROGUE", "Win by two and I will think about it."]], outro: [["ROGUE", "OK. You are the real deal. I am in.", "join"], ["COACH", "A winger nobody can catch. Now we are dangerous."]], title: 'CUP DEBUT', mode: 'quick', size: 4, skill: 0.3, foe: 'NIGHTFALL', goal: { win: true, by: 2 }, reward: { style: 'ROGUE', em: 300 }, text: 'Your first real cup match. A street winger called ROGUE is watching from the fence. Win by two and ROGUE joins your team.' },
  ] },
  { name: 'THE TRAINING ARC', events: [ // owner, Nov 26 2026: "a training arc in the story": the TRAINING drills as story events, then a camp match
    { id: 'tr1', place: 'training', intro: [["COACH", "Welcome to training camp. The City League is faster than anything you have played."], ["ROGUE", "Faster than me? I doubt it."], ["COACH", "Run the gates. Beat my time, or you run them again."], ["YOU", "Then I will beat it on the first try."]], outro: [["COACH", "Not bad. Your legs are getting stronger."], ["ROGUE", "Next time I race you for real."]], title: 'LEGS OF STEEL', mode: 'drillrun', size: 2, skill: 0.3, foe: 'MOSSWOOD', goal: { stars: 1 }, reward: { em: 200 }, text: 'Training camp starts with the sprint drill. Run through all 8 gates fast enough to earn a star.' },
    { id: 'tr2', place: 'training', intro: [["COACH", "Strikers who cannot defend are only half a player."], ["YOU", "I score goals. Defending is boring."], ["COACH", "Stop four of the five attacks, or you watch the City League from the bench."]], outro: [["COACH", "See? Winning the ball back feels good too."], ["YOU", "OK... that was actually fun."]], title: 'NOBODY GETS PAST', mode: 'drilldef', size: 2, skill: 0.35, foe: 'EMBER', goal: { stars: 2 }, reward: { bp: 2 }, text: 'Two attackers, five attacks. Win the ball or put it out four times to earn two stars.' },
    { id: 'tr3', place: 'training', intro: [["COACH", "Today you go in goal."], ["YOU", "In goal? Me?"], ["COACH", "If you know how a keeper thinks, you know how to beat one."]], outro: [["YOU", "Now I know where a keeper cannot reach."], ["COACH", "Exactly. Remember that every time you shoot."]], title: 'SAFE HANDS', mode: 'drillgk', size: 2, skill: 0.35, foe: 'HARBOUR', goal: { stars: 1 }, reward: { em: 300 }, text: 'You play in goal. Save, catch or clear three of the five attacks to earn a star.' },
    { id: 'tr4', place: 'training', intro: [["COACH", "Last day of camp. Tidewater Bay came to test us."], ["RIVAL", "A training camp team? We play real matches every week."], ["YOU", "Then this will be your hardest one."]], outro: [["COACH", "Camp is over. You are ready for the City League."], ["ROGUE", "Then let us go and take it."]], title: 'THE CAMP MATCH', mode: 'quick', size: 3, skill: 0.32, foe: 'TIDEWATER', goal: { win: true, mine: 2 }, reward: { em: 400, bp: 3 }, text: 'The last day of camp: a real match against Tidewater Bay. Win it and score two yourself.' },
  ] },
  { name: 'THE CITY LEAGUE', events: [
    { id: 'cl1', place: 'city', intro: [["COACH", "Welcome to the City League. The derby here is pure chaos: the rules change every 25 seconds."], ["RIVAL", "Ember City got moved up too. Revenge time."], ["YOU", "Chaos is where I play best."]], outro: [["COACH", "Moon ball, giants, tiny goals... and you still won. Unreal."]], title: 'CHAOS DERBY', mode: 'chaos', size: 4, skill: 0.35, foe: 'EMBER', goal: { win: true }, reward: { bp: 3 }, text: 'The city derby, and the league has gone mad: the rules change every 25 seconds. Keep your head and win.' },
    { id: 'cl2', place: 'city', intro: [["COACH", "Mosswood are back, and they only score on the break."], ["RIVAL", "One chance. That is all we need."], ["YOU", "Then you get zero chances."]], outro: [["COACH", "A clean sheet! The whole team defended like a wall."]], title: 'NOBODY GETS THROUGH', mode: 'quick', size: 4, skill: 0.4, foe: 'MOSSWOOD', goal: { win: true, clean: true }, reward: { em: 400 }, text: 'Mosswood only score on the break. Win without letting a single goal in.' },
    { id: 'cl3', place: 'training', intro: [["COACH", "Training day. Tiny goals and no keepers. If your aim is just luck, it shows here."], ["YOU", "My aim is not luck."]], outro: [["COACH", "Win by three with tiny goals. OK. Your aim is not luck. It is scary."]], title: 'TINY GOAL TRIALS', mode: 'tiny', size: 3, skill: 0.45, foe: 'HARBOUR', goal: { win: true, by: 3 }, reward: { bp: 4 }, text: 'Training day. Tiny goals and no keepers. Win by three to prove your aim is real.' },
    { id: 'cl4', place: 'stadium', intro: [["IRONCLAD", "I am IRONCLAD. In three years nobody has dribbled past me."], ["YOU", "Then today is a big day for you."], ["IRONCLAD", "Beat Sunspire and I will tell you a secret."]], outro: [["IRONCLAD", "You got past me. The secret? I want to play for a team that wins. Your team.", "join"], ["COACH", "The best defender in the city is ours. Unbelievable."]], title: 'THE IRON WALL', mode: 'quick', size: 4, skill: 0.55, foe: 'SUNSPIRE', goal: { win: true }, reward: { style: 'IRONCLAD', em: 500 }, text: 'Sunspire have the best defender in the city, IRONCLAD. Beat them and IRONCLAD wants to play for you.' },
  ] },
  { name: 'THE VOXEL CUP', events: [
    { id: 'vc1', place: 'night', intro: [["COACH", "The Voxel Cup! The quarter final is played for power cores."], ["RIVAL", "Nightfall never forgets. You knocked us out of the cup once."], ["YOU", "And I will do it again. Then I snap you away."]], outro: [["YOU", "Every core is ours."], ["COACH", "Semi final, here we come!"]], title: 'QUARTER FINAL', mode: 'heist', size: 4, skill: 0.6, foe: 'NIGHTFALL', goal: { win: true }, reward: { bp: 5 }, text: 'The cup quarter final is played for power cores. Take theirs, keep yours, and snap them away.' },
    { id: 'vc2', place: 'stadium', intro: [["RIVAL", "Ember City, third time. And this time we have five players."], ["COACH", "A full stadium is watching. They want a hero."], ["YOU", "Then they get one. Two goals, from me."]], outro: [["COACH", "Listen to that crowd. They are singing your name!"]], title: 'SEMI FINAL', mode: 'quick', size: 5, skill: 0.65, foe: 'EMBER', goal: { win: true, mine: 2 }, reward: { em: 600 }, text: 'Five a side in front of a full stadium. The fans want a hero: win, and score two yourself.' },
    { id: 'vc3', place: 'storm', intro: [["COACH", "A storm hit the stadium. Everything is faster today."], ["RIVAL", "Ruby Harbour loves bad weather."], ["YOU", "Faster is better. We win by two."]], outro: [["COACH", "We are in the final. THE FINAL!"]], title: 'THE STORM', mode: 'turbo', size: 4, skill: 0.7, foe: 'HARBOUR', goal: { win: true, by: 2 }, reward: { bp: 6 }, text: 'A storm hits the cup and everything moves faster. Win by two and you are in the final.' },
    { id: 'vc4', place: 'final', intro: [["SOLARIS", "So you are the one from the bottom of the league."], ["YOU", "And you are the champion who never lost."], ["SOLARIS", "Never. Not once. Today will not be different."], ["COACH", "This is it, kid. Everything we worked for."]], outro: [["SOLARIS", "I lost. For the first time ever. And it felt... amazing."], ["SOLARIS", "Can I play next to you? I want to feel that every day.", "join"], ["COACH", "From last place to the Voxel Cup. You did it, kid."]], title: 'THE FINAL', mode: 'quick', size: 5, skill: 0.85, foe: 'SUNSPIRE', goal: { win: true }, reward: { style: 'SOLARIS', em: 1000, bp: 10 }, text: 'The Voxel Cup final. The champion SOLARIS has never lost. Win the cup, and SOLARIS joins the best team in the land: yours.' },
  ] },
  { name: 'THE WORLD TOUR', events: [ // owner, Nov 30 2026: "more content", "a new story chapter": the champions go on tour
    { id: 'wt1', place: 'beach', intro: [["COACH", "We won the Voxel Cup. Now the whole world wants to play us. First stop: Palm Beach."], ["RIVAL", "Here the ball is red hot. Hold it too long and it burns."], ["YOU", "Then we pass it faster than you can blink."]], outro: [["RIVAL", "Nobody passes like that on our sand..."], ["COACH", "One down. Next stop: the mountains!"]], title: 'RED HOT SAND', mode: 'hot', size: 4, skill: 0.6, foe: 'PALMS', goal: { win: true }, reward: { em: 700 }, text: 'The World Tour starts on the beach, and the ball is red hot. Hold it over two seconds and it burns loose. Pass fast and win.' },
    { id: 'wt2', place: 'peak', intro: [["COACH", "Frostpeak plays on top of a mountain. The air is so thin the ball floats."], ["RIVAL", "Up here the ball listens to us, not to you."], ["YOU", "Then I will jump higher than your mountain."]], outro: [["RIVAL", "You flew higher than anyone ever has up here."], ["YOU", "Wait until you see what I do down there."]], title: 'THIN AIR', mode: 'moon', size: 4, skill: 0.66, foe: 'FROSTPEAK', goal: { win: true, by: 2 }, reward: { bp: 6 }, text: 'At the top of a mountain the ball floats like on the moon. Jump for it and win by two.' },
    { id: 'wt3', place: 'castle', intro: [["COACH", "Kingsbridge. Five a side in the old castle ground. They have not let a goal in all year."], ["RIVAL", "Our walls are a thousand years old. You will not break them."], ["YOU", "Then we keep our goal shut too. Nothing gets in."]], outro: [["COACH", "A clean sheet at Kingsbridge! The kings of defending, beaten at their own game."]], title: 'THE CASTLE WALLS', mode: 'quick', size: 5, skill: 0.75, foe: 'KINGSBRIDGE', goal: { win: true, clean: true }, reward: { em: 900, bp: 4 }, text: 'Five a side at the old castle ground. Kingsbridge never let goals in. Win without letting one in yourself.' },
    { id: 'wt4', place: 'thunder', intro: [["NIMBUS", "I am NIMBUS. My passes move faster than lightning."], ["YOU", "And you have never lost at home."], ["NIMBUS", "Nobody even touches the ball in Stormhaven. Only me."], ["COACH", "The last stop of the tour. Win this, and the whole world knows our name."]], outro: [["NIMBUS", "You touched the ball. Every time. Nobody does that."], ["NIMBUS", "Let me pass to you. I want to see how far we can go.", "join"], ["COACH", "From the back pitch to the top of the world. Now THAT is a story."]], title: 'EYE OF THE STORM', mode: 'quick', size: 5, skill: 0.9, foe: 'STORMHAVEN', goal: { win: true, mine: 1 }, reward: { style: 'NIMBUS', em: 1500, bp: 12 }, text: 'The World Tour final in Stormhaven. Their captain NIMBUS has never lost at home. Win, score a goal yourself, and NIMBUS joins your team.' },
  ] },
];
/** who talks in the cutscenes: a name, a face (a style's own portrait, or yours) and a colour. RIVAL is the opponent's captain */
const STORY_CAST = {
  COACH: { name: 'COACH BRICK', face: 'ANCHOR', hex: '#ffcb3d' },
  ROGUE: { name: 'ROGUE', face: 'ROGUE', hex: '#3dffb0' },
  IRONCLAD: { name: 'IRONCLAD', face: 'IRONCLAD', hex: '#9fb4ff' },
  SOLARIS: { name: 'SOLARIS', face: 'SOLARIS', hex: '#ff9d2e' },
  NIMBUS: { name: 'NIMBUS', face: 'NIMBUS', hex: '#8fd8ff' },
};
const RIVAL_FACE = { MOSSWOOD: 'SHAMBLER', HARBOUR: 'KESTREL', EMBER: 'BLITZ', NIGHTFALL: 'PHANTOM', SUNSPIRE: 'CAPTAIN', ROVERS: 'TITAN', FROSTPEAK: 'SENTINEL', STORMHAVEN: 'THUNDER', TIDEWATER: 'PROWLER', KINGSBRIDGE: 'MAESTRO', PALMS: 'SPARK', COPPERHILL: 'ENFORCER' };
const STORY_EVENTS = [];
STORY.forEach((c, ci) => c.events.forEach((e) => { e.ch = ci; e.n = STORY_EVENTS.length + 1; STORY_EVENTS.push(e); }));
/** your team in story matches: one character per kind of spot (the spot you play yourself uses your own style) */
const SQUAD_SLOTS = [['ST', 'STRIKER'], ['WING', 'WINGER'], ['MID', 'MIDFIELD'], ['DEF', 'DEFENDER'], ['GK', 'KEEPER']];
const SQUAD_OF = { ST: 'ST', FW: 'ST', LW: 'WING', RW: 'WING', MID: 'MID', DEF: 'DEF', DEF2: 'DEF', GK: 'GK' };
const SQUAD_KEYS = SQUAD_SLOTS.map((x) => x[0]), BENCH_MAX = 3, SUBS_MAX = 3; // the bench: up to 3 characters; 3 subs a match
/* MY TEAM (owner, Nov 2026: "the team system should be like [a big mobile football game] where you can have subs"): every
   character is a card with a rating (OVR) from its rarity, 6 lower out of its position, and the team's OVR is the average
   of the starters (you included) */
const OVR_BASE = { Rare: 72, Epic: 78, Legendary: 84, Mythic: 88, Generational: 93 };
const ovrOf = (id, slot) => { const st = STYLES[id]; if (!st) return 0; const b = OVR_BASE[st.rarity] || 70; return slot && slot !== 'BENCH' && st.role !== slot ? b - 6 : b; };
/** your own spot in the team (your style's role, or in goal when you play keeper) */
const mySlot = (d) => (d.pos === 'GK' ? 'GK' : SQUAD_OF[d.pos && d.posFor === d.style ? d.pos : roleSpot(d.style)] || 'ST');
/** the starters' ratings averaged (a spot nobody was put in is ROOKIE's) */
function teamOvr(d) {
  const me = mySlot(d);
  const r = SQUAD_KEYS.map((k) => (k === me ? ovrLv(d, d.style, k) : d.squad[k] ? ovrLv(d, d.squad[k], k) : ovrOf('ROOKIE', k)));
  return Math.round(r.reduce((a, v) => a + v, 0) / r.length);
}
/* PLAYER RANKS (owner, Nov 28 2026: "you should be able to rank up your player if they have been playing for a long time"):
   every character of yours earns XP for the time it plays in your matches (your captain too, a sub for its minutes, goals
   on top). A full bar means RANK UP (a button on the player in MY CLUB): +1 rating, and in offline matches a little more
   speed (GROW_SPEED) and shot power (GROW_SHOT) for each rank above 1. Save.data.growth[id] = { xp, lv }, lv 1 to GROW_MAX */
const GROW_MAX = 10, GROW_XP = 60, GROW_WIN = 20, GROW_DRAW = 8, GROW_GOAL = 10, GROW_SPEED = 0.005, GROW_SHOT = 0.008;
const Grow = {
  of(d, id) { return (d.growth && d.growth[id]) || { xp: 0, lv: 1 }; },
  lv(d, id) { return this.of(d, id).lv || 1; },
  /** XP from one rank to the next: 120, 180, 240 ... */
  need(lv) { return 120 + 60 * (lv - 1); },
  ready(d, id) { const g = this.of(d, id); return g.lv < GROW_MAX && g.xp >= this.need(g.lv); },
  add(d, id, xp) {
    if (!STYLES[id] || !(xp > 0)) return 0;
    d.growth = d.growth || {}; const g = d.growth[id] || (d.growth[id] = { xp: 0, lv: 1 });
    if (g.lv >= GROW_MAX) return 0;
    xp = Math.round(xp); g.xp = Math.min(g.xp + xp, 99999); return xp;
  },
  up(d, id) { if (!this.ready(d, id)) return false; const g = d.growth[id]; g.xp -= this.need(g.lv); g.lv++; return true; },
  /** after a match: XP for every character of yours that played (played: seconds on the pitch by style), by the share of
      the match it played, more for a win or a draw, and GROW_GOAL a goal. Returns [{ id, xp, ready }] */
  award(d, played, len, res, goals) {
    const out = [];
    for (const id in played) {
      if (!STYLES[id] || (id !== d.style && !d.styles.includes(id))) continue;
      const f = Math.min(1, played[id] / Math.max(1, len));
      if (f < 0.04) continue;
      const xp = this.add(d, id, GROW_XP * f + (res === 'win' ? GROW_WIN : res === 'draw' ? GROW_DRAW : 0) * f + GROW_GOAL * ((goals && goals[id]) || 0));
      if (xp) out.push({ id, xp, ready: this.ready(d, id) });
    }
    return out.sort((a, b) => b.xp - a.xp);
  },
};
/** a character's rating with its rank (ovrOf is the plain card) */
const ovrLv = (d, id, slot) => ovrOf(id, slot) + (STYLES[id] ? Grow.lv(d, id) - 1 : 0);
/* the four numbers on a player card (owner, Nov 28 2026: "the card designs are way too basic"): from the rating, the
   character's role, its Awakening (speed, shot) and a little of its own, plus its rank. Keepers show DIV HAN KIC REF */
const CARD_STAT_ROLE = { ST: [-2, 5, -6, -24], WING: [5, -2, -2, -22], MID: [-5, -5, 5, -6], DEF: [-8, -20, -4, 5], GK: [1, -2, -3, 4] };
const CARD_STATS = ['PAC', 'SHO', 'PAS', 'DEF'], CARD_STATS_GK = ['DIV', 'HAN', 'KIC', 'REF'];
function cardStats(id, lv = 1) {
  const st = STYLES[id]; if (!st) return [0, 0, 0, 0];
  const o = OVR_BASE[st.rarity] || 70, r = CARD_STAT_ROLE[st.role] || CARD_STAT_ROLE.ST, am = (st.awaken && st.awaken.mods) || {};
  let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const add = [am.speed ? (am.speed - 1) * 40 : 0, am.shot ? (am.shot - 1) * 40 : 0, 0, am.tackleRange ? (am.tackleRange - 1) * 12 : 0];
  return r.map((v, i) => clamp(Math.round(o + v + add[i] + ((h >>> (i * 5)) % 7) - 3 + (lv - 1)), 30, 99));
}
/* TIREDNESS (owner, Nov 28 2026: "subs are useless as of now"): in your offline matches with MY CLUB every bot on both teams
   (never you, never a keeper) tires as the match goes on (ENERGY_BASE a second, ENERGY_RUN more while sprinting). Under
   ENERGY_LOW it slows down, to ENERGY_SLOW of its speed when empty, and its sprint comes back slower. A sub comes on fresh;
   AUTO SUBS (Save.data.autoSubs) bring the bench on for the most tired at AUTO_SUB_AT of the match */
const ENERGY_BASE = 0.0021, ENERGY_RUN = 0.0042, ENERGY_LOW = 0.6, ENERGY_SLOW = 0.86, AUTO_SUB_AT = [0.45, 0.7], AUTO_SUB_BELOW = 0.62; // a line-up spot -> its squad slot
const Story = {
  goalText(g) { if (g.stars) return 'GET ' + g.stars + (g.stars > 1 ? ' STARS' : ' STAR'); return 'WIN' + (g.by ? ' BY ' + g.by : '') + (g.mine ? ' AND SCORE ' + g.mine + ' YOURSELF' : '') + (g.clean ? ' WITHOUT LETTING ONE IN' : ''); },
  rewardList(r) { return [r.em ? '+' + r.em + ' EMERALDS' : null, r.bp ? '+' + r.bp + ' BLUEPRINTS' : null, r.style ? 'NEW CHARACTER: ' + STYLES[r.style].name : null].filter(Boolean); },
  done(d, e) { return d.story.done.includes(e.id); },
  /** the event you are on: the first one not done (null when the story is finished) */
  next(d) { return STORY_EVENTS.find((e) => !d.story.done.includes(e.id)) || null; },
  open(d, e) { return this.done(d, e) || this.next(d) === e; },
  /** did this match meet the event's goal? (m.myGoals: goals by whoever you were controlling) */
  met(m, e) {
    const r = m.result;
    if (e.goal.stars) return !!(r && r.drill && r.drill.stars >= e.goal.stars); // a TRAINING drill: enough stars
    if (!r || r.res !== 'win') return false;
    const me = m.human ? m.human.team : 0, gf = m.score[me], ga = m.score[1 - me], g = e.goal;
    return !(g.by && gf - ga < g.by) && !((m.myGoals || 0) < (g.mine || 0)) && !(g.clean && ga > 0);
  },
  /** after a story match: the reward the first time the goal is met. Returns { ok, first, got, next } */
  finish(d, e, m) {
    const ok = this.met(m, e), first = ok && !this.done(d, e), got = [];
    if (first) {
      d.story.done.push(e.id);
      const r = e.reward, had = !!r.style && d.styles.includes(r.style); // a character you already have: 300 emeralds instead
      if (r.em) d.emeralds += r.em;
      if (r.bp) d.bp += r.bp;
      if (r.style) { if (had) d.emeralds += 300; else d.styles.push(r.style); }
      got.push(...this.rewardList(r).map((t) => (had && /^NEW CHARACTER/.test(t) ? 'YOU HAD ' + STYLES[r.style].name + ': +300 EMERALDS' : t)));
    }
    return { ok, first, got, e, next: ok ? this.next(d) : null };
  },
  /** where a story character comes from, for the Locker */
  chapterOf(id) { const e = STORY_EVENTS.find((x) => x.reward.style === id); return e ? 'CHAPTER ' + (e.ch + 1) + ': ' + STORY[e.ch].name : 'STORY MODE'; },
};
/* OMEGA CORES (Nov 2026, from the "steal" games that top the charts; owner: "the team with all of them wins and the
   other team is no more"): each team's power cores sit on its own crossbar, a goal takes the other team's best one (the
   scorer catches it and locks it into the band on their arm), the team whose cores are worth more at the end wins, and the
   winners take every core the other team has left and snap: the other team shatters (OMEGA SNAP; four up ends it early).
   Half way through, a GENERATIONAL core drops over the centre spot and the next goal takes it too. Every core has its own
   power (CORE_POWERS). Our own idea and look: no names or art from films or other games */
const HEIST_START = [0, 1, 2, 3]; // RARITIES indexes: Rare, Epic, Legendary, Mythic (worth 14). Four up wipes them out
const HEIST_VAL = [1, 2, 4, 7, 12];  // what a core of each rarity is worth
const HEIST_JACK = 4;                // the GENERATIONAL core (the jackpot)
// poses only the cinematics use (the core grab, the OMEGA SNAP, losing at full time); online they go as 100 + index
const CINE_EMOTES = ['claim', 'snap', 'sad'];
/** every core has its own power (owner, Nov 24 2026: "i want each stone to have its own ability"), by rarity index.
    A goal gives the power of the best core it took to the scorer (to a person on that team when a bot scored), for the
    item button (X, D-pad down, ITEM on a phone), once. kind: the move it does (Match.powerMove, shared with Awakenings) */
const CORE_POWERS = [
  { name: 'QUAKE', kind: 'shockwave', icon: 'boom', desc: 'Knock down every opponent near you.', ai: (p, m, c) => c.nearOpp < 4 && (c.hasBall || c.carrierOpp) },
  { name: 'PULL', kind: 'pull', icon: 'magnet', desc: 'Pull the ball to your feet from up to 14 blocks away.', ai: (p, m, c) => !c.hasBall && !c.mateHasBall && ((c.looseDist > 3 && c.looseDist < 13) || (c.carrierOpp && c.carrierDist < 12 && !m.safeGK(m.ball.owner))) },
  { name: 'CANNON', kind: 'bolt', icon: 'flame', desc: 'With the ball: a dead straight shot so hard the keeper cannot catch it.', ai: (p, m, c) => c.hasBall && c.dGoal < 30 && c.angleOK },
  { name: 'FREEZE', kind: 'worldstop', icon: 'snow', desc: 'Every opponent within 12 blocks freezes for 1.5s while you burst away.', ai: (p, m, c) => (c.hasBall && c.nearOpp < 6) || (c.carrierOpp && c.carrierDist < 9) },
  { name: 'GIANT', kind: 'giant', icon: 'buff', desc: 'Grow giant for 8s: faster, harder shots, and nobody can tackle you.', ai: (p, m, c) => c.hasBall || (c.defending && c.carrierDist < 12) },
];
const GIANT_TIME = 8, GIANT_SIZE = 1.6;
/* CHAOS (owner, Nov 25 2026: "more game modes"): every so often a twist changes the rules for everyone for CHAOS_LEN
   seconds, then CHAOS_GAP seconds of normal football. Match.twist() is the one on now; Match.update reads ballG, goalW,
   goalH and speed, Player.computeMods reads shot, Match.updateChaos makes everyone big (fx.big, looks only) */
const CHAOS_FIRST = 12, CHAOS_LEN = 20, CHAOS_GAP = 6;
const CHAOS_TWISTS = {
  moon: { name: 'MOON BALL', sub: 'THE BALL FLOATS', hex: '#c9d2ff', ballG: 6.5 },
  turbo: { name: 'TURBO', sub: 'EVERYTHING IS FASTER', hex: '#ff8a2a', speed: 1.3 },
  mega: { name: 'MEGA GOALS', sub: 'THE GOALS ARE AS WIDE AS THE PITCH', hex: '#2ee38f', goalW: F.W - F.POST },
  tiny: { name: 'TINY GOALS', sub: 'AIM CAREFULLY', hex: '#ff5fb0', goalW: 2, goalH: 2 },
  giants: { name: 'GIANTS', sub: 'EVERYONE IS GIANT', hex: '#ffffff', big: true },
  rockets: { name: 'ROCKET SHOTS', sub: 'EVERY SHOT FLIES', hex: '#ff4d5e', shot: 1.6 },
};
/* BOMB BALL: the ball is a bomb on a BOMB_FUSE second fuse that burns in open play and starts again at every kickoff.
   When it goes off, everyone within BOMB_R is knocked over and the team in whose half it went off gives away a point */
const BOMB_FUSE = 15, BOMB_R = 6.5;
const HOT_HOLD = 2.2; // HOT BALL: seconds you can keep the ball before it burns loose
const POWER_FIRST = 20, POWER_GAP = 30, POWER_LEN = 10; // POWER BALL: the first gold ball after 20s of play, then 10s of gold every 30s
const SKYFALL_G = 1.8, BLINK_DIST = 5, REWIND_BACK = 2, SWAP_RANGE = 30; // content pack 3 moves
const heistValue = (v) => v.reduce((a, r) => a + HEIST_VAL[r], 0);
function featuredAt(now = Date.now()) { const k = Math.floor(now / FEATURED_MS); return { mode: FEATURED[((k % FEATURED.length) + FEATURED.length) % FEATURED.length], left: (k + 1) * FEATURED_MS - now }; }

/* ---------- XP and levels: from matches; each level needs 50 more XP than the last ---------- */
const XP_RESULT = { win: 100, draw: 70, loss: 50, forfeit: 0 };
const matchXp = (res, s) => (res === 'forfeit' ? 0 : XP_RESULT[res] + 25 * (s.goals || 0) + 15 * (s.assists || 0) + 5 * (s.tackles || 0));
function levelOf(xp) {
  let level = 1, need = 200;
  while (xp >= need) { xp -= need; level++; need = 200 + 50 * (level - 1); }
  return { level, into: xp, need };
}

/* ---------- free game pass: 30 tiers, earned by playing well, never sold, rewards only change looks ----------
   Seasons are 8 weeks from a fixed start, weeks start on Monday (UTC), so everyone has the same season and challenges */
const SEASON_START = Date.UTC(2026, 9, 26), WEEK_MS = 7 * 864e5, SEASON_WEEKS = 8, PASS_TIER_XP = 1000, PASS_TIERS = 30;
function seasonAt(now = Date.now()) {
  const w = Math.floor((now - SEASON_START) / WEEK_MS), s = Math.floor(w / SEASON_WEEKS);
  return { season: s + 1, week: w, weekLeft: SEASON_START + (w + 1) * WEEK_MS - now, seasonLeft: SEASON_START + (s + 1) * SEASON_WEEKS * WEEK_MS - now };
}
const CHALLENGES = {
  curler: { name: 'SCORE WITH A CURLER', goal: 1, xp: 500 },
  tackles: { name: 'WIN THE BALL BACK WITH 5 TACKLES', goal: 5, xp: 400 },
  cleanSheet: { name: 'KEEP A CLEAN SHEET', goal: 1, xp: 500 },
  diamond: { name: 'WIN A DIAMOND MATCH', goal: 1, xp: 800 },
  volley: { name: 'SCORE A VOLLEY OR HEADER', goal: 1, xp: 500 },
  ankles: { name: 'BREAK 3 ANKLES', goal: 3, xp: 400 },
  hatTrick: { name: 'SCORE 3 GOALS IN ONE MATCH', goal: 1, xp: 600 },
  assists: { name: 'GET 4 ASSISTS', goal: 4, xp: 400 },
  longShot: { name: 'SCORE FROM 25 BLOCKS OUT', goal: 1, xp: 500 },
  featured: { name: 'WIN A FEATURED MODE MATCH', goal: 1, xp: 400 },
  comeback: { name: 'WIN AFTER FALLING BEHIND', goal: 1, xp: 600 },
};
const CHALLENGE_IDS = Object.keys(CHALLENGES);

/* ---------- blueprints and GOALS ----------
   A style from a spin is yours until your next style spin replaces it. Blueprints keep a style for good: GOALS
   (long-term goals you grind) pay them out, and the Locker turns them into styles. Some steps also give a skin
   you cannot get anywhere else */
/** codes on the Profile screen. Only a scrambled fingerprint of each code is kept here (codeHash), never the
    code itself, so nobody can read it in the page. Spaces, case and symbols do not matter. Each works once per save */
const codeNorm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function codeHash(s, seed = 1405) {
  const str = codeNorm(s);
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const CODES = {
  '17g64u9rm49': { name: 'TESTER PACK', give: 'all' }, // the owner's tester code (secret, never shown): every style, Flow and skin, emeralds and blueprints
  yszaepofxo: { name: 'TESTER PACK', give: 'all', retired: true }, // the old tester code: no new uses, but saves that used it keep getting new things
  wnof5bzx9y: { name: 'KICKOFF GIFT', emeralds: 500 }, // the public gift code, shown at the bottom of the lobby (GIFT_CODE)
  '298x98i7fpe': { name: 'HIDDEN GIFT', emeralds: 1000, bp: 10 }, // the easter egg: written on one advert board in a corner of the stadium
};
const GIFT_CODE = 'KICKOFF';
/** every style, Flow and skin you can own. Returns how many were new */
function unlockAll(d) {
  const n = d.styles.length + d.flows.length + d.skins.length;
  const add = (have, all) => { for (const k of all) if (!have.includes(k)) have.push(k); };
  add(d.styles, STYLE_IDS); add(d.flows, FLOW_IDS); add(d.skins, Object.keys(SKINS).filter((k) => !SKINS[k].base));
  return d.styles.length + d.flows.length + d.skins.length - n;
}
/** a save that used a 'give all' code also gets everything added in later updates (Save.validate runs this on load) */
function codeTopUp(d) {
  return !d.topUpOff && d.codes.some((h) => CODES[h] && CODES[h].give === 'all') ? unlockAll(d) : 0; // not after START OVER, until the code is typed again
}
/** try a code: returns the message to show. 'all' unlocks everything you can own (not rank or level) */
function redeemCode(d, text) {
  if (!codeNorm(text)) return { ok: false, msg: 'TYPE A CODE FIRST' };
  const h = codeHash(text), c = CODES[h];
  if (!c || (c.retired && !d.codes.includes(h))) return { ok: false, msg: 'THAT CODE DOES NOT WORK' };
  if (d.codes.includes(h)) {
    if (c.give !== 'all') return { ok: false, msg: 'YOU ALREADY USED THAT CODE' };
    d.topUpOff = false; const n = unlockAll(d); // used before: it still gives anything new from updates, but no more emeralds (typing it after START OVER gives it all back)
    return n ? { ok: true, msg: c.name + ': ' + n + ' NEW ITEM' + (n > 1 ? 'S' : '') + ' UNLOCKED' } : { ok: false, msg: 'YOU ALREADY HAVE EVERYTHING' };
  }
  d.codes.push(h);
  if (c.give === 'all') {
    unlockAll(d);
    d.emeralds += 99999; d.bp += 999;
  }
  if (c.emeralds) d.emeralds += c.emeralds;
  if (c.bp) d.bp += c.bp;
  const gift = [c.emeralds && '+' + c.emeralds + ' EMERALDS', c.bp && '+' + c.bp + ' BLUEPRINTS'].filter(Boolean).join(', ');
  return { ok: true, msg: c.name + (c.give === 'all' ? ' UNLOCKED: EVERY STYLE, FLOW AND SKIN, +99999 EMERALDS, +999 BLUEPRINTS' : gift ? ': ' + gift : ' UNLOCKED') };
}
const SPIN_COST = { style: 200, flow: 150, skin: 100 }; // emeralds per spin
const BP_COST = { Rare: 2, Epic: 4, Legendary: 7, Mythic: 12, Generational: 20 };
const GOALS = [
  { id: 'goals', name: 'SCORE GOALS', stat: 'goals', steps: [5, 15, 40, 100, 250], bp: [2, 3, 5, 8, 12] },
  { id: 'wins', name: 'WIN MATCHES', stat: 'wins', steps: [3, 10, 25, 60, 150], bp: [2, 3, 5, 8, 12], skins: { 2: 'GRIND_BOOTS', 4: 'VETERAN_KIT' } },
  { id: 'assists', name: 'GET ASSISTS', stat: 'assists', steps: [3, 10, 30, 75], bp: [2, 3, 5, 8] },
  { id: 'tackles', name: 'WIN TACKLES', stat: 'tackles', steps: [10, 30, 80, 200], bp: [2, 3, 5, 8] },
  { id: 'ankles', name: 'BREAK ANKLES', stat: 'ankles', steps: [3, 10, 30, 75], bp: [2, 3, 5, 8], skins: { 3: 'ANKLE_BAND' } },
  { id: 'awakens', name: 'AWAKEN', stat: 'awakens', steps: [3, 10, 30, 75], bp: [2, 3, 5, 8], skins: { 1: 'AWAKE_GLOVES' } },
  { id: 'played', name: 'PLAY MATCHES', stat: 'played', steps: [5, 20, 50, 120, 300], bp: [1, 2, 4, 6, 10], skins: { 4: 'LEGEND_KIT' } },
];
const Goals = {
  /** after each match: every finished step pays its blueprints (and sometimes a skin) */
  check(d) {
    const out = [];
    for (const g of GOALS) {
      let step = d.goalSteps[g.id] || 0;
      while (step < g.steps.length && (d.stats[g.stat] || 0) >= g.steps[step]) {
        const bp = g.bp[step], skin = g.skins && g.skins[step];
        d.bp += bp;
        if (skin && !d.skins.includes(skin)) d.skins.push(skin);
        out.push(g.name + ' ' + g.steps[step] + ': +' + bp + ' BLUEPRINT' + (bp > 1 ? 'S' : '') + (skin ? ' AND ' + SKINS[skin].name : ''));
        step++;
      }
      d.goalSteps[g.id] = step;
    }
    return out;
  },
  /** keep a style for good: only the one from your latest style spin (owner, Nov 26 2026: once you spin another one, the
      one before can no longer be kept with blueprints) */
  unlock(d, id) {
    const st = STYLES[id];
    if (!st || st.story || d.styles.includes(id) || d.spunStyle !== id || d.bp < BP_COST[st.rarity]) return false; // STORY characters: only from STORY mode
    d.bp -= BP_COST[st.rarity]; d.styles.push(id);
    if (d.spunStyle === id) d.spunStyle = null;
    return true;
  },
};

/* ---------- daily: a free gift and one challenge each day. No streaks: missing a day costs nothing ---------- */
const DAILY_CHALLENGES = {
  goals: { name: 'SCORE 2 GOALS', goal: 2 }, assists: { name: 'GET 2 ASSISTS', goal: 2 }, tackles: { name: 'MAKE 4 TACKLES', goal: 4 },
  shots: { name: 'TAKE 6 SHOTS', goal: 6 }, win: { name: 'WIN A MATCH', goal: 1 }, volley: { name: 'SCORE A VOLLEY OR HEADER', goal: 1 },
  ankles: { name: 'BREAK 2 ANKLES', goal: 2 }, curler: { name: 'SCORE WITH A CURLER', goal: 1 }, played: { name: 'PLAY 3 MATCHES', goal: 3 },
  awakens: { name: 'AWAKEN ONCE', goal: 1 },
};
const DAILY_IDS = Object.keys(DAILY_CHALLENGES);
const DAILY_REWARD = { emeralds: 150, xp: 200 };
/** the login calendar (owner, Nov 2026: "a need to login and play"): each day you open the daily gift you also get the next
    day of LOGIN_REWARDS, a big one on day 7, then it starts again. Missing days never resets it (d.daily.login counts them) */
const LOGIN_REWARDS = [{ em: 50 }, { em: 100 }, { bp: 1 }, { em: 150 }, { bp: 2 }, { em: 250 }, { em: 500, bp: 5 }];
const loginText = (r) => [r.em ? '+' + r.em + ' EMERALDS' : null, r.bp ? '+' + r.bp + (r.bp > 1 ? ' BLUEPRINTS' : ' BLUEPRINT') : null].filter(Boolean).join(' ');
/* TRAINING drills (owner, Nov 2026: "add training stuff like defending or running"): up to 3 stars; the first time you reach
   each star its reward is yours. SPRINT: run through the gates in order (stars for the time, against par times worked out
   from the course length); DEFENDING: stop DRILL_ATTACKS attacks of two attackers (win the ball or put it out) */
const DRILLS = {
  drillrun: { name: 'SPRINT DRILL', icon: 'dash', hex: '#3fd6ff', line: 'Run through the 8 gates in order, as fast as you can. Sprint, but save some stamina.', reward: [{ em: 60 }, { em: 120 }, { em: 200, bp: 1 }] },
  drilldef: { name: 'DEFENDING DRILL', icon: 'tackle', hex: '#ff6b3d', line: 'Two attackers, five attacks. Win the ball or clear it before they score.', reward: [{ em: 60 }, { em: 120 }, { em: 200, bp: 1 }] },
  drillgk: { name: 'DEFENDING DRILL: IN GOAL', icon: 'glove', hex: '#b65cff', line: 'The same two attackers, but you are the keeper. Save it, catch it or put it out.', reward: [{ em: 60 }, { em: 120 }, { em: 200, bp: 1 }] },
};
const DRILL_ATTACKS = 5, DRILL_GATES = [[-12, -36], [12, -24], [-12, -12], [12, 0], [-12, 12], [12, 24], [-5, 35], [5, 45]], DRILL_START = [0, -46];
const Drill = {
  /** stars for a result: SPRINT by time against par (D.par: 1, 2 and 3 star times), DEFENDING by attacks stopped (3, 4, 5) */
  stars(kind, score, par) { return kind === 'run' ? (score <= par[2] ? 3 : score <= par[1] ? 2 : score <= par[0] ? 1 : 0) : score >= 5 ? 3 : score >= 4 ? 2 : score >= 3 ? 1 : 0; },
  /** after a drill: best result, stars, and the reward of every star reached for the first time */
  finish(d, r) {
    const rec = d.drills[r.mode] || (d.drills[r.mode] = { best: null, stars: 0 }), got = [], before = rec.stars;
    const better = rec.best == null || (r.kind === 'run' ? r.score < rec.best : r.score > rec.best);
    if (better) rec.best = r.score;
    for (let k = before + 1; k <= r.stars; k++) { const w = DRILLS[r.mode].reward[k - 1]; if (w.em) d.emeralds += w.em; if (w.bp) d.bp += w.bp; got.push(k + (k > 1 ? ' STARS: ' : ' STAR: ') + loginText(w)); }
    rec.stars = Math.max(before, r.stars);
    return { r, rec, got, better };
  },
};
const GIFTS = [[45, { emeralds: 100 }], [25, { emeralds: 150 }], [15, { emeralds: 250 }], [10, { xp: 300 }], [5, { emeralds: 500, jackpot: true }]];
/** today on this device, so the day turns over at your own midnight */
function dayKey(t = Date.now()) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
/* MARKET (owner, Nov 27 2026: "sell and buy players from the market", and players you sell go up): every day a new list of
   MKT_OFFERS characters for emeralds (MKT_PRICE by rarity). Selling one of yours pays MKT_SELL of its price and puts it
   back on the market for more: each sale of a character raises its price by MKT_UP (Save.data.market.sold counts them).
   Story characters are never bought or sold, your captain (the style you play) cannot be sold */
const MKT_PRICE = { Rare: 900, Epic: 2000, Legendary: 4500, Mythic: 8000, Generational: 14000 }; // owner, Nov 28 2026: "the prices are a bit of a bargain" (they were 400, 900, 2000, 3500, 6000)
const MKT_OFFERS = 6, MKT_SELL = 0.5, MKT_UP = 1.25;
const Market = {
  price(d, id) { const st = STYLES[id]; return Math.round((MKT_PRICE[st.rarity] || 400) * Math.pow(MKT_UP, d.market.sold[id] || 0) / 10) * 10; },
  sellPrice(d, id) { return Math.round((MKT_PRICE[STYLES[id].rarity] || 400) * MKT_SELL / 10) * 10; },
  canSell(d, id) { const st = STYLES[id]; return !!st && !st.story && d.styles.includes(id) && id !== d.style; },
  /** today's characters (the same all day), then every one you sold that is still for sale, priced up */
  list(d, day = dayKey()) {
    const M = d.market;
    if (M.day !== day) { M.day = day; M.bought = []; }
    let h = 7; for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = STYLE_IDS.filter((id) => !STYLES[id].story && !d.styles.includes(id)), daily = []; // characters you do not have yet
    for (let i = 0; pool.length && daily.length < Math.min(MKT_OFFERS, pool.length) && i < 400; i++) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const id = pool[(h >>> 8) % pool.length]; if (!daily.includes(id)) daily.push(id); } // (nothing left to offer: you have them all)
    const out = daily.filter((id) => !M.bought.includes(id) && !M.listed.includes(id)).map((id) => ({ id, price: this.price(d, id), mine: false }));
    for (const id of M.listed) if (STYLES[id]) out.push({ id, price: this.price(d, id), mine: true });
    return out;
  },
  buy(d, id) {
    const o = this.list(d).find((x) => x.id === id);
    if (!o) return 'NOT FOR SALE TODAY';
    if (d.styles.includes(id)) return 'YOU HAVE THEM ALREADY';
    if (d.emeralds < o.price) return 'NOT ENOUGH EMERALDS';
    d.emeralds -= o.price; d.styles.push(id); d.market.bought.push(id); d.market.listed = d.market.listed.filter((x) => x !== id);
    if (d.spunStyle === id) d.spunStyle = null; // bought for good
    return true;
  },
  sell(d, id) {
    if (!this.canSell(d, id)) return STYLES[id] && STYLES[id].story ? 'STORY CHARACTERS STAY' : id === d.style ? 'THAT IS YOUR CAPTAIN' : 'YOU DO NOT HAVE THEM';
    d.emeralds += this.sellPrice(d, id); d.styles = d.styles.filter((x) => x !== id);
    for (const k of ['ST', 'WING', 'MID', 'DEF', 'GK']) if (d.squad[k] === id) delete d.squad[k];
    d.squad.bench = (d.squad.bench || []).filter((x) => x !== id); delete d.squadLook[id]; if (d.growth) delete d.growth[id]; // a player you sell starts again at rank 1
    d.market.sold[id] = (d.market.sold[id] || 0) + 1; if (!d.market.listed.includes(id)) d.market.listed.push(id);
    return true;
  },
};
function dailyFor(key) { let h = 7; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0; return DAILY_IDS[h % DAILY_IDS.length]; }
const Daily = {
  /** a new day: a new challenge */
  sync(d) { const k = dayKey(); if (d.daily.day !== k) Object.assign(d.daily, { day: k, ch: dailyFor(k), prog: 0, done: false }); },
  giftReady(d) { return d.daily.gift !== dayKey(); },
  openGift(d) {
    if (!this.giftReady(d)) return null;
    d.daily.gift = dayKey();
    let r = Math.random() * 100, g = GIFTS[0][1];
    for (const [w, x] of GIFTS) { if (r < w) { g = x; break; } r -= w; }
    if (g.emeralds) d.emeralds += g.emeralds;
    if (g.xp) d.xp += g.xp;
    const day = d.daily.login % LOGIN_REWARDS.length, L = LOGIN_REWARDS[day]; // and the next day of the login calendar
    if (L.em) d.emeralds += L.em; if (L.bp) d.bp += L.bp;
    d.daily.login++;
    return Object.assign({ login: { day: day + 1, r: L } }, g);
  },
  /** after a match: count it towards today's challenge */
  award(d, m, res, hs) {
    this.sync(d);
    const C = DAILY_CHALLENGES[d.daily.ch];
    if (!C) return null;
    const out = { name: C.name, goal: C.goal, prog: d.daily.prog, done: d.daily.done, now: false };
    if (res === 'forfeit' || d.daily.done) return out;
    const f = m.feats || {}, win = res === 'win';
    const got = { goals: hs.goals || 0, assists: hs.assists || 0, tackles: hs.tackles || 0, shots: hs.shots || 0, win: win ? 1 : 0, volley: f.volley || 0,
      ankles: f.ankles || 0, curler: f.curler || 0, played: 1, awakens: f.awakens || 0 }[d.daily.ch] || 0;
    d.daily.prog = Math.min(C.goal, d.daily.prog + got);
    if (d.daily.prog >= C.goal) { d.daily.done = true; d.emeralds += DAILY_REWARD.emeralds; d.xp += DAILY_REWARD.xp; out.now = true; }
    out.prog = d.daily.prog; out.done = d.daily.done;
    return out;
  },
  /** how long until the next day, as 5H 12M */
  untilTomorrow() { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n, h = Math.floor(t / 3.6e6), mm = Math.floor(t / 6e4) % 60; return h + 'H ' + mm + 'M'; },
};
/** four challenges a week: every fourth week the classic set, otherwise a fixed shuffle for that week */
function weekChallenges(week) {
  if (((week % 4) + 4) % 4 === 0) return ['curler', 'tackles', 'cleanSheet', 'diamond'];
  const R = mulberry32(week * 7919 + 3), pool = CHALLENGE_IDS.slice(), out = [];
  while (out.length < 4) out.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
  return out;
}
const PASS_REWARDS = [
  { em: 100 }, { skin: 'CHALK' }, { em: 150 }, { skin: 'WHITE_BAND' }, { em: 200 }, { skin: 'AIRPLANE' }, { em: 150 }, { skin: 'JET' }, { em: 200 }, { skin: 'SEASON_GOLD' },
  { em: 200 }, { skin: 'SHUSH' }, { em: 200 }, { skin: 'RED_GLOVES' }, { em: 300 }, { skin: 'BED_HEAD' }, { em: 200 }, { skin: 'LIME' }, { em: 250 }, { skin: 'CHAMP_BOOTS' },
  { em: 250 }, { skin: 'SILVER_CHAIN' }, { em: 250 }, { skin: 'ROBOT' }, { em: 400 }, { skin: 'FLAT_TOP' }, { em: 300 }, { skin: 'CHROME_MASK' }, { em: 400 }, { skin: 'TROPHY' },
];
/** pass XP for one match. You only earn by doing things: no touches, no passes, no shots, no tackles = nothing */
function passXp(res, s) {
  const did = (s.touches || 0) + (s.passes || 0) + (s.shots || 0) + (s.tackles || 0);
  if (res === 'forfeit' || did < 3) return 0;
  return Math.min(400, 60 * (s.goals || 0) + 40 * (s.assists || 0) + 15 * (s.onTarget || 0) + 15 * (s.tackles || 0) + 5 * Math.min(20, s.passes || 0) + (res === 'win' ? 60 : res === 'draw' ? 30 : 0));
}
const Pass = {
  /** keep the save on this season and week: a new season starts the track again, a new week brings new challenges */
  sync(d, now = Date.now()) {
    const S = seasonAt(now), P = d.pass;
    if (P.season !== S.season) { P.season = S.season; P.xp = 0; P.got = 0; P.week = -1; }
    if (P.week !== S.week) { P.week = S.week; P.prog = {}; P.done = []; }
  },
  tier(d) { return Math.min(PASS_TIERS, Math.floor(d.pass.xp / PASS_TIER_XP)); },
  /** after a match: pass XP for what you did, weekly challenge progress, and the rewards for any tiers reached */
  award(d, m, res, hs) {
    this.sync(d);
    const out = { xp: passXp(res, hs), challenges: [], tiers: [] };
    if (res !== 'forfeit') {
      const f = m.feats, opp = m.score[1 - (m.human ? m.human.team : 0)], win = res === 'win';
      const got = {
        curler: f.curler, tackles: hs.tackles || 0, cleanSheet: opp === 0 && res !== 'loss' ? 1 : 0, diamond: m.cfg.ranked && m.tier >= 4 && win ? 1 : 0,
        volley: f.volley, ankles: f.ankles, hatTrick: (hs.goals || 0) >= 3 ? 1 : 0, assists: hs.assists || 0, longShot: f.longShot,
        featured: FEATURED.includes(m.mode) && win ? 1 : 0, comeback: f.trailed && win ? 1 : 0,
      };
      for (const id of weekChallenges(d.pass.week)) {
        if (d.pass.done.includes(id) || !got[id]) continue;
        const C = CHALLENGES[id];
        d.pass.prog[id] = Math.min(C.goal, (d.pass.prog[id] || 0) + got[id]);
        if (d.pass.prog[id] >= C.goal) { d.pass.done.push(id); out.xp += C.xp; out.challenges.push(C.name + ' +' + C.xp + ' XP'); }
      }
    }
    d.pass.xp += out.xp;
    const tier = this.tier(d);
    while (d.pass.got < tier) { d.pass.got++; out.tiers.push(this.grant(d, d.pass.got)); }
    return out;
  },
  /** a tier's reward; a skin you already own becomes 100 emeralds */
  grant(d, n) {
    const r = PASS_REWARDS[n - 1];
    if (r.skin) {
      if (!d.skins.includes(r.skin)) { d.skins.push(r.skin); return 'TIER ' + n + ': ' + SKINS[r.skin].name; }
      d.emeralds += 100; return 'TIER ' + n + ': 100 EMERALDS (YOU HAD ' + SKINS[r.skin].name + ')';
    }
    d.emeralds += r.em; return 'TIER ' + n + ': ' + r.em + ' EMERALDS';
  },
  rewardName(r) { return r.skin ? SKINS[r.skin].name : r.em + ' EMERALDS'; },
};

const TIER_NAMES = ['WOOD', 'STONE', 'IRON', 'GOLD', 'DIAMOND', 'OBSIDIAN'];
/* RANK ROAD (owner, Nov 27 2026: "ranked has no rewards to fight for that you can see"): a reward every 25 to 50 RP and, at every
   new rank, a skin you can only get here. Each step is yours once, the first time you reach it (Save.data.rankGot: the RP
   of the last step paid), even if you drop back down later */
const RANK_ROAD = [
  { rp: 25, em: 100 }, { rp: 50, em: 150 }, { rp: 75, bp: 1 },
  { rp: 100, em: 250, skin: 'RANK_STONE' }, { rp: 150, em: 250, bp: 1 },
  { rp: 200, em: 350, skin: 'RANK_IRON' }, { rp: 250, em: 350, bp: 2 },
  { rp: 300, em: 500, skin: 'RANK_GOLD' }, { rp: 350, em: 500, bp: 2 },
  { rp: 400, em: 750, skin: 'RANK_DIAMOND' }, { rp: 450, em: 750, bp: 3 },
  { rp: 500, em: 1200, bp: 5, skin: 'RANK_OBSIDIAN' },
];
const Rank = {
  /** pay every step reached for the first time; returns the steps paid */
  claim(d) {
    const got = [];
    for (const s of RANK_ROAD) {
      if (d.rp < s.rp || s.rp <= (d.rankGot || 0)) continue;
      if (s.em) d.emeralds += s.em; if (s.bp) d.bp += s.bp; if (s.skin && !d.skins.includes(s.skin)) d.skins.push(s.skin);
      d.rankGot = s.rp; got.push(s);
    }
    return got;
  },
  /** what a step gives, in words */
  text(s) { return [s.em ? '+' + s.em + ' EMERALDS' : null, s.bp ? '+' + s.bp + (s.bp > 1 ? ' BLUEPRINTS' : ' BLUEPRINT') : null, s.skin ? SKINS[s.skin].name + ' SKIN' : null].filter(Boolean).join(' + '); },
  /** the next step you have not been paid for (null: the whole road is done) */
  next(d) { return RANK_ROAD.find((s) => s.rp > (d.rankGot || 0)) || null; },
};
const tierOf = (rp) => Math.min(5, Math.floor(rp / 100));
/** bot difficulty 0..1 from rank points */
/* each tier is a clear step: bot skill (reactions, passing, tackles, keepers) and how full and loud the stadium is */
/** quick-chat phrases, the same list on the server and in the game. The first four have keys 1 to 4 */
/** emotes from the wheel (B, the EMOTE button, D-pad down): you stand and do it for a moment, everyone sees it */
const EMOTES = [{ id: 'wave', name: 'WAVE' }, { id: 'clap', name: 'CLAP' }, { id: 'robot', name: 'ROBOT' }, { id: 'shush', name: 'SHUSH' }, { id: 'flex', name: 'FLEX' }, { id: 'point', name: 'POINT UP' }, { id: 'salute', name: 'SALUTE' }, { id: 'bow', name: 'BOW' }, { id: 'drums', name: 'AIR DRUMS' },
  { id: 'think', name: 'THINK' }, { id: 'facepalm', name: 'FACEPALM' }, { id: 'thumbs', name: 'THUMBS UP' }]; // content pack 2: three more (keys 0, - and =)
const EMOTE_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=']; // what the wheel shows
const EMOTE_CODES = [['Digit1', 'Numpad1'], ['Digit2', 'Numpad2'], ['Digit3', 'Numpad3'], ['Digit4', 'Numpad4'], ['Digit5', 'Numpad5'], ['Digit6', 'Numpad6'], ['Digit7', 'Numpad7'], ['Digit8', 'Numpad8'], ['Digit9', 'Numpad9'], ['Digit0', 'Numpad0'], ['Minus', 'NumpadSubtract'], ['Equal', 'NumpadAdd']];
const QUICK_CHAT = ['PASS!', 'NICE!', 'GG', 'ON ME', 'SHOOT!', 'DEFEND!', 'THANKS', 'SORRY'];
const TIER_SKILL = [0.15, 0.33, 0.5, 0.65, 0.8, 1.0];
const TIER_FANS = [0.25, 0.36, 0.48, 0.62, 0.8, 1];
const TIER_LOUD = [0.7, 0.8, 0.9, 1.0, 1.15, 1.3];
const difficultyFor = (rp) => TIER_SKILL[tierOf(rp)];
/* A gentle start (owner, Nov 2026: first-time players said it is too hard): your first matches against bots are small
   and easy, and grow in even steps: [team size, bot skill] for match 1, 2, 3... After that the normal size and skill. */
const ROOKIE_RAMP = [[2, 0.03], [2, 0.06], [3, 0.09], [3, 0.12], [4, 0.15]];
const rookieRamp = (played) => ROOKIE_RAMP[played] || null;

function rollRarity(pity) {
  if (pity >= 29) { const r = Math.random() * 17; return r < 12 ? 2 : r < 16.5 ? 3 : 4; }
  let r = Math.random() * 100;
  for (let i = 0; i < 5; i++) { if (r < RARITY_ODDS[i]) return i; r -= RARITY_ODDS[i]; }
  return 0;
}
function poolFor(kind, rarityIdx) {
  const rar = RARITIES[rarityIdx];
  if (kind === 'skin') return SKIN_IDS.filter((k) => SKINS[k].rarity === rar);
  const src = kind === 'style' ? STYLES : FLOWS;
  return Object.keys(src).filter((k) => src[k].rarity === rar && !src[k].story); // STORY characters never come from spins
}
