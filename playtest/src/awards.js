// [name, System AI announcement, how to earn it]. Campaign achievements
// are scored once per run, including after a checkpoint retry.
export const awards=[
  ['STILL BREATHING','You beat the tutorial. Almost.','Finish the first goblin fight.'],
  ['GROUP THERAPY','Three problems. One solution.','Hit three enemies with one strike.'],
  ['EXPRESS DELIVERY','One bare foot. No postage.','Finish an enemy with a flying kick.'],
  ['GOBLIN BOWLING','You found a use for the little bastards.','Launch one enemy into another.'],
  ['PERCUSSIVE MAINTENANCE','One bomb. Three fewer complaints.','Hit three enemies with one bomb.'],
  ['UNPAID OVERTIME','Twelve hits. Still no union.','Chain twelve hits together.'],
  ['PEDESTRIAN RIGHT OF WAY','Steam power loses to bare feet.','Outrun the Murder Dozer.'],
  ['FIVE-SECOND RULE','Floor meat. Fuck it. It’s medicinal.','Grab food with less than 30 HP.'],
  ['WORKPLACE INCIDENT','Zero days since the last one.','Let a floor hazard finish an enemy.'],
  ['SQUEAKY CLEAN','You dodged it all. The smell stayed.','Clear a hazard room without taking damage.'],
  ['READ THE ROOM','Apparently you do take hints.','Exploit a boss’s weakness.'],
  ['NOT TODAY, BACON','You outran an entire buffet.','Escape the shifting maze.']
]
export const announcements=new Map(awards.map(([name,line])=>[name,line]))
