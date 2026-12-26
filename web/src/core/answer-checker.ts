/**
 * One checker for every typed answer, so the same sentence gets the same verdict everywhere.
 *
 * It knows which differences do not matter (case, punctuation, short forms, British or American spelling,
 * numbers in words or digits, the order of an if/when clause) and never hides one that does: a missing "-s"
 * is the whole point of many exercises. It compares with known answers. It does not judge free writing.
 */

export type Verdict =
  | 'empty'
  | 'right'
  /** Right, apart from a slip in a word that was already printed in the question. A slip that makes another word is 'close'. */
  | 'spelling'
  /** The question typed again. */
  | 'unchanged'
  /** On the right sentence, with something to fix. */
  | 'close'
  /** A different sentence, so a word-by-word comparison would only mislead. */
  | 'other';

export interface DiffPart { type: 'same' | 'remove' | 'add'; text: string }

export interface CheckResult {
  verdict: Verdict;
  /** The accepted answer nearest to what was typed. */
  target: string;
  diff: DiffPart[];
  /** The slip, for 'spelling'. */
  typo?: { typed: string; correct: string };
  /** Structures found in both the typed sentence and the model answer (keys of STRUCTURES). */
  structures: StructureId[];
}

const SPELLING: Record<string, string> = {
  mom: 'mum', color: 'colour', colors: 'colours', favorite: 'favourite', neighbor: 'neighbour', neighbors: 'neighbours',
  neighborhood: 'neighbourhood', center: 'centre', theater: 'theatre', traveling: 'travelling', traveled: 'travelled',
  canceled: 'cancelled', canceling: 'cancelling', organize: 'organise', organized: 'organised', realize: 'realise',
  realized: 'realised', recognize: 'recognise', recognized: 'recognised', apologize: 'apologise', apologized: 'apologised',
  gray: 'grey', learned: 'learnt', dreamed: 'dreamt', burned: 'burnt', program: 'programme', practicing: 'practising',
  skeptical: 'sceptical', endeavors: 'endeavours', license: 'licence', ok: 'okay', behavior: 'behaviour',
};

const NUMBERS: Record<string, string> = {};
'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'
  .split(' ').forEach((word, n) => { NUMBERS[n] = word; });
'thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((word, i) => { NUMBERS[(i + 3) * 10] = word; });
for (const tens of [20, 30, 40, 50, 60, 70, 80, 90]) for (let n = 1; n < 10; n++) NUMBERS[tens + n] = `${NUMBERS[tens]} ${NUMBERS[n]}`;

