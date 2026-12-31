export const CHAT_LINES = {
  0: ['The room tone is cozy tonight.', 'That shelf looks familiar.', 'Did the audio dip for anyone else?', 'Wren, your lamp is buzzing.'],
  1: ['Was that a floorboard?', 'The light did something strange.', 'Maybe it is the old wiring.', 'I thought I heard a breath.'],
  2: ['Wren, check the hallway.', 'Something moved behind you.', 'Did the mirror just change?', 'We are still here with you.'],
  3: ['Please come back to the desk.', 'The house is too quiet now.', 'Stay with us, Wren.', 'The light is gone again.'],
} as const;

export const CHAT_ABSENCE_LINES = [
  'The chair looks very empty.',
  'Did Wren step away?',
  'We can wait a moment.',
  'The stream is still live.',
] as const;

export const CHAT_EVENT_LINES = {
  nudge: ['Something on the shelf shifted.', 'That chair moved a little.', 'I heard a small object tap the floor.'],
  flicker: ['The lamp flickered.', 'Maybe the bulb is loose.', 'That light dipped again.'],
  knock: ['Three knocks?', 'Was that from the next room?', 'The house is settling, probably.'],
  whisper: ['Did anyone hear a breath?', 'The mic caught something soft.', 'Maybe that was the wind.'],
  blackout: ['The power cut out.', 'That was a sharp silence.', 'The light is back off again.'],
  apparition: ['The picture glitched for a moment.', 'Did the mirror look different?', 'The feed just looked strange.'],
  scream: ['The stream went quiet.', 'Something is happening.', 'Wren?'],
} as const;
