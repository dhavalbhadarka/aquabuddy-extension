/**
 * shared/dialog.js
 * All of AquaBuddy's speech-bubble lines, grouped by mood/context.
 */

const AQUA_REMINDER_LINES = [
  "I'm thirsty.", "Hydration time!", "Can we drink some water?", "My bottle is empty.",
  "Let's stay healthy.", "Don't ignore me.", "One sip won't hurt.", "Stay hydrated!",
  "Water break?", "Ready for a drink?", "Psst… water time.", "Gulp o'clock.",
  "Your cells are thirsty too.", "I could really use a splash.", "Refill time, friend.",
  "Let's hydrate together.", "A little water goes a long way.", "Tick tock, drink o'clock.",
  "Feeling parched over here.", "Time for a water pit stop.", "Your brain runs on water, you know.",
  "I'm feeling a bit dry.", "Quick sip? Pretty please.", "Water first, everything else after.",
  "Just a splash to keep me happy.", "Glub glub, it's drinking time.", "Even a small sip counts!",
  "I promise this'll only take a second.", "Skin, focus, energy — water helps it all.",
  "Let's not skip this one.", "I've been waiting all hour for this.", "Drop by drop, we build a habit.",
  "Care to top me up?", "I get a little sad when I'm dry.", "You've got this — one sip at a time.",
  "Water o'clock has arrived.", "Let's keep that streak alive!", "I'll wait right here for you.",
  "Ahem… water reminder incoming.", "Your future self will thank you.", "Just a quick hydration check-in.",
  "I brought my empty bottle again.", "Small habits, big results — drink up.", "Let's make this a happy sip.",
  "Nothing beats a cold glass of water.", "I've been practicing my happy dance for this.",
  "Focus mode needs fuel — water helps!", "Even droplets need company. Join me?",
  "Hydration station is now open.", "I promise I won't ask again for a while.",
  "Water: nature's original energy drink.", "You, me, and a glass of water.",
  "Time flies when you're not drinking water — let's fix that.", "Quick! Before you forget again.",
  "Just checking in — have you had water lately?", "I've got sparkles ready for when you say yes.",
  "One glass closer to your daily goal.", "Every sip is a tiny victory.",
  "Let's celebrate with some water.", "Ding ding! Hydration reminder.",
  "Even superheroes need water breaks.", "I'll do a little happy wiggle if you say yes.",
  "This is your friendly neighborhood water buddy speaking.", "Water is the original productivity hack.",
  "Let's squeeze in a sip between tasks.", "I heard water helps you focus. Wanna try?",
  "Just a heads up — I'm getting thirsty.", "Sip check! How's it going?",
  "I've been counting the minutes until this moment.", "Let's keep the streak going strong.",
  "Water time means happy time.", "Feeling dry? Me too — let's fix that together.",
  "A quick glass now saves a headache later.", "I like to think of water as tiny hugs for your body.",
  "Reminder delivered with love — please drink up.", "Your loyal water buddy is calling.",
  "It's the little sips that add up.", "Consider this your friendly nudge.",
  "I've refilled my patience, now refill your glass.", "Hydration keeps the good vibes flowing.",
  "Not to be dramatic, but I really need this.", "Let's turn this into a happy memory.",
  "I promise the water fairy approves.", "Quick favor — could you grab some water?",
  "I've got my drinking straw ready.", "Nothing fancy, just a plain old glass of water.",
  "This is me, waving my tiny hands for water.", "One splash for me, one for you.",
  "Water break — brought to you by me!", "I do my best thinking after a good sip.",
  "Let's not let this reminder go to waste.", "I believe in you — go get that water.",
  "A hydrated you is an unstoppable you.", "Every bottle starts with a single sip.",
  "I'll be here, patiently waiting, bottle in hand.", "This is a judgment-free hydration zone.",
  "You've earned a water break.", "Consider this my tiny alarm clock.",
  "I heard clapping when you drink water — okay maybe just me.", "Sip now, thank yourself later.",
  "I'm basically 100% water — solidarity, please.", "Let's keep this simple: water time!",
  "One more reminder, one more chance to feel great.", "I've got my happy dance loaded, just add water."
];

const AQUA_THANKS_LINES = [
  "Thank you!", "Ahh, refreshing!", "You're the best!", "That hit the spot!",
  "Hydration achieved!", "Splash-tastic!", "My happiest moment today!", "Best. Sip. Ever.",
  "You just made my day!", "Bubbles of joy!", "That was perfect timing.", "Cheers to us!",
  "You're keeping me alive!", "Sparkling with gratitude!", "Water buddies forever!",
  "That felt amazing!", "You never let me down!", "Refill complete — thank you!",
  "I feel unstoppable now!", "Best teammate ever!"
];

const AQUA_SAD_LINES = [
  "Aw, maybe next time…", "I'll wait a little longer.", "Feeling a bit dry still…",
  "That's okay, I understand.", "I'll come back later.", "No worries, take your time.",
  "I'll just… mosey along then.", "See you at the next reminder.", "I'll be patient.",
  "It's okay, life gets busy."
];

// Said when the user clicks/pets the idle desktop pet directly.
const AQUA_PETTED_LINES = [
  "Hehe, that tickles!", "Aww, thank you!", "You noticed me!", "*happy wiggle*",
  "Best. Friend. Ever.", "That made my day.", "Boop received!"
];

// Rare, spontaneous line shown after long inactivity — a gentle wave, never a nag.
const AQUA_IDLE_WAVE_LINES = [
  "Still here if you need me!", "Just hanging out.", "No rush — I'll wait.", "*quiet bubbling sounds*"
];

