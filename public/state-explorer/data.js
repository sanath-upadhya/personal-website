// Fixed illustrations of the game rules. Edges describe conditions, never live commands.
(() => {
  const edge = (from, to, label, condition, kind = 'normal') => ({ from, to, label, condition, kind });
  const state = (id, label, description) => ({ id, label, description });
  const streets = ['pre', 'flop', 'turn', 'river'];
  const holdem = {
    title: 'Hand lifecycle', layout: 'poker', initial: 'pre',
    states: [
      state('pre', 'Pre-flop', 'Blinds are posted. Players act before community cards are dealt.'),
      state('flop', 'Flop', 'Three community cards are on the board. Betting continues.'),
      state('turn', 'Turn', 'The fourth community card is dealt. Players bet again.'),
      state('river', 'River', 'The fifth community card is dealt for the final betting round.'),
      state('show', 'Showdown', 'The engine evaluates the remaining hands and awards eligible pots.'),
      state('done', 'Hand complete', 'The engine clears the running hand and emits a hand-ended event. This is a display state.')
    ],
    edges: [
      edge('pre', 'flop', 'Round closes', 'The betting round closes and the flop is dealt.'),
      edge('flop', 'turn', 'Round closes', 'The betting round closes and the turn is dealt.'),
      edge('turn', 'river', 'Round closes', 'The betting round closes and the river is dealt.'),
      edge('river', 'show', 'Final round closes', 'Multiple players remain after the final betting round.'),
      edge('show', 'done', 'Pots awarded', 'The engine finishes awarding the pots.'),
      ...streets.map(id => edge(id, 'done', 'Fold ending', 'If only one player remains, they win without a showdown.', 'branch')),
      ...streets.slice(0, 3).map(id => edge(id, 'show', 'All-in runout', 'When no further betting is possible, the remaining board is dealt before showdown.', 'run'))
    ],
    paths: [
      ['Normal hand', ['pre', 'flop', 'turn', 'river', 'show', 'done']],
      ['Fold on the flop', ['pre', 'flop', 'done']],
      ['All-in pre-flop', ['pre', 'show', 'done']]
    ]
  };
  const betting = {
    facing: { label: 'Facing a bet', actions: ['Call', 'Raise', 'Fold', 'All-in'] },
    open: { label: 'No bet on this street', postFlop: true, actions: ['Check', 'Bet', 'Fold', 'All-in'] },
    short: { label: 'Short all-in · raise not reopened', actions: ['Call', 'Fold'] }
  };
  const outcomes = {
    Check: 'No chips are added. The next player acts or the round closes.',
    Bet: 'A bet sets the amount to call. Other eligible players may need to act.',
    Call: 'The player adds the amount owed, up to their stack. The round may close.',
    Raise: 'The amount to call increases. Other eligible players may need to act again.',
    Fold: 'This player leaves the hand. If only one remains, follow the fold ending.',
    'All-in': 'The whole stack goes in as a call or bet/raise. If no further betting is possible, the board runs out.'
  };
  const pokerRecovery = {
    title: 'Shared table recovery', layout: 'linear', initial: 'live',
    states: [
      state('live', 'Running hand', 'The owning backend runs the hand and records its commands.'),
      state('lost', 'Owner unavailable', 'Another backend can claim the table when its lease is available.'),
      state('claim', 'Claim attempt', 'The backend tries to claim the table before loading its saved state.'),
      state('replay', 'Replay commands', 'Restore the starting snapshot and replay the ordered log. The action clock restarts for the player to act.'),
      state('waiting', 'No claim here', 'This backend does not run the table if it cannot claim it.'),
      state('failed', 'Start failed', 'If starting the table throws, the claim is released. The hand has not resumed here.')
    ],
    edges: [
      edge('live', 'lost', 'Backend stops', 'The current owner becomes unavailable.', 'branch'),
      edge('lost', 'claim', 'Claim attempt', 'A backend attempts to claim the table.'),
      edge('claim', 'replay', 'Claim succeeds', 'Load the snapshot and hand log.'),
      edge('claim', 'waiting', 'Claim unavailable', 'Another backend owns the table.', 'branch'),
      edge('waiting', 'claim', 'Later attempt', 'A later claim can succeed when the table is available.'),
      edge('replay', 'live', 'Rebuild completes', 'The recovered actor can continue the hand.'),
      edge('replay', 'failed', 'Start fails', 'The service releases the claim if starting throws.', 'branch')
    ],
    paths: [
      ['Successful recovery', ['live', 'lost', 'claim', 'replay', 'live']],
      ['Claim unavailable', ['live', 'lost', 'claim', 'waiting', 'claim']],
      ['Start fails', ['live', 'lost', 'claim', 'replay', 'failed']]
    ]
  };
  const treasure = {
    title: 'Chapter 1 · Kamadhenu lifecycle', layout: 'treasure', initial: 'unrisen',
    states: [
      state('unrisen', 'Not risen', 'The chapter treasure has not reached its meter threshold.'),
      state('altar', 'At altar', 'The player has the first raid window at the shore altar. A tie gives the player the window.'),
      state('rival', 'Rival holds', 'The rival holds the treasure. The player can claim it by winning a raid on the rival’s camp.'),
      state('player', 'Player holds', 'The player has claimed the treasure. The hold timer and rival raid schedule are set.'),
      state('kept', 'Kept / won', 'The player held it until the hold timer ended. The chapter advances.')
    ],
    edges: [
      edge('unrisen', 'altar', 'Player first', 'The meter reaches the threshold and the player pulled more, or tied.'),
      edge('unrisen', 'rival', 'Rival first', 'The meter reaches the threshold and the rival pulled more.', 'branch'),
      edge('altar', 'rival', 'Window expires', 'The window closes unclaimed. An ongoing altar raid can keep the window open.', 'branch'),
      edge('altar', 'player', 'Claim at altar', 'The player wins the eligible altar raid.'),
      edge('rival', 'player', 'Claim from rival', 'The player wins a raid on the rival’s camp while it holds the treasure.'),
      edge('player', 'rival', 'Rival raid succeeds', 'A scheduled rival raid takes the treasure.', 'branch'),
      edge('player', 'kept', 'Hold timer ends', 'The player still holds the treasure when the timer ends.')
    ],
    paths: [
      ['Player claims and holds', ['unrisen', 'altar', 'player', 'kept']],
      ['Rival first, then reclaim', ['unrisen', 'rival', 'player', 'kept']],
      ['Rival takes it back', ['unrisen', 'altar', 'player', 'rival', 'player', 'kept']]
    ]
  };
  const rope = {
    title: 'Rope shift · one side at a time', layout: 'rope', initial: 'idle',
    states: [
      state('idle', 'No shift', 'This side has no workers assigned to a shift. Each side has its own shift.'),
      state('pulling', 'Pulling', 'The shift contributes to the shared meter during its recorded time interval.')
    ],
    edges: [
      edge('idle', 'pulling', 'Start shift', 'Requires a finished rope post, available worker slots, enough grain and a meter below its limit.'),
      edge('pulling', 'idle', 'Recall workers', 'The side recalls its workers early. Spent grain is not refunded.', 'branch'),
      edge('pulling', 'idle', 'Shift ends', 'Settlement reaches the recorded end time and clears the shift.')
    ],
    paths: [
      ['Start then finish', ['idle', 'pulling', 'idle']],
      ['Start then recall', ['idle', 'pulling', 'idle']]
    ]
  };
  const campRecovery = {
    title: 'Camp and meter · resumption', layout: 'linear', initial: 'saved',
    states: [
      state('saved', 'Saved state', 'The campaign and camp retain their recorded times and state.'),
      state('load', 'Load state', 'A read or command loads the stored campaign and camp.'),
      state('settle', 'Settle to now', 'Due builds, shifts and meter changes are applied in time order. Rival turns are caught up as the rules allow.'),
      state('current', 'Current state', 'The settled state can be returned or used to apply a command.')
    ],
    edges: [
      edge('saved', 'load', 'Resume', 'Load the persisted state after interruption.'),
      edge('load', 'settle', 'Catch up', 'Use recorded times and the current time.'),
      edge('settle', 'current', 'Settlement completes', 'Return or use the resulting state.')
    ],
    paths: [['Resume camp', ['saved', 'load', 'settle', 'current']]]
  };
  const raidRecovery = {
    title: 'Active raid · resumption', layout: 'linear', initial: 'record',
    states: [
      state('record', 'Saved raid', 'The raid record contains the setup, seed and inputs with their ticks.'),
      state('rebuild', 'Rebuild battle', 'A missing in-memory battle is reconstructed from the stored record.'),
      state('advance', 'Advance to now', 'The battle is stepped to the tick corresponding to elapsed time.'),
      state('active', 'Still active', 'The running raid continues from the reconstructed battle.'),
      state('finished', 'Finish raid', 'The result is saved when the battle has ended.')
    ],
    edges: [
      edge('record', 'rebuild', 'Restart', 'Active raids are picked up again on application readiness.'),
      edge('rebuild', 'advance', 'Replay inputs', 'Replay the seed and recorded inputs to the target tick.'),
      edge('advance', 'active', 'Not ended', 'Continue stepping the running battle.'),
      edge('advance', 'finished', 'Battle ended', 'Save the result and apply the raid effects.', 'branch'),
      edge('active', 'active', 'Input refused', 'A refused input leaves the battle as it was.', 'branch')
    ],
    paths: [
      ['Resume active raid', ['record', 'rebuild', 'advance', 'active']],
      ['Finished while away', ['record', 'rebuild', 'advance', 'finished']]
    ]
  };
  window.stateExplorerExamples = {
    holdem: { views: [['hand', 'Hand lifecycle', holdem], ['recovery', 'Recovery', pokerRecovery]], betting, outcomes },
    churn: { views: [['treasure', 'Treasure', treasure], ['rope', 'Rope shifts', rope],
      ['camp', 'Camp recovery', campRecovery], ['raid', 'Raid recovery', raidRecovery]] }
  };
})();
