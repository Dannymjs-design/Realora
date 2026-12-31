// 1.71.3 (E) — a card's market words → the stat the explorer (🔍) opens, or `miss` (no stat of the page is that: it says so). The wordings are the ones an
// independent review tried (books', Real's and the readings' own), each answer looked at one by one; the few that can be read two ways are left out.
// The wordings its re-check asked for are beside the ones they are like ("Rebounds (Total)", "3s Made", "Points (inc. OT)", "Away Team Total", "BTTS - Yes"…);
// "Over/Under" or "Over 220.5" filed under one side is that side's own now, as the panel's tracker counts it (it was no stat), and so is every "Total Points".
// Read by v1713_sx_engine_unit.js. The key: sport | p (a player's, with his position) or t (a team pick's, with its `team`: a side's key, 'game',
// or '-' for none; '*' the same for the first side and for the game). The answer: stat, part (h1, q1, p1, f5, i1, s1…), the Game or Against lens, @ the line
// the words themselves fix, flip when their Yes is the stat's Under. The two sides are TEAMS' (away, home).
const TEAMS = { nba: [['BOS', 'Celtics', 'Boston'], ['LAL', 'Lakers', 'Los Angeles']], nfl: [['NO', 'Saints', 'New Orleans'], ['KC', 'Chiefs', 'Kansas City']], nhl: [['VGK', 'Golden Knights', 'Vegas'], ['TOR', 'Maple Leafs', 'Toronto']], mlb: [['NYY', 'Yankees', 'New York'], ['BOS', 'Red Sox', 'Boston']],
  soccer: [['ARS', 'Arsenal'], ['TOT', 'Tottenham']], wnba: [['NYL', 'Liberty', 'New York'], ['LVA', 'Aces', 'Las Vegas']], tennis: [['C. Alcaraz', 'Carlos Alcaraz'], ['J. Sinner', 'Jannik Sinner']], ufc: [['PER', 'Pereira'], ['ANK', 'Ankalaev']], golf: [['x', 'x'], ['y', 'y']] };