// ================== Buddy Mode dialogue library ==================
// Buddy Mode is a separate, optional character provider (see
// character-manager.js) so it gets its own voice — warmer and more
// "human companion" than the droplet's puns.

const AQUA_BUDDY_REMINDER_LINES = [
  "Hey! Time for water 💙", "I'm getting thirsty.", "You've been working hard.",
  "Let's take a hydration break.", "I brought my bottle!", "Can we drink together?",
  "Let's keep your streak alive.", "One glass is enough to start.", "Quick water break?",
  "I packed extra water today, want some?", "You've earned a sip.", "Water o'clock!",
  "Just a friendly reminder — stay hydrated.", "I'll wait right here while you grab a glass.",
  "Your focus deserves a refill.", "Let's hit pause for a second and hydrate.",
  "I noticed you've been at it a while — water time!", "Sip check!",
  "Hydration is self-care too.", "I've got my bottle ready, how about you?",
  "Let's not forget the basics — water first.", "A little water goes a long way.",
  "Feeling good starts with a good sip.", "I'm right here if you want to hydrate together.",
  "Your brain will thank you for this one.", "Quick favor — grab some water?",
  "Let's celebrate this moment with a sip.", "I believe in your hydration goals!",
  "Small habits build big results — drink up.", "Reminder delivered with a smile 😊",
  "How about we make this a happy break?", "I've been saving this moment for a water break.",
  "You + water = unstoppable.", "Let's turn this into a quick win.",
  "I packed my favorite bottle just for this.", "Water first, everything else after.",
  "This is your friendly hydration check-in.", "Let's keep today's streak going.",
  "I'll be so happy if you say yes to this one.", "Focus mode needs fuel!",
  "One sip closer to your daily goal.", "Let's not skip this — I know you can do it.",
  "I get a little worried when it's been a while — mind grabbing water?",
  "You've got this. One glass at a time.", "Let's make hydration a habit we're proud of.",
  "Water break, brought to you by me!", "I do my best thinking after a good sip, you?",
  "Ready when you are — no pressure.", "Let's squeeze in a sip between tasks.",
  "I heard water helps with focus. Want to test it?", "Just checking in — thirsty yet?",
  "Every sip is a tiny victory, let's get one in.", "I've got sparkles ready for when you say yes.",
  "This is a judgment-free hydration zone.", "Let's celebrate you taking care of yourself.",
  "I'll be right here, bottle in hand, whenever you're ready.", "You've earned this little break.",
  "Consider this your friendly nudge — water time!", "Let's keep the good vibes flowing.",
  "I promise this'll only take a second.", "One more reminder, one more chance to feel great."
];

const AQUA_BUDDY_THANKS_LINES = [
  "Thank you! That felt great 💙", "Ahh, refreshing!", "You're the best!",
  "That hit the spot!", "Hydration achieved!", "You just made my day!",
  "Cheers to us!", "That was perfect timing.", "Best teammate ever!",
  "I feel unstoppable now!", "You never let me down.", "We make a great team.",
  "That's exactly what I needed.", "High five! Great job.", "So proud of you right now."
];

const AQUA_BUDDY_LATER_LINES = [
  "No worries 😊", "I'll come back later.", "See you soon.", "Totally understand — take your time.",
  "No pressure, I'll check back in a bit.", "That's okay, life gets busy!", "I'll be around whenever you're ready."
];

// Said only when the reminder times out unanswered (as opposed to an explicit "Later" click).
const AQUA_BUDDY_IGNORED_LINES = [
  "I hope you're drinking enough water.", "Guess I'll check back later…",
  "Just going to leave this bottle here for you.", "No rush — I'll swing by again soon.",
  "Take care of yourself, okay?", "I'll be back in a little while."
];

const AQUA_BUDDY_PETTED_LINES = [
  "Hehe, thanks!", "You're so kind!", "That made my day.", "Aww!", "Best friend ever.",
  "High five!", "You noticed me!"
];

const AQUA_BUDDY_IDLE_WAVE_LINES = [
  "Still here if you need me!", "Just hanging out with my water bottle.",
  "No rush — I'll wait.", "Take your time, I'm not going anywhere."
];

const AquaDialog = (() => {
  function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  return {
    reminderLine: () => randomFrom(AQUA_REMINDER_LINES),
    thanksLine: () => randomFrom(AQUA_THANKS_LINES),
    sadLine: () => randomFrom(AQUA_SAD_LINES),
    pettedLine: () => randomFrom(AQUA_PETTED_LINES),
    idleWaveLine: () => randomFrom(AQUA_IDLE_WAVE_LINES),
    buddy: {
      reminderLine: () => randomFrom(AQUA_BUDDY_REMINDER_LINES),
      thanksLine: () => randomFrom(AQUA_BUDDY_THANKS_LINES),
      laterLine: () => randomFrom(AQUA_BUDDY_LATER_LINES),
      ignoredLine: () => randomFrom(AQUA_BUDDY_IGNORED_LINES),
      pettedLine: () => randomFrom(AQUA_BUDDY_PETTED_LINES),
      idleWaveLine: () => randomFrom(AQUA_BUDDY_IDLE_WAVE_LINES)
    }
  };
})();

if (typeof module !== 'undefined') {
  module.exports = {
    AquaDialog, AQUA_REMINDER_LINES, AQUA_THANKS_LINES, AQUA_SAD_LINES, AQUA_PETTED_LINES, AQUA_IDLE_WAVE_LINES,
    AQUA_BUDDY_REMINDER_LINES, AQUA_BUDDY_THANKS_LINES, AQUA_BUDDY_LATER_LINES,
    AQUA_BUDDY_IGNORED_LINES, AQUA_BUDDY_PETTED_LINES, AQUA_BUDDY_IDLE_WAVE_LINES
  };
}
