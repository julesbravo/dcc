// [name, System AI announcement, how to earn it]. Campaign achievements
// are scored once per run, including after a checkpoint retry.
export const awards=[
  ['STILL BREATHING','You actually fell for “Da Tutorial Guild.”','Survive the first room.'],
  ['GROUP THERAPY','They meet Tuesdays. You’re the topic.','Hit three mobs with one strike.'],
  ['EXPRESS DELIVERY','Can we get a replay? Zoom in on the toes.','Kill a mob with a flying kick.'],
  ['GOBLIN BOWLING','Did you just hit a guy with a guy?','Launch one mob into another.'],
  ['PERCUSSIVE MAINTENANCE','We’re billing you for the wall.','Hit three mobs with one bomb.'],
  ['UNPAID OVERTIME','Twelve hits! We pay by the corpse.','Land a 12-hit combo.'],
  ['PEDESTRIAN RIGHT OF WAY','You made it! Your pink Crocs didn’t.','Outrun the Goblin Murder Dozer.'],
  ['FIVE-SECOND RULE','That had a health bar a minute ago.','Eat something while below 30 HP.'],
  ['WORKPLACE INCIDENT','The floor wants its 250 points back.','Let a floor trap kill a mob.'],
  ['SQUEAKY CLEAN','Do you know what those fucking traps cost?','Clear a trap room without taking a hit.'],
  ['READ THE ROOM','You found its weak spot. Yours is the cat.','Exploit a boss’s weakness.'],
  ['NOT TODAY, BACON','Guess what else made it out.','Escape the shifting maze.']
]
export const announcements=new Map(awards.map(([name,line])=>[name,line]))