const MAP = {
  "nba|p|G": {
    "3pm": "3-Pointers (Made) | 3s Made | 3s | Threes (Made) | Total 3s | 3 Pointers | 3-Pointers | Three Pointers | Three-Pointers | 3 Pointers Made | Three Point Shots Made | 3-Point Shots | 3 Point FG | 3-Point FGs | Three-Pointers Made (Alt) | 3PTM | 3PT Field Goals | 3P Made | 3PT Made | 3 PT Made | "
      + "3-Pt FG | 3-pt field goals made | 3FGM",
    "3pm @3.5": "4+ 3-Pointers",
    "3pm @2.5": "To Make 3+ Three Pointers",
    "3pm @1.5": "2+ Made Threes",
    "3pm q1": "1st Quarter Threes",
    "3pm h1": "3 Pointers 1H",
    "2pm": "2s Made | 2 Pointers | 2-Pointers Made",
    "stl @0.5": "1+ Steals | To Record a Steal",
    "blk @0.5": "To Record a Block",
    "3pm @0.5": "To Make a Three",
    "blk": "Block | BLK | Blocked Shots | Shots Blocked",
    "pts": "Points (inc. OT) | Points inc. OT | Points Line | Points (Total) | Points - Alternate Lines | Total Points | PTS | Point | Points incl. overtime | Points (including overtime)",
    "pts @19.5": "Score 20+ Points | To Score 20+ | 20+ Points | Points 20+ | Points: 20+ | 20 or more points | At least 20 Points",
    "pm": "Plus Minus | +/-",
    "min h1": "Minutes in 1st Half",
    "miss": "Goal Line | Kick Points | Make Points | Points (Goalie) | Head to Head | H2H | Any Other | Win and Score 20+ Points | Points Leader | Assists Leader | Points by Halftime | Halftime Points | First Basket Method | Half Points | Free Throw Points | Field Goal Points | "
      + "Two Point Field Goals Attempted | 2-Point Attempts | Assist Points | Points + Free Throws | Team Points | Team Rebounds | Total Team Points | Double Digit Points | Points - Double Digits | Double Points | Triple Points | "
      + "To Score Double Digits | Games Played | Minutes per Game | Threes + Assists | Field Goals + Free Throws | Field Goals Total | Three Pointers Total | 3-Pointers Total | Fouls Drawn | Technical Foul | Charges Drawn | Shots Made | "
      + "Shot Attempts | Shots | Time | Points in 1st 5 Minutes | Points OT | Points in 2 Halves | Points in regulation | Points (excluding OT) | Points - Regulation Only | 20 Plus Points | 20 Points or More | "
      + "Milestone Points",
    "pra": "Pts. + Reb. + Ast. | Total Points + Rebounds + Assists | Points+Rebs+Asts | Points Rebounds Assists | Pts Reb Ast | Points Rebounds & Assists",
    "pa": "P+A | PA | Points + Assist",
    "ra": "R+A | RA",
    "pr": "PR | Points Rebounds | Points/Rebounds",
    "reb": "Rebounds (Total) | Alt. Rebounds | Alternate Rebounds | Reb. | Rebounds Line | REB | Rebound",
    "ast": "Ast. | Assists (Total) | AST | Assist",
    "stl": "STL",
    "to": "TO",
    "pra h2": "PRA 2H",
    "pra q4": "PRA 4Q",
    // (1.84.0: a part's words are read in the sport's own — "Points in the 4th" was no stat, "4th Points", "(excl. OT)" the whole game's or none)
    "pts q4": "4th Q Points | Points Q4 | Points in the 4th | 4th Points | 4th Quarter Points (excl. OT)",
    "3pm q4": "4th Threes | 4th 3-Pointers Made",
    "ast h1": "First-Half Assists",
    "pts h2": "2nd-Half Points | 2nd Half Points (live)",
    "pts q1": "First-Quarter Points | Points (Q1) | Points: 1st Quarter | Points, 1st Quarter | Points 1st Q | 1stQ Points | Points in First Quarter | Q1 Points | Points in Quarter 1",
    "pra h1": "1st-Half PRA",
    "pts h1": "Points (1H) | 1st Half - Points | Points 1st half (live line) | Points 1st Half Over/Under | Points in the First Half",
    "fta": "Free Throw Attempts",
    "3pa": "Three Point Attempts",
    "sb": "Steal + Block | Stl+Blk",
    "ftm": "Made Free Throws",
    "fgm": "Field Goals",
    "pf": "Personal Foul",
    "pa h1": "Points 1st Half + Assists 1st Half",
    "pts q2": "Points 2nd Quarter",
    "pts q3": "Points 3Q",
    "pts @20": "Over 20 Points",
    "pts @24.5": "Score 25+ Points",
  },
  "nhl|p|C": {
    "pts": "Goal + Assist | G+A | G + A | Points | Goals + Assists | Goals and Assists | Points Scored | Total Points | Points (incl. OT & SO)",
    "g": "Goals | Goals Scored | Total Goals | Goals (incl. overtime)",
    "a": "Assists | Total Assists | Assist",
    "sog": "Shots (Total) | SOG | Shots | Shots on Goal | Player Shots on Goal | Shots on Goal - Alt | Total Shots | Total Shots on Goal | Shots on Net | Shots on Goal (incl. OT)",
    "sog @2.5": "3+ Shots on Goal",
    "ags": "To Score a Goal Anytime | Anytime Goal Scorer | Anytime Goalscorer | Anytime Scorer | Goal Scorer | To Score | To Score a Goal | To Score Anytime | Goal",
    "miss": "GA | Goal & Assist | Goal and Assist | First Goal Scorer | Last Goal Scorer | PP Points | Powerplay Points | Power Play Points | Power-Play Goals | Power Play Assists | Point Scorer | Shots Attempted | Missed Shots | Even Strength Goals | Shorthanded Goal | "
      + "Overtime Goal Scorer | Points + Shots | Shots on Goal + Blocked Shots | Primary Assists | 1st Goal | Power Play Time on Ice | Power Play Time | Power Play Shots | Power Play Point | Faceoffs Taken | Faceoffs Lost | Shot Blocks | "
      + "Penalty Minutes 1st Period | Penalties | To Take a Penalty | Goal and Assist | Point in Every Period | Multi-Goal Game | Multi-Point Game | To Score & Team to Win | Shots on Goal (Reg. Time) | To Score in OT | "
      + "To Score in Overtime",
    "g @1.5": "To Score 2+ Goals | 2+ Goals",
    "g @2.5": "To Score a Hat Trick | Hat-Trick | Hat Trick | 3+ Goals | To Score 3+ Goals",
    "blks": "Blocked Shots | Blocks",
    "hits": "Hits",
    "fow": "Face-offs Won | Face Offs Won | Faceoffs Won | Faceoff Wins | Faceoffs",
    "pts p1": "1st Period Points | P1 Points | 1st Per Points | Points in 1st Period",
    "ags p1": "1st Period Goal | Goal in the 1st Period | To Score in 1st Period",
    "sog p1": "1st Period Shots on Goal | Shots on Goal 1P | Shots 1st Period",
    "a @0.5": "1+ Assists | To Assist | Anytime Assist",
    "pts @0.5": "1+ Points | To Record a Point",
    "pts @1.5": "To Record 2+ Points | Multiple Points | 2 or More Points | 2+ Points",
    "toi": "Time On Ice (Minutes) | TOI (Min) | Time on Ice | TOI",
    "pim": "PIM | Penalty Minutes",
    "pm": "+/- | Plus Minus | Plus-Minus | Plus/Minus",
    "tka": "Takeaways",
    "g @0.5": "Goals 1+ | To Score 1+ Goals | 1+ Goals",
  },
  "nhl|p|G": {
    "sv": "Saves (Goalie) | Saves | Goalie Saves | Total Saves | Goaltender Saves",
    "sv @24.5": "25+ Saves",
    "sv p1": "Saves 1st Period",
    "ga": "Goals Against (Goalie) | Goals Against | Goals Allowed",
    "miss": "Shutout | Save % | Goalie Win | To Record a Shutout | Shots Faced",
  },
  "mlb|p|SS": {
    "h": "Hits (Batter) | Hits | Batter Hits | Hit | Total Hits",
    "miss": "Strikeouts (Pitcher) | Earned Runs (Pitcher) | First Home Run | To Hit First Home Run | Runs + RBIs | Doubles + Triples | Hits + Walks + HBP | Hits 1st Inning | F5 Hits | Fantasy Points | Hits + Total Bases | At Bats | To Hit for the Cycle | Hits Allowed | "
      + "Runs Allowed | Hits + RBIs | Base Hits | Base on Balls | Stolen Base Attempts | Home Runs + Stolen Bases | Total Bases + RBIs | Bases | RBIs + Runs | To Hit A Grand Slam | Batter to Record a Hit | To Get on Base | Hits (Pitcher) | "
      + "Earned Runs | Home Run in 1st Inning | Hit in 1st Inning | Hits 1st 5 Innings | Strikeouts (Pitcher) | Strikeouts - Batting | Player to Strike Out | Triples + Doubles | Total Doubles | HR Anytime | To Homer | "
      + "To Go Yard",
    "h @0.5": "To Record a Hit | 1+ Hits | To Get a Hit",
    "h @1.5": "2+ Hits | To Record 2+ Hits | To Get 2+ Hits",
    "tb": "TB | Total Bases | Batter Total Bases",
    "tb @1.5": "2+ Total Bases | To Record 2+ Total Bases",
    "1b": "Singles | Single",
    "1b @0.5": "To Hit a Single",
    "2b @0.5": "To Hit a Double",
    "3b @0.5": "To Hit a Triple",
    "hr @0.5": "To Hit a Home Run | To Hit a HR",
    "hr": "Home Runs | HR | Anytime Home Run | Total Home Runs | Home Run | Home Run (Yes/No)",
    "hr @1.5": "2+ Home Runs | To Hit 2+ Home Runs",
    "rbi": "RBI | RBIs | Total RBIs",
    "rbi @0.5": "To Record an RBI",
    "rbi @1.5": "2+ RBIs",
    "r": "Runs | Runs Scored | Total Runs",
    "r @0.5": "To Score a Run | To Record a Run",
    "hrr": "Hits + Runs + RBIs | Hits+Runs+RBIs | H+R+RBIs | Hits, Runs & RBIs | Hits+Runs+RBI | Hits/Runs/RBIs | Hits Runs RBIs",
    "sb": "SB | Stolen Bases | Stolen Base",
    "sb @0.5": "To Steal a Base | To Record a Stolen Base",
    "bb": "Batter Walks | Walks",
    "k": "Strikeouts (Batter) | Batter Strikeouts | Strikeouts | Batter Ks",
    "xbh": "Extra-Base Hits | XBH",
    "bb @0.5": "To Record a Walk",
    "2b": "Double",
    "3b": "Triple",
  },
  "mlb|p|SP": {
    "ha": "Hits Allowed | Pitcher Hits Allowed",
    "miss": "Strikeouts (Batter) | Runs Allowed | Runs | Walks + Hits | Innings Pitched | Batters Faced | To Record the Win | Pitcher to Record a Win | Win | Strikeouts in 1st Inning | F5 Strikeouts | Strikeouts F5 Innings | No Hitter | Home Runs Allowed | "
      + "HR Allowed | Earned Run Average | Strikeouts + Outs",
    "er": "Earned Runs (Pitcher) | Earned Runs | Earned Runs Allowed",
    "bb": "Walks | Walks Allowed | Pitcher Walks",
    "k": "K's | Strikeouts (Pitcher) | Strikeouts | Pitcher Strikeouts | Pitcher Ks | Strikeouts Thrown | Ks",
    "k @6.5": "7+ Strikeouts",
    "outs": "Outs | Outs Recorded | Pitching Outs | Pitcher Outs Recorded | Pitcher Outs",
    "pc": "Pitches Thrown | Pitches | Pitch Count",
  },
  "soccer|p|M": {
    "sh": "Shots | Player Shots | Shots O/U | Total Shots",
    "sh @1.5": "2+ Shots",
    "sot": "Shots on Target",
    "sot @0.5": "1+ Shots on Target | To Have a Shot on Target | To Have 1+ Shots on Target",
    "g": "Goals",
    "ags": "Anytime Goal Scorer | Anytime Goalscorer | Anytime Scorer | To Score | To Score Anytime",
    "miss": "First Goalscorer | 1st Goalscorer | Last Goalscorer | To Score a Brace | Red Card | To Be Sent Off | Accurate Passes | Fouls | Fouls Committed | Fouls Won | To Be Fouled | Offsides | Chances Created | Key Passes | Crosses | "
      + "Dribbles | Interceptions | Clearances | Blocks | Saves | Headed Goal | To Score a Header | Goal Outside the Box | Shots on Target Outside the Box | Shots Inside Box | Score a Penalty | To Score from a Free Kick | Man of the Match",
    "g @1.5": "2+ Goals | To Score 2+",
    "g @2.5": "To Score a Hat-trick",
    "gpa @0.5": "To Score or Assist | Goal or Assist",
    "gpa": "Goals + Assists",
    "a": "Assists",
    "a @0.5": "Anytime Assist | To Provide an Assist | To Assist a Goal",
    "crd @0.5": "To Be Booked | To Be Carded | To Receive a Card | To Get a Card | To Be Shown a Card",
    "yc": "Yellow Card",
    "yc @0.5": "To Receive a Yellow Card",
    "crd": "Cards | Player Cards",
    "pass": "Passes | Passes Completed | Completed Passes",
    "pata": "Pass Attempts",
    "tkl": "Tackles",
    "touch": "Touches",
    "sot h1": "Shots on Target 1st Half",
    "ags h1": "To Score in the 1st Half | To Score 1st Half",
    "g h1": "Goals 1H",
  },
  "soccer|p|GK": {
    "miss": "Shots | Goals | Cards | Goal Kicks",
    "sv": "Saves | Goalie Saves",
    "sv @2.5": "To Make 3+ Saves",
    "sv h1": "Saves 1st Half",
  },
  "soccer|p|G": {
    "sv": "GK Saves | Saves (Goalkeeper) | Saves (GK) | Saves | Goalkeeper Saves | Keeper Saves",
    "miss": "Passes | Clean Sheet | Penalty Saves | To Keep a Clean Sheet",
    "sv @2.5": "3+ Saves",
    "gc": "Goals Conceded | Goals Allowed",
  },
  "soccer|p|F": {
    "ags": "To Score a Goal Anytime | Goal | To Score a Goal",
    "ags h1": "To Score a goal in 1st half",
    "sot": "Shots on Goal | SOT",
    "miss": "Goal & Assist | GA | On Target | Shots Blocked | Assist or Goal | Score or Assist | To Score And Assist | To Score & Assist | Goal and Assist | To Score Exactly 1 | Corners | Corner Kicks | Corners Taken | Pass Completion | "
      + "Passes (Completed) | Passes 1st Half | Tackles Attempted | Tackles + Interceptions | To Commit a Foul | 1+ Fouls | Fouls + Tackles | Booked | Carded | Yellow | To Be Booked First | To Play 90 Minutes | Substituted | "
      + "Goals + Shots",
    "min": "Minutes",
    "sh": "Shots (incl. Blocked)",
    "a": "Assist",
    "gpa": "Goal + Assist | G+A | Goal/Assist | Goal Involvement",
    "sot @1.5": "2+ Shots on Target",
    "sh @1.5": "To Have 2+ Shots",
    "g @2.5": "Hat trick | Hattrick | 3+ Goals",
    "a @0.5": "1+ Assists",
    "pass": "Passes (Total) | Total Passes",
    "tkl": "Total Tackles",
    "crd": "Card",
    "crd h1 @0.5": "To Be Carded 1st Half",
    "crd @1.5": "2+ Cards",
    "gpa @0.5": "To Score or Assist a Goal",
  },
  "tennis|p|-": {
    "win": "Moneyline | Match Winner | Winner | To Win | To Win Match",
    "win s1": "To Win Set 1 | Set 1 Winner | 1st Set Winner | First Set Winner | Set Winner - Set 1",
    "miss": "2nd Set Winner | To Win 2-0 | To Win in Straight Sets | Alcaraz Games Won | To Win at Least 1 Set | To Win 1+ Sets | Set Spread | Game Spread | Games Handicap | Handicap Games | "
      + "Tie Break in Match | Total Tiebreaks | 1st Set Score | Correct Score | 1st Serve % | Total Points | Longest Set | Most Aces | To Lose 1st Set and Win | First to Win 3 Games | "
      + "Match Goes 3 Sets | Will the match go to a deciding set? | Win From Behind",
    "tg": "Match Total Games | Total Games | Total Games Played",
    "gw": "Games Won | Player Total Games | Player Games | Total Games Won",
    "ts": "Total Sets | Number of Sets",
    "sw @0.5": "To Win at Least One Set | Win a Set",
    "sw": "Sets Won",
    "ace": "Total Aces | Aces | Aces Served",
    "df": "Double Faults",
    "tg s1": "1st Set Total Games | 1st Set Games | Total Games Set 1 | Set 1 Total Games",
    "gw s1": "Set 1 Games Won",
    "brk": "Break Points Won | Breaks of Serve | Service Breaks", "hold": "Service Games Won | Service Games Held", "bph": "Break Points", "pw": "Points Won", "svw": "Service Points Won", "rtw": "Return Points Won", "tbw": "Tiebreaks Won", // (1.88.0)
    "ace s1": "1st Set Aces | Aces Set 1", "df s2": "2nd Set Double Faults",
  },
  "golf|p|-": {
    "fin @1.5 flip": "Winner | To Win | Outright | Tournament Winner | To Win Outright",
    "fin @5.5 flip": "Top 5 | Top 5 Finish | Top 5 Finish (incl. ties) | Top 5 Finisher",
    "fin @10.5 flip": "Top 10 | To Finish Top 10 | Finish in Top 10",
    "miss": "Top Ten | To Place | To Make Cut | Total Score | Score | Round 1 Leader | First Round Leader | Round 1 Total | Round 1 Score to Par | Birdies or Better | Birdies Made | Bogeys or Worse | "
      + "Bogey Free Round | Hole in One | 2 Ball | 3 Ball | Tournament Matchup | Top American | Top European | Fairways Hit | Greens in Regulation | Strokes | Winning Score | Top 10 After Round 1 | Top 5 and Win",
    "fin @20.5 flip": "Top 20 | Top-20 Finish | To Finish in the Top 20",
    "fin @30.5 flip": "Top 30 Finish",
    "fin @40.5 flip": "Top 40",
    "mc": "Make Cut | Make the Cut | To Make The Cut | Made the Cut",
    "mc flip": "To Miss Cut | To Miss The Cut | Miss Cut",
    "fin": "Finishing Position | Tournament Finish | Finish Position",
    "tp": "Score to Par | To Par",
    "bird": "Birdies | Total Birdies",
    "bog": "Bogeys",
    "bird r1": "R1 Birdies | Birdies Round 1 | Round 1 Birdies", "bog r2": "Round 2 Bogeys", "eag": "Eagle | Eagles | Eagles or Better", "par": "Pars", "par r3": "Round 3 Pars", "dbl": "Double Bogeys", // (1.88.0)
  },
  "ufc|p|-": {
    "win": "Winner | Moneyline | Fight Winner | To Win | To Win the Fight | Bout Winner",
    "rds": "Total Rounds | Rounds | Over/Under Rounds",
    "miss": "Round Betting | Inside the Distance | To Win Inside the Distance | Method of Victory | To Win by KO/TKO | To Win by Submission | Win by Decision | Total Strikes | "
      + "Fight Starts Round 3 | Fight Starts Round 2 | Round 1 | Winning Round | Fight Ends in Round 1 | Split Decision | Fight to End in KO | Fantasy Points | Win the Fight by Decision",
    "dist": "Fight to Go the Distance | Goes the Distance | Go The Distance | Will The Fight Go The Distance?",
    "dist flip": "Fight to Not Go the Distance | Fight Not to Go the Distance | Fight Doesn't Go the Distance",
    "win r2": "To Win in Round 2 | Win in the 2nd Round", "str": "Significant Strikes | Total Significant Strikes", "str r1": "Round 1 Significant Strikes", "td": "Takedowns", "kd": "Knockdowns", "sba": "Submission Attempts", "ctl": "Control Time", // (1.88.0)
    "rds @2.5": "Over 2.5 Rounds",
    "rds @1.5 flip": "Under 1.5 Rounds",
  },
  "nba|t|*": {
    "win game": "Head to Head | Head-to-Head | H2H | Winning Team | Moneyline | Money Line | ML | To Win | BOS to Win | Celtics to win | BOS Moneyline | Boston Moneyline | Win | Winner | Game Winner | Match Winner | Winner (incl. OT) | Winner (2-way) | Live Moneyline | Moneyline 2-Way | "
      + "2-Way Moneyline | Full Game Moneyline | Winner of the Game | Winner of the match",
    "miss": "1st Half & Full Game Winner | 1st Half/Full Game Winner | Winner - 1st Half and Match | 1st Half and Full-Time Result | Home and Away Points | Winner (3-way) | Moneyline 3-Way | Regulation Winner | Win in Regulation | To Win in Regulation | Half-Time/Full-Time | HT/FT | Race to 20 | Race to 10 Points | First to 20 Points | First to 15 Points | First Team to Score 20 | "
      + "Team to Score First | Team to Score Last | Last Team to Score | Winning Margin | Margin of Victory | Exact Winning Margin | To Win by 10+ | Win by 10+ Points | BOS to Win by 11+ | To Win by 1-5 | Highest Scoring Half | "
      + "Highest Scoring Quarter | Total Odd/Even | Odd or Even | Overtime | Will there be overtime? | Go to Overtime | Double Result | To Lead After 3 Quarters | Winner After 3 Quarters | Lead at Halftime | To Lead at Half | Wire-to-Wire | "
      + "To Win Every Quarter | To Win All 4 Quarters | To Win Either Half | To Win Both Halves | Win at Least One Half | Biggest Lead | Comeback Win | To Win from Behind | Moneyline & Total | Win and Over 220.5 | "
      + "BOS & Over 220.5 | Most Rebounds | Points in the Paint | Fast Break Points | 2nd Chance Points | Both Teams 100+ Points | Both Teams to Score 110+ | Each Team Over 100.5 | Either Team to Score 120+ | "
      + "Rest of Game Total | Rest of Game Spread | Total Points From Here | Next 5 Minutes | Team to Reach 100 Points First | Double-Digit Win | Blowout | Total Fouls | Offensive Rebounds | Series Winner | To Win Game 3 | To Win Series | "
      + "Lead by 10+ | Spread + Total | Highest Scoring Team | Minimum Lead | Tie at Half | Will either team lead by 20+? | Half Time/Full Time | Halftime / Fulltime Result | Half Time / Full Time Result | 1st Half Winner & Match Winner | "
      + "1st Half Winner/Game Winner | Winner & Total | Winner/Total Points | Moneyline + Total | Moneyline/Total | Winner / Spread | Moneyline & Both Teams To Score | To Score First & Win | Home Win | Away Win | Road Win | Outright Win | "
      + "Blowout Win | Wire-to-Wire Win | Overtime Win | Championship Win | Title Winner | Division Winner | Conference Winner | Coin Toss Winner | Coin Toss Win | MVP Winner | To Win the Cup | To Win the League | To Win the NBA Finals | "
      + "To Win Conference | To Win by 1-5 Points | Win by 6-10 | Win Margin | To Win & Cover | To Win From Behind | To Not Win | To Lose | Not to Win | To Win or Draw | Win or Tie | Favorite to Win | Underdog to Win | "
      + "Any Team to Win by 10+ | Team with Most Points | Spread & Over | Regular Time Moneyline | Total Points Range | Total Points Band | Total Points Odd/Even | Exact Total | Total Points - Team | Each Team 100+ Points | "
      + "Under | Over | TT | Team Total (TT) | 1H TT | FH Total | Total Points (Regulation) | Total Points in Regulation | Final Score | Total Points Scored by Both Teams | Total Points by Team | Defensive Points | "
      + "Points in the 1st Half and 2nd Half | 1st Half vs 2nd Half | Total Points 1st Half + 2nd Half | First Quarter + Second Quarter Total | Total Points Each Half | Largest Quarter Total | Quarter Winner | Half Winner | "
      + "Leader at Halftime | Halftime Leader | Lead at Half | Score at Halftime | Halftime Score | Half Total | Halftime Spread | Half-Time Spread",
    "mar game": "Main Spread | Team Spread | Main Line Spread | Spread | Point Spread | Alt Spread | Alternate Spread | Spread (live line) | Celtics Spread | To Cover | Full Game Spread",
    "mar game @-5.5": "Spread -5.5 | BOS -5.5",
    "mar h1 game": "1st Half Spread | 1H Spread | First Half Spread",
    "mar q1 game": "1Q Spread | 1st Quarter Spread",
    "mar h2 game": "2nd Half Spread",
    "win h2 game": "2H Moneyline | 2H ML",
    "win h1 game": "1H Moneyline | 1st Half ML | Half-Time Winner | Halftime Winner | Halftime Result | 1H ML | Winner of 1st Half",
    "pts": "BOS Over/Under | BOS O/U | Away Team Total | Away Team Total Points | Points by BOS | Total Points by Celtics | Points for the Celtics | BOS Team Total | Celtics Team Total Points | Celtics Total Points | Boston Total Points | BOS Points",
    "tot game": "Total Points in Game | Total Points in the Game | Total Score in the Game | Game Total | Game Total Points | Combined Points | Match Total | Game Total Over | Game Totals | Match Totals | Full Game Total | Total Score | Combined Score | Combined Total | Total Combined Points | Total Points Combined",
    "reb": "BOS Rebounds",
  },
  "nba|t|BOS": {
    "lead": "Largest Lead",
    "bench": "Bench Points",
    "pts": "Over/Under | O/U | Total | Total Points | Points Total | Total (Over/Under) | Alternate Total | Alt Total Points | Team Total | Team Total Points | Team Points | Points | Team Total (live line) | Points Scored | Total (Alt) | Total Under | Totals | "
      + "Pts Total | Number of Points",
    "pts h1": "Half-time Total | Halftime Total | 1st Half Total | 1H Total | First Half Total Points | Total Points 1st Half | Team Total - 1st Half | 1st Half Team Total | 1st Half Team Total Points",
    "pts q1": "1Q Total",
    "pts h2": "2nd Half Total | 2H Total",
    "pts q4": "4th Quarter Total",
    "pts against": "Points Allowed | Points Against | Opponent Points | Opponent Total | Opponent Team Total | Total Points Allowed",
    "3pm": "Total Threes | Total 3-Pointers | Total Three Pointers Made | Team Threes | Threes Made | 3 Pointers Made | Team 3-Pointers Made",
    "reb": "Total Rebounds | Team Rebounds",
    "ast": "Total Assists | Team Assists",
    "stl": "Total Steals",
    "blk": "Total Blocks",
    "to": "Total Turnovers | Team Turnovers",
    "ftm": "Total Free Throws | Free Throws Made",
    "fgm": "Total Field Goals",
    "pts @220.5 flip": "Under 220.5 Points | Total Points Under 220.5",
    "pts @110.5": "Over 110.5 Team Points",
    "pts @109.5": "To Score 110+ Points | 110+ Points",
    "pts @220.5": "Over 220.5",
  },
  "nba|t|game": {
    "tot game": "Over/Under | O/U | Total | Total Points | Points Total | Total (Over/Under) | Alternate Total | Alt Total Points | Points | Points Scored | Total (Alt) | Total Under | Totals | Pts Total | Number of Points",
    "tot game @220.5": "Over 220.5",
    "miss": "Largest Lead | Bench Points | Team Total | Team Total Points | Team Points | Team Total (live line) | Team Total - 1st Half | 1st Half Team Total | 1st Half Team Total Points | Points Allowed | Points Against | Opponent Points | Opponent Total | "
      + "Opponent Team Total | Total Points Allowed | Team Threes | Team 3-Pointers Made | Team Rebounds | Total Assists | Team Assists | Total Steals | Total Blocks | Total Turnovers | Team Turnovers | Total Free Throws | Free Throws Made | "
      + "Total Field Goals | Over 110.5 Team Points | To Score 110+ Points",
    "tot h1 game": "Half-time Total | Halftime Total | 1st Half Total | 1H Total | First Half Total Points | Total Points 1st Half",
    "tot q1 game": "1Q Total",
    "tot h2 game": "2nd Half Total | 2H Total",
    "tot q4 game": "4th Quarter Total",
    "t3pm game": "Total Threes | Total 3-Pointers | Total Three Pointers Made | Threes Made | 3 Pointers Made",
    "treb game": "Total Rebounds",
    "tot game @220.5 flip": "Under 220.5 Points | Total Points Under 220.5",
    "tot game @109.5": "110+ Points",
  },
  "nba|t|-": {
    "tot game": "Over/Under | O/U | Points Total | Alternate Total | Total (Alt) | Total Under | Totals | Pts Total",
    "tot h1 game": "1H Total",
    "tot h2 game": "2H Total",
  },
  "soccer|t|*": {
    "win game": "Match Result | Match Result (3-way) | 3-Way Result | 1X2 | Match Winner | Full Time Result | Result | 90 Minute Result | Regular Time Result | ARS Win | Arsenal to Win | To Win | Win (90 min) | Moneyline | 3-Way Moneyline",
    "mar game @0": "Draw No Bet | DNB | ARS Draw No Bet",
    "miss": "BTTS - No | Both Teams to Score - No | Double Chance | Double Chance (1X) | 1X | X2 | Draw | Match to End in a Draw | To Draw | 1st Half Double Chance | Win Either Half | Win Both Halves | Win to Nil | To Win to Nil | Clean Sheet Win | Handicap (3-way) | "
      + "European Handicap | Goal Line | Total Goals (Asian) | To Score in Both Halves | To Score First | First Goal | First Team to Score | Last Team to Score | Next Goal | Goal in Both Halves | BTTS & Over 2.5 | "
      + "Both Teams to Score in Both Halves | Both Teams to Score 2+ | Freiburg Corners | 1st Half Corners | Total Corners 1st Half | Corners Handicap | Most Corners | Corner Race to 5 | First Corner | Corners 3-Way | Booking Points | "
      + "Yellow Cards | Total Yellow Cards | Red Card | Red Card in Match | Total Red Cards | Most Cards | Team Shots | Shots | Total Shots | Total Match Shots | Match Shots on Target | Fouls | Total Fouls | Offsides | Possession | "
      + "Throw-ins | Goal Kicks | Penalty Awarded | Penalty in Match | To Qualify | To Advance | To Lift the Trophy | Correct Score | Winning Margin | Exact Total Goals | Total Goals Odd/Even | Goals 2-3 | Own Goal | Time of First Goal | "
      + "Goal in First 15 Minutes | Goal Before 30:00 | Goal 0-15 | Any Player to Score 2+ | Goalless Draw | 0-0 | Half With Most Goals | Win from Behind | Saves | To Win Extra Time | Win by 2+ Goals | To Win & BTTS | "
      + "Result & Both Teams to Score | No Goal | ARS o1.5 | Total Goals: Over 2.5 & BTTS | BTTS No | Both Teams Not to Score | No Goals | Arsenal No Goal | To Score a Penalty | To Score from a Corner | To Score 1st | To Score Next Goal | "
      + "To Score 3+ | Exactly 2 Goals | 2 Goals | Goals: 2 or 3 | Half-Time Draw | Tie No Bet | Asian Handicap (0) | Asian Handicap (-1) | Both Teams to Keep a Clean Sheet | 2nd Half Corners | "
      + "Corners 1H | Team Shots On Target 1st Half | Arsenal Shots | Goals in Added Time | Penalty Shootout | Draw at Half-Time | Goals in 2nd Half > 1st Half | Total Goals After 60 Minutes | Goal After 75:00 | Late Goal | Early Goal | "
      + "Goal in Stoppage Time | Goal in the First 10 Minutes | Winning Goal | Equaliser",
    "win h1 game": "Half-Time Result | 1st Half Result | 1st Half Winner | Win 1st Half | Win the 1st Half | ARS Win 1st Half",
    "mar h1 game @0": "1st Half Draw No Bet",
    "win h2 game": "2nd Half Result | To Win 2nd Half | Win 2nd Half",
    "mar game": "Asian Handicap | Handicap | Spread",
    "mar h1 game": "Asian Handicap 1st Half | 1st Half Handicap",
    "g": "ARS Team Total | ARS Total Goals | Arsenal Goals | Arsenal Team Goals | Total Goals - Arsenal",
    "tot game": "Total Goals in the Match | Match Goals | Total Match Goals",
    "g h1": "ARS Team Goals 1st Half",
    "g @0.5": "ARS to Score | Arsenal To Score",
    "g @1.5": "ARS to Score 2+ Goals | Arsenal Over 1.5 Goals",
    "btts game": "BTTS - Yes | BTTS – Yes | Both Teams to Score - Yes | Both Teams To Score | Both Teams to Score (BTTS) | BTTS",
    "btts h1 game": "BTTS 1st Half | Both Teams To Score 1st Half | Both Teams to Score in 1st Half",
    "btts h2 game": "Both Teams to Score 2nd Half",
    "cs game": "Clean Sheet | ARS Clean Sheet | To Keep a Clean Sheet | Clean Sheet - ARS | Clean Sheet Yes/No",
    "cor": "ARS Corners | Arsenal Total Corners",
    "tcor game": "Match Corners | Total Match Corners",
    "crd": "ARS Cards | ARS Total Cards",
    "tcrd game": "Match Cards",
    "sot": "ARS Shots on Target",
    "g @0.5 flip": "ARS Not to Score",
    "mar game @-0.5": "Asian Handicap -0.5",
    "cs h1 game": "Clean Sheet 1st Half | Keep Clean Sheet 1st Half",
  },
  "soccer|t|ARS": {
    "g": "Total Goals | Over/Under Goals | Goals Over/Under | Team Total Goals | Team Goals | Total Goals incl. Extra Time",
    "g @2.5": "Over/Under 2.5 Goals | Over 2.5 Goals",
    "g h1": "Half-Time Total | Halftime Total Goals | Total Goals 1st Half | 1st Half Goals | First Half Total Goals | First-Half Goals",
    "g h2": "2nd Half Goals | Second-Half Goals",
    "g @0.5": "Team to Score | Goal Scored",
    "g h1 @0.5": "Team To Score in 1st Half | To Score in 1st Half",
    "g @1.5": "To Score 2+ Goals | Multi Goals | Over 1.5 Team Goals | Goals Over 1.5 | Total Goals 2+ | 2+ Goals",
    "cor": "Corners | Total Corners | Team Corners | Corners Over/Under | Total Corners (2-way)",
    "crd": "Total Cards | Cards | Total Bookings | Cards Over/Under",
    "sot": "Shots on Target | Team Shots on Target | Total Shots on Target | Shots on Goal",
    "tkl": "Tackles | Total Tackles",
    "g against": "Goals Conceded | Team Goals Conceded",
    "g h2 @0.5": "A Goal in the 2nd Half | To Score in the 2nd Half",
    "g @0.5 flip": "Team Not to Score | To Fail to Score",
    "cor @9.5": "Total Corners Over 9.5 | Over 9.5 Corners",
    "crd @3.5": "Total Cards Over 3.5",
    "sot @8.5": "Total Shots on Target Over 8.5",
  },
  "soccer|t|game": {
    "tot game": "Total Goals | Over/Under Goals | Goals Over/Under | Total Goals incl. Extra Time",
    "miss": "HT Corners | Team Total Goals | Team Goals | Team to Score | Team To Score in 1st Half | To Score 2+ Goals | Over 1.5 Team Goals | Team Corners | Shots on Target | Team Shots on Target | Total Shots on Target | Tackles | Total Tackles | "
      + "Goals Conceded",
    "tot game @2.5": "Over/Under 2.5 Goals | Over 2.5 Goals",
    "tot h1 game": "Half Time Total | HT Goals | HT Total Goals | Half-Time Total | Halftime Total Goals | Total Goals 1st Half | 1st Half Goals | First Half Total Goals",
    "tot h2 game": "2nd Half Goals",
    "tot game @0.5": "Goal Scored",
    "tot game @1.5": "Multi Goals",
    "tcor game": "Corners | Total Corners",
    "tcrd game": "Total Cards | Cards | Total Bookings",
    "tot h2 game @0.5": "A Goal in the 2nd Half",
  },
  "soccer|t|-": {
    "miss": "To Score in 1st Half | To Score in the 2nd Half | Team Not to Score | To Fail to Score | Total Shots on Target Over 8.5",
    "tot game @1.5": "Goals Over 1.5 | Total Goals 2+",
    "tcor game": "Total Corners (2-way)",
    "tcor game @9.5": "Total Corners Over 9.5 | Over 9.5 Corners",
    "tcrd game @3.5": "Total Cards Over 3.5",
  },
  "nfl|t|*": {
    "win game": "Moneyline | NO Moneyline | Saints Moneyline | NO to Win",
    "mar game": "Spread",
    "mar game @3.5": "NO +3.5",
    "mar h1 game": "Point Spread (1st Half)",
    "pts": "NO Team Total | Saints Team Total Points",
    "td": "NO Touchdowns",
    "ttd game": "Total Match Touchdowns",
    "miss": "Total Field Goals | Total Field Goals Made | Team Field Goals | Interceptions | Total Interceptions | Total Net Yards | First Downs | Punts | Total Punts | Penalties | Penalty Yards | Third Down Conversions | 4th Down Conversion | "
      + "Time of Possession | Longest Touchdown | Longest Field Goal | Shortest Touchdown | Defensive Touchdown | Special Teams TD | D/ST Touchdown | Safety | Two-Point Conversion | First Score | First Scoring Play | First to Score | "
      + "First Touchdown | First Team to Score Wins | Score in Final 2 Minutes | Score in First 6 Minutes | Both Teams to Score 20+ | Both Teams Over 20.5 | Both Halves Over 21.5 | Winning Margin | Will There Be Overtime | To Win Coin Toss | "
      + "Opening Kickoff Touchback | Largest Lead | Kicking Points | Missed Field Goal | Last Score | 3-Way Moneyline | 1st Quarter 3-Way | Fumbles Lost | Tackles for Loss | Half/Full | Race to 10 Points | Scoreless 1st Quarter | "
      + "Total Touchdowns 1st Half | Passing Touchdowns | Rushing Touchdowns | Team Passing TDs | NO Passing Touchdowns | Total Receptions | To Win Division | Total Sacks (both teams) | Total Plays | Turnover on Downs | Turnovers Forced | "
      + "Forced Turnovers | Takeaways | Giveaways | Team to Score Last | Defensive TD | Total TD Passes | Total Interceptions Thrown | 1st Half Touchdowns | Points in 1st 5 Minutes | Points Off Turnovers | Field Goals Made | Punts Forced | "
      + "Gross Passing Yards | Longest Drive | Yards per Play | Total 1st Downs | Penalties Yards | Successful 2pt Conversion | Octopus | First Drive Result | Points on First Drive | Opening Drive TD | Next Drive TD | Red Zone TDs",
    "sack": "NO Sacks",
    "win h1 game": "1H Moneyline",
    "win h2 game": "2nd Half Moneyline",
    "sack against": "KC Sacks Allowed",
  },
  "nfl|t|NO": {
    "pts": "Total | Total Points | Team Total",
    "pts h1": "1st Half Total",
    "pts q1": "1st Quarter Total",
    "td": "Total Touchdowns | Team Touchdowns | Touchdowns | Total TDs",
    "sack": "Total Sacks | Sacks",
    "to": "Total Turnovers | Turnovers",
    "yds": "Total Yards | Team Total Yards",
    "pyds": "Passing Yards | Team Passing Yards | Total Passing Yards",
    "ruyds": "Rushing Yards | Team Rushing Yards",
    "pts q4": "Points in 4th Quarter | 4Q Points",
  },
  "nfl|t|game": {
    "tot game": "Total | Total Points",
    "miss": "Team Total | Team Touchdowns | Total Sacks | Sacks | Total Turnovers | Turnovers | Total Yards | Team Total Yards | Passing Yards | Team Passing Yards | Total Passing Yards | Rushing Yards | Team Rushing Yards",
    "tot h1 game": "1st Half Total",
    "tot q1 game": "1st Quarter Total",
    "ttd game": "Total Touchdowns | Touchdowns | Total TDs",
    "tot q4 game": "Points in 4th Quarter | 4Q Points",
  },
  "nfl|t|KC": {
    "sack against": "Sacks Allowed",
    "yds against": "Total Yards Allowed",
    "ruyds against": "Rushing Yards Allowed",
    "yds": "Total Offense",
    "td against": "TDs Allowed",
    "pts against": "Points Allowed",
    "pyds": "Net Passing Yards",
  },
  "nhl|t|*": {
    "win game": "Moneyline | Moneyline (incl. OT)",
    "miss": "Moneyline (Regulation) | 1st Period 3-Way | Both Teams to Score | Both Teams to Score 1st Period | Both Teams to Score 2+ Goals | 1st Period Shots on Goal | Most Shots on Goal | Faceoffs Won | Power Plays | Shorthanded Goal | "
      + "Empty Net Goal | Overtime | Shootout | Game to Go to Overtime | To Win in Overtime | To Win in Regulation | Shutout | To Record a Shutout | Shutout Win | First Goal | First Team to Score | Last Goal | Race to 3 Goals | "
      + "Winning Margin | Highest Scoring Period | Score a Goal in All 3 Periods | Win All Periods | Saves | Total Saves | Takeaways | Giveaways | 60 Minute Line | 60-Minute Total | Grand Salami | Series Price | Double Chance | "
      + "Total Goals (60 min) | Total Goals (Reg) | 60 Min Total | Goals (Regulation) | Regular Time Total | Power Play Opportunities | Penalties | Shots on Goal Handicap | 1P SOG | OT Yes/No | Goal in OT | Goal in Each Period",
    "mar game": "Puckline | Puck Line | Alternate Puck Line",
    "mar game @-1.5": "VGK -1.5",
    "g": "VGK Team Total | Golden Knights Goals",
    "win p1 game": "1st Period Moneyline | 1P Moneyline | Period 1 Moneyline",
    "mar p1 game": "1st Period Puck Line",
    "sog": "VGK Shots on Goal",
  },
  "nhl|t|VGK": {
    "g": "Total Goals | Total | Team Total | Team Total Goals",
    "g p1": "1st Period Total | 1P Total | 1st Period Goals",
    "g p2": "2nd Period Total Goals",
    "g p3": "3rd Period Goals",
    "g p1 @0.5": "Goal in 1st Period | Team to Score in 1st Period",
    "sog": "Shots on Goal | Total Shots on Goal | Team Shots on Goal | Total Shots | Shots",
    "hits": "Hits | Total Hits | Team Hits",
    "blks": "Blocked Shots | Total Blocked Shots",
    "pim": "Penalty Minutes | Total Penalty Minutes",
    "ppg": "Power Play Goals | Total Power Play Goals | Power Play Goal | Power Play Goal Scored",
    "g against": "Goals Against",
  },
  "nhl|t|game": {
    "tot game": "Total Goals | Total",
    "miss": "Team Total | Team Total Goals | Team to Score in 1st Period | Team Shots on Goal | Hits | Total Hits | Team Hits | Blocked Shots | Total Blocked Shots | Penalty Minutes | Total Penalty Minutes | Power Play Goals | "
      + "Total Power Play Goals | Power Play Goal | Power Play Goal Scored | Goals Against",
    "tot p1 game": "1st Period Total | 1P Total | 1st Period Goals",
    "tot p2 game": "2nd Period Total Goals",
    "tot p3 game": "3rd Period Goals",
    "tot p1 game @0.5": "Goal in 1st Period",
    "tsog game": "Shots on Goal | Total Shots on Goal | Total Shots | Shots",
  },
  "nhl|t|TOR": {
    "ppg": "PP Goals | Powerplay Goals",
    "sog against": "Shots on Goal Allowed | Shots Against",
    "g p1": "Total Goals 1st Period | P1 Goals | Goals P1 | 1P Goals | Period 1 Total | 1st Per. Total | 1st Per Total Goals | Total Goals 1st P",
    "hits against": "Hits Allowed",
  },
  "nhl|t|-": {
    "tot p1 game": "Total Goals 1st Period | Period 1 Total | 1st Per. Total | 1st Per Total Goals | Total Goals 1st P",
  },
  "mlb|t|*": {
    "win game": "Moneyline",
    "mar game": "Runline | Run Line | Alternate Run Line",
    "mar game @-1.5": "NYY -1.5",
    "r": "NYY Team Total Runs | Yankees Runs",
    "yrfi game": "Run in the 1st Inning (YRFI) | YRFI/NRFI | NRFI/YRFI",
    "miss": "1st Inning 3-Way | Scoreless 1st Inning | First 5 Innings (3-way) | First 3 Innings Total | First 7 Innings Total | Runs in 5th Inning | Hits + Runs + Errors | Total Hits, Runs & Errors | Home Runs | Total Home Runs | "
      + "Team Home Runs | Total Bases | First to Score | First to Score Wins | Race to 3 Runs | Highest Scoring Inning | Winning Margin | Bottom of the 9th Needed | Stolen Bases | Errors | "
      + "Walks | Grand Slam | Both Teams to Score 3+ | To Win Series | Lead After 5 Innings | Lead After 3 Innings | Shutout | First Half Total | First Half Moneyline | 1st Half (5 Innings) Total | F3 Total | F3 Moneyline | F7 Total | "
      + "F1 Total | 1st Inning Score | Score in 1st Inning | Team to Score a Run in 1st Inning | Both Teams to Score in 1st Inning | 2nd Inning Run | Run in 2nd Inning | Runs in 9th Inning | Total Runs 7 Innings | Runs in Innings 1-3 | "
      + "Total RBIs | Strikeouts Thrown | Pitcher Strikeouts | Batters Struck Out | Total Hits + Runs | HRs | Left on Base | Winner (9 innings) | 9 Inning Line",
    "yrfi game flip": "NRFI | NRFI (No Run First Inning)",
    "win i1 game": "1st Inning Moneyline | 1st Inning Winner | First Inning ML",
    "win f5 game": "F5 Moneyline | First 5 Innings Winner | 1st 5 Innings Moneyline | F5 ML | 1st 5 ML | First 5 ML",
    "mar f5 game": "First 5 Handicap | First 5 Point Spread | First 5 Run Line | First 5 Spread | F5 Run Line | First 5 Innings Spread | First Five Innings Run Line",
    "r i1 @0.5": "BOS to Score in 1st Inning | Red Sox Run in 1st Inning",
  },
  "mlb|t|NYY": {
    "r": "Total Runs | Total | Team Total | Team Total Runs | Runs",
    "r i1 @0.5": "1st Inning Run | Run in 1st Inning | Run Scored in 1st Inning | A Run in the 1st Inning",
    "miss": "Yes Run First Inning",
    "r i1": "1st Inning Total Runs | 1st Inning Total | 1st Inning Runs",
    "r i1 @0.5 flip": "No Run in the 1st Inning | No Runs First Inning",
    "r f5": "First 5 Team Total | First 5 Runs | First 5 Total Runs | F5 Total | F5 Team Total | First 5 Innings Total | First 5 Innings Total Runs | 1st 5 Innings Total",
    "h": "Hits | Total Hits | Team Hits",
    "k": "Strikeouts | Team Strikeouts | Total Strikeouts",
    "r against": "Runs Allowed",
  },
  "mlb|t|game": {
    "tot game": "Total Runs | Total | Runs",
    "miss": "First 5 Team Total | First 3 Total | First 7 Runs | Team Total | Team Total Runs | F5 Team Total | Hits | Total Hits | Team Hits | Strikeouts | Team Strikeouts | Total Strikeouts | Runs Allowed",
    "yrfi game": "1st Inning Run | Run in 1st Inning | Run Scored in 1st Inning | A Run in the 1st Inning | Yes Run First Inning",
    "tot i1 game": "1st Inning Total Runs | 1st Inning Total | 1st Inning Runs",
    "yrfi game flip": "No Run in the 1st Inning | No Runs First Inning",
    "tot f5 game": "First 5 Runs | First 5 Total | F5 Total | First 5 Innings Total | First 5 Innings Total Runs | 1st 5 Innings Total",
  },
  "mlb|t|BOS": {
    "r f5": "5 Inning Total | 5 Innings Total | Five Inning Total | F5 Total Runs | Runs in the 1st 5 Innings | Runs First 5 Innings",
    "r i1": "First Inning Total | Runs 1st Inning | Runs in First Inning",
    "r i1 @0.5": "1st Inning Over/Under 0.5 | 1st Inning Over 0.5 Runs | Over 0.5 Runs 1st Inning | Run 1st Inning",
    "r i1 @0.5 flip": "No Run First Inning | No Run 1st Inning",
    "h against": "Total Hits Allowed | Hits Allowed",
  },
  "mlb|t|-": {
    "tot i1 game @0.5": "1st Inning Over/Under 0.5 | 1st Inning Over 0.5 Runs | Over 0.5 Runs 1st Inning",
    "tot f5 game": "5 Inning Total | 5 Innings Total | Five Inning Total | F5 Total Runs",
    "tot i1 game": "First Inning Total",
    "yrfi game": "Run 1st Inning",
    "yrfi game flip": "No Run First Inning | No Run 1st Inning",
  },
  "nfl|p|QB": {
    "ptd": "Passing TD | Pass TD | TDs Thrown | Touchdowns Thrown",
    "miss": "QB Points | Passing TDs (QB) | TD Throws | Passing Touchdown Yards | Passing + Rushing + Receiving TDs | Attempts | Total Attempts | Yards | To Throw a Pick | Pick Six | Anytime Rushing TD | Fumbles + Interceptions | "
      + "Turnovers | Longest Run | Pass + Rush Attempts",
    "rutd": "Rushing Touchdown | Rush TDs",
    "prtd": "Rushing + Passing TDs | Pass TDs + Rush TDs",
    "patt": "Total Pass Attempts | Passes Attempted",
    "cmp": "Passes Completed | Completed Passes | Pass Completion",
    "pyds": "QB Passing Yards | Passing (Yards) | Pass. Yards | Passing Yards Line | Total Passing Yards",
    "ruyds": "Total Rushing Yards",
    "ruyds h1": "Rushing Yards - 1st Half",
    "cmp q1": "Completions 1Q",
    "int": "Interceptions (Yes/No)",
    "int @0.5": "1+ Interceptions | To Throw 1+ Interceptions",
    "int @1.5": "2+ Interceptions",
    "rutd @0.5": "To Score a Rushing TD | To Score a Rushing Touchdown",
    "pry": "Pass Yards + Rush Yards",
    "car": "QB Rush Attempts",
    "atd": "To Score a Touchdown Anytime",
  },
  "nfl|p|WR": {
    "retd": "TD Receptions | Touchdown Receptions | TD Catches | Touchdown Catches | Receiving Touchdown",
    "retd @0.5": "To Catch a TD | To Catch a Touchdown Pass",
    "miss": "QB Passing Yards | Anytime Receiving TD | Catch Yards | Yards per Reception | Receptions + Targets | Receptions & Receiving Yards | Receiving Yards + Receptions | Rushing Yards + Receiving Yards + Passing Yards | All-Purpose Yards | Tackles | "
      + "Kickoff Return Yards | Punt Return Yards | Yards Receiving | Team Receiving Yards | Points | Points Scored | Scorer | TD Scorer (Anytime) | Anytime TD - Yes | To Score a TD (Anytime) | Multi-TD Game | TD in Each Half | "
      + "Game-winning TD",
    "rrtd": "Receiving + Rushing TDs",
    "rec": "Total Receptions",
    "reyds": "Rec. Yards | Rec. Yds | Total Receiving Yards | Reception Yards",
    "rec @0.5": "To Record a Reception",
    "reyds @49.5": "To Record 50+ Receiving Yards",
    "atd": "To Score a Touchdown Anytime | Touchdown Anytime | Anytime TD (incl. OT) | Anytime TD Yes/No | Anytime Touchdown Scorer (incl. OT)",
    "tds @1.5": "2+ Touchdowns Scored | To Score at Least 2 Touchdowns | Multiple TDs | To Score Multiple Touchdowns",
    "atd h1": "TD in 1st Half | 1st Half TD | 1H TD | 1H Anytime TD",
    "atd q1": "1st Quarter TD Scorer",
    "lre": "Longest Reception Yards | Longest Reception (Yards)",
  },
};
/* 1.74.0 (the owner, Dec 23 2026: "can we add ot if the sport has it and also first xm last xm"): what read as `miss` and opens overtime or the game's first or last minutes now (the stretch itself: tests/v174_sx_time_unit.js). Taken out of its
 * key's `miss` and put under the stat; a side's and the game's are two answers, each under its own key. (And a tennis match's 2nd set.) What asks whether there is an overtime, who scores in it or when a goal comes stays a miss. */
