/* ---------------- team check ----------------
   Where a team overlaps or is thin, and what to change: moves two members share (and who gets more out of
   them), members that attack the same way, moves that use the weaker attacking stat, no move of the own type,
   only physical or only special attacks, types nobody hits, shared weaknesses and stacked types.
   Suggestions are moves the member can use now; tapping one swaps it in. Works in every game. */
Object.assign(T.en, {
  tt_check: 'Check',
  ckAllGood: 'No overlaps found: every member has its own job.',
  ckNoMoves: 'Give your Pokémon moves and the check also looks at how they attack.',
  ckAnd: 'and',
  ckShared: (m, a, n) => (n > 2 ? `${a} all use ${m}` : `${a} both use ${m}`),
  ckFits: (n, why) => `Suits ${n} better: ${why}.`,
  ckFitsSame: 'They get about the same out of it; one of them could cover something else.',
  ckSharedWeak: 'It is weak for all of them: each can use something much stronger.',
  ckStab: 'same type (STAB)',
  ckStat: (s, a, b) => `${s} ${a} vs ${b}`,
  ckInstead: (n, m) => `${n} instead of ${m}`,
  ckOverlap: (a, b) => `${a} and ${b} attack almost the same way`,
  ckOverlapSub: (ts) => `Both attack with ${ts}. One of them could cover something else.`,
  ckWeakStat: (n) => `${n} uses its weaker attacking stat`,
  ckWeakStatSub: (ms, k, s1, a, s2, b) => `${ms} ${k === 1 ? 'uses' : 'use'} ${s1} (${a}), but its ${s2} is ${b}.`,
  ckNoStab: (n) => `${n} has no move of its own type`,
  ckNoStabSub: 'Moves of a Pokémon’s own type hit 1.5 times as hard (STAB).',
  ckPhys: 'Only physical attacks',
  ckPhysSub: (g3) => (g3 ? 'Intimidate, burns and Reflect slow the whole team down.' : 'Burns and Reflect slow the whole team down.'),
  ckSpec: 'Only special attacks',
  ckSpecSub: 'Light Screen and Pokémon with high Sp. Def slow the whole team down.',
  ckGaps: (n) => (n === 1 ? 'One type nobody hits super effectively' : `${n} types nobody hits super effectively`),
  ckGapsSub: 'Who could learn something for it:',
  ckWeak: 'Shared weaknesses',
  ckWeakSub: 'Details and fitting partners under Defense.',
  ckStack: (ty, n) => `${n} ${ty}-type Pokémon`,
  ckSame: (a, b) => `${a} and ${b} have the same types`,
  ckStackSub: 'They share their weaknesses and resistances.',
  ckAtkStack: (ty, n) => `${n} Pokémon attack with ${ty}`,
  ckAtkStackSub: 'More of the same type rarely helps; other types reach more opponents.',
  ckDup: (n, m) => `${n} has ${m} more than once`,
  ckSameType: (n, ty, k) => `${n} has ${k} ${ty} moves`,
  ckSameTypeSub: 'A second move of the same type adds little; another type reaches more opponents.',
  ckDupSub: 'The same move twice adds nothing.',
  ckWeakMoves: (n, ms, k) => (k === 1 ? `${ms} is weak for ${n}` : `${ms} are weak for ${n}`),
  ckWeakMovesSub: 'Moves it can use now hit much harder.',
  ckRoles: 'Roles',
  ckRoleName: (k) => ({ sweep: 'Sweeper', breaker: 'Attacker', wall: 'Wall', support: 'Support' })[k],
  ckRoleWhy: (k) => ({ sweep: 'fast and strong', breaker: 'strong, not that fast', wall: 'takes hits well', support: 'bulky and slow' })[k],
  ckPlan: (k) => ({ sweep: '3 attacks and a set-up move', breaker: '4 attacks', wall: '2 attacks, a status move and recovery', support: '2 attacks, a status move and a support move' })[k],
  ckSetup: (n) => `${n} could set up first`,
  ckSetupSub: 'One boost first, and a fast attacker often sweeps the whole team.',
  ckStatus: (n) => `${n} could inflict status`,
  ckStatusSub: 'Burn halves physical damage, paralysis slows, poison wears down, sleep buys turns.',
  ckHeal: (n) => `${n} would last longer with recovery`,
  ckHealSub: 'A bulky Pokémon that heals itself wears the opponent down.',
  ckCombo: (a, b) => `${b} goes well with ${a}`,
  ckComboNeed: (n, b) => `${n} has ${b} but nothing that sets it up`,
  ckComboHex: (b) => `${b} hits twice as hard once the target has a status condition.`,
  ckComboPoison: (b) => `${b} hits twice as hard once the target is poisoned.`,
  ckAllOffense: 'Only attackers',
  ckAllOffenseSub: (n) => `Nobody takes hits for the team. ${n} is the bulkiest and could take a support role.`,
  ckAllDefense: 'Not enough pressure',
  ckAllDefenseSub: 'Bulky teams wear opponents down slowly; a fast attacker finishes the job.',
  ckNoSweeper: 'No fast attacker',
  ckNoSweeperSub: 'A fast, strong Pokémon finishes weakened opponents before they can act.',
  ckAdd: (n) => `${n}: add`,
  ckBoostOff: (b, n) => `${b} doesn’t fit ${n}’s attacks`,
  ckBoostOffSub: (b, phys) => (phys ? `${b} boosts physical attacks, but it attacks mostly with special ones.` : `${b} boosts special attacks, but it attacks mostly with physical ones.`),
  ckNoSetup: (n) => `${n} can’t learn a fitting set-up move here`,
  ckNoSetupSub: 'As a sweeper it relies on strong attacks; the suggestions look at their types and attacking stat.',
  ckFree: (n, k) => (k === 1 ? `${n} has a free move slot` : `${n} has ${k} free move slots`),
  ckFreeSub: (plan) => `Its plan: ${plan}. Attacks come first.`,
  ckIdle: (n, ms, k) => (k === 1 ? `${ms} does little for ${n}` : `${ms} do little for ${n}`),
  ckIdleSub: (plan) => `Its plan: ${plan}. An attack fits this slot better.`,
  ckSpread: (n) => `${n} has no EVs yet`,
  ckSpreadUse: 'Its most used nature and EVs on Showdown:',
  ckSpreadRole: (r) => `A nature and EVs for its role (${r}):`,
  ckSugRole: (r) => `fills a missing role: ${r}`,
  ckRunOn: (b) => `Fits your run: only moves, TMs, items and Pokémon you can have before ${b}.`,
  ckRunOnEnd: 'Fits your run: only moves, TMs, items and Pokémon you can have by now.',
  ckLvOn: (l, b) => `Fits level ${l}: only moves, TMs, items and Pokémon you can have before ${b}.`,
  ckLvRun: 'With “My run” on, this follows your real progress.',
  ckLvTick: 'Tick off the battles you have won in “My run”, and this follows your real progress.',
  ckRunAll: 'Show everything',
  ckRunUse: 'Only what I can have',
  ckAbil: (n, a, b) => `${b} would suit ${n} better than ${a}`,
  ckAbilNone: (n) => `${n} has no ability chosen`,
  ckAbilBad: (a) => `${a} holds it back in battle.`,
  ckAbilWhy: (b, p) => (p ? `${p} of its kind on Showdown use ${b}, and it fits its set.` : `${b} fits its set and role better.`),
  ckTera: (n) => `${n} has no Tera Type`,
  ckTeraSub: 'An attacking Tera boosts its strongest attack; a defensive one turns its weaknesses around.',
  ckTeraAtk: (ty) => `Attack: ${ty}`,
  ckTeraDef: (ty) => `Defense: ${ty}`,
  teraType: 'Tera Type', teraNone: 'None',
  ckMt: 'Meta test',
  ckMtSub: (n) => `${n} teams from the meta, 100 simulated battles each against your team, then an overview of what works and what's missing.`,
  ckMtStart: (n) => `Run the meta test (${n} × 100 battles)`,
  ckMtRun: (k, n, d) => `Team ${k} of ${n} · ${d}/100`,
  ckMtOld: 'Your team changed since the last test.',
  ckMtAgain: 'Test again',
  ckMtPrev: (d, p) => (d ? `${Math.abs(d)} ${Math.abs(d) === 1 ? 'point' : 'points'} ${d > 0 ? 'more' : 'less'} than the test before (${p})` : `the same as the test before (${p})`),
  ckMtWas: (ko, d) => `before ${ko} / ${d}`,
  ckMtTotal: (w, n) => `${w} of ${n} battles won`,
  ckMtGood: 'Strong against the meta: most teams struggle with yours.',
  ckMtMid: 'Even against the meta: it wins some matchups and loses others.',
  ckMtBad: 'The meta is hard on this team: see below where it loses.',
  ckMtTeams: 'Matchups, hardest first',
  ckMtMine: 'Your Pokémon',
  ckMtCarry: 'carries the team',
  ckMtWeak: 'weak link',
  ckMtThreats: 'Hurts you most',
  ckMtThreatRow: (ko, k) => `⌀ ${ko} KOs on your team · in ${k} ${k === 1 ? 'team' : 'teams'}`,
  ckMtWorks: 'What works',
  ckMtLacks: 'What is missing',
  ckMtWorkRow: (n, ko) => `${n} wins its fights: ⌀ ${ko} KOs per battle.`,
  ckMtSurvive: (n, p) => `${n} usually lasts: faints in only ${p} of battles.`,
  ckMtLackRow: (n, p) => `${n} adds little: faints in ${p} of battles and rarely knocks anything out.`,
  ckMtLackThreat: (n) => `Nobody on your team handles ${n} well.`,
  ckMtSeeMeta: 'Counters for these are listed under Meta threats.',
  ckMtLackTeam: (p) => `Its worst matchup wins only ${p}.`,
  ckMtNote: 'Simulated one against one with the same AI on both sides; Champions is played in doubles, so treat it as a guide. Other games use the most used Pokémon and sets from Showdown at your team’s level.',
  ckMtTeamName: (n) => `Meta team ${n}`,
  ckSumTitle: (n, w) => `${n} ${n === 1 ? 'hint' : 'hints'}, ${w} important`,
  ckSumTop: 'Most important first:',
  ckTeamGrp: 'Whole team',
  ckGrpCount: (n) => `${n} ${n === 1 ? 'hint' : 'hints'}`,
  ckGrpWarn: (n) => `${n} important`,
  ckGrpOk: 'all good',
  ckSwapFor: (n) => `Instead of ${n}`,
  ckSwapKeep: (keep, why, out) => `${keep} fits the team better (${why}); ${out} could make room for:`,
  ckSwapOut: (out) => `${out} adds the least to the team; in its place:`,
  ckFitCov: 'hits types nobody else does',
  ckFitRes: 'takes more of what the team is weak to',
  ckFitRole: (r) => `the only ${r}`,
  ckFitBst: 'better stats',
  ckFitMeta: 'used far more on Showdown',
  ckWhyRes: (s) => `resists ${s}`,
  ckSwapDone: (a, b) => `${b} replaces ${a}`,
  ckTeraUse: (ty, p) => `${p} on Showdown`,
  ckTeraUseSub: 'What players pick most on Showdown, and ideas for this team: an attacking Tera boosts its strongest attack, a defensive one turns its weaknesses around.',
  ckDblProtect: (n, k) => `Only ${n} of ${k} have Protect`,
  ckDblProtectSub: 'In Doubles, Protect wins turns: it waits out the partner’s knock-out, Trick Room or a foe’s Fake Out.',
  ckDblSpeed: 'No speed control',
  ckDblSpeedSub: 'Tailwind, Trick Room or Icy Wind decide who moves first in Doubles.',
  ckDblFake: 'No Fake Out or redirection',
  ckDblFakeSub: 'Fake Out or Follow Me buys your attacker a free turn.',
  ckDblAlly: (n, m) => `${n}’s ${m} hits its partner too`,
  ckDblAllySub: (who) => `It would hit ${who}. A single-target move, or a partner immune to it, avoids that.`,
  ckDblFor: 'Checked for',
  ckPlayTitle: 'Your playthrough team',
  ckPlayGuess: 'Looks like a playthrough team (by its levels)',
  ckPlaySet: 'This is my playthrough team',
  ckCompSet: 'Competitive team',
  ckCompTitle: 'Competitive team',
  ckCompIs: 'Everything counts: natures and abilities can be chosen freely, HM moves are moves like any other.',
  ckCompOther: (n) => `Everything counts here: your playthrough team in this game is “${n}”.`,
  ckCompLv: 'All at level 50 or 100, so it is checked as a competitive team.',
  ckRuleHM: 'HM moves stay.',
  ckRuleNat: 'The nature is the one it was caught with.',
  ckRuleRelearn: 'Moves of lower levels are marked when they need the Move Reminder.',
  ckPlayDone: (n) => `“${n}” is your playthrough team`,
  ckCompDone: (n) => `“${n}” is a competitive team`,
  ckWhyRelearn: (cost) => (cost ? 'Move Reminder (Heart Scale)' : 'Move Reminder'),
  ckNatFixed: 'The nature stays: it is the one it was caught with (mints only exist from Sword & Shield).',
  ckAbilAsk: (n) => `Which ability does your ${n} have?`,
  ckAbilAskSub: 'It can’t be changed in this game. The check and battles count with the one you pick.',
  ckAbilOnly: (a) => `It can only have ${a}.`,
  ckWhyPow: (n) => `power ${n}`,
  ckWhyDmg: (d) => `${d > 0 ? '+' : '−'}${Math.abs(d)} % damage`,
  ckWhyNew: (s) => `new: ${s}`,
  ckWhyLost: (s) => `loses ${s}`,
  ckWhyFirst: 'strikes first',
  ckOpt: 'Improve all',
  ckOptSub: 'Follows the most important suggestion, one after another, until none is left. You can undo it.',
  ckOptDone: (n) => `${n} ${n === 1 ? 'change' : 'changes'} made`,
  ckOptNone: 'Nothing left to change',
  ckOptSE: (a, b) => `super effective against ${a} → ${b} types`,
  ckUndo: 'Undo',
  ckUndone: 'Undone',
  ckGrpAll: 'Open all',
  ckGrpNone: 'Close all',
  ckRoleAuto: 'Automatic',
  ckRoleAutoSub: (r) => `from its stats and moves: ${r}`,
  ckRolePick: (n) => `Role of ${n}`,
  ckRoleMine: 'chosen by you',
  ckRolesNote: 'Tap a role to choose it yourself; the suggestions follow it.',
  ckItemDup: (it, a, n) => (n > 2 ? `${a} all hold ${it}` : `${a} both hold ${it}`),
  ckItemDupSub: 'In Champions each item may be used only once per team.',
  ckItemFits: (n, why) => `Best on ${n}: ${why}.`,
  ckNoItem: (n) => `${n} holds no item`,
  ckNoItemSub: (r) => `Items that its kind holds most often and that suit its role (${r}).`,
  ckItemUse: (p, n) => `${p} of ${n} on Showdown hold it`,
  ckItemRole: (r) => `fits its role (${r})`,
  ckChoiceStatus: (n, it) => `${it} locks ${n} into one move`,
  ckChoiceStatusSub: (ms) => `With a Choice item the first move chosen stays until it switches out, so ${ms} would waste the lock.`,
  ckChoiceSide: (n, it) => `${it} doesn’t fit ${n}’s attacks`,
  ckChoiceSideSub: (it, phys) => (phys ? `${it} boosts only physical attacks.` : `${it} boosts only special attacks.`),
  ckVest: (n, it) => `${it} blocks ${n}’s status moves`,
  ckVestSub: (it, ms) => `With ${it} only attacks can be chosen, so ${ms} can’t be used.`,
  ckMeta: 'Meta threats',
  ckMetaShort: 'Estimated from 1-on-1 duels; no team counters everything.',
  ckMetaCov: (p, n) => `Your team has an answer to ${p} of the ${n} most used Pokémon, weighted by how often they are used.`,
  ckMetaNone: 'No popular Pokémon beats most of your team.',
  ckThreatUse: (u) => `on ${u} of teams`,
  ckThreatBeats: (k, n) => (k >= n ? 'beats your whole team' : `beats ${k} of your ${n} Pokémon`),
  ckThreatOnly: (a) => `only ${a} holds against it`,
  ckCounter: 'Could counter it:',
  ckCounterAdd: 'Add',
  ckCounterFor: (n) => `instead of ${n}`,
  ckCounterCov: (a, b) => `meta coverage ${a} → ${b}`,
  ckCounterDone: (n) => `${n} joins the team with its meta build`,
  ckMetaNote: 'A rough estimate from 1-on-1 duels against each Pokémon’s most used set. No team counters everything: a counter can open a new gap, so the coverage shows whether a swap pays off overall.',
  ckSwapped: (a, b) => `${a} replaced by ${b}`,
  ckNoteShort: 'Tap a suggestion to swap it in.',
  ckNote: (champ) => (champ
    ? 'Suggestions are moves the Pokémon can learn in Champions, ranked by power, same-type bonus, the attacking stat it uses and the types your team cannot hit yet.'
    : 'Suggestions are moves the Pokémon can use now in this game: level-up moves up to its level, TMs and tutors (no egg moves). They are ranked by power, same-type bonus, the attacking stat it uses and the types your team cannot hit yet.'),
});
Object.assign(T.de, {
  tt_check: 'Check',
  ckAllGood: 'Keine Überschneidungen: Jedes Pokémon hat seine eigene Aufgabe.',
  ckNoMoves: 'Gib deinen Pokémon Attacken, dann prüft der Check auch, wie sie angreifen.',
  ckAnd: 'und',
  ckShared: (m, a, n) => (n > 2 ? `${a} haben alle ${m}` : `${a} haben beide ${m}`),
  ckFits: (n, why) => `Passt besser zu ${n}: ${why}.`,
  ckFitsSame: 'Sie holen etwa gleich viel heraus; einer könnte etwas anderes abdecken.',
  ckSharedWeak: 'Sie ist für alle schwach: Jeder kann etwas deutlich Stärkeres nutzen.',
  ckStab: 'gleicher Typ (STAB)',
  ckStat: (s, a, b) => `${s} ${a} statt ${b}`,
  ckInstead: (n, m) => `${n} statt ${m}`,
  ckOverlap: (a, b) => `${a} und ${b} greifen fast gleich an`,
  ckOverlapSub: (ts) => `Beide greifen mit ${ts} an. Einer von beiden könnte etwas anderes abdecken.`,
  ckWeakStat: (n) => `${n} nutzt den schwächeren Angriffswert`,
  ckWeakStatSub: (ms, k, s1, a, s2, b) => `${ms} ${k === 1 ? 'nutzt' : 'nutzen'} ${s1} (${a}), dabei liegt ${s2} bei ${b}.`,
  ckNoStab: (n) => `${n} hat keine Attacke seines Typs`,
  ckNoStabSub: 'Attacken vom eigenen Typ treffen 1,5-mal so stark (STAB).',
  ckPhys: 'Nur physische Attacken',
  ckPhysSub: (g3) => (g3 ? 'Einschüchterung, Verbrennungen und Reflektor bremsen das ganze Team.' : 'Verbrennungen und Reflektor bremsen das ganze Team.'),
  ckSpec: 'Nur Spezial-Attacken',
  ckSpecSub: 'Lichtschild und Pokémon mit hoher Sp.-Vert. bremsen das ganze Team.',
  ckGaps: (n) => (n === 1 ? 'Ein Typ, den niemand sehr effektiv trifft' : `${n} Typen, die niemand sehr effektiv trifft`),
  ckGapsSub: 'Wer etwas dafür lernen kann:',
  ckWeak: 'Gemeinsame Schwächen',
  ckWeakSub: 'Details und passende Partner unter Abwehr.',
  ckStack: (ty, n) => `${n} Pokémon vom Typ ${ty}`,
  ckSame: (a, b) => `${a} und ${b} haben dieselben Typen`,
  ckStackSub: 'Sie teilen ihre Schwächen und Resistenzen.',
  ckAtkStack: (ty, n) => `${n} Pokémon greifen mit ${ty} an`,
  ckAtkStackSub: 'Mehr vom selben Typ hilft selten; andere Typen erreichen mehr Gegner.',
  ckDup: (n, m) => `${n} hat ${m} mehrfach`,
  ckSameType: (n, ty, k) => `${n} hat ${k} ${ty}-Attacken`,
  ckSameTypeSub: 'Eine zweite Attacke vom selben Typ bringt wenig; ein anderer Typ erreicht mehr Gegner.',
  ckDupSub: 'Dieselbe Attacke doppelt bringt nichts.',
  ckWeakMoves: (n, ms, k) => (k === 1 ? `${ms} ist schwach für ${n}` : `${ms} sind schwach für ${n}`),
  ckWeakMovesSub: 'Attacken, die es jetzt nutzen kann, treffen deutlich stärker.',
  ckRoles: 'Rollen',
  ckRoleName: (k) => ({ sweep: 'Sweeper', breaker: 'Angreifer', wall: 'Verteidiger', support: 'Unterstützer' })[k],
  ckRoleWhy: (k) => ({ sweep: 'schnell und stark', breaker: 'stark, aber nicht so schnell', wall: 'hält viel aus', support: 'robust und langsam' })[k],
  ckPlan: (k) => ({ sweep: '3 Attacken und eine Aufbau-Attacke', breaker: '4 Attacken', wall: '2 Attacken, Status und Heilung', support: '2 Attacken, Status und Unterstützung' })[k],
  ckSetup: (n) => `${n} könnte sich zuerst aufbauen`,
  ckSetupSub: 'Einmal aufgebaut räumt ein schneller Angreifer oft das ganze Team ab.',
  ckStatus: (n) => `${n} könnte Statusprobleme verursachen`,
  ckStatusSub: 'Verbrennung halbiert physischen Schaden, Paralyse bremst, Gift zermürbt, Schlaf verschafft Runden.',
  ckHeal: (n) => `${n} hielte mit Heilung länger durch`,
  ckHealSub: 'Ein robustes Pokémon, das sich heilt, zermürbt den Gegner.',
  ckCombo: (a, b) => `${b} passt zu ${a}`,
  ckComboNeed: (n, b) => `${n} hat ${b}, aber nichts, das es vorbereitet`,
  ckComboHex: (b) => `${b} trifft doppelt so stark, sobald der Gegner ein Statusproblem hat.`,
  ckComboPoison: (b) => `${b} trifft vergiftete Gegner doppelt so stark.`,
  ckAllOffense: 'Nur Angreifer',
  ckAllOffenseSub: (n) => `Niemand steckt für das Team ein. ${n} ist am robustesten und könnte unterstützen.`,
  ckAllDefense: 'Zu wenig Druck',
  ckAllDefenseSub: 'Robuste Teams zermürben den Gegner langsam; ein schneller Angreifer bringt es zu Ende.',
  ckNoSweeper: 'Kein schneller Angreifer',
  ckNoSweeperSub: 'Ein schnelles, starkes Pokémon erledigt geschwächte Gegner, bevor sie handeln.',
  ckAdd: (n) => `${n}: dazu`,
  ckBoostOff: (b, n) => `${b} passt nicht zu den Attacken von ${n}`,
  ckBoostOffSub: (b, phys) => (phys ? `${b} stärkt physische Attacken, doch es greift vor allem speziell an.` : `${b} stärkt Spezial-Attacken, doch es greift vor allem physisch an.`),
  ckNoSetup: (n) => `${n} kann hier keine passende Aufbau-Attacke lernen`,
  ckNoSetupSub: 'Als Sweeper setzt es auf starke Attacken; die Vorschläge achten auf Typen und Angriffswert.',
  ckFree: (n, k) => (k === 1 ? `${n} hat einen freien Attacken-Platz` : `${n} hat ${k} freie Attacken-Plätze`),
  ckFreeSub: (plan) => `Sein Plan: ${plan}. Zuerst kommen Attacken.`,
  ckIdle: (n, ms, k) => (k === 1 ? `${ms} bringt ${n} wenig` : `${ms} bringen ${n} wenig`),
  ckIdleSub: (plan) => `Sein Plan: ${plan}. Eine Attacke passt auf diesen Platz besser.`,
  ckSpread: (n) => `${n} hat noch keine FP`,
  ckSpreadUse: 'Sein häufigstes Wesen und seine FP auf Showdown:',
  ckSpreadRole: (r) => `Wesen und FP für seine Rolle (${r}):`,
  ckSugRole: (r) => `füllt eine fehlende Rolle: ${r}`,
  ckRunOn: (b) => `Passend zu deinem Durchlauf: nur Attacken, TMs, Items und Pokémon, die du vor ${b} haben kannst.`,
  ckRunOnEnd: 'Passend zu deinem Durchlauf: nur Attacken, TMs, Items und Pokémon, die du jetzt haben kannst.',
  ckLvOn: (l, b) => `Passend zu Level ${l}: nur Attacken, TMs, Items und Pokémon, die du vor ${b} haben kannst.`,
  ckLvRun: 'Mit „Mein Durchlauf“ richtet es sich nach deinem echten Fortschritt.',
  ckLvTick: 'Hakst du in „Mein Durchlauf“ geschlagene Kämpfe ab, richtet es sich nach deinem echten Fortschritt.',
  ckRunAll: 'Alles zeigen',
  ckRunUse: 'Nur, was ich haben kann',
  ckAbil: (n, a, b) => `${b} passt besser zu ${n} als ${a}`,
  ckAbilNone: (n) => `${n} hat keine Fähigkeit gewählt`,
  ckAbilBad: (a) => `${a} bremst es im Kampf.`,
  ckAbilWhy: (b, p) => (p ? `${p} seiner Art auf Showdown nutzen ${b}, und es passt zu seinem Set.` : `${b} passt besser zu seinem Set und seiner Rolle.`),
  ckTera: (n) => `${n} hat keinen Tera-Typ`,
  ckTeraSub: 'Ein Angriffs-Tera verstärkt seine stärkste Attacke, ein Abwehr-Tera dreht seine Schwächen um.',
  ckTeraAtk: (ty) => `Angriff: ${ty}`,
  ckTeraDef: (ty) => `Abwehr: ${ty}`,
  teraType: 'Tera-Typ', teraNone: 'Keiner',
  ckMt: 'Meta-Test',
  ckMtSub: (n) => `${n} Teams aus der Meta, je 100 simulierte Kämpfe gegen dein Team, danach ein Überblick, was funktioniert und was fehlt.`,
  ckMtStart: (n) => `Meta-Test starten (${n} × 100 Kämpfe)`,
  ckMtRun: (k, n, d) => `Team ${k} von ${n} · ${d}/100`,
  ckMtOld: 'Dein Team hat sich seit dem letzten Test geändert.',
  ckMtAgain: 'Neu testen',
  ckMtPrev: (d, p) => (d ? `${Math.abs(d)} ${Math.abs(d) === 1 ? 'Punkt' : 'Punkte'} ${d > 0 ? 'mehr' : 'weniger'} als beim Test davor (${p})` : `genauso wie beim Test davor (${p})`),
  ckMtWas: (ko, d) => `vorher ${ko} / ${d}`,
  ckMtTotal: (w, n) => `${w} von ${n} Kämpfen gewonnen`,
  ckMtGood: 'Stark gegen die Meta: Die meisten Teams tun sich mit deinem schwer.',
  ckMtMid: 'Ausgeglichen gegen die Meta: Manche Duelle gewinnt es, andere verliert es.',
  ckMtBad: 'Die Meta macht diesem Team das Leben schwer: Unten steht, wo es verliert.',
  ckMtTeams: 'Duelle, schwerstes zuerst',
  ckMtMine: 'Deine Pokémon',
  ckMtCarry: 'trägt das Team',
  ckMtWeak: 'Schwachstelle',
  ckMtThreats: 'Setzt dir am meisten zu',
  ckMtThreatRow: (ko, k) => `⌀ ${ko} K.O. gegen dein Team · in ${k} ${k === 1 ? 'Team' : 'Teams'}`,
  ckMtWorks: 'Was funktioniert',
  ckMtLacks: 'Was fehlt',
  ckMtWorkRow: (n, ko) => `${n} gewinnt seine Duelle: ⌀ ${ko} K.O. pro Kampf.`,
  ckMtSurvive: (n, p) => `${n} hält meist durch: fällt nur in ${p} der Kämpfe.`,
  ckMtLackRow: (n, p) => `${n} bringt wenig: fällt in ${p} der Kämpfe und besiegt kaum etwas.`,
  ckMtLackThreat: (n) => `Gegen ${n} hat niemand in deinem Team eine gute Antwort.`,
  ckMtSeeMeta: 'Konter dafür stehen unter Meta-Gefahren.',
  ckMtLackTeam: (p) => `Das schwerste Duell gewinnt es nur zu ${p}.`,
  ckMtNote: 'Simuliert eins gegen eins, mit derselben KI auf beiden Seiten; Champions wird im Doppel gespielt, nimm es also als Richtwert. In anderen Spielen nutzt der Test die meistgenutzten Pokémon und Sets von Showdown auf dem Level deines Teams.',
  ckMtTeamName: (n) => `Meta-Team ${n}`,
  ckSumTitle: (n, w) => `${n} ${n === 1 ? 'Hinweis' : 'Hinweise'}, davon ${w} wichtig`,
  ckSumTop: 'Das Wichtigste zuerst:',
  ckTeamGrp: 'Ganzes Team',
  ckGrpCount: (n) => `${n} ${n === 1 ? 'Hinweis' : 'Hinweise'}`,
  ckGrpWarn: (n) => `${n} wichtig`,
  ckGrpOk: 'alles gut',
  ckSwapFor: (n) => `Statt ${n}`,
  ckSwapKeep: (keep, why, out) => `${keep} passt besser ins Team (${why}); ${out} könnte Platz machen für:`,
  ckSwapOut: (out) => `${out} bringt dem Team am wenigsten; an seiner Stelle:`,
  ckFitCov: 'trifft Typen, die sonst keiner trifft',
  ckFitRes: 'hält mehr von dem aus, wo das Team schwach ist',
  ckFitRole: (r) => `der einzige ${r}`,
  ckFitBst: 'bessere Werte',
  ckFitMeta: 'auf Showdown viel häufiger genutzt',
  ckWhyRes: (s) => `hält ${s} aus`,
  ckSwapDone: (a, b) => `${b} ersetzt ${a}`,
  ckTeraUse: (ty, p) => `${p} auf Showdown`,
  ckTeraUseSub: 'Was Spieler auf Showdown am häufigsten wählen, und Ideen für dieses Team: Ein Angriffs-Tera verstärkt seine stärkste Attacke, ein Abwehr-Tera dreht seine Schwächen um.',
  ckDblProtect: (n, k) => `Nur ${n} von ${k} haben Schutzschild`,
  ckDblProtectSub: 'Im Doppel gewinnt Schutzschild Runden: Es wartet den K.O. durch den Partner, Bizarroraum oder einen Mogelhieb ab.',
  ckDblSpeed: 'Keine Tempo-Kontrolle',
  ckDblSpeedSub: 'Rückenwind, Bizarroraum oder Eissturm entscheiden im Doppel, wer zuerst angreift.',
  ckDblFake: 'Kein Mogelhieb und kein Umlenken',
  ckDblFakeSub: 'Mogelhieb oder Spotlight verschafft deinem Angreifer eine freie Runde.',
  ckDblAlly: (n, m) => `${m} von ${n} trifft auch den Partner`,
  ckDblAllySub: (who) => `Es würde ${who} treffen. Eine Attacke gegen ein Ziel oder ein immuner Partner verhindert das.`,
  ckDblFor: 'Geprüft für',
  ckPlayTitle: 'Dein Durchlauf-Team',
  ckPlayGuess: 'Sieht nach einem Durchlauf-Team aus (nach seinen Leveln)',
  ckPlaySet: 'Das ist mein Durchlauf-Team',
  ckCompSet: 'Wettkampf-Team',
  ckCompTitle: 'Wettkampf-Team',
  ckCompIs: 'Alles zählt: Wesen und Fähigkeiten sind frei wählbar, VM-Attacken sind Attacken wie alle anderen.',
  ckCompOther: (n) => `Hier zählt alles: Dein Durchlauf-Team in diesem Spiel ist „${n}“.`,
  ckCompLv: 'Alle auf Level 50 oder 100, darum wird es als Wettkampf-Team geprüft.',
  ckRuleHM: 'VM-Attacken bleiben.',
  ckRuleNat: 'Das Wesen ist das, mit dem es gefangen wurde.',
  ckRuleRelearn: 'Attacken niedrigerer Level sind markiert, wenn sie den Attacken-Erinnerer brauchen.',
  ckPlayDone: (n) => `„${n}“ ist dein Durchlauf-Team`,
  ckCompDone: (n) => `„${n}“ ist ein Wettkampf-Team`,
  ckWhyRelearn: (cost) => (cost ? 'Attacken-Erinnerer (Herzschuppe)' : 'Attacken-Erinnerer'),
  ckNatFixed: 'Das Wesen bleibt: Es ist das, mit dem es gefangen wurde (Minzen gibt es erst ab Schwert & Schild).',
  ckAbilAsk: (n) => `Welche Fähigkeit hat dein ${n}?`,
  ckAbilAskSub: 'In diesem Spiel lässt sie sich nicht ändern. Check und Kämpfe rechnen mit der, die du wählst.',
  ckAbilOnly: (a) => `Es kann nur ${a} haben.`,
  ckWhyPow: (n) => `Stärke ${n}`,
  ckWhyDmg: (d) => `${d > 0 ? '+' : '−'}${Math.abs(d)} % Schaden`,
  ckWhyNew: (s) => `neu: ${s}`,
  ckWhyLost: (s) => `verliert ${s}`,
  ckWhyFirst: 'schlägt zuerst',
  ckOpt: 'Alles verbessern',
  ckOptSub: 'Folgt dem wichtigsten Vorschlag, einem nach dem anderen, bis keiner mehr übrig ist. Du kannst es rückgängig machen.',
  ckOptDone: (n) => `${n} ${n === 1 ? 'Änderung' : 'Änderungen'} gemacht`,
  ckOptNone: 'Nichts mehr zu ändern',
  ckOptSE: (a, b) => `sehr effektiv gegen ${a} → ${b} Typen`,
  ckUndo: 'Rückgängig',
  ckUndone: 'Rückgängig gemacht',
  ckGrpAll: 'Alle aufklappen',
  ckGrpNone: 'Alle zuklappen',
  ckRoleAuto: 'Automatisch',
  ckRoleAutoSub: (r) => `aus Werten und Attacken: ${r}`,
  ckRolePick: (n) => `Rolle von ${n}`,
  ckRoleMine: 'selbst gewählt',
  ckRolesNote: 'Tippe auf eine Rolle, um sie selbst zu wählen; die Vorschläge richten sich danach.',
  ckItemDup: (it, a, n) => (n > 2 ? `${a} tragen alle ${it}` : `${a} tragen beide ${it}`),
  ckItemDupSub: 'In Champions darf jedes Item pro Team nur einmal vorkommen.',
  ckItemFits: (n, why) => `Am besten bei ${n}: ${why}.`,
  ckNoItem: (n) => `${n} trägt kein Item`,
  ckNoItemSub: (r) => `Items, die es am häufigsten trägt und die zu seiner Rolle passen (${r}).`,
  ckItemUse: (p, n) => `${p} der ${n} auf Showdown tragen es`,
  ckItemRole: (r) => `passt zur Rolle (${r})`,
  ckChoiceStatus: (n, it) => `${it} sperrt ${n} auf eine Attacke`,
  ckChoiceStatusSub: (ms) => `Mit einem Wahl-Item bleibt die erste gewählte Attacke, bis es ausgewechselt wird; ${ms} würde die Sperre verschenken.`,
  ckChoiceSide: (n, it) => `${it} passt nicht zu den Attacken von ${n}`,
  ckChoiceSideSub: (it, phys) => (phys ? `${it} stärkt nur physische Attacken.` : `${it} stärkt nur Spezial-Attacken.`),
  ckVest: (n, it) => `${it} blockiert die Status-Attacken von ${n}`,
  ckVestSub: (it, ms) => `Mit ${it} lassen sich nur Attacken wählen; ${ms} geht so nicht.`,
  ckMeta: 'Meta-Gefahren',
  ckMetaShort: 'Geschätzt aus 1-gegen-1-Duellen; kein Team kontert alles.',
  ckMetaCov: (p, n) => `Dein Team hat Antworten auf ${p} der ${n} meistgenutzten Pokémon, gewichtet nach ihrer Nutzung.`,
  ckMetaNone: 'Kein beliebtes Pokémon schlägt den Großteil deines Teams.',
  ckThreatUse: (u) => `in ${u} der Teams`,
  ckThreatBeats: (k, n) => (k >= n ? 'schlägt dein ganzes Team' : `schlägt ${k} deiner ${n} Pokémon`),
  ckThreatOnly: (a) => `nur ${a} hält dagegen`,
  ckCounter: 'Könnte kontern:',
  ckCounterAdd: 'Dazu',
  ckCounterFor: (n) => `statt ${n}`,
  ckCounterCov: (a, b) => `Meta-Abdeckung ${a} → ${b}`,
  ckCounterDone: (n) => `${n} ist mit seinem Meta-Build im Team`,
  ckMetaNote: 'Grobe Schätzung aus 1-gegen-1-Duellen gegen das meistgenutzte Set jedes Pokémon. Kein Team kontert alles: Ein Konter kann eine neue Lücke öffnen, darum zeigt die Abdeckung, ob sich ein Tausch unterm Strich lohnt.',
  ckSwapped: (a, b) => `${a} durch ${b} ersetzt`,
  ckNoteShort: 'Tippe auf einen Vorschlag, um ihn einzutauschen.',
  ckNote: (champ) => (champ
    ? 'Vorschläge sind Attacken, die das Pokémon in Champions lernen kann, sortiert nach Stärke, Typ-Bonus, dem genutzten Angriffswert und den Typen, die dein Team noch nicht trifft.'
    : 'Vorschläge sind Attacken, die das Pokémon in diesem Spiel jetzt nutzen kann: Level-Attacken bis zu seinem Level, TMs und Lehrer (keine Ei-Attacken). Sortiert nach Stärke, Typ-Bonus, dem genutzten Angriffswert und den Typen, die dein Team noch nicht trifft.'),
});