/** Lower case, plain quotes, no punctuation, one space between words. Apostrophes and digits like 7:30 stay. */
export function plainText(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[’‘`´]/g, "'")
    .toLowerCase()
    .replace(/(\d)[:.](\d)/g, '$1:$2')
    .replace(/(^|\s)'+|'+(?=\s|[.,!?;:]|$)/g, '$1')
    .replace(/[^\p{L}\p{N}':\s]|:(?!\d)/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every reading of a sentence once short forms are written out: "he'd" may be "he had" or "he would". */
function readings(text: string): string[] {
  const base = plainText(text)
    .replace(/\bcan't\b|\bcannot\b/g, 'can not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bshan't\b/g, 'shall not')
    .replace(/n't\b/g, ' not')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\blet's\b/g, 'let us')
    .replace(/'ll\b/g, ' will').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have')
    .split(' ')
    .map(word => NUMBERS[word] ?? SPELLING[word] ?? word)
    .join(' ');
  let out = [base];
  for (let i = 0; i < 4 && out.some(s => /'[sd]\b/.test(s)); i++) {
    out = out.flatMap(s => {
      if (/'d\b/.test(s)) return [s.replace(/'d\b/, ' would'), s.replace(/'d\b/, ' had')];
      if (/'s\b/.test(s)) return [s.replace(/'s\b/, ' is'), s.replace(/'s\b/, ' has'), s.replace(/'s\b/, '§')];
      return [s];
    });
  }
  // "Don't you" and "do you not" are the same question
  return Array.from(new Set(out.map(s => s.replace(/\b(do|does|did|is|are|was|were|can|could|will|would|should|have|has|had) not (i|you|he|she|it|we|they)\b/g, '$1 $2 not'))));
}

export function sameText(a: string, b: string): boolean {
  const left = readings(a);
  const right = new Set(readings(b));
  return left[0] !== '' && left.some(s => right.has(s));
}

const CLAUSE = 'if|when|unless|because|although|though|even though|while|before|after|until|as soon as|by the time|as long as|even if|once';

/** "(that)" in a model answer may be left out, and an if/when clause may stand first or last. */
function expand(target: string): string[] {
  const forms = /\([^)]+\)/.test(target)
    ? [target.replace(/\s*\([^)]+\)/g, ''), target.replace(/[()]/g, '')]
    : [target];
  return forms.flatMap(form => {
    const end = form.match(/[.!?]+$/)?.[0] ?? '';
    const body = form.slice(0, form.length - end.length);
    const first = body.match(new RegExp(`^(${CLAUSE})\\s([^,]+),\\s([^,]+)$`, 'i'));
    if (first) return [form, `${first[3]} ${first[1].toLowerCase()} ${first[2]}${end}`];
    const last = body.match(new RegExp(`^([^,]+?)\\s(${CLAUSE})\\s([^,]+)$`, 'i'));
    // Two joining words in one sentence can be cut in the wrong place, so leave those alone
    if (last && !new RegExp(`\\b(${CLAUSE})\\b`, 'i').test(last[3])) return [form, `${last[2]} ${last[3]}, ${last[1]}${end}`];
    return [form];
  });
}

export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let before: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Two swapped letters ("freind") count as one slip
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = prev;
    prev = row;
  }
  return prev[b.length];
}

/** Endings carry grammar, so "walk" for "walked" is never a slip of the finger. */
function onlyEndingDiffers(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  let same = 0;
  while (same < short.length && short[same] === long[same]) same++;
  return same >= short.length - 1;
}

/**
 * Everyday words one letter away from a word in our exercises ("came" for "come", "then" for "than"), with irregular
 * verb forms and a few wrong ones ("brang", "wifes"). Typing one of these is a wrong word, not a slip of the finger.
 * Rare words ("abut" for "about") and British or American spellings of the same word are left out on purpose.
 */
const OTHER_WORDS = new Set(`
aback able aboard abuses advise afoot ages ahead aid aiding aids air alight alights alike alive all along aloud alter amiss among and anew ants any
apart applies arch arise arised arisen arising arm arose art asleep ate await awaiting awake awoke back backs bail bails bait baiting bake baking bald
balk ball ballet band bang bank bans barely baring bark barn barrow base bases batch bath batter bays beach beached bead beak beam beams bean bear
beard bears beast beat beaten beater beating became become been beet began begin begun being bell bellow belt bench bend bent best bets bids bike bill
bind bit bite bitter black blacks bland blank blast bleach bleak bled bleed blew bling block blow blower blown boat bold bond bone bones bong book
booked booking books boom booms boot booted booth boots bore bores boring borne bother bought bound bout bower bowls brace brain brained braised brake
brand brang brawn breach bread break bred breed bridge bright bring broads broils broke brook brooks broom broth brought brung buck budge build built
bull bummer bunch bunk buoy burn burrow burst bury bushes bust busts butter buy buys cable cafe cage cages cake cakes calf call caller calling calmed
came cane canes cape capes card care cared cares carried cart carter carts case cases cast caste casted cat catch catching cater caught cause cave
caved caves cease cell cent certainty chair changer chanted charged charmer charter chase chat cheat cheep choked choking choose chop chopping chose
clams clan claps clarity clashed clashes clauses claws clay cleanly clearing click cling cloak clone close cloud clove cloves clown clung coast coat
code coding coke cold cole colt combing come concept cone contact contract contrast convert cook cooked cooking cooks cooled cooling cope coping cord
cords core cork corks corn cost cots could counties coup cove cover cower crates creak creases creep crept crest crook crooked cropped crowing crown
crushed crying cull culled cure curry curse curved dads dame dames damn dark darn dart dashed date dated dating dawn dead deal deals dealt dear dearly
dears decay deck decks decrees deed deer deft defuse dent deport derive desk despise dice dies dig dime dine diner ding dirt dish disks dive dived
diver dives diving dock doer does doing doll done donor doodle doom dope doping dose doses dots dove doves down drain drained draining drank draught
draw drawn dread drew drink drip dripped drive driven driver drooped drove drown drunk drying dual duck duel dug dull dune dust dwell dying each ear
earn earned earning ears ease easing east eat eater eight eights election end envoy est ether even ever every excise excised exited exiting fable fade
fail failing fainted fair fake fakes fall fame fames fang farm farther fast fat fate fear fears feast feat feather fed fee feed feel feet fell fellow
felt fend fever fiend fiends fight fights file filed fill filling find fine fined fins fire fired firm fish fist fitness five flail fled flee flew
flights fling float flock flood flour flower flung fly flying foam foil foils fold fond font food foot foray ford fore forgave forget forgive forgot
fork forked forks form fort fought found four fours foxes frail freak freeze fridge fright fringe from frost frown froze frying fudge fuel full fund
fur fused fuses fusing gable gain gained gaining gale game games gang gape gate gather gaunt gave gaze gear gears geese gene get gift give giver gives
giving gland glass glasses glean gleaning glove gloved gloves glowing goad goat gods goes going gold gong good goof goose gore gores got gown gowns
grade grain grandpa grape grate grave graze greet grew grind grip groom ground grow growling grown gruel guilt gull gust guts gutting had hail hale
hall halted halve hand hang hard harden hare hark harm has hash haste hat hatch hatching hate hating hatred haul haunt have having haze hazy head
heady heals heap heaps hear heard hears hearth heat heated heath heather heating heave heaving heck heel height heir held hell hem hen herd here hey
hid hide hiding hike hill hind hire hired his hither hive hives hoard hold hole home homing hone honey hood hoof hook hooked hooking hooks hoot hop
hope hopping hops horn horse hose host hostel hostels hound hour hours hove hovel hover hull hunch hung hunt hunts huts ice ill inner jack jacks jade
jail jest jets jingle jive jogs joke joys just keel keels keen keep kept kick kill kind kinds kiss kissed kneel knelt knew knifes knight know known
labs lace laces lack lacy lads lady lags laid lain lair lake lakes lame land lane laps laser lashed lass last latch late later lather latter launch
lawn laws lay layer layers laying lead leading leaking lean leaning leant leaping leapt learns lease leases least leather leave leaving led leek leeks
left lend lent less lest lets letter letting lever lice lick licks lids lie lied lies life lifes lift light like liked likes liking lime limes line
lined lines lining lint list listed lit live lively liver lives livid load loads loaves lobe lobes lock locked locking locks loft lone lonely loner
long look looked looking looks loom looming looms looped looping loops loose loosing loot looting loots lord lore lorry lose loser loses lost lots
louse lout love loved lover loves loving lucks lumber lung lurch lure lust lusted lute lynch made maid mail mails main make making male mall man mane
manger mans mar march marching mare mark marsh mart mash mashed mashing masked masking masks mass massage mast mat match matching mate mating maze
mead mean means meant meat meats medals meet mellow melt melting men mend mens mere mess met metals mice might mild mill mime min mince mind mine
mingle mins miss mist misted mister misused mixed moaning mobs mode mole molest molt monkey mood moor mope moped moss most motel motels moth mother
mould mound mourning mouse mouth mouths move moved mover moves mowed mower much mulch munch musing must myth nail name near nearly neat neck nerd nest
nets never new newer newt next nice nick night nights nine none nook noose nope norm nose noting nought now nudge null oar oat oath oils oily old
olive one onside onto ore other otter ought ounce our ours oven over overcame overcome own owns oxen pace pack packet packs pact pages paid pail pain
pained painted pair palace pall pan pans pants parch parity parry parson part past paste pasted patch patching patent patents path patty paused pave
paved paves paving pawn pay payer paying pays peace peach peak pear pears peck peek peeks peel pen pend perk pest pets pews piazza pick pike pill
pillage pimple pine pity placing plaid plains plane planed planes plans planted plate plays plight ploy pointed poise poke pong poodle poor pope pore
pork port pose post pound pour pours power praise praised pray prayer praying prays premise presented press price pride prides priding primacy prime
prince princes printed prise prize prizes prom prone proof propped protect provably pull punch punt pure purse quilt quite race rack racket racks
rafter rages raid raided raiding rail railing rain rained raining raise raised raising rake rakes raking rally ran rang rank rant ranted rants rate
rather rating rave raved raves raving rays reach reaching read reads rear rears reed reek reel refuge refute rein relay relays rely rend rent repay
repost resort respite rest retail retort reuse rewarding rewind rice ridding ride rider ridge riding rids rife rift right rights rind ring rinse
rinsing rip ripe rise rising risking rite river road roam roams roars robs rode rods rook rooks root rope rose round rouse rove roves rower rowing
ruin ruined ruining run rune rung rust sable sack sacks safe safes sage sages said sail sake sale sales sally salmon same sample sand sane sang sank
sat satay save saving saw sawing say saying says scare scent scored seam seams sear sears season seat seating see seed seek seeks seen seep seeping
sell send sent sets setting seven sever sew sewn shade shake shale shall shame shank shape shard shave shaved shaving shear sheen sheep shift shine
ship shipping ships shire shirt shoes shone shook shoot shooter shop shopped shops shore short shot shots should shout show shown shows shrank shrink
shrunk siding sift sighed sight sights silk sill simile simmer sine sing singe singed sink sinner sit skill skim skirt slate slaves slay slays sleep
slept slick slid slide slight slim sling slop slow slower slung smart smarts smell smoke smother smoulder snare sneak snored snort snow soap sock
soften soils sold sole some song soot sop sore sorrow sorry sort sought sound sour sours sow sown spare sparing spark spat speak specially speck sped
speed spend spent spike spill spin spit spoke spore sport sprang spring sprung spun spying stable staged stains stake staked stakes staking stalk
stalking stall stand stank stare stared stares staring starling starred starring stars starting startled starved stated stats steak steal steam steams
steep stent step stepped stick stiff sting stink stirs stoke stole stoned stood stop stopping stops stormed stow stowed strain straining stray strayed
strays strike string strip strive stronger strove struck strung stuck stuff stung stunk sturdy submit such suck sued sundry sung sunk surged swam
swarm swatch sway swear sweep sweeping swell swept swill swim swing swish swollen sword swore sworn swum swung tack tacks tail take taking tale tales
talk talked talker talking tall tame tames taming tan tang tank tans tape tapes taping tart task tasks taste tasted taught taunt taxes taxing teach
teached tear tears teat teen teeth tell ten tend tent tenth term terms test text than thank that thee their them theme then there these they thick
thicken thicket thin think thirsty thirty this thorough those though thought three threes threw throw thrown thus tick tide tided tiding tied tiered
tight tights tile till tiller timed tingle tip tire tissues tithe toad toads toddy toes toffee token told toll tome tone tong tons took tooth top tore
torn tour tours tower town toying trace trailing trails train trained training tram trams trap trashed tread treason treat tree treks tress tried
trough tune tuned twain twang twine tying udder understand understood uses vain vans vary vase vast veer vegan vend vent very vest vice vine vise void
wade wades wading waft wager wail wailing wait waiter waiting waits wake waken wakes waking walk walking wall walled wand want wanting war ward wards
ware wares warmed warns warped wart warts wash wasted wasting watch watching water watt wave waved waver waves waving way ways weak weal wealth wear
wears weave weaving wedging weed weeding weeds weep weeps weight well went wept were west wets wetter whale what wheat when where which while whine
white whiting who whole whose wick widow width wife wifes will willow win wince wind wine winner wire wired wise wish wished wishing wit witch with
wives woke woman women won wood wording words wordy wore world worm worms worn worry would wound wove wrest wright wring write writhing writing
written wrote wrought wrung yard yards yarns yawn year yearly yearn yearning yearns yeast yell yelp yelps yes yoke yore your yours zest zone zoom
`.trim().split(/\s+/));

/** Word-by-word comparison. Case and punctuation never show up as something to fix. */
export function wordDiff(typed: string, target: string): DiffPart[] {
  const words = (s: string) => s.trim().split(/\s+/).filter(w => plainText(w) !== '');
  const a = words(typed);
  const b = words(target);
  const same = (x: string, y: string) => sameText(x, y);
  const len: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) len[i][j] = same(a[i], b[j]) ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  }
  const parts: DiffPart[] = [];
  const push = (type: DiffPart['type'], text: string) => {
    const last = parts[parts.length - 1];
    if (last?.type === type) last.text += ` ${text}`;
    else parts.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(a[i], b[j])) { push('same', b[j]); i++; j++; }
    else if (i < a.length && (j >= b.length || len[i + 1][j] >= len[i][j + 1])) push('remove', a[i++]);
    else push('add', b[j++]);
  }
  return parts;
}

const PAST = 'was|were|had|did|went|bought|ate|saw|took|came|got|made|met|gave|found|left|lost|ran|said|told|thought|wrote|drank|slept|spent|stole|sang|swam|began|broke|brought|caught|chose|drove|fell|felt|flew|forgot|heard|kept|knew|paid|read|rode|sent|sold|sat|spoke|stood|taught|understood|woke|wore|won';
const PART = '\\w+ed|\\w+en|gone|been|done|seen|made|bought|lost|met|read|had|come|become|built|cut|found|kept|left|paid|sent|told|won|worn|sung|drunk';
const STRUCTURES = {
  present_perfect: new RegExp(`\\b(have|has) (not |just |already |never |ever )*(${PART})\\b`),
  past_perfect: new RegExp(`\\bhad (not |just |already |never )*(${PART})\\b`),
  past_continuous: /\b(was|were) (not )?\w{2,}ing\b/,
  present_continuous: /\b(am|is|are) (not )?(?!going to\b)\w{2,}ing\b/,
  going_to: /\b(am|is|are) (not )?going to \w+/,
  will_future: /\bwill (not )?\w+/,
  used_to: /\bused to \w+/,
  comparative: /\b(more \w+|\w{2,}er|better|worse) than\b/,
  superlative: /\bthe (most \w+|\w{2,}est|best|worst)\b/,
  past_simple: new RegExp(`\\b(?!need|feed|seed|bed|red\\b)(\\w{2,}ed|${PAST})\\b`),
} as const;
export type StructureId = keyof typeof STRUCTURES;

function structuresIn(text: string): StructureId[] {
  const forms = readings(text);
  const found = (Object.keys(STRUCTURES) as StructureId[]).filter(id => forms.some(s => STRUCTURES[id].test(s)));
  // "have walked" also contains "walked"
  const compound = found.some(id => id === 'present_perfect' || id === 'past_perfect' || id === 'past_continuous' || id === 'used_to');
  return found.filter(id => id !== 'past_simple' || !compound);
}

const LITTLE = new Set('a an the and or but so to of in on at for with from by as than that is am are was were be been do does did have has had will would not i you he she it we they me him her us them my your his its our their this these there'.split(' '));
const stem = (word: string) => word.replace(/§$/, '').replace(/(ing|ied|ies|ed|es|s|er|est|ly)$/, '').replace(/(.)\1$/, '$1').slice(0, 5);
const contentStems = (text: string) => new Set((readings(text)[0] ?? '').split(' ').filter(w => w && !LITTLE.has(w)).map(stem));

export interface CheckOptions {
  /** The sentence the learner was asked to change, when there is one. */
  prompt?: string;
  /** Other right answers, besides the model answer. */
  accept?: string[];
}

export function checkSentence(typed: string, model: string, { prompt = '', accept = [] }: CheckOptions = {}): CheckResult {
  const targets = [model, ...accept].flatMap(expand);
  const answer = typed.trim();
  const words = (s: string) => readings(s)[0].split(' ');
  if (!plainText(answer)) return { verdict: 'empty', target: targets[0], diff: [], structures: [] };

  const hit = targets.find(target => sameText(answer, target));
  if (hit) return { verdict: 'right', target: hit, diff: [{ type: 'same', text: hit }], structures: structuresIn(hit) };

  const target = targets.reduce((best, next) =>
    editDistance(plainText(answer), plainText(next)) < editDistance(plainText(answer), plainText(best)) ? next : best);
  const structures = structuresIn(answer).filter(id => structuresIn(target).includes(id));
  const result = (verdict: Verdict, extra: Partial<CheckResult> = {}): CheckResult =>
    ({ verdict, target, diff: wordDiff(answer, target), structures, ...extra });

  if (prompt && sameText(answer, prompt)) return result('unchanged');

  // One slip in a word that the question itself spells out; a slip that makes another word is a mistake
  const given = new Set(prompt ? words(prompt) : []);
  const [a, b] = [words(answer), words(target)];
  if (a.length === b.length) {
    const off = a.map((word, i) => [word, b[i]]).filter(([x, y]) => x !== y);
    if (off.length === 1) {
      const [wrong, right] = off[0];
      if (right.length >= 4 && given.has(right) && !given.has(wrong) && editDistance(wrong, right) === 1 && !onlyEndingDiffers(wrong, right)) {
        return OTHER_WORDS.has(wrong) ? result('close') : result('spelling', { typo: { typed: wrong, correct: right } });
      }
    }
  }

  const wanted = contentStems(`${target}`);
  const got = contentStems(answer);
  const shared = Array.from(wanted).filter(s => got.has(s)).length;
  const extra = Array.from(got).filter(s => !wanted.has(s) && !contentStems(prompt).has(s)).length;
  // Half the content is missing and something else stands in its place: not an attempt at this sentence
  if (wanted.size >= 2 && shared / wanted.size <= 0.5 && extra >= 1) return result('other');
  return result('close');
}

/** A word or phrase for a gap. The whole sentence with the gap filled in is fine too. */
export function checkGap(typed: string, answers: string[], sentence = ''): boolean {
  return answers.some(answer => sameText(typed, answer)
    || (sentence.includes('___') && sameText(typed, sentence.replace(/_{3,}/, answer).replace(/\s*\([^)]*\)\s*$/, ''))));
}
