export const C = {
  woodDark: "#241509",
  woodMid: "#3E2313",
  woodLight: "#5A3620",
  brass: "#B8925A",
  brassBright: "#D9B77C",
  parchment: "#EDE2C6",
  parchmentDark: "#E2D3AC",
  ink: "#221609",
  inkSoft: "#4A3A24",
  cream: "#F3E9D2",
  burgundy: "#7A2A2E",
  burgundyBright: "#9C3A3F",
  forest: "#2E4A34",
  forestBright: "#3E6349",
  gold: "#C9A227",
};

export const ROLE_LABEL = { judge: "Judge", prosecution: "Prosecution", defense: "Defense", jury: "Juror" };
export const ROLE_COLOR = { judge: C.gold, prosecution: C.burgundyBright, defense: C.forestBright, jury: C.brassBright };

export function genCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let s = "";
  for (let i = 0; i < 4; i++) s += letters[Math.floor(Math.random() * letters.length)];
  return s;
}

export function genId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "p-" + Math.random().toString(36).slice(2, 10);
}

export function emptyState() {
  return {
    phase: "lobby", // lobby | arguments | jury | verdict
    caseTitle: "",
    caseDescription: "",
    players: [], // {id, name, role}
    votes: {}, // playerId -> {vote: 'good'|'bad', reason}
    verdict: null,
    tallyGood: 0,
    tallyBad: 0,
    round: 1,
  };
}

export function computeVerdict(state) {
  const jurors = state.players.filter((p) => p.role === "jury");
  let good = 0,
    bad = 0;
  jurors.forEach((j) => {
    const v = state.votes[j.id];
    if (v && v.vote === "good") good++;
    else if (v && v.vote === "bad") bad++;
  });
  const verdict = good > bad ? "ACCLAIMED" : bad > good ? "CONDEMNED" : "HUNG JURY";
  return { verdict, good, bad };
}
