// Timings are in seconds. Each entry is a short directed shot.
// Short quotations and adapted dialogue from Matt Dinniman’s Dungeon Crawler Carl.
// Chapter references follow the 2020 edition. The arcade run condenses events.
export const scenes={
  // Chapters 1–2
  snow:[
    [2.5,'room','Seattle • 2:23 AM','I cracked the window for a smoke.'],
    [2.4,'tree','Carl','Donut! Come on you little shit!'],
    [2.2,'catch','Carl','Okay. Let’s get you back upstairs.'],
    [2.45,'collapse','',''],
    [3.1,'portal','System AI','Your planet has been successfully seized. Have a great day.'],
    [2.8,'descend','Carl','It’s warm down there. Stay with me, Donut.']
  ],
  // Chapters 5 and 7, with Mordecai’s advice from chapter 25
  guild:[
    [2.9,'guild','Mordecai','You have a Legendary Pet Box!'],
    [2.35,'guild','Carl','What the hell is an enhanced pet biscuit?'],
    [3.2,'treat','Mordecai','The effects vary. Half of them are good.'],
    [2.1,'magic','',''],
    [2.8,'princess','Princess Donut','I heard everything you said to my manservant.'],
    [2.75,'facepalm','Mordecai','I’m gonna have to start the tutorial all over.'],
    [3.35,'guild2','Mordecai','One thing about bosses, kid. There will always be clues.']
  ],
  // Chapter 11
  stockpile:[
    [3.1,'fear','The Hoarder','Ayúdame por favor. Por favor, tengo miedo.'],
    [2.55,'easy','Carl','Shit, I think she’s a person.'],
    [2.85,'gasp','Princess Donut','Carl, she’s coughing up cockroaches!']
  ],
  // Chapter 24
  gym:[
    [2.75,'flex','The Juicer','Bro. I need a spot, bro.'],
    [2.5,'insult','Princess Donut','You have several, sweetheart. On your back.'],
    [2.1,'bristle','Carl','Goddamnit, Donut.']
  ],
  // Adapted from Carl’s recollection in chapter 12
  mercy:[
    [3.2,'quiet','Carl','I didn’t understand a word she said.'],
    [3.4,'quiet','Princess Donut','She was scared, Carl.'],
    [2.6,'quiet','Carl','I understood that.']
  ],
  // Chapter 15
  pass:[
    [3,'pass','Princess Donut','I’m okay with killing goblins.'],
    [2.6,'pass','Carl','We’re not going to kill the goblins.']
  ],
  // The signs in chapters 2 and 21
  chopper:[
    [2.8,'ride','Princess Donut','“Stairs + People.” Do you think it’s a trap?'],
    [2.85,'ride2','Carl','The last one said “Da Tutorial Guild.”']
  ],
  // Chapter 22
  meadow:[
    [3,'elder','Brandon','We got 250 residents out of Meadow Lark.'],
    [3.35,'elder','Brandon','There are 38 of us here. I just can’t leave them.'],
    [2.8,'promise','Carl','We’re going to get your people down those stairs.'],
    [2.5,'promise','Princess Donut','And the thing guarding them, Carl?']
  ],
  // Chapter 27
  finish:[
    [3.25,'exit','Brandon','Thank you. I mean that. You too, Princess Donut.'],
    [2.8,'stairs','Princess Donut','Of course, sweetheart.'],
    [2.85,'stairs','Carl','I knew there was a good kitty in there somewhere.']
  ]
}
export const ending={
  teaser:'To be continued on Floor Two...',
  invite:'Join our Discord for more updates!',
  site:'dcc.julesbravo.com'
}
export const help=[
  ['WASD / ARROWS','Move in any direction. Dodge up or down.'],
  ['J','Hold for a jab, cross and uppercut.'],
  ['LEFT / RIGHT + J','Kick a mob back.'],
  ['SPACE','Jump over low attacks and traps.'],
  ['SPACE THEN J','A flying kick can bowl over a crowd.'],
  ['K','Hold to aim a bomb. Release to throw.'],
  ['SPACE / J','Advance one line in a cutscene.'],
  ['ENTER','Start, select or skip a cutscene.'],
  ['ESC / P','Pause or resume.'],
  ['M / F','M toggles sound. F toggles fullscreen.']
]
export const padHelp=[
  ['STICK / D-PAD','Move and dodge between lanes'],
  ['X (LEFT)','Punch. Hold to chain an uppercut.'],
  ['LEFT / RIGHT + X','Kick through a crowd'],
  ['A (BOTTOM)','Jump over low attacks'],
  ['A THEN X','Flying kick'],
  ['B (RIGHT)','Hold to aim a bomb. Release to throw.'],
  ['A / B','Select or back. In scenes, next or skip.'],
  ['START / MENU','Pause or resume'],
  ['Y (TOP)','Toggle sound on the title or pause screen']
]
export const touchHelp=[
  ['D-PAD','Slide to move. Dodge up or down.'],
  ['ATTACK','Hold for a jab, cross and uppercut.'],
  ['MOVE + ATTACK','Move left or right to kick a mob.'],
  ['JUMP','Jump over low attacks and traps.'],
  ['JUMP TO ATTACK','Slide your thumb for a flying kick.'],
  ['BOMB','Hold to aim. Release to throw.'],
  ['TAP SCENE','Tap for the next line. Skip ends the scene.'],
  ['PAUSE','Tap the pause icon at the top right.'],
  ['SOUND','Tap the speaker on the title or pause screen.']
]