const CK_ODD = new Set([492, 776]); // Foul Play uses the target's Attack, Body Press the user's Defense
// never suggested: they only work in some situations (Upper Hand, Focus Punch, Dream Eater, Belch, Synchronoise,
// Last Resort, Snore, Fake Out, First Impression, Natural Gift, Fling, Spit Up, Stomping Tantrum's cousins…)
const CK_SKIP = new Set([918, 264, 138, 562, 485, 387, 173, 252, 660, 363, 374, 255, 120, 153]);
// worth less than their power says: they lower the user's attack or cost a lot of HP
const CK_COST = { 315: 0.75, 437: 0.75, 434: 0.75, 354: 0.75, 705: 0.75, 802: 0.8, 796: 0.6, 37: 0.85, 200: 0.85, 80: 0.85, 833: 0.85 }; // …and lock-in moves
// moves by job: status, set-up (physical, special), recovery, support; Hex-like and Venoshock-like partners
const CK_STATUS = [147, 261, 86, 92, 137, 79, 464, 78, 95, 77, 281, 47, 142];
const CK_BOOST_P = [349, 14, 837, 339, 508, 489, 468, 504, 775, 526, 74], CK_BOOST_S = [483, 417, 347, 294, 504, 775, 526, 74];
// which attacks a set-up move boosts: physical only, special only, or both
const CK_BOOST_PO = [349, 14, 837, 339, 508, 489, 468], CK_BOOST_SO = [483, 417, 347, 294], CK_BOOST_MIX = [504, 526, 74, 775];
const ckBoostSide = (id) => (CK_BOOST_PO.includes(id) ? 2 : CK_BOOST_SO.includes(id) ? 3 : 0);
const CK_HEAL = [105, 355, 303, 135, 236, 235, 234, 668, 659, 208, 273, 156];
const CK_UTIL = [446, 191, 390, 115, 113, 694, 269, 366, 433, 227, 432, 73, 164, 575, 215, 312, 270, 266, 476, 220, 182];
const CK_HEX = [506, 844], CK_VENOM = [474, 839], CK_POISON = [92, 77, 390];
/* attacks that are there for their job, not their damage: they are never called weak, never asked to give way
   and never count as a second move of a type. Pivots (U-turn, Volt Switch, Flip Turn), hazard and item removal
   (Rapid Spin, Mortal Spin, Knock Off), Fake Out, Grassy Glide, fixed damage (Seismic Toss, Night Shade, Super
   Fang, Dragon Rage, Sonic Boom, Psywave), Explosion and Self-Destruct, phazing attacks (Dragon Tail, Circle
   Throw), speed and stat control (Icy Wind, Electroweb, Snarl, Rock Tomb, Bulldoze, Nuzzle, Mud Shot), Pursuit,
   Foul Play and Body Press. Priority attacks (Sucker Punch, Aqua Jet…) count too. */