for (const [q, want, L] of [['tennis|p|-', 'win s2', '2nd Set Winner'], ['nba|p|G', 'pts g', 'Points in 1st 5 Minutes'], ['nba|p|G', 'pts ot', 'Points OT'], ['nfl|t|NO', 'pts g', 'Points in 1st 5 Minutes'], ['nfl|t|game', 'tot g game', 'Points in 1st 5 Minutes'],
  ['soccer|t|ARS', 'g g @0.5', 'Goal in First 15 Minutes | Goal in the First 10 Minutes'], ['soccer|t|game', 'tot g game @0.5', 'Goal in First 15 Minutes | Goal in the First 10 Minutes']]) for (const mk of L.split(' | ')) { const [sp, k] = q.split('|');
  for (const key of new Set([q, `${sp}|${k}|*`])) { const D = MAP[key]; if (D && D.miss) D.miss = D.miss.split(' | ').filter(x => x !== mk).join(' | '); }
  const D = (MAP[q] ||= {}); D[want] = D[want] ? `${D[want]} | ${mk}` : mk; }
/** What a card asks, its words as tapped: [who (sport, p / t, position or team), market, the words → what opens: the side whose page it is (a team's own
 *  number, a win or a spread), stat, part, against, @line, o / u, np (the card's projection is no number of this stat); or miss]. "Over 1.5 → Over 0.5": the
 *  row's own line, then its safer one, which is the one tapped (the re-check: a safer line of 0.5 is 0.5, never the Yes of "2+ Hits"). "Total Points" filed under one
 *  side opened the game's total past a fixed 150 or 115 points; the re-check drops that number: the card it is opened from counts that side's own. */
