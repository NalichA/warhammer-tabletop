import { tr } from '../../i18n/index'
import type { WikiSection } from './types'

// Wiki: Martial Ka’tah, the six ka’tahs and the Favoured Ka’tahs of the Shield Host detachments. The “Focused Ka’tah” of
// the Boarding Actions on the same source page is a 10th-edition rule of another game mode and is left out on purpose.

const RECHARGE = tr('One use spends the readiness. The unit is readied again at the start of your next Command phase, or earlier with Master of Ka’tahs or Superhuman Focus.')

export const KATAHS: WikiSection = {
  id: 'katahs',
  title: tr('Ka’tahs'),
  intro: [
    tr('A readied unit has one ka’tah to spend. At the start of your Command phase every Adeptus Custodes unit with the Martial Ka’tah rule becomes readied. Put a token next to each one: the Captain with his Guard (one unit), the second Guard, the Venatari and the Achillus.'),
    tr('A ka’tah costs no Command Points and is not a Stratagem. Using it spends the readiness: take the token away. Readiness does not run out at the end of your turn, so a ka’tah you kept can be used in the opponent’s Fight phase. It does not add up either: a unit that is still readied in your next Command phase gains nothing.'),
    tr('One readiness is one ka’tah. For a second one the unit must become readied again first. This may happen in the same phase: the FAQ allows Dacatarai and Kaptaris together, with Master of Ka’tahs between them.'),
    tr('Two things ready a unit early. Master of Ka’tahs (a Shield-Captain on foot, in Allarus armour or on a jetbike): free, for his unit, once per battle round, when it is not readied. Superhuman Focus (Guardians of the Throne or Emperor’s Chosen): 1 CP, at the end of any phase, for any Custodes unit that is not readied, but each unit only once per battle round.'),
  ],
  cards: [
    {
      id: 'katah-conservai', name: tr('Conservai'), nameEn: 'Conservai',
      when: tr('In your Command phase, on one readied unit.'),
      effect: tr('Until the end of the turn the unit may start an action even while engaged or battle-shocked, and it may still shoot after starting one. It still cannot charge after starting an action. Favoured Ka’tah of Emissaries Imperatus: an Advance or Fall Back does not stop the unit from starting an action either.'),
      recharge: RECHARGE,
      tip: tr('Take it when the mission pays for actions: the Guard does the action and still fires its spears. You decide already in the Command phase, so without a second readiness this unit has no ka’tah left for shooting and fighting.'),
      trainer: tr('Not implemented: here an engaged or battle-shocked unit cannot start an action.'),
    },
    {
      id: 'katah-calistus', name: tr('Calistus'), nameEn: 'Calistus',
      when: tr('In your Movement phase, when a readied unit is selected to move.'),
      effect: tr('On a normal move, an Advance or a Fall Back the models may pass through models of any type, friendly or enemy, even monsters and vehicles. On a Fall Back you do not need Desperate Escape to pass through the enemy. Favoured Ka’tah of Solar Watch: the unit also has +2″ Move.'),
      recharge: RECHARGE,
      tip: tr('It gets the Guard out of a ring of enemies or past a screen towards the objective. A battle-shocked unit must still use Desperate Escape. The Venatari can fly over models anyway, but pay 2″ of the move for it; with Calistus they do not.'),
      trainer: tr('Not implemented: movement here has no passing through models by a ka’tah.'),
    },
    {
      id: 'katah-salvus', name: tr('Salvus'), nameEn: 'Salvus',
      when: tr('In your Shooting phase, when a readied unit is selected to shoot, before any dice.'),
      effect: tr('The unit ignores the modifiers to its BS, hit rolls and wound rolls that you choose: drop the penalties, keep the bonuses. Favoured Ka’tah of Aquilan Shield: its ranged attacks also have +6″ range.'),
      recharge: RECHARGE,
      tip: tr('It removes cover (BS 1 worse), the −1 of an Achillus on 4 wounds or fewer, and the −1 for shooting at an engaged vehicle or monster. It matters most for few strong shots: the Venatari’s lances and the Achillus’s dreadspear. No penalties? Keep the ka’tah for the fight.'),
      trainer: tr('The trainer looks at the sum: if a +1 and a −1 cancel each other out, Salvus does not give you the +1 back.'),
    },
    {
      id: 'katah-dacatarai', name: tr('Dacatarai'), nameEn: 'Dacatarai',
      when: tr('At the start of the Fight phase, yours or the opponent’s, before anyone piles in.'),
      effect: tr('For this phase the unit’s melee attacks re-roll hit rolls of 1 against anything except MONSTER and VEHICLE. Favoured Ka’tah of Dread Host: enemy units engaged with the unit pile in and consolidate 2″ less.'),
      recharge: RECHARGE,
      tip: tr('Custodians hit on 2+, so only a 1 misses: the hit chance grows from 83% to 97%. The Captain with the paragon blade and three Guards make 24 attacks; on average the re-roll turns three more of them into hits.'),
      trainer: tr('You pick it when the unit is about to fight. At the table the choice comes earlier: at the start of the phase.'),
    },
    {
      id: 'katah-kaptaris', name: tr('Kaptaris'), nameEn: 'Kaptaris',
      when: tr('At the start of the Fight phase, yours or the opponent’s, on one readied unit.'),
      effect: tr('For this phase melee attacks that target the unit have −1 to hit rolls. Favoured Ka’tah of Shadowkeepers: you may also pick one enemy unit engaged with yours; it takes a battle-shock roll with −1. The same enemy unit can be picked only once per phase.'),
      recharge: RECHARGE,
      tip: tr('Best in the opponent’s turn, when a strong unit has charged you and strikes first. An enemy that hits on 3+ now needs 4+ and loses a quarter of its hits. Keep a readiness for that turn.'),
      trainer: tr('Offered as a reaction when an enemy unit picks yours as its melee target. At the table you decide at the start of the phase, before you see the targets.'),
    },
    {
      id: 'katah-rendax', name: tr('Rendax'), nameEn: 'Rendax',
      when: tr('In the Fight phase, yours or the opponent’s, when a readied unit is selected to fight.'),
      effect: tr('The unit’s melee attacks have Lethal Hits against MONSTER and VEHICLE: a critical hit (an unmodified 6) can wound without a wound roll. Favoured Ka’tah of Emperor’s Chosen: also pick an enemy MONSTER or VEHICLE unit engaged with yours and roll a D6. On 1–2 it suffers 1 mortal wound, on 3–5 D3, on a 6 three.'),
      recharge: RECHARGE,
      tip: tr('Use it where you wound badly: guardian spears (Strength 8) need 5+ against Toughness 9 or more. With Guardians of the Throne take Sustained Hits 1 from Martial Mastery for this fight: Lethal Hits from two sources do not add up.'),
      trainer: tr('Works as at the table. But the game usually picks Martial Mastery for you, and against a very tough target it takes Lethal Hits, which adds nothing to Rendax.'),
    },
    {
      id: 'katah-favoured', name: tr('Favoured Ka’tah'), nameEn: 'Favoured Ka’tah',
      when: tr('Only with a detachment tagged “Unique: Shield Host”. Each of them names one ka’tah; the bonus comes when a unit uses that one.'),
      effect: tr('The named ka’tah gets an extra effect on top of the normal one. Aquilan Shield: Salvus. Dread Host: Dacatarai. Emissaries Imperatus: Conservai. Emperor’s Chosen: Rendax. Shadowkeepers: Kaptaris. Solar Watch: Calistus.'),
      recharge: tr('It has no limit of its own: it comes with every use of that ka’tah.'),
      tip: tr('Each of these detachments costs 1 DP, and you may take only one with the Unique tag. Guardians of the Throne costs 3 DP, all you have in a 2000-point Strike Force game, and has no Favoured Ka’tah. Emperor’s Chosen has both a Favoured Ka’tah and Superhuman Focus.'),
      trainer: tr('Not implemented: the only Custodes detachment here is Guardians of the Throne.'),
    },
  ],
  quiz: [
    {
      id: 'katah-q-opponents-turn',
      ask: tr('Your Venatari are readied and used no ka’tah in your turn. The opponent charges them. What can they use in the opponent’s Fight phase?'),
      options: [
        tr('Nothing: the readiness ended with your turn'),
        tr('Only Kaptaris: the others work in your turn only'),
        tr('One of Dacatarai, Kaptaris or Rendax'),
        tr('Any ka’tah, but for 1 CP'),
      ],
      answer: 2,
      why: tr('The unit stays readied until it uses a ka’tah. These three work in any Fight phase: Dacatarai and Kaptaris at its start, Rendax when the unit is selected to fight.'),
    },
    {
      id: 'katah-q-two-in-phase',
      ask: tr('Start of the Fight phase. The Captain with his Guard is readied and has not used Master of Ka’tahs this round. You want both Dacatarai and Kaptaris on this unit. How?'),
      options: [
        tr('Use one, ready the unit with Master of Ka’tahs, use the other'),
        tr('It cannot be done: one ka’tah per phase'),
        tr('Use both at once: with the Captain one readiness is enough'),
        tr('Use one, then pay 1 CP for Superhuman Focus at once'),
      ],
      answer: 0,
      why: tr('The FAQ allows exactly this order. Superhuman Focus would be too late: it works only at the end of a phase.'),
    },
    {
      id: 'katah-q-tank',
      ask: tr('Your readied Achillus is about to fight an enemy tank. Which ka’tah makes its attacks better?'),
      options: [
        tr('Dacatarai'),
        tr('Rendax'),
        tr('Salvus'),
        tr('None: a Dreadnought has no ka’tahs'),
      ],
      answer: 1,
      why: tr('Rendax gives Lethal Hits against VEHICLE and MONSTER. Dacatarai does not work on them, Salvus is for shooting. The Achillus has the Martial Ka’tah rule like your other units.'),
    },
    {
      id: 'katah-q-cover',
      ask: tr('The Venatari (BS 2+) shoot their lances at a unit in cover. There are no other modifiers. What do they hit on?'),
      options: [
        tr('2+ either way: cover only helps the save'),
        tr('3+ either way: Salvus does not touch cover'),
        tr('4+ without Salvus, 3+ with it'),
        tr('3+ without Salvus, 2+ with it'),
      ],
      answer: 3,
      why: tr('In the 11th edition cover makes the BS of the attack 1 worse. Salvus ignores modifiers to BS, so the lances hit on 2+ again.'),
    },
    {
      id: 'katah-q-second-guard',
      ask: tr('You play Guardians of the Throne. The second Guard has no character and used Salvus this turn. How can it use a ka’tah in this turn’s Fight phase?'),
      options: [
        tr('With Master of Ka’tahs of the Captain, if he is within 6″'),
        tr('With Superhuman Focus for 1 CP at the end of the Shooting or Charge phase'),
        tr('It needs nothing: a new phase brings a new ka’tah'),
        tr('It cannot be done before the next battle round'),
      ],
      answer: 1,
      why: tr('Superhuman Focus works at the end of any phase on a unit that is not readied, once per battle round per unit. Master of Ka’tahs is not an aura: it readies only the Captain’s own unit.'),
    },
    {
      id: 'katah-q-surrounded',
      ask: tr('Your readied Guard is surrounded by an enemy horde and is not battle-shocked. You select it to move and use Calistus to Fall Back. What happens?'),
      options: [
        tr('It cannot leave: Calistus works only on normal moves'),
        tr('It leaves through the enemy, but every model makes a hazard roll'),
        tr('It leaves through the enemy as an ordered retreat, without hazard rolls'),
        tr('It leaves through the enemy and may charge this turn'),
      ],
      answer: 2,
      why: tr('Calistus lets the models pass through all models on a Fall Back too, so Desperate Escape and its hazard rolls are not needed. The usual ban on charging after a Fall Back stays.'),
    },
    {
      id: 'katah-q-action',
      ask: tr('Your unengaged Guard used Conservai in the Command phase and starts an action. What can it not do this turn?'),
      options: [
        tr('Shoot'),
        tr('Declare a charge'),
        tr('Complete the action'),
      ],
      answer: 1,
      why: tr('After starting an action a unit normally can neither shoot nor charge. Conservai lifts only the ban on shooting.'),
    },
    {
      id: 'katah-q-favoured',
      ask: tr('Your detachment is Emperor’s Chosen. The Guard, engaged with an enemy tank, uses Rendax. What does it get besides Lethal Hits?'),
      options: [
        tr('A D6 roll: the tank suffers 1 to 3 mortal wounds'),
        tr('A battle-shock roll with −1 for the tank'),
        tr('A re-roll of 1s to hit against the tank'),
        tr('Nothing: the bonus is for characters only'),
      ],
      answer: 0,
      why: tr('Rendax is the Favoured Ka’tah of Emperor’s Chosen: 1 mortal wound on 1–2, D3 on 3–5, 3 on a 6. The battle-shock roll belongs to Kaptaris with Shadowkeepers.'),
    },
  ],
  source: { label: tr('Wahapedia, Adeptus Custodes, 11th edition (book version 2.9.0, December 2026)'), url: 'https://wahapedia.ru/wh40k11ed/factions/adeptus-custodes/' },
}