const CK_JOB = new Set([369, 521, 812, 229, 866, 282, 252, 803, 69, 101, 162, 82, 49, 149, 153, 120, 525, 509, 196, 527, 555, 317, 523, 609, 341, 228, 492, 776, 503]);
/* Doubles (Champions' ranked format, VGC): moves that hit both foes are there for that (Heat Wave next to Magma
   Storm, Rock Slide, Dazzling Gleam, Icy Wind…); moves that also hit the partner; Protect and its cousins;
   speed control; Fake Out and redirection */
let CK_DBL = false;
const CK_SPREAD = new Set([257, 157, 605, 59, 304, 874, 330, 284, 323, 196, 555, 527, 314, 239, 846, 847, 848, 831, 619, 618, 824, 825]);
const CK_ALLY = [89, 222, 523, 57, 435, 436, 482, 586, 572, 545, 570, 153, 120];
const CK_PROTECT = [182, 197, 596, 588, 661, 852, 792, 908];
const CK_SPEED = [366, 433, 196, 527, 86, 184];
const CK_REDIRECT = [266, 476];
const ckJob = (o) => !!o && (CK_JOB.has(o.id) || o.prio > 0 || ckHM(o.id) || (CK_DBL && CK_SPREAD.has(o.id)));
// attacks that spread status often enough to count as the status move of a wall (Body Slam, Scald, Nuzzle, Lava Plume, Discharge)
const CK_STATUSY = [34, 503, 609, 436, 435];
// non-attack moves that are never "idle" either: recovery, Protect and Detect, hazards and their removal, screens,
// speed control and redirection (in Doubles they make the team)
const CK_FIRM = new Set([...CK_HEAL, 182, 197, 596, 588, 661, 852, 792, 908, 432, 446, 191, 390, 115, 113, 694, 366, 433, 266, 476, 270, 502, 469, 501, 811]);
const CK_USEFUL = new Set([...CK_STATUS, ...CK_BOOST_P, ...CK_BOOST_S, ...CK_HEAL, ...CK_UTIL,
  97, 397, 334, 322, 133, 151, 174, 187, 114, 18, 46, 194, 271, 240, 241, 197, 214, 226]); // + speed and defense boosts, phazing, weather…
