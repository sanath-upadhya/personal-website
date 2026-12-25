// Fixed teaching examples. Edges describe conditions, not live game commands.
window.stateExplorerExamples = {
  holdem: {
    initial: 'pre',
    states: [
      { id: 'pre', label: 'Pre-flop', description: 'Blinds are posted and players act on their hole cards before any community cards are dealt.', next: [
        ['flop', 'The betting round closes with at least two players able to continue betting. Three community cards are dealt.'],
        ['show', 'If betting can no longer continue because the remaining players are all-in, the engine deals the remaining streets automatically before showdown.'],
        ['done', 'If all but one player folds, the last player wins the pot without a showdown.']
      ] },
      { id: 'flop', label: 'Flop', description: 'Three community cards are on the board. Players have another betting round.', next: [
        ['turn', 'The betting round closes with at least two players able to continue betting. One more card is dealt.'],
        ['show', 'When no further betting is possible, the remaining board is dealt automatically before showdown.'],
        ['done', 'If all but one player folds, the remaining player wins without a showdown.']
      ] },
      { id: 'turn', label: 'Turn', description: 'The fourth community card is on the board. Players bet again.', next: [
        ['river', 'The betting round closes with at least two players able to continue betting. The fifth card is dealt.'],
        ['show', 'When no further betting is possible, the river is dealt automatically before showdown.'],
        ['done', 'If all but one player folds, the remaining player wins without a showdown.']
      ] },
      { id: 'river', label: 'River', description: 'The fifth community card is on the board. This is the final betting round.', next: [
        ['show', 'The final betting round closes with at least two players still in the hand.'],
        ['done', 'If all but one player folds, the remaining player wins without a showdown.']
      ] },
      { id: 'show', label: 'Showdown', description: 'The engine evaluates the remaining hands and awards the eligible pots. An all-in hand can reach this point after an automatic board runout.', next: [
        ['done', 'After the pots are awarded, the engine ends the hand.']
      ] },
      { id: 'done', label: 'Hand complete', description: 'The engine clears the running hand and emits a hand-ended event. This is a terminal display state, not a betting street.', next: [] }
    ]
  },
  churn: {
    initial: 'absent',
    states: [
      { id: 'absent', label: 'No field', description: 'This example starts with room for a field and no field at that location.', next: [
        ['building', 'A PlaceBuilding command succeeds when the field fits, the count limit allows it, a builder is free and the camp can pay.']
      ] },
      { id: 'building', label: 'Building', description: 'A newly placed field has level 0 and a recorded finish time. It has no finished production level yet.', next: [
        ['ready', 'A read or command settles the camp at or after the finish time. The field reaches level 1 and production rates are recalculated.']
      ] },
      { id: 'ready', label: 'Level 1', description: 'The field is finished at level 1. Resources accrue at the applicable rate, up to storage limits.', next: [
        ['upgrading', 'An UpgradeBuilding command succeeds if the field can reach level 2, the Sabha allows that level, a builder is free and resources cover the cost.']
      ] },
      { id: 'upgrading', label: 'Upgrading', description: 'The field keeps its finished level while the upgrade has a finish time. Production uses the finished level.', next: [
        ['upgraded', 'Settlement at or after the finish time completes the upgrade and updates the production rate.']
      ] },
      { id: 'upgraded', label: 'Level 2', description: 'The field has reached level 2. This fixed example stops here. Other upgrades may be possible under the catalog and Sabha limits.', next: [] }
    ]
  }
};