const CARDS = `
# 1 the safer line of a who-wins pick
nba t BOS | Moneyline | BOS +5.5 | BOS mar@5.5 o np
nba t BOS | Moneyline | BOS -4.5 | BOS mar@-4.5 o np
nba t BOS | Moneyline | BOS –4.5 | BOS mar@-4.5 o np
nba t BOS | Moneyline | BOS | BOS win@0.5 o
nba t BOS | Moneyline | Celtics to win | BOS win@0.5 o
nba t BOS | Moneyline | Not BOS | BOS win@0.5 u
nba t BOS | Moneyline | BOS won't win | BOS win@0.5 u
nba t BOS | Moneyline | No, BOS | BOS win@0.5 u
nba t BOS | Moneyline | BOS - No | BOS win@0.5 u
nba t BOS | Moneyline | BOS & Over 220.5 | miss
nba t BOS | Moneyline | BOS by 6-10 | miss
nba t BOS | Moneyline | BOS 1st Half | BOS win h1@0.5 o
nba t BOS | BOS to Win | Yes | BOS win@0.5 o
nba t BOS | BOS to Win | No | BOS win@0.5 u
nba t game | LAL to Win | No | LAL win@0.5 u
nfl t NO | Moneyline | NO | NO win@0.5 o
nfl t NO | Moneyline | NO +3.5 | NO mar@3.5 o np
nhl t VGK | Moneyline | VGK +1.5 | VGK mar@1.5 o np
mlb t NYY | Moneyline | NYY -1.5 | NYY mar@-1.5 o np
soccer t ARS | Match Result | ARS | ARS win@0.5 o
soccer t ARS | Match Result | ARS or Draw | dc@0.5 o np
soccer t ARS | Match Result | 1X | ARS win@0.5 u np
soccer t ARS | Match Result | X | drw@0.5 o np
soccer t ARS | Match Result | X2 | dc@0.5 o np
soccer t ARS | Match Result | Draw | drw@0.5 o np
soccer t ARS | Match Result | Not ARS | ARS win@0.5 u
soccer t ARS | Match Result | ARS won't win | ARS win@0.5 u
soccer t ARS | Match Result | ARS +0.5 | ARS mar@0.5 o np
soccer t ARS | Match Result | ARS -1 | ARS mar@-1 o np
soccer t ARS | Match Result | ARS draw no bet | ARS mar@0 o np
soccer t ARS | Draw No Bet | ARS | ARS mar@0 o
soccer t ARS | Draw No Bet | ARS +0.5 | ARS mar@0.5 o
soccer t ARS | Double Chance | ARS or Draw | dc@0.5 o np
ufc t PER | Moneyline | PER | PER win@0.5 o
ufc t PER | Moneyline | Not PER | PER win@0.5 u
ufc t PER | Moneyline | PER by KO/TKO | PER ko@0.5 o
ufc t game | Over 2.5 Rounds | Over 1.5 | PER rds@1.5 o
# 2 the 1st inning's runs
mlb t game | Runs in 1st Inning | Over 1.5 | tot i1@1.5 o
mlb t game | Runs in 1st Inning | Under 1.5 | tot i1@1.5 u
mlb t game | Total Runs in the 1st Inning | Under 1.5 | tot i1@1.5 u
mlb t game | Run in 1st Inning | Over 1.5 | tot i1@1.5 o
mlb t game | Run in 1st Inning | Yes | yrfi@0.5 o
mlb t game | Run in 1st Inning | No | yrfi@0.5 u
mlb t game | YRFI/NRFI | NRFI | yrfi@0.5 u
mlb t game | NRFI | Yes | yrfi@0.5 u
mlb t game | NYY Runs in 1st Inning | Over 0.5 | NYY r i1@0.5 o
mlb t NYY | NYY Runs in 1st Inning | Over 0.5 | NYY r i1@0.5 o
mlb t NYY | NYY to Score a Run in 1st Inning | Yes | NYY r i1@0.5 o
mlb t NYY | NYY to Score a Run in 1st Inning | No | NYY r i1@0.5 u
mlb t game | Run in 1st Inning | NYY Yes | NYY r i1@0.5 o
# 3 the side
soccer t game | Under 0.5 Goals | Under 0.5 | tot@0.5 u
soccer t game | Under 0.5 Goals | Yes | tot@0.5 u
soccer t game | Under 0.5 1st Half Goals | Under 0.5 | tot h1@0.5 u
soccer t game | Under 2.5 Goals | Under 2.5 | tot@2.5 u
soccer t ARS | To Fail to Score | ARS | ARS g@0.5 u
soccer t ARS | ARS Fail to Score | Yes | ARS g@0.5 u
soccer t ARS | ARS Fail to Score | No | ARS g@0.5 o
soccer t ARS | ARS to Score | Yes | ARS g@0.5 o
soccer t ARS | ARS to Score | No | ARS g@0.5 u
# 4 the number tapped before the market's own
nba p G | 25+ Points | 20+ Points | pts@19.5 o
nba p G | 25+ Points | 25+ Points | pts@24.5 o
nba p G | 25+ Points | Over 24.5 | pts@24.5 o
nba p G | 25+ Points | Under 24.5 | pts@24.5 u
nba p G | 25+ Points | 19.5 | pts@19.5 o
nfl p RB | 2+ Touchdowns | 1+ | tds@0.5 o
nfl p RB | 2+ Touchdowns | Yes | tds@1.5 o
nfl p RB | 2+ Touchdowns | Over 0.5 | tds@1.5 o
soccer t game | Over 2.5 Goals | Over 1.5 | tot@1.5 o
soccer t game | Over 2.5 Goals | Yes | tot@2.5 o
soccer t game | Over 2.5 Goals | No | tot@2.5 u
soccer t game | Over 1.5 Goals | Under 3.5 | tot@3.5 u
golf p | Top 10 Finish | Yes | fin@10.5 u np
golf p | Top 10 Finish | Top 20 | fin@20.5 u np
# 5 more words than a win
nba t BOS | Comeback Win | BOS | miss
nba t BOS | Blowout Win | BOS | miss
nba t BOS | Double-Digit Win | BOS | miss
nba t BOS | Wire-to-Wire Win | BOS | miss
nba t BOS | Championship Win | BOS | miss
nfl t NO | Coin Toss Win | NO | miss
nba t BOS | Favorite to Win | BOS | miss
nba t BOS | Underdog to Win | BOS | miss
nhl t VGK | Shutout Win | VGK | miss
soccer t ARS | Clean Sheet Win | ARS | miss
mlb t NYY | F3 Moneyline | NYY | NYY win f3@0.5 o
mlb t NYY | F7 Moneyline | NYY | NYY win f7@0.5 o
mlb t NYY | F5 Moneyline | NYY | NYY win f5@0.5 o
nhl t VGK | 1P Moneyline | VGK | VGK win p1@0.5 o
nhl t VGK | Regular Time Moneyline | VGK | VGK wrg@0.5 o
nhl t VGK | 60 Min Moneyline | VGK | VGK wrg@0.5 o
nhl t VGK | Moneyline (Reg. Time) | VGK | VGK wrg@0.5 o
nhl t VGK | 60 Minute Line | VGK - No | VGK wrg@0.5 u
nhl t game | 3-Way Moneyline | Draw | gto@0.5 o
nhl t game | Regulation Winner | Tie | gto@0.5 o
nhl t game | Will the game go to overtime? | Yes | gto@0.5 o
nhl t game | Overtime | Yes | gto@0.5 o
nhl t game | Overtime | No | gto@0.5 u
nhl t game | Overtime Yes/No | No Overtime | gto@0.5 u
nhl t game | Overtime | Over 0.5 | gto@0.5 o
nhl t game | Overtime | Under 0.5 | gto@0.5 u
nhl t game | Shootout | Yes | gso@0.5 o
nhl t game | Will there be a shootout? | No | gso@0.5 u
nhl t game | No Overtime | Yes | gto@0.5 u
nhl t game | No Overtime | No | gto@0.5 o
nhl t game | Overtime | VGK | miss
nhl t VGK | To Win in Overtime | VGK | miss
nhl t VGK | Shootout Winner | VGK | miss
nba t game | Will there be overtime? | No | gto@0.5 u
nba t game | Overtime | Yes | gto@0.5 o
# 6 a period said short
nhl t game | 1P Total | Over 1.5 | tot p1@1.5 o
nhl t game | Total Goals P1 | Under 1.5 | tot p1@1.5 u
nhl t VGK | 1P Spread | VGK -0.5 | VGK mar p1@-0.5 o
nhl t VGK | P1 Puck Line | VGK +0.5 | VGK mar p1@0.5 o
nhl p C | 1P Shots on Goal | Over 1.5 | sog p1@1.5 o
nhl p C | Shots on Goal P1 | Over 1.5 | sog p1@1.5 o
nhl p C | Points 1P | Over 0.5 | pts p1@0.5 o
nba t BOS | Q-1 Spread | BOS -1.5 | BOS mar q1@-1.5 o
# 7 two parts
nba t BOS | 1st Half Winner & Match Winner | BOS | miss
nba t BOS | 1st Half Winner/Game Winner | BOS | miss
nba p G | Points in the 1st Half and 2nd Half | Over 20.5 | miss
nba t game | Points in the 1st Half and 2nd Half | Over 220.5 | miss
# 8 football's touchdowns
nfl p QB | TD Passes | Over 1.5 | ptd@1.5 o
nfl p QB | Touchdown Passes | Under 1.5 | ptd@1.5 u
nfl p QB | Total TD Passes | Over 1.5 | ptd@1.5 o
nfl p QB | To Throw a Touchdown | Yes | ptd@0.5 o
nfl p QB | To Throw a Touchdown Pass | Yes | ptd@0.5 o
nfl p QB | 2+ TD Passes | Yes | ptd@1.5 o
nfl p QB | To Throw 2+ TDs | Yes | ptd@1.5 o
nfl p WR | Touchdown Receptions | Over 0.5 | retd@0.5 o
nfl p WR | Touchdown Catches | Over 0.5 | retd@0.5 o
nfl p WR | To Catch a TD | Yes | retd@0.5 o
nfl p RB | Scrimmage TDs | Over 0.5 | rrtd@0.5 o
nfl t NO | Passing Touchdowns | Over 1.5 | miss
nfl t NO | Rushing Touchdowns | Over 1.5 | NO rutd@1.5 o
# 9 threes
nba p G | 3 Pointers | Over 2.5 | 3pm@2.5 o
nba p G | 3 Pointers Made | Under 2.5 | 3pm@2.5 u
nba p G | 3+ 3 Pointers | Yes | 3pm@2.5 o
# 10 "Total X" that is no score
nfl p WR | Total Receptions | Over 5.5 | rec@5.5 o
nfl p QB | Total Completions | Over 21.5 | cmp@21.5 o
nfl p QB | Total Pass Yds | Over 250.5 | pyds@250.5 o
nfl p RB | Total Rushing Yds | Over 60.5 | ruyds@60.5 o
nfl t NO | Total Receptions | Over 20.5 | NO rec@20.5 o
nfl t NO | Total Completions | Over 20.5 | miss
nfl t NO | Total Pass Yds | Over 250.5 | NO pyds@250.5 o
nfl t NO | Total Rushing Yds | Over 110.5 | NO ruyds@110.5 o
nhl t VGK | Total Saves | Over 25.5 | VGK sv@25.5 o
soccer t ARS | Total Saves | Over 2.5 | ARS sv@2.5 o
soccer t ARS | Total Passes | Over 450.5 | miss
soccer t ARS | Total Goal Kicks | Over 6.5 | miss
mlb t NYY | Total Bases | Over 13.5 | miss
mlb t NYY | Total RBIs | Over 4.5 | NYY rbi@4.5 o
mlb p SS | Total Bases | Over 1.5 | tb@1.5 o
mlb p SS | Total RBIs | Over 0.5 | rbi@0.5 o
soccer t game | Goals 2-3 | Yes | miss
# 11 sums side by side
nba p G | Points Rebounds | Over 30.5 | pr@30.5 o
nba p G | Points Rebounds Assists | Over 40.5 | pra@40.5 o
mlb p SS | Hits Runs RBIs | Over 1.5 | hrr@1.5 o
# 12 soccer
soccer p F | To Score and Assist | Yes | miss
soccer p F | To Score or Assist | Yes | gpa@0.5 o
soccer p F | Tackles Attempted | Over 1.5 | miss
# 13 whose number
nba t BOS | Game Total | Over 220.5 | tot@220.5 o
nba t BOS | Match Total | Over 220.5 | tot@220.5 o
nba t BOS | Combined Total | Under 220.5 | tot@220.5 u
nba t BOS | Full Game Total | Over 220.5 | tot@220.5 o
nba t BOS | Total Points | Over 220.5 | BOS pts@220.5 o
nba t BOS | Total Points | Over 110.5 | BOS pts@110.5 o
nba t BOS | Total Points | BOS Over 110.5 | BOS pts@110.5 o
soccer t ARS | Total Match Corners | Over 9.5 | tcor@9.5 o
soccer t ARS | Total Corners | Over 5.5 | ARS cor@5.5 o
soccer t game | Total Corners | Over 9.5 | tcor@9.5 o
nba t game | BOS Team Total | Over 110.5 | BOS pts@110.5 o
nba t game | Celtics Total Points | Over 110.5 | BOS pts@110.5 o
nba t game | Lakers Team Total | Under 108.5 | LAL pts@108.5 u
nba t BOS | Opponent Team Total | Under 110.5 | BOS pts against@110.5 u
nba t game | Team Total | Over 110.5 | miss
# 14 tennis
tennis p | Total Games Won | Over 12.5 | gw@12.5 o
tennis p | Player Total Games | Over 12.5 | gw@12.5 o
tennis p | Alcaraz Total Games | Over 12.5 | gw@12.5 o
tennis p | Carlos Alcaraz Total Games | Under 11.5 | gw@11.5 u
tennis p | Alcaraz Total Games | Over 22.5 | miss
tennis p | Total Games | Over 22.5 | tg@22.5 o
tennis p | Total Games | Over 12.5 | miss
tennis p | Match Winner | No | win@0.5 u
# 15 the line lost to its dash, or a word
nba t BOS | Spread | BOS –4.5 | BOS mar@-4.5 o
nba t BOS | Spread | BOS −4.5 | BOS mar@-4.5 o
nba t BOS | Spread | BOS PK | BOS mar@0 o
nba t BOS | Spread | BOS +110.5 | BOS mar@110.5 o
# A, what the panel's own lines write after a count
nba t BOS | BOS Threes (made) | Over 11.5 | BOS 3pm@11.5 o
nba t game | Total Threes (made, both sides) | Over 25.5 | t3pm@25.5 o
nba t BOS | BOS Turnovers (given away) | Under 12.5 | BOS to@12.5 u
nba t BOS | BOS Turnovers (given away) | Over 12.5 → Over 8.5 | BOS to@8.5 o
nfl t KC | KC Sacks (by its defence) | Over 2.5 | KC sack@2.5 o
nfl t KC | KC Touchdowns (scored) | Over 2.5 | KC td@2.5 o
nfl t game | Total Touchdowns (both sides) | Over 5.5 | ttd@5.5 o
mlb t BOS | BOS Strikeouts (by its pitchers) | Over 8.5 | BOS k@8.5 o
# B, a question answered as an over / under of 0.5
golf p | To Miss the Cut | Over 0.5 | mc@0.5 u
golf p | To Miss the Cut | Under 0.5 | mc@0.5 o
golf p | To Miss the Cut | Yes | mc@0.5 u
golf p | To Miss the Cut | No | mc@0.5 o
golf p | To Make the Cut | Over 0.5 | mc@0.5 o
golf p | To Make the Cut | Under 0.5 | mc@0.5 u
golf p | Top 10 Finish | Over 0.5 | fin@10.5 u np
golf p | Top 10 Finish | Under 0.5 | fin@10.5 o np
golf p | Top 10 Finish | Under 10.5 | fin@10.5 u np
golf p | Top 10 Finish | Yes | fin@10.5 u np
golf p | Top 5 | Under 0.5 | fin@5.5 o np
golf p | To Win Outright | Over 0.5 | fin@1.5 u np
golf p | To Win Outright | Under 0.5 | fin@1.5 o np
ufc t game | Fight Not to Go the Distance | Over 0.5 | PER dist@0.5 u
ufc t game | Fight Not to Go the Distance | Under 0.5 | PER dist@0.5 o
ufc t game | Fight to Go the Distance | Over 0.5 | PER dist@0.5 o
ufc t game | Fight to Go the Distance | Under 0.5 | PER dist@0.5 u
soccer t ARS | ARS Fail to Score | Over 0.5 | miss
# C, a safer line of 0.5
soccer t game | Over 1.5 Goals | Over 1.5 → Over 0.5 | tot@0.5 o
soccer t game | Over 2.5 Goals | Yes → Over 0.5 | tot@0.5 o
soccer t game | Over 1.5 1st Half Goals | Over 1.5 → Over 0.5 | tot h1@0.5 o
nhl t game | Over 1.5 Goals 1st Period | Over 1.5 → Over 0.5 | tot p1@0.5 o
mlb t game | Over 1.5 Runs in 1st Inning | Over 1.5 → Over 0.5 | tot i1@0.5 o
soccer t ARS | ARS Over 1.5 Goals | Over 1.5 → Over 0.5 | ARS g@0.5 o
soccer t game | Over 2.5 Goals | ARS over 0.5 | ARS g@0.5 o
soccer t game | Over 2.5 Goals | Over 2.5 → ARS over 0.5 | ARS g@0.5 o
soccer t game | Over 2.5 Goals | Over 0.5 1st Half | tot h1@0.5 o
mlb p SS | 2+ Hits | Over 1.5 → Over 0.5 | h@0.5 o
nfl p RB | 2+ Touchdowns | Over 1.5 → Over 0.5 | tds@0.5 o
nba p G | 3+ Threes | Over 2.5 → Over 0.5 | 3pm@0.5 o
nfl p RB | 2+ Touchdowns | Over 0.5 | tds@1.5 o
soccer t game | Over 2.5 Goals | Over 0.5 | tot@2.5 o
# D, wordings that opened before the 15 items
nba t game | Away Team Total | Over 110.5 | BOS pts@110.5 o
nba t game | Home Team Total | Under 108.5 | LAL pts@108.5 u
nba t LAL | Home Team Total | Over 108.5 | LAL pts@108.5 o
nba t BOS | Main Spread | BOS -4.5 | BOS mar@-4.5 o
nba t BOS | Team Spread | BOS +2.5 | BOS mar@2.5 o
nba t BOS | Spread | BOS to cover -4.5 | BOS mar@-4.5 o
nba t BOS | Spread | BOS covers -4.5 | BOS mar@-4.5 o
nba t BOS | Moneyline | BOS to cover +5.5 | BOS mar@5.5 o np
nba t game | Total Points in Game | Over 220.5 | tot@220.5 o
nba t BOS | Total Points in Game | Over 220.5 | tot@220.5 o
nba t BOS | Total Points by Celtics | Over 110.5 | BOS pts@110.5 o
nba t game | Total Points by Celtics | Over 110.5 | BOS pts@110.5 o
soccer t game | Both Teams to Score | Both Teams to Score - Yes | btts@0.5 o
soccer t game | Both Teams to Score | BTTS - No | btts@0.5 u
soccer t game | Both Teams to Score | Over 0.5 | btts@0.5 o
soccer t game | BTTS - Yes | No | btts@0.5 u
soccer t ARS | Match Result | ARS (Draw No Bet) | ARS mar@0 o np
wnba t LVA | Moneyline | Aces | LVA win@0.5 o
wnba t LVA | Moneyline | Aces +4.5 | LVA mar@4.5 o np
wnba t LVA | Aces Team Total | Over 82.5 | LVA pts@82.5 o
wnba t game | Aces Total Points | Over 82.5 | LVA pts@82.5 o
mlb t NYY | First 5 Handicap | NYY -0.5 | NYY mar f5@-0.5 o
mlb t NYY | First 5 Point Spread | NYY +0.5 | NYY mar f5@0.5 o
nba p G | Rebounds (Total) | Over 9.5 | reb@9.5 o
# E, words that ask something else than the market
soccer t game | Both Teams to Score | Over 1.5 Goals | miss
soccer t game | Both Teams to Score | Yes → Over 1.5 Goals | miss
soccer t game | Both Teams to Score | No → Under 3.5 Goals | miss
soccer t game | Both Teams to Score | Yes → Over 0.5 | miss
soccer t game | Both Teams to Score | Yes or Over 2.5 | miss
soccer t game | Both Teams to Score | ARS to score | miss
soccer t game | Total Goals | 2-3 goals | miss
soccer t game | Total Goals | 2 – 3 | miss
soccer t game | Total Goals | Exactly 2 | miss
soccer t game | Total Goals | Even | miss
soccer t game | Over 2.5 Goals | 2-3 goals | miss
soccer t game | Total Goals | ARS | miss
nba t game | Total Points | BOS -4.5 | miss
nba t game | Game Total | BOS -4.5 | miss
soccer t game | Match Goals | ARS Over 1.5 | ARS g@1.5 o
soccer t game | Match Goals | ARS Over 1.5 1st Half | ARS g h1@1.5 o
nba t game | Game Total | BOS Over 105.5 | BOS pts@105.5 o
nba t game | Game Total | Over 220.5 → BOS Over 105.5 | BOS pts@105.5 o
soccer t game | Total Corners | ARS Over 4.5 | ARS cor@4.5 o
soccer t game | Total Corners | ARS most corners | miss
soccer t ARS | Total Corners | ARS most corners | miss
soccer t game | Total Corners | Over 3.5 cards | miss
soccer t game | Total Corners | Over 9.5 corners | tcor@9.5 o
nba t BOS | 1st Half & Full Game Winner | BOS | miss
nba t game | Total Points | o209.5 | tot@209.5 o
nba t game | Total Points | Over 220.5 incl. OT | tot@220.5 o
nba t game | Total Threes | Over 25.5 3-pointers | t3pm@25.5 o
nba t game | Total Threes | Over 25.5 threes made | t3pm@25.5 o
nba t BOS | BOS Team Total | BOS 110.5 over | BOS pts@110.5 o
soccer t game | Total Goals | Under-2.5 | tot@2.5 u
nba t game | Over/Under | Over/Under: Over 220.5 | tot@220.5 o
nba t BOS | BOS Team Total | BOS U 110.5 | BOS pts@110.5 u
nba t game | Total Points | BOS U 110.5 | BOS pts@110.5 u
nba t BOS | BOS Team Total | Less than 110.5 | miss
nba t BOS | BOS Team Total | BOS 110+ points | BOS pts@109.5 o
soccer t game | Total Goals | Under 2.5 total match goals | tot@2.5 u
soccer t game | Total Cards | Over 4.5 yellow cards | miss
nba t game | Total Points | Over 220.5 and 110.5 | miss
nba t game | Total Points | Over 220.5 (inc. OT) | tot@220.5 o
soccer t ARS | Draw No Bet | ARS 1st Half | ARS mar h1@0 o
soccer t ARS | Clean Sheet | ARS clean sheet - No | ARS cs@null u
soccer t game | Total Goals | Over 2.5 goals in regulation | miss
nba t game | Total Points | Over 209.5 total points | tot@209.5 o
nba t BOS | Team Total | BOS Team Total Over 110.5 | BOS pts@110.5 o
# F, the cheap ones
nba p G | Score 25+ Points | Yes | pts@24.5 o
nba p G | K. Duarte Points | Over 20.5 | pts@20.5 o
nba p G | K Duarte Rebounds | Under 6.5 | reb@6.5 u
nba p G | 3s Made | Over 2.5 | 3pm@2.5 o
nfl p LB | Tackles + Assists (Combined) | Over 6.5 | tkl@6.5 o
nfl p RB | Longest Rush (Yards) | Over 14.5 | lru@14.5 o
nhl t VGK | Puckline | VGK -1.5 | VGK mar@-1.5 o
mlb t NYY | Runline | NYY +1.5 | NYY mar@1.5 o
mlb t NYY | First 5 Team Total | Over 2.5 | NYY r f5@2.5 o
nba t game | BOS Over/Under | Over 110.5 | BOS pts@110.5 o
nba t BOS | H2H | BOS | BOS win@0.5 o
nba t BOS | Winning Team | BOS | BOS win@0.5 o
tennis p | Match Total Games | Over 22.5 | tg@22.5 o
# D, a line under 0 keeps its minus (the last check), and overtime said to be in the count
golf p - | Score to Par | Under -8.5 | tp@-8.5 u
golf p - | Score to Par | Over -2.5 | tp@-2.5 o
golf p - | Score to Par | Under -9.5 → Under -6.5 | tp@-6.5 u
golf p - | Score to Par | Under −8.5 | tp@-8.5 u
nhl p C | Plus/Minus | Over -0.5 | pm@-0.5 o
nhl p C | Plus/Minus | Under -1.5 | pm@-1.5 u
nfl p QB | Rushing Yards | Over -0.5 | ruyds@-0.5 o
nba p G | Points (OT included) | Over 20.5 | pts@20.5 o
nba t game | Total Points (OT Included) | Over 220.5 | tot@220.5 o
nba t game | Total Points | Over 220.5 (includes OT) | tot@220.5 o
nhl t VGK | Moneyline (OT included) | VGK | VGK win@0.5 o
# G, whose total: the card's, whatever the line
nba t BOS | Total Points | Over 151.5 | BOS pts@151.5 o
nba t BOS | Total Points | Over 149.5 → Over 151.5 | BOS pts@151.5 o
nba t BOS | Total Points | Under 220.5 | BOS pts@220.5 u
wnba t LVA | Total Points | Under 112.5 → Under 119.5 | LVA pts@119.5 u
nba t BOS | Over/Under | Over 220.5 | BOS pts@220.5 o
soccer t ARS | Total Goals in the Match | Over 2.5 | tot@2.5 o
nba t game | Total Points | Over 220.5 | tot@220.5 o
`;
/* 1.74.0 (#58–#64: the offensive rebounds, paint points, first downs, chances created, a goalie's save % … that had no stat here): what read as `miss` and opens a stat now, by whom it is asked of. A wording is taken out of its key's `miss` and
 * put under the stat; where a side's and the game's are two answers, each stands under its own key. */