const CK_NONATK = { sweep: 1, breaker: 1, wall: 2, support: 2 }; // non-attack moves in each role's plan
const CK_ROLES = ['sweep', 'breaker', 'wall', 'support'];
const CK_PLAN_ATK = { sweep: 3, breaker: 4, wall: 2, support: 2 }; // attacks in each role's plan
// a member's role: the one chosen for it, else worked out from its base stats and the moves it has
const ckRole = (mb) => (CK_ROLES.includes(mb.role) ? mb.role : ckRoleAuto(mb));
function ckRoleAuto(mb) {
  const m = MON.get(mb.pid), [hp, a, d, sa, sd, sp] = m.stats, off = Math.max(a, sa), bulk = (hp + d + sd) / 3;
  const has = (list) => mb.mv.some((id) => list.includes(id));
  const nSup = mb.mv.filter((id) => CK_STATUS.includes(id) || CK_UTIL.includes(id)).length;
  const sc = {
    sweep: (sp - 70) / 30 + (off - 90) / 30 + (has(CK_BOOST_P) || has(CK_BOOST_S) ? 0.6 : 0),
    breaker: (off - 90) / 25 - Math.max(0, sp - 90) / 30 + 0.2,
    wall: (bulk - off) / 20 + (bulk - 80) / 30 + (has(CK_HEAL) ? 0.6 : 0),
    support: (bulk - off) / 25 + (70 - sp) / 40 + 0.5 * nSup,
  };
  return CK_ROLES.reduce((b, k) => (sc[k] > sc[b] ? k : b), 'sweep');
}
// a role worth naming for a Pokémon on its stats alone: a wall is bulky, a sweeper fast and strong, a breaker strong
function ckRoleOk(pid, role) {
  const [hp, a, d, sa, sd, sp] = MON.get(pid).stats;
  return role === 'wall' || role === 'support' ? (hp + d + sd) / 3 >= 85 : role === 'sweep' ? sp >= 90 && Math.max(a, sa) >= 95 : Math.max(a, sa) >= 100;
}
const ckBulk = (mb) => { const s = MON.get(mb.pid).stats; return (s[0] + s[2] + s[4]) / 3 - Math.max(s[1], s[3]) / 2; };
// items: what fits whom (English names, as Showdown and the item data use them)
let CK_IT = null;
const ckItemId = (en) => { if (!ITEMS) return 0; if (!CK_IT) { CK_IT = new Map(); ITEMS.byId.forEach((o) => CK_IT.set(o.en, o.id)); } return CK_IT.get(en) || 0; };
const CK_CHOICE = ['Choice Band', 'Choice Specs', 'Choice Scarf'];
const CK_ITEM_ROLE = {
  sweep: ['Life Orb', 'Choice Scarf', 'Focus Sash', 'Expert Belt', 'Lum Berry'],
  breaker: ['Choice Band', 'Choice Specs', 'Life Orb', 'Assault Vest', 'Expert Belt'],
  wall: ['Leftovers', 'Rocky Helmet', 'Sitrus Berry', 'Heavy-Duty Boots', 'Black Sludge'],
  support: ['Sitrus Berry', 'Leftovers', 'Light Clay', 'Mental Herb', 'Rocky Helmet'],
};
// how well an item suits a member: its role, and whether its moves work with it (a Choice item with status
// moves, an Assault Vest with status moves or Choice Band on a special attacker count far below zero)
function ckItemFit(mb, role, en) {
  const ms = memberMoves(mb), atks = ms.filter(ckDmg), status = ms.filter((o) => o.cat === 1).length;
  const np = atks.filter((o) => o.cat === 2).length, ns = atks.length - np, s = MON.get(mb.pid).stats;
  const bulk = (s[0] + s[2] + s[4]) / 3, off = role === 'sweep' || role === 'breaker', tough = role === 'wall' || role === 'support';
  if (CK_CHOICE.includes(en) && status) return -100;
  switch (en) {
    case 'Choice Band': return off && np >= 3 ? 35 : np >= ns && np ? 0 : -100;
    case 'Choice Specs': return off && ns >= 3 ? 35 : ns >= np && ns ? 0 : -100;
    case 'Choice Scarf': return off && atks.length >= 3 && s[5] >= 60 && s[5] <= 110 ? 35 : 0;
    case 'Assault Vest': return status ? -100 : bulk >= 80 ? 25 : 5;
    case 'Life Orb': case 'Expert Belt': return off ? 30 : -20;
    case 'Leftovers': case 'Rocky Helmet': case 'Sitrus Berry': case 'Heavy-Duty Boots': return tough ? 30 : bulk >= 85 ? 10 : 0;
    case 'Black Sludge': return memberTypes(mb).includes(4) ? (tough ? 35 : 10) : -100;
    case 'Focus Sash': return off && bulk < 75 ? 30 : -10;
    case 'Light Clay': return ms.some((o) => [115, 113, 694].includes(o.id)) ? 40 : -100;
    default: return 0;
  }
}
// abilities: what fits a set (on top of how often Showdown players pick them), and ones that hurt or only work
// outside battle
const CK_AB_BAD = { 54: -45, 112: -45, 129: -25, 103: -20, 100: -20, 50: -10, 53: -10, 118: -10, 35: -10, 237: -10 };
function ckAbilFit(mb, role, a, team) {
  const ms = memberMoves(mb).filter(ckDmg), ids = new Set(team.flatMap((x) => x.mv)), abs = new Set(team.map((x) => x.ab));
  const own = memberTypes(mb), it = itemObj(mb.item), en = it ? it.en : '';
  const off = role === 'sweep' || role === 'breaker', np = ms.filter((o) => o.cat === 2).length;
  const weather = (setter, move) => abs.has(setter) || ids.has(move);
  switch (a) {
    case 37: case 74: return np ? 45 : 0; // Huge Power, Pure Power
    case 101: return ms.filter((o) => o.power <= 60).length >= 2 ? 25 : -5; // Technician
    case 92: return ms.some((o) => (o.hits || 1) > 1) ? 30 : -5; // Skill Link
    case 91: return ms.some((o) => own.includes(o.type)) ? 20 : 0; // Adaptability
    case 62: return ids.has(263) || en === 'Flame Orb' || en === 'Toxic Orb' ? 20 : 0; // Guts
    case 90: return en === 'Toxic Orb' ? 35 : 0; // Poison Heal
    case 98: return en === 'Life Orb' ? 15 : 0; // Magic Guard
    case 33: return weather(2, 240) ? 30 : -10; // Swift Swim: rain
    case 34: return weather(70, 241) ? 30 : -10; // Chlorophyll: sun
    case 146: return weather(45, 201) ? 30 : -10; // Sand Rush: sandstorm
    case 202: return weather(117, 258) || ids.has(883) ? 30 : -10; // Slush Rush: hail or snow
    case 22: return role === 'wall' || role === 'support' ? 15 : 10; // Intimidate
    case 144: return 15; // Regenerator
    case 26: return effVs(5, own, 0) >= 2 ? 20 : 5; // Levitate, when Ground hits it hard
    case 3: case 153: return off ? 20 : 0; // Speed Boost, Moxie
    case 158: return memberMoves(mb).some((o) => o.cat === 1) ? 20 : -5; // Prankster with status moves
    default: return CK_AB_BAD[a] || 0;
  }
}
// Tera: the type of its strongest attack (twice the boost on its own type), or the type that turns the team's
// shared weaknesses and its own around
function ckTeraIdeas(mb, role, team, weakTypes, st) {
  const ms = memberMoves(mb).filter(ckDmg), own = memberTypes(mb);
  const best = ms.slice().sort((a, b) => ckValue(mb, b, st) - ckValue(mb, a, st))[0];
  const atkT = best ? best.type : own[0];
  const threats = new Map();
  weakTypes.forEach((a) => threats.set(a, 2));
  for (let a = 1; a <= 18; a++) if (effVs(a, own, 0) >= 2) threats.set(a, (threats.get(a) || 0) + (effVs(a, own, 0) >= 4 ? 2 : 1));
  let defT = 0, top = -99;
  for (let x = 1; x <= 18; x++) {
    let s = 0;
    for (const [a, w] of threats) { const e = effVs(a, [x], 0); s += w * (e === 0 ? 2 : e < 1 ? 1 : e > 1 ? -1 : 0); }
    for (let a = 1; a <= 18; a++) if (effVs(a, [x], 0) > 1) s -= 0.3; // a type with few weaknesses of its own
    if (s > top) { top = s; defT = x; }
  }
  const atk = { k: 'atk', ty: atkT, move: best }, def = { k: 'def', ty: defT };
  return (role === 'wall' || role === 'support' ? [def, atk] : [atk, def]).filter((x, i, a) => x.ty && a.findIndex((y) => y.ty === x.ty) === i);
}
const ckAnd = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${t('ckAnd')} ${xs[xs.length - 1]}`);
const ckStatOf = (o) => (o.cat === 2 ? 1 : 3); // index into the stat names: Attack or Sp. Atk
const ckDmg = (o) => !!(o && o.power && o.cat !== 1 && isAttack(o) && !CK_ODD.has(o.id) && o.id !== 237);
// what a member gets out of a move: power, same-type bonus, the attacking stat it uses, accuracy, hits, turns
function ckValue(mb, o, st) {
  if (!o || !o.power || o.cat === 1 || !isAttack(o)) return 0;
  const stat = CK_ODD.has(o.id) ? Math.max(st.atk, st.spa) : o.cat === 2 ? st.atk : st.spa;
  return o.power * (memberTypes(mb).includes(o.type) ? 1.5 : 1) * stat * ((o.acc || 100) / 100) * (o.hits || 1) * FLAG_X[o.flag || 0]
    * (o.prio > 0 ? 1.4 : 1); // striking first is worth more than its power says
}
/* During a run ("My run"), suggestions only offer what you can have by now: TMs and held items found in places
   reachable before the next big battle, and Pokémon you can catch (or evolve) by then. CK_RUN is set by the
   team page for the team being checked; null means everything counts. */
let CK_RUN = null;
/* a playthrough team (its level fits a point in the story, or "My run" follows it), with the filter on or off:
   HM moves stay (in Gen 1-4 only the Move Deleter takes them), natures can't change before mints (Gen 8),
   abilities not before the Ability Capsule (Gen 6), and moves of lower levels need the Move Reminder (none in
   Gen 1-2: a level-up move it skipped is gone) */
let CK_PLAY = false;
const ckHM = (id) => CK_PLAY && G.gen <= 6 && /^HM/.test(String((GD.tm || {})[id] || ''));
const CK_LUCK = /mom'?s savings|pok[ée]walker|steps|lottery|loto|mystery gift|event|serial code|game sync|wonder trade|link trade|home\b|random/i;
// the story position to judge by: your run when it is on (and this is its team); otherwise estimated from the
// team's level, as the last big battle a team of that level could have won. A team all at level 50 or 100 is a
// competitive team, not a playthrough: no estimate.
// One team per game can be the playthrough team (the team "My run" uses); a team marked competitive, and every
// other team once one is the playthrough team, is checked without playthrough rules.
const ckPlayTeam = () => { const r = runOf(), tm = r.team && teamById(r.team); return tm && tm.game === G.id ? tm : null; };
function ckProgress(tm) {
  if (isChamp() || !tm || !tm.mons.length || !runData() || tm.comp) return null;
  const play = ckPlayTeam();
  if (play && play.id !== tm.id) return null;
  const lvs = tm.mons.map((mb) => mb.lv || 5), A = Math.max(5, ...lvs), r = runOf();
  if (runOn() && r.step >= 0) return { src: 'run', r, A };
  if (!play && (lvs.every((l) => l === 50) || lvs.every((l) => l === 100))) return null; // a chosen playthrough team counts at any level
  let step = -1;
  GD.boss.forEach((b, i) => { if (!MAJOR.has(b.c) || fightKind(i) !== 'story') return; const k = stepOf(i); if (k != null && k > step && capOf(i) <= A + 2) step = k; });
  return { src: 'lv', r: Object.assign(r, { step }), A };
}
function ckRunFor(tm) {
  const pg = store.get('ckrun', true) === false ? null : ckProgress(tm), nb = pg ? nextBoss(pg.r) : -1;
  if (!pg || nb < 0) return null; // past the last big battle everything counts
  return { lim: stepOf(nb), nb, A: pg.A, starter: teamStarter(tm), src: pg.src };
}
// the earliest story step at which an item (key: item id) or TM (key: 'm' + move id) turns up: its exact spots,
// its shops and Serebii's places, each matched to a place with a story position; null when none matches
function itemStep(key) {
  const ig = IG[G.id];
  if (!ig || !GD.prog) return null;
  if (!ig.stepOf) {
    ig.stepOf = new Map();
    ig.areaKey = new Map();
    GD.areas.forEach((n, i) => {
      const st = areaStory(i);
      if (st) for (const k of [acqKey(n), acqKey(n.replace(/\s*\(.*\)\s*$/, ''))]) if (!ig.areaKey.has(k) || ig.areaKey.get(k) > st[0]) ig.areaKey.set(k, st[0]);
    });
  }
  if (ig.stepOf.has(key)) return ig.stepOf.get(key);
  let best = null;
  const see = (en) => {
    // a place, or a building named after one ("Goldenrod City Department Store", "Cianwood City Gym");
    // a gym's TM comes after beating its leader, one step later
    const gym = /\bgym\b/i.test(en) ? 1 : 0;
    let s = null;
    for (const k of [acqKey(en), acqKey(String(en).replace(/\s*\(.*\)\s*$/, ''))]) if (ig.areaKey.has(k)) { s = ig.areaKey.get(k); break; }
    if (s == null) {
      const k = acqKey(en);
      let len = 0;
      for (const [ak, st] of ig.areaKey) if (ak.length >= 6 && ak.length > len && k.startsWith(ak)) { len = ak.length; s = st; }
    }
    if (s != null && (best == null || s + gym < best)) best = s + gym;
  };
  for (const [a] of spotsOf(key)) if (ig.loc && ig.loc[a]) see(ig.loc[a][0]);
  for (const [, pl] of (ig.src && ig.src[key]) || []) if (ig.pl && ig.pl[pl]) see(ig.pl[pl][0]);
  // luck and extras don't count: Mom's shopping, the Pokéwalker, lotteries, events, trades with other players
  for (const [, p, n] of acqOf(key)) if (ig.ap && ig.ap[p] && !(n >= 0 && ig.an && ig.an[n] && CK_LUCK.test(ig.an[n][0]))) see(ig.ap[p][0]);
  ig.stepOf.set(key, best);
  return best;
}
// can you have it by now? (an item or TM without a known place counts as not yet, to be safe)
const ckHave = (key) => { if (!CK_RUN) return true; const s = itemStep(key); return s != null && s <= CK_RUN.lim; };
// moves the member can use now: everything in Champions; elsewhere level-up moves up to its level
// (its own and its earlier stages'), TMs and tutors, but no egg moves
function ckUsable(mb) {
  const out = new Set();
  if (isChamp()) return learnable(mb.pid);
  const m = MON.get(mb.pid), lf = m && learnFor(m);
  if (!lf) return out;
  const [L, M, , Tt] = lf.L;
  const gone = CK_PLAY && G.gen <= 2; // no Move Reminder in Gen 1-2
  for (const [lv, id] of L) if (lv <= mb.lv && !gone) out.add(id);
  M.forEach((id) => { if (ckHave('m' + id)) out.add(id); }); // during a run: TMs you have found by now
  if (!CK_RUN) (Tt || []).forEach((id) => out.add(id)); // tutors: where and when isn't known, so not during a run
  for (const [lv, id] of prevoMoves(mb.pid).lvl) if (lv <= mb.lv && !gone) out.add(id);
  return out;
}
// a move it only gets back from the Move Reminder: a level-up move below its level, and no TM or tutor for it now
function ckRelearn(mb, id) {
  if (!CK_PLAY || isChamp()) return false;
  const m = MON.get(mb.pid), lf = m && learnFor(m);
  if (!lf) return false;
  const [L, M, , Tt] = lf.L;
  if (M.includes(id) && ckHave('m' + id)) return false;
  if (!CK_RUN && (Tt || []).includes(id)) return false;
  return [...L, ...prevoMoves(mb.pid).lvl].some(([lv, x]) => x === id && lv < mb.lv);
}
// the best moves to swap in for `from`: strong for this member, not on the team yet, weighted by what the team
// needs. Two rules keep one card from undoing another: never a type the member keeps attacking with, and never
// the other kind of attack when the member is clearly physical or special (if nothing is left, no suggestion)
function ckSuggest(mb, team, weight, n = 2, from = null, loose = false) {
  const st = memberStats(mb), used = new Set(team.flatMap((x) => x.mv)), rows = [];
  const mine = new Set(memberMoves(mb).filter((o) => ckDmg(o) && (!from || o.id !== from.id)).map((o) => o.type)); // every copy of `from` goes
  for (const id of ckUsable(mb)) {
    if (used.has(id)) continue;
    const o = mv(id);
    if (!ckDmg(o) || o.flag || o.power < 40) continue;
    if (CK_SKIP.has(id)) continue;
    // Hex and Venoshock only with a move that sets them up
    if ((CK_HEX.includes(id) && !mb.mv.some((x) => CK_STATUS.includes(x))) || (CK_VENOM.includes(id) && !mb.mv.some((x) => CK_POISON.includes(x)))) continue;
    // a clearly physical or special member gets moves of its own kind, as the weaker-stat card asks
    const side = (st.atk >= st.spa * 1.2 ? 2 : st.spa >= st.atk * 1.2 ? 3 : 0) || mb.mv.map(ckBoostSide).find(Boolean) || 0;
    if ((mine.has(o.type) && !loose) || (side && o.cat !== side)) continue;
    const s = ckValue(mb, o, st) * weight(o) * (CK_COST[id] || 1) * (mine.has(o.type) ? 0.3 : 1);
    if (s > 0) rows.push({ o, s });
  }
  rows.sort((a, b) => b.s - a.s);
  const out = [], types = new Set();
  for (const r of rows) { // different types first, so the two ideas are really two
    if (types.has(r.o.type)) continue;
    types.add(r.o.type); out.push(r.o);
    if (out.length >= n) break;
  }
  return out;
}

function teamCheck(team, opt = {}) {
  CK_DBL = isChamp() && store.get('ckfmt', 'vgc') !== 'bss';
  const F = [], S = t('stats').slice(), names = team.map((mb) => monName(mb.pid));
  if (G.gen === 1) S[3] = S[4] = t('special'); // one Special stat in Gen 1
  const st = team.map(memberStats);
  const atk = team.map((mb) => memberMoves(mb).filter(ckDmg));
  const anyAtk = atk.some((a) => a.length);
  const gaps = anyAtk ? coverage(team).filter((c) => c.best < 2).map((c) => c.dt) : [];
  const hitsGap = (o) => gaps.some((d) => effVs(o.type, [d], 0) >= 2);
  const fixed = new Set(), kept = new Set(), offered = new Map(); // member|move with advice; member|move to keep; move -> member offered to
  const isFixed = (i, o) => fixed.has(i + '|' + o.id), isKept = (i, o) => kept.has(i + '|' + o.id);
  // (a priority move or one with a job does not count as the other move of its type: Sucker Punch next to Kowtow Cleave)
  const lastOwn = (i, o) => memberTypes(team[i]).includes(o.type) && !atk[i].some((x) => x !== o && x.type === o.type && !isFixed(i, x) && !ckJob(x));
  // the move to give up: the least useful one; a second move of a type the member already has counts half
  const worth = (i, o) => ckValue(team[i], o, st[i]) * (CK_COST[o.id] || 1) * (atk[i].some((x) => x !== o && x.type === o.type) ? 0.5 : 1);
  const weakest = (i, list) => list.filter((o) => !isFixed(i, o) && !isKept(i, o) && !lastOwn(i, o)).sort((a, b) => worth(i, a) - worth(i, b))[0];
  const fix = (i, from, weight, n = 2, again = false, loose = false) => {
    if (!from || isFixed(i, from) || isKept(i, from)) return null;
    const w = (o) => weight(o) * (!offered.has(o.id) ? 1 : offered.get(o.id) !== i ? 0.6 : again ? 1 : 0);
    // a duplicate or weak move may give way to a second move of a type the member has, when nothing else is left
    let sug = ckSuggest(team[i], team, w, n, from);
    if (!sug.length && loose) sug = ckSuggest(team[i], team, w, n, from, true);
    if (!sug.length) return null;
    fixed.add(i + '|' + from.id);
    sug.forEach((o) => offered.has(o.id) || offered.set(o.id, i));
    return { i, from, sug };
  };
  const newType = (i) => { const mine = new Set(atk[i].map((o) => o.type)); return (o) => (mine.has(o.type) ? 0.2 : 1) * (hitsGap(o) ? 1.6 : 1); }; // (ckSuggest drops kept types itself)

  // roles, and the combos that are already complete (their moves stay)
  const roles = team.map(ckRole);
  team.forEach((mb, i) => {
    const has = (list) => mb.mv.some((id) => list.includes(id));
    atk[i].forEach((o) => { if (ckJob(o)) kept.add(i + '|' + o.id); });
    if (has(CK_STATUS)) CK_HEX.forEach((id) => kept.add(i + '|' + id));
    if (has(CK_POISON)) CK_VENOM.forEach((id) => kept.add(i + '|' + id));
  });
  /* Pokémon swaps for the team-level cards: of the members a card is about, the one that brings the team least
     makes room, and Pokémon that fix what the card names could take its place (asked, never done by "Improve all") */
  const seOf = (ms) => new Set(typeIds().filter((dt) => ms.some((o) => effVs(o.type, [dt], 0) >= 2)));
  // how much players use a Pokémon (0-1, the most used one is 1): Chansey in Gen 1 is no weak link
  const UK = USAGE[usageKey()], topUse = UK ? Math.max(1, ...Object.values(UK.p).map((e) => e[1] || 0)) : 1;
  const metaOf = (pid) => { const u = !CK_PLAY && usageOf(pid); return u ? Math.min(1, Math.sqrt((u[1] || 0) / topUse)) : 0; };
  const weakAt = sharedWeak(defTable(team)).map((r) => r.at);
  const fitOf = (k) => {
    const rest = seOf(atk.filter((_, j) => j !== k).flat()), ts = memberTypes(team[k]), ab = team[k].ab;
    const cov = [...seOf(atk[k])].filter((d) => !rest.has(d)).length;
    const res = weakAt.filter((at) => effVs(at, ts, ab) < 1).length, worse = weakAt.filter((at) => effVs(at, ts, ab) > 1).length;
    const role = roles.filter((r) => r === roles[k]).length === 1 ? 1 : 0, bst = MON.get(team[k].pid).stats.reduce((a, x) => a + x, 0);
    const meta = metaOf(team[k].pid), s = MON.get(team[k].pid).stats;
    // a wall's worth is its bulk, an attacker's its stats in total
    const body = roles[k] === 'wall' || roles[k] === 'support' ? Math.max(0, ((s[0] + s[2] + s[4]) / 3 - 80) / 20) : 0;
    return { cov, res: res - worse, role, bst, meta, v: cov * 1.5 + (res - worse) * 2 + role * 2 + bst / 150 + body + meta * 6 };
  };
  const shown = new Set();
  const swapFor = (idxs, ok) => {
    if (opt.noSwap || team.length < 3 || !idxs.length) return null;
    // a staple of the metagame (among the most used) never makes room; when all of them are, no swap is offered
    const fits = idxs.map((k) => ({ k, f: fitOf(k) })).sort((a, b) => a.f.v - b.f.v), keep = fits[fits.length - 1], out = fits.find((x) => x.f.meta < 0.75);
    if (!out) return null;
    const chain = SP[MON.get(team[out.k].pid).sid].chain;
    // a later card names other Pokémon than an earlier one did (when there are any)
    const all = teamSuggestions(team.filter((_, j) => j !== out.k), 40).filter((r) => SP[MON.get(r.pid).sid].chain !== chain && ok(r))
      .map((r) => ({ ...r, s: r.score + metaOf(r.pid) * 4 })).sort((a, b) => b.s - a.s);
    const fresh = all.filter((r) => !shown.has(r.pid)), mons = (fresh.length ? fresh : all).slice(0, 3);
    if (!mons.length) return null;
    mons.forEach((r) => shown.add(r.pid));
    let note;
    if (idxs.length === 2 || (idxs.length <= 3 && keep.k !== out.k)) {
      // why the other one stays: what it has most over the one that makes room
      const d = [['cov', (keep.f.cov - out.f.cov) * 1.5], ['res', (keep.f.res - out.f.res) * 2], ['role', keep.f.role > out.f.role ? 2 : 0], ['bst', (keep.f.bst - out.f.bst) / 150], ['meta', (keep.f.meta - out.f.meta) * 6]].sort((a, b) => b[1] - a[1])[0][0];
      const why = d === 'meta' ? t('ckFitMeta') : d === 'cov' ? t('ckFitCov') : d === 'res' ? t('ckFitRes') : d === 'role' ? t('ckFitRole', t('ckRoleName', roles[keep.k])) : t('ckFitBst');
      note = t('ckSwapKeep', names[keep.k], why, names[out.k]);
    } else note = t('ckSwapOut', names[out.k]);
    return { note, fix: { i: out.k, mons, ask: true } };
  };
  const withSwap = (card, sw) => { if (sw) { card.body = `${card.body ? card.body + ' ' : ''}${sw.note}`; card.fixes = [...card.fixes, sw.fix]; } return card; };
  const typesOfPid = (pid) => typesOf(MON.get(pid));

  // team balance: something of everything (in Doubles, the cards below ask for Protect, speed control and Fake Out)
  if (team.length >= 4 && !CK_DBL) {
    const n = (ks) => roles.filter((r) => ks.includes(r)).length;
    const of = (ks) => team.map((_, i) => i).filter((i) => ks.includes(roles[i])), isR = (ks) => (r) => { const role = ckRoleAuto({ pid: r.pid, mv: [] }); return ks.includes(role) && ckRoleOk(r.pid, role); };
    if (!n(['wall', 'support'])) {
      const b = team.map((mb, i) => i).sort((x, y) => ckBulk(team[y]) - ckBulk(team[x]))[0];
      F.push(withSwap({ sev: 'warn', who: [], title: t('ckAllOffense'), body: t('ckAllOffenseSub', names[b]), fixes: [] }, swapFor(of(['sweep', 'breaker']), isR(['wall', 'support']))));
    } else if (n(['wall', 'support']) >= team.length - 1) F.push(withSwap({ sev: 'warn', who: [], title: t('ckAllDefense'), body: t('ckAllDefenseSub'), fixes: [] }, swapFor(of(['wall', 'support']), isR(['sweep', 'breaker']))));
    else if (!n(['sweep'])) F.push(withSwap({ sev: 'tip', who: [], title: t('ckNoSweeper'), body: t('ckNoSweeperSub'), fixes: [] }, swapFor(of(['breaker', 'wall', 'support']), isR(['sweep']))));
  }
  // a non-attack move goes into a free slot, else in place of the weakest attack while enough attacks stay;
  // undefined: no room
  const adds = team.map((mb) => 4 - mb.mv.filter(Boolean).length);
  const slot = (i, keepAtk) => {
    if (adds[i] > 0) return null; // taken only once a suggestion goes there (fixWith)
    return atk[i].length > keepAtk ? weakest(i, atk[i]) : undefined;
  };
  const fixWith = (i, from, ids) => {
    if (from === undefined || (from && (isFixed(i, from) || isKept(i, from)))) return null;
    const can = ckUsable(team[i]), sug = ids.filter((id) => can.has(id) && !team[i].mv.includes(id)).map(mv).filter(Boolean).slice(0, 2);
    if (!sug.length) return null;
    if (from) fixed.add(i + '|' + from.id); else adds[i]--;
    return { i, from, sug };
  };
  const canAny = (i, ids) => { const can = ckUsable(team[i]); return ids.some((id) => can.has(id)); };
  // free move slots (also a member with no moves at all): attacks first, as many as its role's plan wants,
  // its own type first; set-up, status and recovery moves come from the role cards below
  team.forEach((mb, i) => {
    const free = adds[i], need = Math.min(free, Math.max(0, CK_PLAN_ATK[roles[i]] - atk[i].length));
    if (!need) return;
    const own = memberTypes(mb).filter((x) => x <= 18), stab = atk[i].some((o) => own.includes(o.type));
    const sug = ckSuggest(mb, team, (o) => (stab ? 1 : own.includes(o.type) ? 1 : 0.15) * (hitsGap(o) ? 1.6 : 1), 3);
    if (!sug.length) return;
    adds[i]--;
    sug.forEach((o) => offered.has(o.id) || offered.set(o.id, i));
    F.push({ sev: 'warn', who: [mb.pid], title: t('ckFree', names[i], free), body: t('ckFreeSub', t('ckPlan', roles[i])), fixes: [{ i, from: null, sug }] });
  });

  // 1. the same move on two or more members, and who gets more out of it
  const byMove = new Map();
  atk.forEach((ms, i) => ms.forEach((o) => { if (!byMove.has(o.id)) byMove.set(o.id, []); if (!byMove.get(o.id).includes(i)) byMove.get(o.id).push(i); }));
  for (const [id, who] of byMove) {
    if (who.length < 2 || ckJob(mv(id))) continue;
    const o = mv(id), sk0 = STAT_KEYS[ckStatOf(o)];
    // a move of its own type that runs on its better attacking stat is its own to keep (Shadow Ball on Dragapult);
    // Fly on special Charizard is not
    const ownMove = (i) => memberTypes(team[i]).includes(o.type) && st[i][sk0] >= Math.max(st[i].atk, st[i].spa) * 0.9;
    if (who.every(ownMove)) continue;
    const val = who.map((i) => ({ i, v: ckValue(team[i], o, st[i]) })).sort((a, b) => b.v - a.v);
    const best = val[0], next = val[1], why = [];
    const stab = (i) => memberTypes(team[i]).includes(o.type);
    if (stab(best.i) && !stab(next.i)) why.push(t('ckStab'));
    const k = ckStatOf(o), sk = STAT_KEYS[k], a = st[best.i][sk], b = st[next.i][sk];
    if (a >= b * 1.1) why.push(t('ckStat', S[k], a, b));
    // weak for all of them (Tackle on everyone): nobody keeps it
    const alt = ckSuggest(team[best.i], team, () => 1, 1, o, true)[0], weakAll = alt && best.v < ckValue(team[best.i], alt, st[best.i]) * 0.45;
    const clear = !weakAll && best.v >= next.v * 1.15 && why.length;
    if (clear) kept.add(best.i + '|' + id);
    // nobody is asked to give up its only move of its own type; with no clear winner, the one that can spare it changes
    const onlyStab = ownMove;
    const spare = val.filter(({ i }) => !onlyStab(i));
    const fixes = (weakAll ? val : clear ? val.slice(1).filter(({ i }) => !onlyStab(i)) : spare.slice(-1)).map(({ i }) => fix(i, o, (x) => (x.type === o.type ? 0.4 : 1) * newType(i)(x), 2, false, weakAll)).filter(Boolean);
    F.push({ sev: weakAll ? 'warn' : 'tip', who: who.map((i) => team[i].pid), title: t('ckShared', o.name, ckAnd(who.map((i) => names[i])), who.length),
      body: weakAll ? t('ckSharedWeak') : clear ? t('ckFits', names[best.i], ckAnd(why)) : t('ckFitsSame'), fixes });
  }

  // 2. two members that attack with nearly the same types
  const types = atk.map((ms) => new Set(ms.map((o) => o.type)));
  for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) {
    // types both attack with through different moves (the same move on both is the card above)
    const own = (p, q) => new Set(atk[p].filter((o) => !atk[q].some((x) => x.id === o.id)).map((o) => o.type));
    const oi = own(i, j), oj = own(j, i), small = Math.min(types[i].size, types[j].size);
    const both = [...types[i]].filter((x) => types[j].has(x) && (oi.has(x) || oj.has(x)));
    if (both.length < 2 || both.length < Math.ceil((small * 2) / 3)) continue;
    // the one that gets less out of the shared types changes its weakest move of those types
    const part = (p) => atk[p].filter((o) => both.includes(o.type)), sum = (p) => part(p).reduce((s, o) => s + ckValue(team[p], o, st[p]), 0);
    const told = (q) => part(q).some((o) => isFixed(q, o)), keeps = (q) => atk[q].some((o) => isKept(q, o) && both.includes(o.type));
    const p = told(i) !== told(j) ? (told(i) ? i : j) : keeps(i) !== keeps(j) ? (keeps(i) ? j : i) : sum(i) <= sum(j) ? i : j;
    // a replacement of a shared type would only move the overlap around, and one the partner uses starts a new one
    const q = p === i ? j : i;
    const f = fix(p, weakest(p, part(p)), (x) => (both.includes(x.type) ? 0 : types[q].has(x.type) ? 0.3 : 1) * newType(p)(x));
    F.push({ sev: 'tip', who: [team[i].pid, team[j].pid], title: t('ckOverlap', names[i], names[j]),
      body: t('ckOverlapSub', ckAnd(both.map(tname))), fixes: f ? [f] : [] });
  }

  // 3. moves that use the weaker attacking stat
  team.forEach((mb, i) => {
    const { atk: A, spa: P } = st[i];
    const strong = A >= P * 1.2 ? 2 : P >= A * 1.2 ? 3 : 0;
    if (!strong) return;
    const off = atk[i].filter((o) => o.cat !== strong && !ckJob(o));
    if (!off.length || off.every((o) => isFixed(i, o))) return;
    const ks = strong === 2 ? [3, 1] : [1, 3];
    const f = fix(i, weakest(i, off), (x) => (x.cat === strong ? 1 : 0.2) * newType(i)(x));
    F.push({ sev: 'warn', who: [mb.pid], title: t('ckWeakStat', names[i]),
      body: t('ckWeakStatSub', ckAnd(off.map((o) => o.name)), off.length, S[ks[0]], st[i][STAT_KEYS[ks[0]]], S[ks[1]], st[i][STAT_KEYS[ks[1]]]), fixes: f ? [f] : [] });
  });

  // 4. no move of its own type
  team.forEach((mb, i) => {
    const own = memberTypes(mb).filter((x) => x <= 18);
    if (!atk[i].length || atk[i].some((o) => own.includes(o.type))) return;
    // (Chansey in Gen 1: its Normal moves would run on 5 Attack; Ice Beam and Thunderbolt are the right call)
    const f = fix(i, weakest(i, atk[i].filter((o) => !ckJob(o))), (x) => (own.includes(x.type) ? 1 : 0));
    if (!f) return;
    F.push({ sev: 'warn', who: [mb.pid], title: t('ckNoStab', names[i]), body: t('ckNoStabSub'), fixes: [f] });
  });

  // role plans: a sweeper sets up, walls heal and inflict status, supports inflict status; combos get their partner
  team.forEach((mb, i) => {
    const has = (list) => mb.mv.some((id) => list.includes(id)), role = roles[i];
    const push = (sev, title, body, f) => { if (f) F.push({ sev, who: [mb.pid], title, body, fixes: f.none ? [] : [f] }); };
    const hex = CK_HEX.find((id) => mb.mv.includes(id)), venom = CK_VENOM.find((id) => mb.mv.includes(id));
    if (hex && !has(CK_STATUS)) push('warn', t('ckComboNeed', names[i], moveName(hex)), t('ckComboHex', moveName(hex)), fixWith(i, slot(i, 1), CK_STATUS));
    else if (venom && !has(CK_POISON)) push('warn', t('ckComboNeed', names[i], moveName(venom)), t('ckComboPoison', moveName(venom)), fixWith(i, slot(i, 1), CK_POISON));
    else if (has(CK_STATUS) && !hex && canAny(i, CK_HEX)) {
      const s = mb.mv.find((id) => CK_STATUS.includes(id)), f = fixWith(i, slot(i, 0), CK_HEX);
      if (f) push('tip', t('ckCombo', moveName(s), f.sug[0].name), t('ckComboHex', f.sug[0].name), f);
    } else if (has(CK_POISON) && !venom && canAny(i, CK_VENOM)) {
      const s = mb.mv.find((id) => CK_POISON.includes(id)), f = fixWith(i, slot(i, 0), CK_VENOM);
      if (f) push('tip', t('ckCombo', moveName(s), f.sug[0].name), t('ckComboPoison', f.sug[0].name), f);
    }
    const np = atk[i].filter((o) => o.cat === 2).length, ns = atk[i].length - np;
    // a set-up move has to boost the attacks it uses: Dragon Dance needs physical attacks, Nasty Plot special ones
    const bst = mb.mv.find((id) => ckBoostSide(id));
    if (bst) {
      const bs = ckBoostSide(bst), mineN = bs === 2 ? np : ns, otherN = bs === 2 ? ns : np;
      if (mineN < 2 && otherN >= 2) push('warn', t('ckBoostOff', moveName(bst), names[i]), t('ckBoostOffSub', moveName(bst), bs === 2), fixWith(i, mv(bst), bs === 2 ? CK_BOOST_SO : CK_BOOST_PO)
        || { i, from: null, sug: [], none: true });
    } else if (role === 'sweep' && !has(CK_BOOST_MIX) && atk[i].length >= 3) {
      // the side its attacks use; a real mix of attacks on a balanced Pokémon gets a boost for both
      const ss = st[i].atk >= st[i].spa * 1.2 ? 2 : st[i].spa >= st[i].atk * 1.2 ? 3 : 0;
      const side = np >= 2 && ns <= 1 ? 2 : ns >= 2 && np <= 1 ? 3 : ss, fast = MON.get(mb.pid).stats[5] >= 100;
      const list = side === 2 ? (fast ? [14, 349, 837, 339, 508, 489, 468] : CK_BOOST_PO) : side === 3 ? CK_BOOST_SO : [...CK_BOOST_MIX, ...(np >= ns ? CK_BOOST_PO : CK_BOOST_SO)];
      // it gives up an attack of the other side first, so the set gets consistent; at least two boosted attacks stay
      const off = side ? atk[i].filter((o) => o.cat !== side) : [];
      const from = adds[i] > 0 ? slot(i, 2) : weakest(i, off) || slot(i, 2);
      const left = side ? atk[i].filter((o) => o.cat === side && o !== from).length : atk[i].length - (from ? 1 : 0);
      const f = left >= 2 ? fixWith(i, from, list) : null;
      if (f) push('tip', t('ckSetup', names[i]), t('ckSetupSub'), f);
      else if (mb.role === 'sweep' && !canAny(i, list)) push('tip', t('ckNoSetup', names[i]), t('ckNoSetupSub'), { none: true }); // chosen by hand: say why nothing comes
    }
    if ((role === 'wall' || role === 'support') && !has(CK_STATUS) && !has(CK_STATUSY) && !hex && !venom) push('tip', t('ckStatus', names[i]), t('ckStatusSub'), fixWith(i, slot(i, 1), CK_STATUS));
    if (role === 'wall' && !has(CK_HEAL)) push('tip', t('ckHeal', names[i]), t('ckHealSub'), fixWith(i, slot(i, 1), CK_HEAL));
    // non-attack moves: ones that rarely help always go, and beyond the role's plan the least useful go; attacks take their place
    const non = memberMoves(mb).filter((o) => o.cat === 1 && !isKept(i, o));
    const rank = (o) => (ckBoostSide(o.id) || CK_BOOST_MIX.includes(o.id) ? 0 : CK_HEAL.includes(o.id) ? 1 : CK_STATUS.includes(o.id) ? 2 : CK_UTIL.includes(o.id) ? 3 : 4);
    const good = non.filter((o) => CK_USEFUL.has(o.id)).sort((a, b) => rank(a) - rank(b));
    // beyond the plan only while fewer than two attacks are left (two attacks, set-up and recovery is a real set)
    const idle = [...non.filter((o) => !CK_USEFUL.has(o.id) && !CK_FIRM.has(o.id) && !ckHM(o.id)), ...(atk[i].length < 2 ? good.slice(CK_NONATK[role]).filter((o) => !CK_FIRM.has(o.id)) : [])];
    if (idle.length) {
      const f = fix(i, idle[0], newType(i));
      F.push({ sev: 'tip', who: [mb.pid], title: t('ckIdle', names[i], ckAnd(idle.map((o) => o.name)), idle.length), body: t('ckIdleSub', t('ckPlan', role)), fixes: f ? [f] : [] });
    }
  });

  // Doubles: Protect on most, speed control, Fake Out or redirection, and moves that hit the partner too
  if (CK_DBL && team.length >= 2) {
    const has = (mb, list) => mb.mv.some((id) => list.includes(id)), en = (mb) => ((itemObj(mb.item) || {}).en || '');
    const free = (mb) => !CK_CHOICE.includes(en(mb)) && en(mb) !== 'Assault Vest'; // a Choice item or Assault Vest can't use it
    const nProt = team.filter((mb) => has(mb, CK_PROTECT)).length;
    if (team.length >= 4 && nProt < Math.ceil(team.length / 2)) {
      const fixes = [];
      team.map((mb, i) => i).filter((i) => free(team[i]) && !has(team[i], CK_PROTECT)).sort((a, b) => (roles[b] === 'sweep' || roles[b] === 'breaker') - (roles[a] === 'sweep' || roles[a] === 'breaker'))
        .forEach((i) => { if (fixes.length < 2) { const f = fixWith(i, adds[i] > 0 ? null : weakest(i, atk[i]), CK_PROTECT); if (f) fixes.push(f); } });
      F.push({ sev: 'tip', who: [], title: t('ckDblProtect', nProt, team.length), body: t('ckDblProtectSub'), fixes });
    }
    if (team.length >= 4 && !team.some((mb) => has(mb, CK_SPEED))) {
      const order = team.map((mb, i) => i).sort((a, b) => (['support', 'wall'].includes(roles[b]) ? 1 : 0) - (['support', 'wall'].includes(roles[a]) ? 1 : 0));
      let f = null;
      for (const i of order) { if (f) break; if (canAny(i, CK_SPEED.slice(0, 4))) f = fixWith(i, adds[i] > 0 ? null : weakest(i, atk[i]), CK_SPEED.slice(0, 4)); }
      F.push({ sev: 'tip', who: [], title: t('ckDblSpeed'), body: t('ckDblSpeedSub'), fixes: f ? [f] : [] });
    }
    if (team.length >= 4 && !team.some((mb) => has(mb, [252, ...CK_REDIRECT]))) {
      let f = null;
      const can = team.some((mb, i) => canAny(i, [252, ...CK_REDIRECT]));
      for (let i = 0; i < team.length && !f; i++) if (free(team[i]) && canAny(i, [252, ...CK_REDIRECT])) f = fixWith(i, adds[i] > 0 ? null : weakest(i, atk[i]), [252, ...CK_REDIRECT]);
      if (can) F.push({ sev: 'tip', who: [], title: t('ckDblFake'), body: t('ckDblFakeSub'), fixes: f ? [f] : [] });
    }
    // a move that hits the partner: who it hits (no immunity by type or ability), and a single-target one instead
    const IMM = { 5: [26], 13: [10, 31, 78], 11: [11, 114, 87], 10: [18] };
    team.forEach((mb, i) => atk[i].filter((o) => CK_ALLY.includes(o.id)).forEach((o) => {
      const hit = team.filter((x, k) => k !== i && effVs(o.type, memberTypes(x), 0) > 0 && !(IMM[o.type] || []).includes(x.ab));
      if (!hit.length) return;
      const alt = { 89: [667, 838, 523], 222: [667, 838], 57: [710, 56, 503], 435: [85, 521], 436: [53, 394] }[o.id] || [];
      const f = alt.length && !isKept(i, o) ? fixWith(i, o, alt.filter((id) => !CK_ALLY.includes(id))) : null;
      F.push({ sev: 'tip', who: [mb.pid], title: t('ckDblAlly', names[i], o.name), body: t('ckDblAllySub', ckAnd(hit.map((x) => monName(x.pid)))), fixes: f ? [f] : [] });
    }));
  }

  // items: each one once in Champions (who keeps it, what the others hold instead), and items that fit the moves
  if (canHold() && itemsReady(true)) {
    const taken = new Set(team.map((mb) => mb.item).filter(Boolean)), avail = (id) => !IG[G.id] || IG[G.id].set.has(id);
    const use = (mb, id) => { const u = usageOf(mb.pid); const r = u && (u[2] || []).find(([x]) => x === id); return r ? r[1] : 0; };
    const score = (i, id) => use(team[i], id) + ckItemFit(team[i], roles[i], (itemObj(id) || {}).en || '');
    // other items for a member: its own usage list and its role's usual items, none the team holds, all fitting its moves
    const altItems = (i, without) => {
      const u = usageOf(team[i].pid), ids = [...(u ? (u[2] || []).map(([x]) => x) : []), ...CK_ITEM_ROLE[roles[i]].map(ckItemId)];
      return [...new Set(ids)].filter((id) => id && id !== without && !taken.has(id) && avail(id) && ckHave(String(id)) && itemObj(id) && ckItemFit(team[i], roles[i], itemObj(id).en) > -50)
        .sort((a, b) => score(i, b) - score(i, a)).slice(0, 2);
    };
    const itemFix = (i, items) => (items.length ? { i, item: team[i].item, items } : null);
    if (isChamp()) {
      const by = new Map();
      team.forEach((mb, i) => { if (mb.item) { if (!by.has(mb.item)) by.set(mb.item, []); by.get(mb.item).push(i); } });
      for (const [id, who] of by) {
        if (who.length < 2) continue;
        const rk = who.slice().sort((a, b) => score(b, id) - score(a, id)), best = rk[0], p = use(team[best], id);
        const why = p >= 5 ? t('ckItemUse', pct(Math.round(p)), names[best]) : t('ckItemRole', t('ckRoleName', roles[best]));
        F.push({ sev: 'warn', who: who.map((i) => team[i].pid), title: t('ckItemDup', itemName(id), ckAnd(who.map((i) => names[i])), who.length),
          body: `${t('ckItemDupSub')} ${t('ckItemFits', names[best], why)}`, fixes: rk.slice(1).map((i) => itemFix(i, altItems(i, id))).filter(Boolean) });
      }
    }
    team.forEach((mb, i) => {
      const it = itemObj(mb.item), en = it ? it.en : '';
      // no item yet: the ones its kind holds on Showdown and its role's usual items, that fit its moves
      if (!mb.item) {
        const f = itemFix(i, altItems(i, 0));
        if (f) F.push({ sev: 'tip', who: [mb.pid], title: t('ckNoItem', names[i]), body: t('ckNoItemSub', t('ckRoleName', roles[i])), fixes: [f] });
        return;
      }
      if (!en) return;
      const ms = memberMoves(mb), status = ms.filter((o) => o.cat === 1), atks = atk[i];
      const np = atks.filter((o) => o.cat === 2).length, ns = atks.length - np;
      // a status move goes for an attack, or the item for one that works with the set
      const moveFix = (o) => fix(i, o, newType(i));
      if (CK_CHOICE.includes(en) && status.length) {
        F.push({ sev: 'warn', who: [mb.pid], title: t('ckChoiceStatus', names[i], itemName(mb.item)), body: t('ckChoiceStatusSub', ckAnd(status.map((o) => o.name))),
          fixes: [moveFix(status[0]), itemFix(i, altItems(i, mb.item))].filter(Boolean) });
      } else if ((en === 'Choice Band' && ns > np) || (en === 'Choice Specs' && np > ns)) {
        const other = ckItemId(en === 'Choice Band' ? 'Choice Specs' : 'Choice Band');
        const items = [other, ...altItems(i, mb.item)].filter((x, k, a) => x && !taken.has(x) && avail(x) && a.indexOf(x) === k).slice(0, 2);
        F.push({ sev: 'warn', who: [mb.pid], title: t('ckChoiceSide', names[i], itemName(mb.item)), body: t('ckChoiceSideSub', itemName(mb.item), en === 'Choice Band'), fixes: [itemFix(i, items)].filter(Boolean) });
      } else if (en === 'Assault Vest' && status.length) {
        F.push({ sev: 'warn', who: [mb.pid], title: t('ckVest', names[i], itemName(mb.item)), body: t('ckVestSub', itemName(mb.item), ckAnd(status.map((o) => o.name))),
          fixes: [moveFix(status[0]), itemFix(i, altItems(i, mb.item))].filter(Boolean) });
      }
    });
  }

  // a slot still free after all that (its role's move can't be learned here): a support move, else an attack
  team.forEach((mb, i) => {
    if (adds[i] <= 0 || F.some((x) => x.fixes.some((f) => f.i === i && !f.from))) return;
    const free = adds[i], f = fixWith(i, null, CK_UTIL), sug = f ? f.sug : ckSuggest(mb, team, (o) => (hitsGap(o) ? 1.6 : 1), 2);
    if (!sug.length) return;
    if (!f) adds[i]--;
    F.push({ sev: 'tip', who: [mb.pid], title: t('ckFree', names[i], free), body: t('ckFreeSub', t('ckPlan', roles[i])), fixes: [{ i, from: null, sug }] });
  });

  // nature and EVs (stat points in Champions): an untrained member gets its Showdown spread, or one for its role
  const mode = statMode();
  if (mode === 'ev' || mode === 'sp') team.forEach((mb, i) => {
    if (mb.ev.some((x) => x > 0)) return;
    const u = usageOf(mb.pid), us = u && u[5];
    let nat, ev, why, inSp = false;
    // Champions usage already counts in stat points
    if (us && natureOf(us[0]) && us[1].some(Boolean)) { nat = us[0]; ev = us[1].slice(); why = t('ckSpreadUse'); inSp = mode === 'sp' && isChamp(); }
    else {
      const s = MON.get(mb.pid).stats, np = atk[i].filter((o) => o.cat === 2).length, ns = atk[i].length - np;
      const phys = np !== ns ? np > ns : st[i].atk >= st[i].spa, role = roles[i];
      if (role === 'wall' || role === 'support') {
        const def = s[2] <= s[4]; // the weaker defense gets the points
        nat = def ? (phys ? 'Impish' : 'Bold') : (phys ? 'Careful' : 'Calm');
        ev = def ? [252, 0, 252, 0, 4, 0] : [252, 0, 4, 0, 252, 0];
      } else if (role === 'breaker' && s[5] < 70) { nat = phys ? 'Adamant' : 'Modest'; ev = phys ? [252, 252, 0, 0, 4, 0] : [252, 0, 0, 252, 4, 0]; }
      else { nat = role === 'sweep' ? (phys ? 'Jolly' : 'Timid') : (phys ? 'Adamant' : 'Modest'); ev = phys ? [4, 252, 0, 0, 0, 252] : [4, 0, 0, 252, 0, 252]; }
      why = t('ckSpreadRole', t('ckRoleName', role));
    }
    if (mode === 'sp') ev = spFit(inSp ? ev : ev.map(evToSp)); else ev = ev.map((x) => Math.min(x, evCap()));
    // before mints the nature is the one it was caught with: only its EVs are up to you
    if (CK_PLAY && G.gen < 8 && natureOf(mb.nat)) { nat = mb.nat; why = `${why} ${t('ckNatFixed')}`; }
    const S = t('statsShort'), txt = ev.map((x, k) => (x ? `${x} ${S[k]}` : '')).filter(Boolean).join(' / ');
    F.push({ sev: 'tip', who: [mb.pid], title: t('ckSpread', names[i]), body: why, fixes: [{ i, spread: { nat, ev, txt } }] });
  });

  // abilities: a clearly better one, or one for a member that has none (no hidden ones during a run)
  if (gameHasAbil() && G.gen >= 3) team.forEach((mb, i) => {
    const list = abilOf(MON.get(mb.pid)).filter((x) => !((CK_RUN || CK_PLAY) && x.h && x.a !== mb.ab));
    if (list.length < 2 && mb.ab && list.some((x) => x.a === mb.ab)) return;
    if (CK_PLAY && G.gen < 6) {
      if (mb.ab && list.some((x) => x.a === mb.ab)) return; // what it has, it keeps
      if (list.length === 1) return F.push({ sev: 'tip', who: [mb.pid], title: t('ckAbilNone', names[i]), body: t('ckAbilOnly', abilName(list[0].a)), fixes: [{ i, abils: [list[0].a] }] });
      return F.push({ sev: 'tip', who: [mb.pid], title: t('ckAbilAsk', names[i]), body: t('ckAbilAskSub'), fixes: [{ i, abils: list.map((x) => x.a), ask: true }] });
    }
    const u = usageOf(mb.pid), use = (a) => { const r = u && (u[3] || []).find(([x]) => x === a); return r ? r[1] : 0; };
    const score = (a) => use(a) * 0.6 + ckAbilFit(mb, roles[i], a, team);
    const rk = list.map((x) => x.a).sort((a, b) => score(b) - score(a));
    const cur = list.some((x) => x.a === mb.ab) ? mb.ab : 0, best = rk[0];
    if (!best || best === cur || (cur && score(best) - score(cur) < 20)) return;
    const body = cur && CK_AB_BAD[cur] <= -20 ? t('ckAbilBad', abilName(cur)) : t('ckAbilWhy', abilName(best), use(best) >= 5 ? pct(Math.round(use(best))) : '');
    F.push({ sev: cur && CK_AB_BAD[cur] <= -20 ? 'warn' : 'tip', who: [mb.pid], title: cur ? t('ckAbil', names[i], abilName(cur), abilName(best)) : t('ckAbilNone', names[i]), body,
      fixes: [{ i, abils: rk.filter((a) => a !== cur).slice(0, 2) }] });
  });
  // Tera Type (Scarlet & Violet): an attacking and a defensive idea for a member that has none
  if (G.id === 'sv') {
    const weakTypes = sharedWeak(defTable(team)).map((r) => r.at);
    team.forEach((mb, i) => {
      if (mb.tera) return;
      // what players pick on Showdown first, then the ideas worked out for this team
      const u = usageOf(mb.pid), tu = (u && Array.isArray(u[6]) ? u[6] : []).filter(([ty, p]) => ty <= 18 && p >= 5).slice(0, 2);
      const own = ckTeraIdeas(mb, roles[i], team, weakTypes, st[i]);
      const ideas = [...tu.map(([ty, p]) => ({ k: 'use', ty, p })), ...own].filter((x, k, a) => a.findIndex((y) => y.ty === x.ty) === k).slice(0, 3);
      if (ideas.length) F.push({ sev: 'tip', who: [mb.pid], title: t('ckTera', names[i]), body: tu.length ? t('ckTeraUseSub') : t('ckTeraSub'), fixes: [{ i, tera: ideas }] });
    });
  }

  // 5. only physical or only special attacks
  const attackers = atk.map((ms, i) => ({ i, ms })).filter((x) => x.ms.length);
  if (attackers.length >= 3) {
    const cats = new Set(attackers.flatMap((x) => x.ms.map((o) => o.cat)));
    if (cats.size === 1) {
      const phys = cats.has(2), want = phys ? 3 : 2, sk = phys ? 'spa' : 'atk', other = phys ? 'atk' : 'spa';
      // the member whose other attacking stat is relatively best switches its weakest move
      const pick = attackers.slice().sort((a, b) => st[b.i][sk] / st[b.i][other] - st[a.i][sk] / st[a.i][other])[0];
      const f = fix(pick.i, weakest(pick.i, pick.ms), (x) => (x.cat === want ? 1 : 0) * newType(pick.i)(x));
      F.push({ sev: 'tip', who: [], title: t(phys ? 'ckPhys' : 'ckSpec'), body: phys ? t('ckPhysSub', G.gen >= 3) : t('ckSpecSub'), fixes: f ? [f] : [] });
    }
  }

  // 6. types nobody hits super effectively, and who could learn something for them
  const onlyAnswer = (i, o) => typeIds().some((dt) => effVs(o.type, [dt], 0) >= 2 && !atk.some((ms, k) => ms.some((x) => (k !== i || x.id !== o.id) && effVs(x.type, [dt], 0) >= 2)));
  if (gaps.length) {
    const fixes = [];
    for (const d of gaps.slice(0, 3)) {
      if (gaps.slice(0, gaps.indexOf(d)).some((e) => fixes.some((f) => f.sug.some((o) => effVs(o.type, [d], 0) >= 2)))) continue; // covered by an earlier idea
      const hits = (x) => (effVs(x.type, [d], 0) >= 2 ? 1 : 0);
      let best = null;
      team.forEach((mb, i) => {
        if (!atk[i].length || fixes.some((f) => f.i === i)) return;
        // it would give up its weakest move (never the last of its own type, nor the team's only answer to a type)
        const from = weakest(i, atk[i].filter((o) => !onlyAnswer(i, o)));
        const sug = from && ckSuggest(mb, team, hits, 1, from)[0];
        if (sug && (!best || ckValue(mb, sug, st[i]) > best.v)) best = { i, from, v: ckValue(mb, sug, st[i]) };
      });
      const f = best && fix(best.i, best.from, hits, 1, true); // naming a move again here says what it is good for
      if (f) fixes.push({ ...f, dt: d });
    }
    F.push(withSwap({ sev: 'warn', who: [], types: gaps, title: t('ckGaps', gaps.length), body: fixes.length ? t('ckGapsSub') : '', fixes }, fixes.length ? null : swapFor(team.map((_, i) => i), (r) => r.hit.length > 0)));
  }

  // 7. weaknesses three or more share
  const weak = sharedWeak(defTable(team));
  if (weak.length) {
    const hurt = team.map((_, i) => i).filter((i) => weak.some((r) => effVs(r.at, memberTypes(team[i]), team[i].ab) > 1));
    F.push(withSwap({ sev: 'warn', who: [], types: weak.map((r) => r.at), title: t('ckWeak'), body: t('ckWeakSub'), fixes: [] }, swapFor(hurt, (r) => r.res.length > 0)));
  }

  // 8. the same type three times, or two members with the same types
  const tcount = new Map();
  team.forEach((mb) => memberTypes(mb).filter((x) => x <= 18).forEach((x) => tcount.set(x, (tcount.get(x) || 0) + 1)));
  for (const [ty, n] of tcount) {
    if (n < 3) continue;
    const of = team.map((_, i) => i).filter((i) => memberTypes(team[i]).includes(ty));
    F.push(withSwap({ sev: 'tip', who: of.map((i) => team[i].pid), title: t('ckStack', tname(ty), n), body: t('ckStackSub'), fixes: [] }, swapFor(of, (r) => !typesOfPid(r.pid).includes(ty))));
  }
  const key = (mb) => memberTypes(mb).slice().sort().join('/');
  for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) {
    if (key(team[i]) !== key(team[j]) || memberTypes(team[i]).some((ty) => tcount.get(ty) >= 3)) continue;
    F.push(withSwap({ sev: 'tip', who: [team[i].pid, team[j].pid], title: t('ckSame', names[i], names[j]), body: t('ckStackSub'), fixes: [] }, swapFor([i, j], (r) => !typesOfPid(r.pid).some((x) => memberTypes(team[i]).includes(x)))));
  }
  // 9. one attacking type on three or more members (not counting a move they share: that has its own card)
  const solo = atk.map((ms) => new Set(ms.filter((o) => byMove.get(o.id).length < 2).map((o) => o.type)));
  const acount = new Map();
  types.forEach((s) => s.forEach((x) => acount.set(x, (acount.get(x) || 0) + 1)));
  for (const [ty, n] of acount) {
    if (n < 3 || solo.filter((s) => s.has(ty)).length < 2) continue;
    F.push({ sev: 'tip', who: team.filter((_, i) => types[i].has(ty)).map((mb) => mb.pid), title: t('ckAtkStack', tname(ty), n), body: t('ckAtkStackSub'), fixes: [] });
  }
  // 10. several moves of one type on one member: the strongest stays, another type reaches more
  team.forEach((mb, i) => {
    const by = new Map();
    atk[i].filter((o) => !ckJob(o)).forEach((o) => { if (!by.has(o.type)) by.set(o.type, []); if (!by.get(o.type).includes(o)) by.get(o.type).push(o); });
    for (const [ty, ms] of by) {
      if (ms.length < 2) continue;
      const rest = ms.slice().sort((a, b) => ckValue(mb, b, st[i]) - ckValue(mb, a, st[i])).slice(1);
      if (rest.every((o) => isKept(i, o))) continue;
      const f = fix(i, weakest(i, rest), (x) => (x.type === ty ? 0 : 1) * newType(i)(x));
      F.push({ sev: 'tip', who: [mb.pid], title: t('ckSameType', names[i], tname(ty), ms.length), body: t('ckSameTypeSub'), fixes: f ? [f] : [] });
    }
  });
  // 11. the same move more than once on one member, and moves far weaker than what it can use now
  team.forEach((mb, i) => {
    const ids = mb.mv.filter(Boolean), dup = [...new Set(ids.filter((id, k) => ids.indexOf(id) !== k))].map(mv).filter(Boolean);
    dup.forEach((o) => {
      const f = isFixed(i, o) ? null : fix(i, o, newType(i), 2, false, true);
      F.push({ sev: 'warn', who: [mb.pid], title: t('ckDup', names[i], o.name), body: t('ckDupSub'), fixes: f ? [f] : [] });
      if (!f) fixed.add(i + '|' + o.id);
    });
    // only measured against moves of new types: a weaker move of its own kind is no reason to double a type
    const best = ckSuggest(mb, team, () => 1, 1)[0], top = best ? ckValue(mb, best, st[i]) * (CK_COST[best.id] || 1) : 0;
    const weakMs = atk[i].filter((o) => !ckJob(o) && !isFixed(i, o) && !isKept(i, o) && !dup.includes(o) && ckValue(mb, o, st[i]) < top * 0.6);
    if (!weakMs.length) return;
    const f = fix(i, weakest(i, weakMs), newType(i));
    F.push({ sev: 'tip', who: [mb.pid], title: t('ckWeakMoves', names[i], ckAnd(weakMs.map((o) => o.name)), weakMs.length), body: t('ckWeakMovesSub'), fixes: f ? [f] : [] });
  });
  return { F, anyAtk, roles };
}

// why a move is suggested, in a few words: its strength against the move it replaces, the types the team
// then hits super effectively that it did not before (or no longer), and striking first
const ckSE = (team) => new Set(typeIds().filter((dt) => team.some((mb) => memberMoves(mb).some((o) => ckDmg(o) && effVs(o.type, [dt], 0) >= 2))));
function ckWhy(team, f, o) {
  if (!ckDmg(o) || !o.power) return ckRelearn(team[f.i], o.id) ? t('ckWhyRelearn', G.gen <= 7 && G.id !== 'lgpe') : '';
  const mb = team[f.i], st = memberStats(mb), stab = memberTypes(mb).includes(o.type), out = [];
  out.push(`${t('ckWhyPow', o.power)}${stab ? ' · STAB' : ''}`);
  const v0 = f.from && ckDmg(f.from) ? ckValue(mb, f.from, st) : 0;
  if (v0) {
    const d = Math.round((ckValue(mb, o, st) / v0 - 1) * 100);
    if (Math.abs(d) >= 10) out.push(t('ckWhyDmg', d));
  }
  const after = team.map((x, k) => {
    if (k !== f.i) return x;
    const mv2 = x.mv.slice(), j = f.from ? mv2.indexOf(f.from.id) : mv2.findIndex((id) => !id);
    if (j >= 0) mv2[j] = o.id; else mv2.push(o.id);
    return { ...x, mv: mv2 };
  });
  const a = ckSE(team), b = ckSE(after), gain = [...b].filter((d) => !a.has(d)), lost = [...a].filter((d) => !b.has(d));
  if (gain.length) out.push(t('ckWhyNew', gain.slice(0, 3).map(tname).join(', ') + (gain.length > 3 ? ' …' : '')));
  if (lost.length) out.push(t('ckWhyLost', lost.slice(0, 3).map(tname).join(', ')));
  if (o.prio > 0) out.push(t('ckWhyFirst'));
  if (ckRelearn(mb, o.id)) out.push(t('ckWhyRelearn', G.gen <= 7 && G.id !== 'lgpe'));
  return out.join(' · ');
}
function ckRunBanner(tm) {
  if (isChamp()) {
    const fmt = store.get('ckfmt', 'vgc') === 'bss' ? 'bss' : 'vgc';
    return `<div class="pad ckfmt"><span>${esc(t('ckDblFor'))}</span><div class="seg" role="group" aria-label="${esc(t('ckDblFor'))}">${['vgc', 'bss'].map((k) => `<button data-act="ckfmt" data-f="${k}" class="${k === fmt ? 'on' : ''}" aria-pressed="${k === fmt}">${esc(t(k === 'vgc' ? 'chDoubles' : 'chSingles'))}</button>`).join('')}</div></div>`;
  }
  if (!runData() || !tm.mons.length) return '';
  const pg = ckProgress(tm), play = ckPlayTeam(), mine = play && play.id === tm.id;
  const btn = (act, label) => `<button class="linkbtn" data-act="${act}">${esc(label)}</button>`;
  // competitive: say why, and offer to make it the playthrough team
  if (!pg) {
    const why = tm.comp ? t('ckCompIs') : play ? t('ckCompOther', play.name) : t('ckCompLv');
    return `<div class="ckrun"><b class="ckmode">${esc(t('ckCompTitle'))}</b><p>${esc(why)}</p>${btn('ckplay', t('ckPlaySet'))}</div>`;
  }
  const rules = [G.gen <= 6 ? t('ckRuleHM') : '', G.gen < 8 ? t('ckRuleNat') : '', t('ckRuleRelearn')].filter(Boolean).join(' ');
  const head = `<b class="ckmode">${esc(t(mine ? 'ckPlayTitle' : 'ckPlayGuess'))}</b><p>${esc(rules)}</p>`;
  const choose = `<div class="ckbtnrow">${mine ? '' : btn('ckplay', t('ckPlaySet'))}${btn('ckcomp', t('ckCompSet'))}</div>`;
  if (nextBoss(pg.r) < 0) return `<div class="ckrun">${head}${choose}</div>`;
  const on = !!CK_RUN, b = on ? bossName(GD.boss[CK_RUN.nb].n) : '';
  // with the run on but nothing ticked off yet, the hint says how to make it follow the real progress
  const txt = !on ? '' : pg.src === 'lv' ? `${t('ckLvOn', pg.A, b)} ${t(runOn() ? 'ckLvTick' : 'ckLvRun')}` : t('ckRunOn', b);
  return `<div class="ckrun">${head}${on ? `<p>${esc(txt)}</p>` : ''}${btn('ckrun', on ? t('ckRunAll') : t('ckRunUse'))}${choose}</div>`;
}
// this team becomes the playthrough team of its game (the one "My run" uses), or a competitive team
function ckSetPlay(tm, play) {
  const r = runOf();
  if (play) { delete tm.comp; r.team = tm.id; } else { tm.comp = true; if (r.team === tm.id) r.team = ''; }
  saveRun(r);
  saveTeams();
  toast(t(play ? 'ckPlayDone' : 'ckCompDone', tm.name));
}
function teamCheckHtml(team, tm) {
  const { F, anyAtk, roles } = teamCheck(team);
  // the buttons of one suggestion row (the overview uses the first one)
  const chips = (f) => f.mons ? f.mons.map((r) => { const why = [r.role && ckRoleOk(r.pid, r.role) ? t('ckRoleName', r.role) : '', r.res.length ? t('ckWhyRes', r.res.slice(0, 3).map(tname).join(', ')) : '', r.hit.length ? t('ckWhyNew', r.hit.slice(0, 3).map(tname).join(', ')) : ''].filter(Boolean).join(' · ');
      return `<button data-act="ckswapmon" data-r="${f.i}" data-cp="${r.pid}" class="ckwhyb">${spr(r.pid, 28)}<span>${esc(monName(r.pid))}${why ? `<small class="ckwhy">${esc(why)}</small>` : ''}</span>${ICON.swap}</button>`; })
    : f.abils ? f.abils.map((a) => `<button data-act="ckab" data-i="${f.i}" data-to="${a}"><span>${esc(abilName(a))}</span>${ICON.swap}</button>`)
    : f.tera ? f.tera.map((x) => `<button data-act="cktera" data-i="${f.i}" data-to="${x.ty}">${pill(x.ty, 'xs')}<span>${esc(x.k === 'use' ? t('ckTeraUse', tname(x.ty), pct(Math.round(x.p))) : t(x.k === 'atk' ? 'ckTeraAtk' : 'ckTeraDef', tname(x.ty)))}</span>${ICON.swap}</button>`)
    : f.spread ? [`<button data-act="ckspread" data-i="${f.i}" data-n="${esc(f.spread.nat)}" data-e="${f.spread.ev.join(',')}"><span>${esc(natureName(f.spread.nat))} · ${esc(f.spread.txt)}</span>${ICON.swap}</button>`]
    : f.items ? f.items.map((id) => `<button data-act="ckitem" data-i="${f.i}" data-to="${id}">${itemIcon(id, 24)}<span>${esc(itemName(id))}</span>${ICON.swap}</button>`)
    : f.sug.map((o) => { const why = ckWhy(team, f, o); return `<button data-act="ckswap" data-i="${f.i}" data-from="${f.from ? f.from.id : ''}" data-to="${o.id}"${why ? ' class="ckwhyb"' : ''}>${pill(o.type, 'xs')}<span>${esc(o.name)}${why ? `<small class="ckwhy">${esc(why)}</small>` : ''}</span>${ICON.swap}</button>`; });
  const forText = (f) => f.mons ? t('ckSwapFor', monName(team[f.i].pid)) : f.items ? (f.item ? t('ckInstead', monName(team[f.i].pid), itemName(f.item)) : t('ckAdd', monName(team[f.i].pid)))
    : f.abils || f.tera || f.spread ? monName(team[f.i].pid)
    : f.from ? t('ckInstead', monName(team[f.i].pid), f.from.name) : t('ckAdd', monName(team[f.i].pid));
  const fixRow = (f) => `<div class="ckfix">${spr(team[f.i].pid, 30, team[f.i].shiny)}<div class="grow"><span class="ckfor">${f.dt ? `${pill(f.dt, 'xs')} ` : ''}${esc(forText(f))}</span><div class="ckmv">${chips(f).join('')}</div></div></div>`;
  const card = (x) => `<div class="card ck ${x.sev}"><div class="ckh"><span class="ckic" aria-hidden="true">${x.sev === 'warn' ? '!' : 'i'}</span><div class="grow"><b>${esc(x.title)}</b>${x.types ? `<div class="tps">${x.types.map((d) => pill(d, 'xs')).join('')}</div>` : ''}${x.body ? `<p>${esc(x.body)}</p>` : ''}</div>${x.who.length ? `<span class="ckwho">${x.who.slice(0, 3).map((p) => spr(p, 36)).join('')}</span>` : ''}</div>${x.fixes.map(fixRow).join('')}</div>`;
  // which group a finding belongs to: the one member it is about, else the whole team
  const groupOf = (x) => {
    if (x.fixes.some((f) => f.mons)) return -1;
    const is = [...new Set(x.fixes.map((f) => f.i))];
    if (is.length === 1 && (x.who.length <= 1 || x.who.every((p) => p === team[is[0]].pid))) return is[0];
    if (!x.fixes.length && x.who.length === 1) { const i = team.findIndex((mb) => mb.pid === x.who[0]); if (i >= 0) return i; }
    return -1;
  };
  const prio = (x) => (x.sev === 'warn' ? 2 : 1) + (x.fixes.length ? 0.5 : 0);
  const order = F.map((x, k) => ({ x, k, g: groupOf(x) }));
  const top = order.filter((o) => o.x.fixes.length).sort((p, q) => prio(q.x) - prio(p.x) || p.k - q.k).slice(0, 3);
  const nWarn = F.filter((x) => x.sev === 'warn').length;
  const undo = tm && ckCanUndo(tm), log = tm && CK_LOG.get(tm.id);
  const btns = (top.length || undo) && tm ? `<div class="ckbtns">${top.length ? `<button class="btn sm" data-act="ckopt">${esc(t('ckOpt'))}</button>` : ''}${undo ? `<button class="btn sm ghost" data-act="ckundo">${esc(t('ckUndo'))}</button>` : ''}</div>` : '';
  const logHtml = log && log.length ? `<details class="cklog"><summary>${esc(t('ckOptDone', log.length))}${log.se && log.se[1] !== log.se[0] ? ` · ${esc(t('ckOptSE', log.se[0], log.se[1]))}` : ''}</summary><ul>${log.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '';
  const sum = F.length ? `<div class="card cksum"><b class="cksumh">${esc(t('ckSumTitle', F.length, nWarn))}</b>${logHtml}${top.length ? `<small>${esc(t('ckSumTop'))}</small>${top.map(({ x }) => { const f = x.fixes[0]; return `<div class="cksrow">${spr(team[f.i].pid, 30, team[f.i].shiny)}<div class="grow"><span>${esc(x.title)}</span><div class="ckmv">${chips(f)[0]}</div></div></div>`; }).join('')}` : ''}${btns}${top.length ? `<p class="ckopth">${esc(t('ckOptSub'))}</p>` : ''}</div>`
    : `<p class="note ckok">${esc(t('ckAllGood'))}</p>${logHtml || btns ? `<div class="card cksum">${logHtml}${btns}</div>` : ''}`;
  const open = CK_OPEN.get(tm ? tm.id : '') || ckOpen0(team);
  const teamCards = order.filter((o) => o.g < 0).map((o) => o.x);
  const groupHtml = (i) => {
    const xs = order.filter((o) => o.g === i).map((o) => o.x), mb = team[i], w = xs.filter((x) => x.sev === 'warn').length, on = open.has(i);
    return `<div class="ckgrp${on ? ' on' : ''}"><div class="ckgh"><button class="ckgt" data-act="ckgrp" data-g="${i}" aria-expanded="${on}">${spr(mb.pid, 36, mb.shiny)}<span class="grow"><b>${esc(monName(mb.pid))}</b><small>${esc(xs.length ? t('ckGrpCount', xs.length) : t('ckGrpOk'))}${w ? ` · <span class="ckgw">${esc(t('ckGrpWarn', w))}</span>` : ''}</small></span>${ICON.chev}</button><button class="ckrk ${roles[i]}" data-act="ckrole" data-i="${i}" aria-label="${esc(t('ckRolePick', monName(mb.pid)))}">${esc(t('ckRoleName', roles[i]))}${CK_ROLES.includes(mb.role) ? ' ·' : ''}</button></div>${on ? `<div class="ckgb ckgm"><p class="note ckplan">${esc(CK_ROLES.includes(mb.role) ? t('ckRoleMine') : t('ckRoleWhy', roles[i]))} · ${esc(t('ckPlan', roles[i]))}</p>${xs.map(card).join('')}</div>` : ''}</div>`;
  };
  const teamGrp = teamCards.length ? `<div class="ckgrp${open.has('team') ? ' on' : ''}"><div class="ckgh"><button class="ckgt" data-act="ckgrp" data-g="team" aria-expanded="${open.has('team')}"><span class="ckteam">${team.slice(0, 3).map((mb) => spr(mb.pid, 28)).join('')}</span><span class="grow"><b>${esc(t('ckTeamGrp'))}</b><small>${esc(t('ckGrpCount', teamCards.length))}</small></span>${ICON.chev}</button></div>${open.has('team') ? `<div class="ckgb">${teamCards.map(card).join('')}</div>` : ''}</div>` : '';
  return `${tm ? ckRunBanner(tm) : ''}${anyAtk ? '' : `<p class="note">${esc(t('ckNoMoves'))}</p>`}${sum}
  ${F.length ? `<div class="ckall"><button class="linkbtn" data-act="ckgrp" data-g="all">${esc(t(team.every((_, i) => open.has(i)) ? 'ckGrpNone' : 'ckGrpAll'))}</button></div>` : ''}${teamGrp}${team.map((_, i) => groupHtml(i)).join('')}<p class="note ckrnote">${esc(t('ckRolesNote'))}</p>
  ${F.some((x) => x.fixes.length) ? noteI(t('ckNoteShort'), t('ckNote', isChamp())) : ''}
  ${ckMetaHtml(team)}${tm ? ckMetaTestHtml(tm) : ''}`;
}
// undo for every change made from the Check tab: the team before, and after (an edit elsewhere ends it)
const CK_UNDO = new Map(), CK_LOG = new Map();
function ckPush(tm, before) {
  const a = CK_UNDO.get(tm.id) || [];
  a.push({ b: before, a: JSON.stringify(tm.mons) });
  if (a.length > 30) a.shift();
  CK_UNDO.set(tm.id, a);
  CK_LOG.delete(tm.id);
}
function ckCanUndo(tm) {
  const a = CK_UNDO.get(tm.id);
  if (a && a.length && a[a.length - 1].a !== JSON.stringify(tm.mons)) CK_UNDO.delete(tm.id);
  return !!(CK_UNDO.get(tm.id) || []).length;
}
function ckUndo(tm) {
  if (!ckCanUndo(tm)) return false;
  tm.mons = JSON.parse(CK_UNDO.get(tm.id).pop().b);
  CK_LOG.delete(tm.id);
  saveTeams();
  toast(t('ckUndone'));
  return true;
}
// one suggestion applied in place, without saving; returns a line for the log
function ckApply(tm, f) {
  const mb = tm.mons[f.i];
  if (!mb) return '';
  const who = monName(mb.pid);
  if (f.abils) { mb.ab = f.abils[0]; return `${who}: ${abilName(f.abils[0])}`; }
  if (f.tera) { mb.tera = f.tera[0].ty; return `${who}: ${t('teraType')} ${tname(f.tera[0].ty)}`; }
  if (f.spread) { mb.nat = f.spread.nat; mb.ev = f.spread.ev.slice(); return `${who}: ${natureName(f.spread.nat)} · ${f.spread.txt}`; }
  if (f.items) { const from = mb.item; mb.item = f.items[0]; return `${who}: ${from ? `${itemName(from)} → ` : ''}${itemName(f.items[0])}`; }
  if (!f.sug || !f.sug.length) return '';
  const to = f.sug[0].id;
  if (!f.from) {
    const k = mb.mv.findIndex((x) => !x);
    if (k >= 0) mb.mv[k] = to; else if (mb.mv.length < 4) mb.mv.push(to); else return '';
    return `${who}: + ${moveName(to)}`;
  }
  const k = mb.mv.indexOf(f.from.id);
  if (k < 0) return '';
  mb.mv[k] = to;
  return `${who}: ${f.from.name} → ${moveName(to)}`;
}
// follows the most important suggestion again and again until none is left (or it would go round in circles)
function ckOptimise(tm) {
  // greedy: apply the most important fix, check again, repeat. A fix that changes nothing or leads back to a team
  // seen before is undone and skipped, and the next one is tried, so one circular pair of tips doesn't end the run.
  const before = JSON.stringify(tm.mons), seen = new Set([before]), log = [], se0 = ckSE(tm.mons).size;
  const prio = (x) => (x.sev === 'warn' ? 2 : 1);
  for (let n = 0; n < 60; n++) {
    const { F } = teamCheck(tm.mons, { noSwap: true });
    const cand = F.map((x, k) => ({ x, k })).filter((o) => o.x.fixes.length && !o.x.fixes[0].ask).sort((p, q) => prio(q.x) - prio(p.x) || p.k - q.k);
    let moved = false;
    for (const { x } of cand) {
      const keep = JSON.stringify(tm.mons), line = ckApply(tm, x.fixes[0]), now = JSON.stringify(tm.mons);
      if (!line || seen.has(now)) { tm.mons = JSON.parse(keep); continue; }
      seen.add(now);
      log.push(line);
      moved = true;
      break;
    }
    if (!moved) break;
  }
  if (!log.length) { toast(t('ckOptNone')); return false; }
  ckPush(tm, before);
  log.se = [se0, ckSE(tm.mons).size];
  CK_LOG.set(tm.id, log);
  saveTeams();
  toast(t('ckOptDone', log.length));
  return true;
}
// which groups are open on the Check tab, per team (the whole-team group starts open)
const CK_OPEN = new Map();
// a team of one has nothing to fold away
const ckOpen0 = (team) => new Set(team.length === 1 ? ['team', 0] : ['team']);
function ckToggle(tm, g) {
  let s = CK_OPEN.get(tm.id) || ckOpen0(tm.mons);
  if (g === 'all') s = tm.mons.every((_, i) => s.has(i)) ? new Set() : new Set(['team', ...tm.mons.map((_, i) => i)]);
  else { const k = g === 'team' ? 'team' : +g; if (s.has(k)) s.delete(k); else s.add(k); }
  CK_OPEN.set(tm.id, s);
}
// a suggestion tapped: the move takes the old one's place
function ckSwap(tm, b) {
  const mb = tm.mons[+b.dataset.i], from = +b.dataset.from, to = +b.dataset.to;
  if (!mb) return false;
  if (!from) { // a free slot
    const k = mb.mv.findIndex((x) => !x);
    if (k >= 0) mb.mv[k] = to; else if (mb.mv.length < 4) mb.mv.push(to); else return false;
    saveTeams();
    toast(moveName(to));
    return true;
  }
  const k = mb.mv.indexOf(from);
  if (k < 0) return false;
  mb.mv[k] = to;
  saveTeams();
  toast(t('ckSwapped', moveName(from), moveName(to)));
  return true;
}
// choosing a member's role by hand (or going back to the automatic one)
function ckRolePick(tm, i, done) {
  const mb = tm.mons[i];
  if (!mb) return;
  const auto = ckRoleAuto(mb), cur = CK_ROLES.includes(mb.role) ? mb.role : '';
  const row = (k, title, sub) => `<button class="lrow" data-r="${k}"><span class="grow">${esc(title)}<small>${esc(sub)}</small></span>${k === cur ? ICON.check : ''}</button>`;
  openSheet(t('ckRolePick', monName(mb.pid)), `<div class="list">${row('', t('ckRoleAuto'), t('ckRoleAutoSub', t('ckRoleName', auto)))}${CK_ROLES.map((k) => row(k, t('ckRoleName', k), `${t('ckRoleWhy', k)} · ${t('ckPlan', k)}`)).join('')}</div>`, (e) => {
    const x = e.target.closest('[data-r]');
    if (!x) return;
    if (x.dataset.r) mb.role = x.dataset.r; else delete mb.role;
    saveTeams();
    closeSheet();
    done();
  });
}
// an item suggestion tapped: the member holds it from now on
function ckItemSwap(tm, b) {
  const mb = tm.mons[+b.dataset.i], to = +b.dataset.to;
  if (!mb || !to) return false;
  const from = mb.item;
  mb.item = to;
  saveTeams();
  toast(from ? t('ckSwapped', itemName(from), itemName(to)) : itemName(to));
  return true;
}

