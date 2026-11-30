// Crisis card numbers (PRD §12 "Crisis card (Malaysia)"). Stored in the app so Need help works
// offline and never waits for the server or the AI (App Flow decision 2).
// UTM counselling is left out until the team adds the real number (PRD: "Add number").
export const CRISIS_LINES = [
  { name: "Emergency (MERS999)", display: "999", tel: "999", hours: "24/7" },
  { name: "Befrienders KL", display: "03-7627 2929", tel: "0376272929", hours: "24/7" },
  { name: "Talian HEAL", display: "15555", tel: "15555", hours: "Check opening hours" },
  { name: "MIASA", display: "1800-180-066", tel: "1800180066", hours: "24/7" },
  { name: "Talian Kasih", display: "15999", tel: "15999", hours: "24/7" },
];