const NEW174 = [
  ['nhl|p|G', 'svp', 'Save %'], ['nhl|p|G', 'sa', 'Shots Faced'], ['mlb|p|SP', 'hra', 'Home Runs Allowed | HR Allowed'], ['soccer|p|M', 'cc', 'Chances Created'], ['soccer|p|G', 'cs', 'Clean Sheet | To Keep a Clean Sheet'],
  ['tennis|p|-', 'gmar', 'Game Spread | Games Handicap | Handicap Games'], ['tennis|p|-', 'tb', 'Tie Break in Match'], ['golf|p|-', 'st', 'Strokes'], ['ufc|p|-', 'ko', 'To Win by KO/TKO'], ['ufc|p|-', 'sub', 'To Win by Submission'], ['ufc|p|-', 'dec', 'Win by Decision'],
  ['nba|t|BOS', 'pip', 'Points in the Paint'], ['nba|t|BOS', 'fbp', 'Fast Break Points'], ['nba|t|BOS', 'pf', 'Total Fouls'], ['nba|t|BOS', 'oreb', 'Offensive Rebounds'], ['nba|t|game', 'miss', 'Points in the Paint | Fast Break Points | Total Fouls | Offensive Rebounds'],
  ['nba|t|game', 'tast game', 'Total Assists'], ['nba|t|game', 'tstl game', 'Total Steals'], ['nba|t|game', 'tblk game', 'Total Blocks'],
  ['soccer|t|ARS', 'sh', 'Team Shots | Shots | Total Shots'], ['soccer|t|game', 'miss', 'Team Shots'], ['soccer|t|game', 'tsh game', 'Shots | Total Shots'], ['soccer|t|*', 'tsh game', 'Total Match Shots'], ['soccer|t|*', 'tsot game', 'Match Shots on Target'], ['soccer|t|*', 'sh', 'Arsenal Shots'],
  ['soccer|t|game', 'tsot game', 'Shots on Target | Total Shots on Target'], ['soccer|t|-', 'tsot game @8.5', 'Total Shots on Target Over 8.5'],
  ['nfl|t|NO', 'intd', 'Interceptions | Total Interceptions'], ['nfl|t|NO', 'fd', 'First Downs'], ['nfl|t|NO', 'pty', 'Penalties'], ['nfl|t|game', 'miss', 'Interceptions | Total Interceptions | First Downs | Penalties'],
  ['nfl|t|*', 'tsack game', 'Total Sacks (both teams)'], ['nfl|t|game', 'tsack game', 'Total Sacks | Sacks'], ['nfl|t|game', 'tto game', 'Total Turnovers | Turnovers'],
  ['nhl|t|game', 'thits game', 'Hits | Total Hits'], ['nhl|t|game', 'tblks game', 'Blocked Shots | Total Blocked Shots'], ['nhl|t|game', 'tpim game', 'Penalty Minutes | Total Penalty Minutes'],
  ['mlb|t|NYY', 'hr', 'Home Runs | Total Home Runs | HRs | Team Home Runs'], ['mlb|t|game', 'thr game', 'Home Runs | Total Home Runs | HRs'], ['mlb|t|NYY', 'sb', 'Stolen Bases'], ['mlb|t|NYY', 'bb', 'Walks'], ['mlb|t|game', 'miss', 'Team Home Runs | Stolen Bases | Walks'],
  ['mlb|t|game', 'th game', 'Hits | Total Hits'], ['mlb|t|game', 'tk game', 'Strikeouts | Total Strikeouts'],
];
for (const [q, want, L] of NEW174) for (const mk of L.split(' | ')) { const [sp, k, o] = q.split('|');
  if (want !== 'miss') for (const key of new Set([q, `${sp}|${k}|*`])) { const D = MAP[key]; if (D && D.miss) D.miss = D.miss.split(' | ').filter(x => x !== mk).join(' | '); }
  const D = (MAP[q] ||= {}); D[want] = D[want] ? `${D[want]} | ${mk}` : mk; }
