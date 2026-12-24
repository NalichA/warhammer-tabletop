import { tr } from '../../i18n/index'
import type { WikiSection } from './types'

// Wiki: the Custodes and Sisters of Silence characters. Each card is taken from the datasheet page of that character.

const NOT_HERE = tr('This character is not in the trainer.')
const NO_SISTERS = tr('Neither she nor any other Sisters of Silence are in the trainer.')

export const CHARACTERS: WikiSection = {
  id: 'characters',
  title: tr('Characters'),
  intro: [
    tr('A character with the Leader or Support ability joins a unit when you write the list and stays with it for the battle. An ability that says “this unit” works for the whole joined unit while the character is alive. An ability that says “this model” works for the character only.'),
    tr('A unit can have one Leader and one Support character. So your Guard takes either a Shield-Captain or a Blade Champion, not both.'),
    tr('Only one rule here depends on the WARLORD: Aquila Commander. At the start of each battle round you gain 1 CP if your WARLORD has this rule and is alive. All Shield-Captains, Valerian and Trajann Valoris have it; the Blade Champion does not. You choose the WARLORD when you write the list.'),
    tr('“Once per battle” does not recharge. The one exception is the Gilded Champion Stratagem (1 CP, Auric Champions detachment): a character may use its “once per battle, per unit” datasheet ability one more time, in another phase. This can be done once per battle for each character.'),
  ],
  cards: [
    {
      id: 'char-shield-captain', name: tr('Shield-Captain'), nameEn: 'Shield-Captain',
      when: tr('Leads Custodian Guard (with any spears), Custodian Wardens, Sentinel Guard or Sagittarum Custodians. Master of Ka’tahs: at any moment when his unit is not readied, in either player’s turn. Vengeful Surge: in the opponent’s Shooting phase, when an enemy unit has shot and any model of his unit lost a wound.'),
      effect: tr('Master of Ka’tahs readies his unit for one more ka’tah. Vengeful Surge moves the unit up to D6+2″ towards the closest enemy unit. Praesidium Shield: attacks allocated to him do 1 less Damage. Aquila Commander: 1 CP per battle round, only if he is your WARLORD. The paragon blade (6 attacks, S10, AP −3, D3, Precision) replaces only the spear: he keeps the shield but cannot shoot.'),
      recharge: tr('Master of Ka’tahs: once per battle round. Vengeful Surge: once per battle. Aquila Commander: every battle round while your WARLORD lives. Praesidium Shield: always.'),
      tip: tr('Make him the WARLORD: nobody else in your list has Aquila Commander. A battle round has two turns but only one Master of Ka’tahs, so decide whether you need it more in your attack or in the opponent’s Fight phase. The surge is not possible if the unit is battle-shocked or already engaged.'),
      trainer: tr('Here he always counts as the WARLORD. Master of Ka’tahs works by itself, right after the unit’s first ka’tah of the round; at the table you choose the moment. Vengeful Surge is not implemented.'),
    },
    {
      id: 'char-blade-champion', name: tr('Blade Champion'), nameEn: 'Blade Champion',
      when: tr('Leads Custodian Guard (the ones with guardian spears), Custodian Wardens or Sentinel Guard. You choose his first mark at the start of the first battle round. The rest works on every Advance, charge and fight.'),
      effect: tr('Swift Onslaught: his whole unit may re-roll Advance rolls and charge rolls. Sword of the Throne: his own attacks have +1 to wound rolls against the marked enemy unit. For each fight you pick one vaultsword profile: Behemor (5 attacks, S10, D3, Devastating Wounds), Hurricanis (10 attacks, S6, D1, Cleave 1, Sustained Hits 1) or Victus (8 attacks, S8, D2, Precision).'),
      recharge: tr('Always on, nothing to spend. You choose a new mark each time the marked unit is destroyed.'),
      tip: tr('A good leader for your second Guard: a failed charge gets a free re-roll, so you do not pay for Command Re-roll. Mark a unit he will really reach. He has neither Aquila Commander nor Master of Ka’tahs, so do not make him the WARLORD.'),
      trainer: tr('The game marks the toughest enemy unit itself, re-rolls a failed charge itself, and gives him only the Victus profile. An Advance is re-rolled with a button.'),
    },
    {
      id: 'char-captain-allarus', name: tr('Shield-Captain in Allarus Terminator Armour'), nameEn: 'Shield-Captain in Allarus Terminator Armour',
      when: tr('Leads Allarus Custodians or Aquilon Terminators. Archeotech Teleport-shunter: in your Movement phase, while the unit is unengaged and has not been selected to move yet.'),
      effect: tr('The Teleport-shunter puts the unit into strategic reserves, and it must come back in the same phase with an ingress move. If every model has Deep Strike, it lands anywhere more than 8″ from all enemy units. Master of Ka’tahs readies his unit. Aquila Commander: 1 CP per battle round, only if he is your WARLORD.'),
      recharge: tr('Teleport-shunter: once per battle. Master of Ka’tahs: once per battle round. Aquila Commander: every battle round while your WARLORD lives.'),
      tip: tr('One jump takes slow Terminators to a far objective or next to a new target. After it the unit cannot move again before the Charge phase, but it may shoot and charge.'),
      trainer: NOT_HERE,
    },
    {
      id: 'char-captain-jetbike', name: tr('Shield-Captain on Dawneagle Jetbike'), nameEn: 'Shield-Captain on Dawneagle Jetbike',
      when: tr('Leads Gyrfalcon Jetbikes or Vertus Praetors. Sweeping Advance: at the end of any Fight phase in which his unit was eligible to fight.'),
      effect: tr('Sweeping Advance: an unengaged unit makes a normal move, an engaged one makes a Fall Back move (Move 12″). Master of Ka’tahs readies his unit. Aquila Commander: 1 CP per battle round, only if he is your WARLORD.'),
      recharge: tr('Sweeping Advance: once per battle. Master of Ka’tahs: once per battle round. Aquila Commander: every battle round while your WARLORD lives.'),
      tip: tr('Strike and leave before the enemy answers in the next turn, or ride onto an objective after the fight.'),
      trainer: NOT_HERE,
    },
    {
      id: 'char-trajann', name: tr('Trajann Valoris'), nameEn: 'Trajann Valoris',
      when: tr('If he is in your army, he must be the WARLORD. Leads any Custodian Guard, Custodian Wardens, Sentinel Guard, Sagittarum Custodians, Allarus Custodians or Aquilon Terminators. Moment Shackle: at the start of any phase.'),
      effect: tr('Captain-General (aura): Custodes units within 6″, except MONSTER and VEHICLE, may re-roll hit rolls of 1 and wound rolls of 1. Moment Shackle, until the end of the phase, one of two: +3 attacks with his axe, or a 3+ invulnerable save for him. Aquila Commander: 1 CP at the start of each battle round.'),
      recharge: tr('Captain-General: always. Moment Shackle: once per battle. Aquila Commander: every battle round while he lives.'),
      tip: tr('His aura already re-rolls 1s to hit, so near him Dacatarai adds nothing: spend the ka’tah on Kaptaris or Rendax. The aura helps the Guard and the Venatari, not the Achillus. He has no Master of Ka’tahs.'),
      trainer: NOT_HERE,
    },
    {
      id: 'char-valerian', name: tr('Valerian'), nameEn: 'Valerian',
      when: tr('Leads any Custodian Guard, Custodian Wardens, Sentinel Guard or Sagittarum Custodians. Hero of Lion’s Gate: right after a hit, wound or save roll made for him.'),
      effect: tr('Golden Laurels: the AP of attacks that target his unit is 1 worse. Hero of Lion’s Gate: that one roll becomes an unmodified 6. Aquila Commander: 1 CP per battle round, only if he is your WARLORD.'),
      recharge: tr('Golden Laurels: always. Hero of Lion’s Gate: once per battle. Aquila Commander: every battle round while your WARLORD lives.'),
      tip: tr('Keep the 6 for a failed save against a heavy hit: with his 4+ invulnerable save a 6 always holds. He has the SHIELD-CAPTAIN keyword, but no Master of Ka’tahs: his unit gets no second ka’tah from him.'),
      trainer: NOT_HERE,
    },
    {
      id: 'char-aleya', name: tr('Aleya'), nameEn: 'Aleya',
      when: tr('Leads Prosecutors, Vigilators or Witchseekers, not Custodians. She is ANATHEMA PSYKANA: she cannot be the WARLORD and has no ka’tahs.'),
      effect: tr('Tactical Perception: her unit has Fights First. Tenacious Spirit: +1 to hit rolls while the unit is below its starting strength, and also +1 to wound rolls below half-strength.'),
      recharge: tr('Always on, nothing to spend.'),
      tip: tr('Fights First works in the opponent’s turn too: her unit fights in the same step as the units that charged, before everyone else. Sisters with the Daughters of the Abyss rule also give Custodes within 6″ a Feel No Pain 5+ against psychic attacks.'),
      trainer: NO_SISTERS,
    },
    {
      id: 'char-knight-centura', name: tr('Knight-Centura'), nameEn: 'Knight-Centura',
      when: tr('A Support character: she must join Prosecutors, Vigilators or Witchseekers, and the same unit may also have Aleya as its Leader. She cannot be the WARLORD and has no ka’tahs.'),
      effect: tr('Seeker’s Instincts: her unit has +2″ Move and may re-roll Advance and charge rolls. Corner the Quarry: an enemy unit engaged with hers, except MONSTER and VEHICLE, can Fall Back only with Desperate Escape; if it is battle-shocked, those hazard rolls have −1.'),
      recharge: tr('Always on, nothing to spend.'),
      tip: tr('Tie up enemy infantry that wants to leave the fight and shoot you. In a Desperate Escape every model rolls a D6, and each 1–2 is a mortal wound for its unit.'),
      trainer: NO_SISTERS,
    },
  ],
  quiz: [
    {
      id: 'char-q-warlord',
      ask: tr('In your list the Blade Champion is the WARLORD. Your Shield-Captain is alive at the start of round 3. How many CP does Aquila Commander give you?'),
      options: [
        tr('1: the Captain is alive'),
        tr('0: the Captain is not the WARLORD'),
        tr('2: one for each of my turns and the opponent’s'),
        tr('1, but only while he stands on an objective'),
      ],
      answer: 1,
      why: tr('The model with Aquila Commander must itself be your WARLORD. The Blade Champion does not have this rule, so you gain nothing.'),
    },
    {
      id: 'char-q-master-round',
      ask: tr('You go first. In your turn the Captain’s unit used Salvus, was readied by Master of Ka’tahs and used Dacatarai. Now it is the opponent’s turn of the same battle round and you want Kaptaris on it. What can help?'),
      options: [
        tr('Master of Ka’tahs again: a new turn, a new use'),
        tr('Nothing is needed: the opponent’s Command phase readies my units too'),
        tr('Command Re-roll on the ka’tah'),
        tr('Superhuman Focus for 1 CP at the end of an earlier phase, if my detachment has it'),
      ],
      answer: 3,
      why: tr('Master of Ka’tahs works once per battle round, not once per turn. Superhuman Focus has its own limit: once per battle round for each unit, at the end of any phase.'),
    },
    {
      id: 'char-q-surge',
      ask: tr('An enemy unit shoots at the Captain’s Guard. One Guard loses 2 wounds, nobody dies, the Captain is not hurt. The unit is unengaged and not battle-shocked. Can you use Vengeful Surge?'),
      options: [
        tr('Yes: up to D6+2″ towards the closest enemy unit'),
        tr('Yes: up to D6+2″ towards any enemy unit I choose'),
        tr('No: the Captain himself must lose a wound'),
        tr('No: a model must be destroyed'),
      ],
      answer: 0,
      why: tr('One lost wound on any model of the unit is enough. A surge move always goes to the closest enemy unit, and the ability works once per battle.'),
    },
    {
      id: 'char-q-shield',
      ask: tr('Your Captain has the paragon blade. A melee attack with Damage 3 is allocated to him and he fails the save. How many wounds does he lose?'),
      options: [
        tr('3: the blade takes the place of the shield'),
        tr('3: the shield works only against shooting'),
        tr('2: the shield takes 1 off'),
      ],
      answer: 2,
      why: tr('The blade replaces only the spear, so the Praesidium Shield stays. It lowers the Damage of every attack allocated to him by 1, but does not protect the Guard next to him.'),
    },
    {
      id: 'char-q-captain-dead',
      ask: tr('An enemy unit with Precision killed your Captain and finished its attacks. Two Guards of his unit are alive and not readied. When can they use a ka’tah again?'),
      options: [
        tr('At once: Master of Ka’tahs stays with the unit'),
        tr('Never: without the Captain the Guard has no ka’tahs'),
        tr('In the next battle round, when Master of Ka’tahs recharges'),
        tr('After my next Command phase starts, or earlier with Superhuman Focus'),
      ],
      answer: 3,
      why: tr('The Captain’s abilities leave the unit with him, once the attacking unit has resolved its attacks. Martial Ka’tah is the Guard’s own rule, so your Command phase readies them as usual.'),
    },
    {
      id: 'char-q-trajann',
      ask: tr('You add Trajann Valoris to your list. All your units stand within 6″ of him. Which of them get the re-rolls of 1 from his aura?'),
      options: [
        tr('Only the unit he leads'),
        tr('The Guards and the Venatari, not the Achillus'),
        tr('All of them'),
        tr('Only units that have used a ka’tah'),
      ],
      answer: 1,
      why: tr('Captain-General covers Custodes units within 6″, but not MONSTER and VEHICLE units, and a Dreadnought is a VEHICLE.'),
    },
    {
      id: 'char-q-blade-champion',
      ask: tr('A Blade Champion leads your second Guard. The charge roll against his marked unit is too low. What do you get from him?'),
      options: [
        tr('A free re-roll of the charge; in the fight only he has +1 to wound against the mark'),
        tr('A free re-roll of the charge; in the fight the whole unit has +1 to wound against the mark'),
        tr('A re-roll of the charge for 1 CP'),
        tr('A re-roll of the charge once per battle'),
      ],
      answer: 0,
      why: tr('Swift Onslaught belongs to the whole unit, costs nothing and has no limit. Sword of the Throne speaks only of the Blade Champion’s own attacks.'),
    },
  ],
  source: { label: tr('Wahapedia, Adeptus Custodes, 11th edition (book version 2.9.0, December 2026)'), url: 'https://wahapedia.ru/wh40k11ed/factions/adeptus-custodes/' },
}