/* ---------------- meta threats (Champions) ----------------
   The most used Pokémon of a format with their most used set, 1-on-1 against each member: the ones that beat
   most of the team are threats, weighted by how often they are used. Counters come from the Champions builds;
   the coverage (usage-weighted share of the meta the team has an answer to) shows what a swap does overall. */
const CK_META_N = 25;
const ckStatsOf = (pid, nat, sp) => memberStats({ pid, lv: 50, nat: nat || 'Hardy', iv: Array(6).fill(31), ev: spArr(sp) });
const ckMoveObjs = (names) => names.map((n) => moveOf(n)).filter(Boolean).map((o) => mv(o.id)).filter((o) => o && o.power && o.cat !== 1);
function ckMetaList(fmt) {
  const u = CGD && (CGD.usage || {})[fmt];
  if (!u) return [];
  return Object.entries(u.p).sort((a, b) => b[1][0] - a[1][0]).slice(0, CK_META_N).map(([name, e]) => {
    const pid = CHPID.get(name) || chMon(name).pid;
    if (!pid || !MON.has(pid)) return null;
    const sp = (e[4] || [])[0] || [], moves = ckMoveObjs((e[3] || []).map(([n]) => n)).slice(0, 4);
    if (!moves.length) return null;
    return { pid, u: e[0], item: ((e[1] || [])[0] || [])[0] || '', f: fighter(pid, 50, ckStatsOf(pid, sp[0], sp[1]), moves, abilIdOf(((e[2] || [])[0] || [])[0] || '')) };
  }).filter(Boolean);
}
function ckMeta(team, fmt) {
  const meta = ckMetaList(fmt);
  if (!meta.length || !team.length) return null;
  const total = meta.reduce((a, m) => a + m.u, 0);
  const wins = (f) => meta.map((m) => f.moves.length > 0 && duel(f, m.f).win); // does f beat each meta Pokémon
  const mine = team.map((mb) => wins(memberFighter(mb)));
  const cov = (rows) => meta.reduce((a, m, k) => a + (rows.some((r) => r[k]) ? m.u : 0), 0) / total;
  const now = cov(mine);
  // threats: few or none of the team beat them, the more common the worse
  const threats = meta.map((m, k) => ({ ...m, k, ans: mine.map((r, i) => (r[k] ? i : -1)).filter((i) => i >= 0) }))
    .filter((x) => x.ans.length <= Math.max(1, Math.floor(team.length / 3))).sort((a, b) => b.u * (2 - b.ans.length) - a.u * (2 - a.ans.length)).slice(0, 4);
  if (!threats.length) return { now, n: meta.length, threats };
  // the member the team misses least: the one whose answers others already cover
  const loss = mine.map((_, i) => now - cov(mine.filter((__, j) => j !== i)));
  const weakest = team.length >= 6 ? loss.indexOf(Math.min(...loss)) : -1;
  const onTeam = new Set(team.map((mb) => MON.get(mb.pid).sid));
  const cands = [];
  for (const name in CGD.builds) {
    const pid = CHPID.get(name) || chMon(name).pid, b = ((CGD.builds[name] || {})[fmt] || [])[0];
    if (!pid || !MON.has(pid) || !b || onTeam.has(MON.get(pid).sid)) continue;
    const f = fighter(pid, 50, ckStatsOf(pid, b.n, b.sp), ckMoveObjs(b.m), abilIdOf(b.a || ''));
    if (!f.moves.length) continue;
    const w = wins(f), rows = weakest >= 0 ? mine.filter((_, j) => j !== weakest).concat([w]) : mine.concat([w]);
    cands.push({ pid, f, w, after: cov(rows) });
  }
  for (const th of threats) {
    th.counters = cands.filter((c) => c.w[th.k]).map((c) => ({ ...c, d: duel(c.f, th.f) }))
      .sort((a, b) => b.after - a.after || b.d.tier - a.d.tier || b.d.margin - a.d.margin).slice(0, 2)
      .map((c) => ({ pid: c.pid, after: c.after, replace: weakest }));
  }
  return { now, n: meta.length, threats };
}
function ckMetaHtml(team) {
  if (!isChamp() || !CGD || !CGD.usage) return '';
  const fmt = store.get('ckfmt', 'vgc') === 'bss' ? 'bss' : 'vgc', r = ckMeta(team, fmt);
  if (!r) return '';
  const seg = `<div class="pad"><div class="seg" style="margin-top:0" role="group" aria-label="${esc(t('ckMeta'))}">${['vgc', 'bss'].map((k) => `<button data-act="ckfmt" data-f="${k}" class="${k === fmt ? 'on' : ''}" aria-pressed="${k === fmt}">${esc(t(k === 'vgc' ? 'chDoubles' : 'chSingles'))}</button>`).join('')}</div></div>`;
  const P = (x) => pct(Math.round(x * 100));
  const row = (th) => {
    const ans = th.ans.map((i) => monName(team[i].pid)), iid = th.item ? chItemId(th.item) : 0;
    const set = [iid ? itemName(iid) : '', th.f.moves.map((o) => o.name).join(', ')].filter(Boolean).join(' · ');
    const cs = (th.counters || []).map((c) => `<button data-act="ckmeta" data-cp="${c.pid}" data-r="${c.replace}">${spr(c.pid, 30)}<span><b>${esc(monName(c.pid))}</b><small>${esc(c.replace >= 0 ? t('ckCounterFor', monName(team[c.replace].pid)) : t('ckCounterAdd'))} · <span class="nw">${esc(t('ckCounterCov', P(r.now), P(c.after)))}</span></small></span></button>`).join('');
    return `<div class="card ck warn ckthreat"><div class="ckh">${spr(th.pid, 44)}<div class="grow"><b>${esc(monName(th.pid))}</b><p>${esc(t('ckThreatUse', pct(Math.round(th.u))))} · ${esc(ans.length === 1 ? t('ckThreatOnly', ans[0]) : t('ckThreatBeats', team.length - ans.length, team.length))}</p><p class="ckset">${esc(set)}</p></div></div>${cs ? `<div class="ckfix"><div class="grow"><span class="ckfor">${esc(t('ckCounter'))}</span><div class="ckctr">${cs}</div></div></div>` : ''}</div>`;
  };
  return `<h3 class="sh">${esc(t('ckMeta'))}</h3>${seg}<p class="note ckcov">${esc(t('ckMetaCov', P(r.now), r.n))}</p>
  ${r.threats.length ? r.threats.map(row).join('') : `<p class="note">${esc(t('ckMetaNone'))}</p>`}${noteI(t('ckMetaShort'), t('ckMetaNote'))}`;
}
// a counter tapped: it joins with its meta build, in place of the member the team misses least when full
function ckMetaAdd(tm, b) {
  const pid = +b.dataset.cp, r = +b.dataset.r, fmt = store.get('ckfmt', 'vgc') === 'bss' ? 'bss' : 'vgc';
  const mb = newMember(pid), build = champBuildsOf(pid, fmt)[0];
  if (build) applyChampBuild(mb, build);
  if (r >= 0 && tm.mons[r]) tm.mons[r] = mb; else if (tm.mons.length < 6) tm.mons.push(mb); else return false;
  saveTeams();
  toast(t('ckCounterDone', monName(pid)));
  return true;
}
// a Pokémon swap tapped: it takes the member's place (Champions: its top build; competitive: its Showdown set;
// playthrough: its level-up moves at the member's level)
function ckSwapMon(tm, b) {
  const pid = +b.dataset.cp, r = +b.dataset.r, old = tm.mons[r];
  if (!old || !MON.has(pid)) return false;
  const mb = newMember(pid, isChamp() ? 50 : old.lv);
  if (isChamp()) { const bd = champBuildsOf(pid, store.get('ckfmt', 'vgc') === 'bss' ? 'bss' : 'vgc')[0]; if (bd) applyChampBuild(mb, bd); }
  else if (!CK_PLAY) { const u = usageOf(pid); if (u) applySet(mb, u); }
  tm.mons[r] = mb;
  saveTeams();
  toast(t('ckSwapDone', monName(old.pid), monName(pid)));
  return true;
}
// a spread tapped: nature and EVs (stat points in Champions) as suggested
function ckSpreadSet(tm, b) {
  const mb = tm.mons[+b.dataset.i];
  if (!mb || !natureOf(b.dataset.n)) return false;
  mb.nat = b.dataset.n;
  mb.ev = b.dataset.e.split(',').map(Number);
  saveTeams();
  toast(natureName(mb.nat));
  return true;
}
// an ability or Tera Type tapped
function ckSetField(tm, b, key) {
  const mb = tm.mons[+b.dataset.i], to = +b.dataset.to;
  if (!mb || !to) return false;
  mb[key] = to;
  saveTeams();
  toast(key === 'ab' ? abilName(to) : `${t('teraType')}: ${tname(to)}`);
  return true;
}
// choosing a Tera Type on the member page
function pickTera(mb, done) {
  const html = `<div class="list"><button class="lrow" data-ty="0"><span class="grow">${esc(t('teraNone'))}</span>${!mb.tera ? ICON.check : ''}</button></div><div class="tygrid">${Array.from({ length: 18 }, (_, k) => k + 1).map((ty) => `<button data-ty="${ty}" class="${mb.tera === ty ? 'on' : ''}">${pill(ty, 'sm')}</button>`).join('')}</div>`;
  openSheet(t('teraType'), html, (e) => {
    const x = e.target.closest('[data-ty]');
    if (!x) return;
    if (+x.dataset.ty) mb.tera = +x.dataset.ty; else delete mb.tera;
    closeSheet();
    done();
  });
}