/* 1.74.0, the shoot-outs (the owner, Dec 23 2026: "Lets also add shootout stats for teams"): how a game ends is a number of a side's games now — whether it goes to overtime, whether a shoot-out settles it, hockey's 60-minute win —, so these
 * open it. Who wins there, who scores in it, a total of regulation alone, a shutout: still no stat here is that. */
for (const [q, want, L] of [['mlb|t|*', 'gto game', 'Extra Innings | Will there be extra innings? | Will the game go to extra innings?'], ['nba|t|*', 'gto game', 'Overtime | Will there be overtime? | Go to Overtime | Overtime Yes/No | Game goes to OT'], ['nfl|t|*', 'gto game', 'Will There Be Overtime'], ['nhl|t|*', 'gto game', 'Overtime | Game to Go to Overtime | OT Yes/No | Will the game go to overtime? | Overtime or Shootout | OT/SO'],
  ['nhl|t|*', 'gso game', 'Shootout | Shoot-Out Yes / No | Will there be a shootout? | Game decided by a Shootout'], ['nhl|t|*', 'wrg game', 'Moneyline (Regulation) | To Win in Regulation | 60 Minute Line | 60-Minute Winner | 60 Min ML | Regulation Winner | Regulation Line | 3-Way Moneyline | Regular Time Moneyline | Moneyline (Reg. Time)'],
  ['nhl|t|*', 'miss', 'Shootout Winner | Win in a Shootout | Win in Overtime or Shootout | Overtime Winner | First Goal in Overtime | Regulation Total | Regulation Tie | 2nd Overtime | Penalty Shootout'], ['nba|t|*', 'miss', 'Shootout | Overtime Winner | Double Overtime | Highest Scoring Overtime'], ['soccer|t|*', 'miss', 'Shootout | Overtime']]) for (const mk of L.split(' | ')) {
  const D = (MAP[q] ||= {}); if (want !== 'miss' && D.miss) D.miss = D.miss.split(' | ').filter(x => x !== mk).join(' | '); D[want] = D[want] ? `${D[want]} | ${mk}` : mk; }
/* (feedback batch, Dec 27 2026: a side's box numbers and a baseball player's by the part of the game, and who had the game's first goal, touchdown or basket, are pages now: these wordings open them, where they opened none) */
const NEWE2 = [['nhl|p|C', 'fsc', 'First Goal Scorer'], ['nhl|p|C', 'pim p1', 'Penalty Minutes 1st Period'], ['nhl|t|BOS', 'sog p1', '1st Period Shots on Goal | 1P SOG'], ['nhl|t|game', 'tsog p1 game', '1st Period Shots on Goal | 1P SOG'], ['soccer|p|M', 'fsc', 'First Goalscorer'], ['soccer|t|ARS', 'sot h1', 'Team Shots On Target 1st Half'], ['soccer|t|game', 'miss', 'Team Shots On Target 1st Half'],
  ['mlb|p|SS', 'h i1', 'Hits 1st Inning | Hit in 1st Inning'], ['mlb|p|SS', 'h f5', 'F5 Hits | Hits 1st 5 Innings'], ['mlb|p|SS', 'hr i1', 'Home Run in 1st Inning'], ['mlb|p|SP', 'k i1', 'Strikeouts in 1st Inning'], ['mlb|p|SP', 'k f5', 'F5 Strikeouts'], ['golf|p|-', 'tp r1', 'Round 1 Score to Par'],
  ['nfl|t|NO', 'td h1', 'Total Touchdowns 1st Half | 1st Half Touchdowns'], ['nfl|t|game', 'ttd h1 game', 'Total Touchdowns 1st Half | 1st Half Touchdowns'], ['nba|p|G', 'fsc', 'First Basket | First Field Goal | First Basket Scorer'], ['nfl|p|WR', 'fsc', 'First TD Scorer | First TD | First Touchdown Scorer']];