/* ---------------- meta test ----------------
   Several meta teams play 100 simulated battles each against your team: in Champions the highest-rated real
   teams, elsewhere teams of the most used Pokémon on Showdown with their most used sets at your team's level.
   The overview: wins per matchup, each of your Pokémon's knock-outs and faints, the opposing Pokémon that hurt
   you most, and what works and what is missing. The last result is kept per team (also after closing the app),
   and a new test shows how much better or worse the team did than the one before. */
const CK_MT = new Map();
// the finished test saved without the sets it played (names and Pokémon of the meta teams are enough to show it)
function ckMtSave(tm, run) {
  const all = store.get('ckmt', {}), ids = new Set(teams().map((x) => x.id));
  Object.keys(all).forEach((id) => ids.has(id) || delete all[id]);
  all[tm.id] = { key: run.key, at: run.at, pids: run.pids, teams: run.teams.map((T) => ({ name: T.name, pids: T.pids })), rows: run.rows, done: true, prev: run.prev || null };
  store.set('ckmt', all);
}
function ckMtGet(tm) {
  if (!CK_MT.has(tm.id)) { const r = store.get('ckmt', {})[tm.id]; if (r && r.rows) CK_MT.set(tm.id, r); }
  return CK_MT.get(tm.id);
}
// what a finished test comes to: wins overall and per meta team, and each of your Pokémon's knock-outs and faints
function ckMtSum(run) {
  const rows = run.rows.filter(Boolean), N = rows.reduce((a, r) => a + r.n, 0);
  if (!N) return null;
  const mine = (run.pids || []).map((pid, i) => { let ko = 0, down = 0; rows.forEach((r) => { const x = r.per && r.per.p1[i]; if (x) { ko += x.ko; down += x.down; } }); return { pid, ko: ko / N, down: down / N }; });
  return { rate: rows.reduce((a, r) => a + r.wins, 0) / N, mt: run.rows.map((r, k) => (r ? { name: run.teams[k].name, rate: r.wins / r.n } : null)), mine, at: run.at || 0 };
}
// Champions runs the test in the format picked above it, Doubles (VGC) or Singles, so a switch asks for a new run
const ckMtKey = (tm) => JSON.stringify(tm.mons.map((mb) => [mb.pid, mb.lv, mb.mv, mb.item, mb.ab, mb.nat, mb.ev, mb.tera])) + (tm.game === CHAMP ? '|' + (store.get('ckfmt', 'vgc') === 'bss' ? 'bss' : 'dbl') : '');
const ckSp = (s) => { const a = String(s || '').split('/').map(Number); const o = {}; BSTAT.forEach((k, i) => { o[k] = spToEv(a[i] || 0); }); return o; };
function ckMetaTeams(tm) {
  if (isChamp()) {
    return (CGD && CGD.teams ? CGD.teams : []).slice().sort((a, b) => (b.r || 0) - (a.r || 0)).slice(0, 8).map((T, k) => ({
      name: t('ckMtTeamName', k + 1),
      pids: T.sets.map((x) => CHPID.get(x.s) || chMon(x.s).pid || 0),
      sets: T.sets.map((x) => ({ pid: CHPID.get(x.s) || chMon(x.s).pid || 0, species: x.s, form: '', level: 50, moves: x.m, ability: x.a || '', item: x.i || '', nature: x.n || 'Serious', evs: ckSp(x.sp), ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 } })),
    }));
  }
  const u = USAGE[usageKey()];
  if (!u) return [];
  const lv = Math.max(...tm.mons.map((mb) => mb.lv || 50));
  const all = Object.entries(u.p).map(([pid, e]) => [+pid, e]).filter(([pid]) => MON.has(pid) && GD.learn[pid] && inGame(MON.get(pid).sid));
  // the usual tier (OU) when it has enough Pokémon, so legendaries of Ubers don't fill every team
  const ou = all.filter(([, e]) => /\bOU\b/.test(e[0]));
  const pool = (ou.length >= 12 ? ou : all).sort((a, b) => b[1][1] - a[1][1]).slice(0, 24);
  const nT = Math.min(4, Math.floor(pool.length / 6)), out = [];
  for (let k = 0; k < nT; k++) {
    const mons = pool.filter((_, j) => j % nT === k).slice(0, 6).map(([pid, e]) => { const mb = newMember(pid, lv); applySet(mb, e); return mb; });
    out.push({ name: t('ckMtTeamName', k + 1), pids: mons.map((mb) => mb.pid), sets: mons.map((mb) => ({ ...memberSet(mb, tm.game), pid: mb.pid })) });
  }
  return out;
}
function ckMetaTest(tm, v) {
  const teams = ckMetaTeams(tm), eng = battleEngine(), gid = tm.game === CHAMP ? CHAMP : tm.game;
  if (!teams.length) return;
  const fmtOf = (k) => (String(k || '').match(/\|(bss|dbl)$/) || [])[1] || '';
  let last = ckMtGet(tm);
  if (last && fmtOf(last.key) !== fmtOf(ckMtKey(tm))) last = null; // no before and after across Singles and Doubles
  const prev = last && last.done && last.rows.some(Boolean) ? ckMtSum(last) : last ? last.prev : null;
  const run = { key: ckMtKey(tm), pids: tm.mons.map((mb) => mb.pid), teams, rows: teams.map(() => null), cur: 0, prog: 0, done: false, prev };
  CK_MT.set(tm.id, run);
  const redraw = () => { if (v.el.isConnected) { renderInPlace(v); } };
  const p1 = engineSets(tm, gid);
  const next = (k) => {
    if (CK_MT.get(tm.id) !== run) return;
    if (k >= teams.length) { run.done = true; run.at = Date.now(); ckMtSave(tm, run); redraw(); return; }
    run.cur = k; run.prog = 0;
    const msg = { format: battleFormat(gid, gid === CHAMP && store.get('ckfmt', 'vgc') !== 'bss'), p1: { name: BATTLE_ME, team: p1 }, p2: { name: 'Meta', team: teams[k].sets } }, id = 'mt' + Date.now() + k;
    const off = eng.on((m) => {
      if (m.id !== id) return;
      if (m.t === 'progress') { run.prog = m.done; if (m.done % 20 === 0) redraw(); }
      else if (m.t === 'autoDone') { off(); run.rows[k] = { wins: m.wins, n: m.n, per: simPer(msg, m) }; redraw(); next(k + 1); }
      else if (m.t === 'error') { off(); run.done = true; run.err = m.msg; redraw(); }
    });
    eng.send({ t: 'auto', id, n: 100, ...msg });
  };
  next(0);
  redraw();
}
function ckMetaTestHtml(tm) {
  if (!tm.mons.length || !tm.mons.some((mb) => mb.mv.some(Boolean))) return '';
  const teams = isChamp() ? (CGD && CGD.teams ? Math.min(8, CGD.teams.length) : 0) : USAGE[usageKey()] ? 4 : 0;
  if (!teams) return '';
  const run = ckMtGet(tm), head = `<h3 class="sh">${esc(t('ckMt'))}</h3>`;
  const startBtn = (label) => `<div class="pad"><button class="btn mtbtn" data-act="ckmt">${esc(label)}</button></div>`;
  if (!run) return `${head}<p class="note">${esc(t('ckMtSub', teams))}</p>${startBtn(t('ckMtStart', teams))}`;
  if (!run.done) {
    const f = Math.round(((run.cur * 100 + run.prog) / (run.teams.length * 100)) * 100);
    return `${head}<div class="card mtrun"><span>${esc(t('ckMtRun', run.cur + 1, run.teams.length, run.prog))}</span><span class="mtbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${f}" aria-label="${esc(t('ckMt'))}"><i style="width:${f}%"></i></span></div>`;
  }
  const rows = run.rows.map((r, k) => (r ? { ...r, k } : null)).filter(Boolean);
  if (!rows.length) return `${head}<p class="note">${esc(run.err || t('battleNoEngine'))}</p>${startBtn(t('ckMtAgain'))}`;
  const P = (x) => pct(Math.round(x * 100)), W = rows.reduce((a, r) => a + r.wins, 0), N = rows.reduce((a, r) => a + r.n, 0), rate = W / N;
  // your Pokémon over all battles
  const sum = ckMtSum(run), mine = sum.mine, prev = run.prev;
  // the difference to the test before, in percentage points
  const delta = (now, before) => { if (before == null) return ''; const d = Math.round((now - before) * 100); return `<span class="mtd ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${esc(d > 0 ? `▲ ${d}` : d < 0 ? `▼ ${-d}` : '±0')}</span>`; };
  const prevMt = (r) => { const x = prev && prev.mt && prev.mt[r.k]; return x && x.name === run.teams[r.k].name ? x.rate : null; };
  const prevMon = (x) => { const y = prev && prev.mine && prev.mine.find((m) => m.pid === x.pid); return y || null; };
  const carry = mine.slice().sort((a, b) => b.ko - a.ko)[0], weak = mine.slice().sort((a, b) => (b.down - b.ko) - (a.down - a.ko))[0];
  // opposing Pokémon: knock-outs on your team per battle they were in
  const foes = new Map();
  rows.forEach((r) => (r.per ? r.per.p2 : []).forEach((x) => { if (!x.pid || !MON.has(x.pid)) return; const f = foes.get(x.pid) || { pid: x.pid, ko: 0, n: 0, k: 0 }; f.ko += x.ko; f.n += r.n; f.k++; foes.set(x.pid, f); }));
  const threats = [...foes.values()].map((f) => ({ ...f, avg: f.ko / f.n })).sort((a, b) => b.avg - a.avg).slice(0, 3);
  const old = run.key !== ckMtKey(tm);
  const verdict = rate >= 0.6 ? t('ckMtGood') : rate >= 0.4 ? t('ckMtMid') : t('ckMtBad');
  const works = [], lacks = [];
  mine.slice().sort((a, b) => b.ko - a.ko).forEach((x) => { if (x.ko >= 1.1) works.push(t('ckMtWorkRow', monName(x.pid), num1(x.ko))); else if (x.down <= 0.5) works.push(t('ckMtSurvive', monName(x.pid), P(x.down))); });
  mine.forEach((x) => { if (x.down >= 0.9 && x.ko < 0.5) lacks.push(t('ckMtLackRow', monName(x.pid), P(x.down))); });
  const hard = threats.filter((x) => x.avg >= 1.2);
  hard.forEach((x) => lacks.push(t('ckMtLackThreat', monName(x.pid))));
  if (hard.length && isChamp()) lacks.push(t('ckMtSeeMeta'));
  const worst = rows.slice().sort((a, b) => a.wins / a.n - b.wins / b.n)[0];
  if (worst && worst.wins / worst.n < 0.35) lacks.push(t('ckMtLackTeam', P(worst.wins / worst.n)));
  const list = (xs) => `<ul class="mtlist">${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const monRow = (x) => `<div class="bsrow">${spr(x.pid, 32)}<span class="grow"><b>${esc(monName(x.pid))}${x === carry && x.ko >= 0.8 ? ` <span class="tag mtok">${esc(t('ckMtCarry'))}</span>` : x === weak && x.down >= 0.8 ? ` <span class="tag mtno">${esc(t('ckMtWeak'))}</span>` : ''}</b><small>${esc(t('bSimRow', num1(x.ko), P(x.down)))}${prevMon(x) ? ` · ${esc(t('ckMtWas', num1(prevMon(x).ko), P(prevMon(x).down)))}` : ''}</small></span></div>`;
  return `${head}${old ? `<p class="note">${esc(t('ckMtOld'))}</p>` : ''}
  <div class="card mtsum"><b class="mtpct">${esc(P(rate))}</b><span><b>${esc(t('ckMtTotal', W, N))}</b><small>${esc(verdict)}</small>${prev ? (() => { const d = Math.round((rate - prev.rate) * 100); return `<small class="mtprev"><span class="mtd ${d > 0 ? 'up' : d < 0 ? 'down' : ''}" aria-hidden="true">${d > 0 ? '▲' : d < 0 ? '▼' : '='}</span> ${esc(t('ckMtPrev', d, P(prev.rate)))}</small>`; })() : ''}</span></div>
  ${works.length ? `<h3 class="sh">${esc(t('ckMtWorks'))}</h3><div class="card mtcard">${list(works)}</div>` : ''}
  ${lacks.length ? `<h3 class="sh">${esc(t('ckMtLacks'))}</h3><div class="card mtcard">${list(lacks)}</div>` : ''}
  <h3 class="sh">${esc(t('ckMtTeams'))}</h3><div class="card bcmp">${rows.slice().sort((a, b) => a.wins / a.n - b.wins / b.n).map((r) => `<div class="bsrow"><span class="bcmon">${run.teams[r.k].pids.map((p) => (p ? spr(p, 26) : '')).join('')}</span><span class="grow"><b>${esc(run.teams[r.k].name)}</b><small>${esc(t('battleSimRes', r.wins, r.n))}</small></span><b class="bcpct">${esc(P(r.wins / r.n))}${delta(r.wins / r.n, prevMt(r))}</b></div>`).join('')}</div>
  <h3 class="sh">${esc(t('ckMtMine'))}</h3><div class="card bsper">${mine.map(monRow).join('')}</div>
  ${threats.length ? `<h3 class="sh">${esc(t('ckMtThreats'))}</h3><div class="card bsper">${threats.map((x) => `<div class="bsrow">${spr(x.pid, 32)}<span class="grow"><b>${esc(monName(x.pid))}</b><small>${esc(t('ckMtThreatRow', num1(x.avg), x.k))}</small></span></div>`).join('')}</div>` : ''}
  ${noteI(t('ckMt'), t('ckMtNote'))}${startBtn(t('ckMtAgain'))}`;
}