for (const [q, want, L] of NEWE2) for (const mk of L.split(' | ')) { for (const key of new Set([q, `${q.split('|').slice(0, 2).join('|')}|*`])) { const D = MAP[key]; if (D && D.miss) D.miss = D.miss.split(' | ').filter(x => x !== mk).join(' | '); } const D = (MAP[q] ||= {}); D[want] = D[want] ? `${D[want]} | ${mk}` : mk; }
/* (1.88.0, soccer: fouls, fouls drawn, offsides, a side's saves and corners by the half are pages now) */
const NEW188S = [['soccer|p|M', 'fls', 'Fouls | Fouls Committed'], ['soccer|p|M', 'fld', 'Fouls Won | To Be Fouled'], ['soccer|p|M', 'off', 'Offsides'], ['soccer|p|F', 'fls @0.5', '1+ Fouls'], ['soccer|p|F', 'shh', 'Headed Shots'], ['soccer|p|F', 'sho', 'Shots Outside the Box'],
  ['soccer|t|ARS', 'cor h1', '1st Half Corners | Total Corners 1st Half | Corners 1H'], ['soccer|t|game', 'tcor h1 game', '1st Half Corners | Total Corners 1st Half | Corners 1H | HT Corners'], ['soccer|t|ARS', 'cor h2', '2nd Half Corners'], ['soccer|t|game', 'tcor h2 game', '2nd Half Corners'],
  ['soccer|t|ARS', 'fls', 'Fouls | Total Fouls'], ['soccer|t|game', 'tfls game', 'Fouls | Total Fouls'], ['soccer|t|ARS', 'off', 'Offsides'], ['soccer|t|game', 'toff game', 'Offsides'], ['soccer|t|ARS', 'sv', 'Saves'], ['soccer|t|game', 'miss', 'Saves']];
for (const [q, want, L] of NEW188S) for (const mk of L.split(' | ')) { if (want !== 'miss') for (const key of new Set([q, `${q.split('|').slice(0, 2).join('|')}|*`])) { const D = MAP[key]; if (D && D.miss) D.miss = D.miss.split(' | ').filter(x => x !== mk).join(' | '); } const D = (MAP[q] ||= {}); D[want] = D[want] ? `${D[want]} | ${mk}` : mk; }
/* (1.88.0: football's downs, trips inside the 20, fouls' yards and what a defence does are a side's numbers now, and a passer's sacks taken his) */
for (const [q, want, L] of [['nfl|t|NO', 'ptyyds', 'Penalty Yards'], ['nfl|t|NO', 'd3m', 'Third Down Conversions'], ['nfl|t|NO', 'tfl', 'Tackles for Loss'], ['nfl|t|NO', 'rzm', 'Red Zone TDs'], ['nfl|t|NO', 'top', 'Time of Possession'], ['nfl|t|game', 'tfd game', 'First Downs'], ['nfl|t|game', 'miss', 'Penalty Yards | Third Down Conversions | Tackles for Loss | Red Zone TDs | Time of Possession'], ['nfl|p|QB', 'skt', 'Sacks Taken']]) for (const mk of L.split(' | ')) { for (const key of new Set([q, `${q.split('|').slice(0, 2).join('|')}|*`])) { const D = MAP[key]; if (D && D.miss) D.miss = D.miss.split(' | ').filter(x => x !== mk).join(' | '); } const D = (MAP[q] ||= {}); D[want] = D[want] ? `${D[want]} | ${mk}` : mk; }
/* (1.88.0, a period for every number: a man-up point, a goalie's and a side's counts, every inning, a time at bat: stats of ours now) */
const NEW188 = [['nhl|p|C', 'ppp', 'PP Points | Powerplay Points | Power Play Points | Power Play Point'], ['nhl|p|C', 'shg', 'Shorthanded Goal'], ['nhl|t|VGK', 'fow', 'Faceoffs Won'], ['nhl|t|VGK', 'ppo', 'Power Plays | Power Play Opportunities'], ['nhl|t|VGK', 'sv', 'Saves | Total Saves'], ['nhl|t|VGK', 'tka', 'Takeaways'], ['nhl|t|VGK', 'gva', 'Giveaways'],
  ['nhl|t|game', 'miss', 'Faceoffs Won | Power Plays | Power Play Opportunities | Saves | Total Saves | Takeaways | Giveaways'], ['mlb|p|SS', 'ab', 'At Bats'], ['mlb|p|SP', 'ra', 'Runs Allowed'], ['mlb|p|SP', 'bf', 'Batters Faced'], ['mlb|t|BOS', 'r i5', 'Runs in 5th Inning'], ['mlb|t|game', 'tot i5 game', 'Runs in 5th Inning'], ['mlb|t|BOS', 'r i2 @0.5', '2nd Inning Run | Run in 2nd Inning'], ['mlb|t|game', 'tot i2 game @0.5', '2nd Inning Run | Run in 2nd Inning'],
  ['mlb|t|BOS', 'r i9', 'Runs in 9th Inning'], ['mlb|t|game', 'tot i9 game', 'Runs in 9th Inning'], ['mlb|t|BOS', 'rbi', 'Total RBIs'], ['mlb|t|BOS', 'lob', 'Left on Base'], ['mlb|t|game', 'miss', 'Total RBIs | Left on Base']];
for (const [q, want, L] of NEW188) for (const mk of L.split(' | ')) { for (const key of new Set([q, `${q.split('|').slice(0, 2).join('|')}|*`])) { const D = MAP[key]; if (D && D.miss) D.miss = D.miss.split(' | ').filter(x => x !== mk).join(' | '); } const D = (MAP[q] ||= {}); D[want] = D[want] ? `${D[want]} | ${mk}` : mk; }
/* (1.96.0: what the apps ask, as they word it: who has the last one and a side's first, who is first to so many points, a win by so many, a double chance, a draw, the first three and seven innings, what a football side's men add up to. Where a wording has one page for a side and another for the game, or none for one of them, both are said) */
const NEW196 = [['nba|p|G', '2pa', 'Two Point Field Goals Attempted | 2-Point Attempts'], ['nba|t|*', 'r20 game', 'Race to 20 | First to 20 Points | First Team to Score 20'], ['nba|t|*', 'rc10 game', 'Race to 10 Points'], ['nba|t|*', 'rc15 game', 'First to 15 Points'], ['nba|t|*', 'mar game @-9.5', 'To Win by 10+ | Win by 10+ Points'], ['nba|t|*', 'mar game @-10.5', 'BOS to Win by 11+'], ['nba|t|*', 'wm1-5 game', 'To Win by 1-5 | To Win by 1-5 Points'], ['nba|t|*', 'wm6-10 game', 'Win by 6-10'],
  ['nhl|p|C', 'lsc', 'Last Goal Scorer'], ['nhl|p|C', 'fsc', '1st Goal'], ['nhl|t|*', 'btts game', 'Both Teams to Score'], ['nhl|t|*', 'btts p1 game', 'Both Teams to Score 1st Period'], ['nhl|t|*', 'fst game', 'First Goal | First Team to Score'],
  ['mlb|p|SS', 'fhr', 'First Home Run | To Hit First Home Run'], ['mlb|t|BOS', 'r f3', 'First 3 Innings Total | F3 Total'], ['mlb|t|game', 'tot f3 game', 'First 3 Innings Total | F3 Total | First 3 Total'], ['mlb|t|BOS', 'r f7', 'First 7 Innings Total | F7 Total | Total Runs 7 Innings'], ['mlb|t|game', 'tot f7 game', 'First 7 Innings Total | F7 Total | Total Runs 7 Innings | First 7 Runs'], ['mlb|t|*', 'win f3 game', 'F3 Moneyline'], ['mlb|t|*', 'win f7 game', 'F7 Moneyline'], ['mlb|t|*', 'fst game', 'First to Score'],
  ['soccer|p|M', 'fsc', '1st Goalscorer'], ['soccer|p|M', 'lsc', 'Last Goalscorer'], ['soccer|p|M', 'rdc', 'Red Card | To Be Sent Off'], ['soccer|p|F', 'gpa @0.5', 'Score or Assist'], ['soccer|t|*', 'dc game', 'Double Chance'], ['soccer|t|*', 'dc h1 game', '1st Half Double Chance'], ['soccer|t|*', 'drw game', 'Draw | Match to End in a Draw'], ['soccer|t|*', 'fst game', 'To Score First | First Goal | First Team to Score'], ['soccer|t|*', 'mar game @-1.5', 'Win by 2+ Goals'],
  ['tennis|p|-', 'smar', 'Set Spread'], ['tennis|p|-', 'tbs', 'Total Tiebreaks'], ['golf|p|-', 'mc', 'To Make Cut'], ['golf|p|-', 'bob', 'Birdies or Better'], ['golf|p|-', 'bow', 'Bogeys or Worse'], ['golf|p|-', 'bird', 'Birdies Made'], ['ufc|p|-', 'itd', 'Inside the Distance | To Win Inside the Distance'], ['ufc|p|-', 'fin r1', 'Fight Ends in Round 1'],
  ['nfl|p|QB', 'prrt', 'Passing + Rushing + Receiving TDs'], ['nfl|t|NO', 'fgm', 'Total Field Goals | Total Field Goals Made | Team Field Goals | Field Goals Made'], ['nfl|t|game', 'tfgm game', 'Total Field Goals | Total Field Goals Made | Field Goals Made'], ['nfl|t|*', 'fst game', 'First to Score'], ['nfl|t|*', 'rc10 game', 'Race to 10 Points'], ['nfl|t|NO', 'rutd', 'Rushing Touchdowns'], ['nfl|t|NO', 'rec', 'Total Receptions'], ['nfl|t|NO', 'to against', 'Turnovers Forced | Forced Turnovers'], ['nfl|t|NO', 'fd', 'Total 1st Downs'], ['nfl|t|game', 'tfd game', 'Total 1st Downs'],
  ['nfl|t|game', 'miss', 'Team Field Goals | Rushing Touchdowns | Total Receptions | Turnovers Forced | Forced Turnovers']];
for (const [q, want, L] of NEW196) for (const mk of L.split(' | ')) { if (want !== 'miss') for (const key of new Set([q, `${q.split('|').slice(0, 2).join('|')}|*`])) { const D = MAP[key]; if (D && D.miss) D.miss = D.miss.split(' | ').filter(x => x !== mk).join(' | '); } const D = (MAP[q] ||= {}); D[want] = D[want] ? `${D[want]} | ${mk}` : mk; }
for (const D of Object.values(MAP)) if (D.miss === '') delete D.miss;
module.exports = { TEAMS, MAP, CARDS };
