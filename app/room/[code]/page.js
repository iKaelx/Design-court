"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";
import { C, ROLE_LABEL, ROLE_COLOR, genId, computeVerdict } from "../../../lib/gameState";
import { GavelIcon } from "../../../lib/Icons";

const card = {
  background: C.parchment,
  borderRadius: 4,
  padding: "26px 24px",
  border: `1px solid ${C.brass}`,
  boxShadow: "0 18px 40px rgba(0,0,0,0.45)",
};
const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  marginBottom: 14,
  border: `1px solid ${C.inkSoft}`,
  borderRadius: 3,
  background: C.cream,
  color: C.ink,
  fontSize: 14.5,
  fontFamily: "inherit",
};
const brassBtn = {
  padding: "12px 20px",
  fontSize: 14.5,
  fontWeight: 600,
  background: `linear-gradient(180deg, ${C.brassBright}, ${C.brass})`,
  color: C.ink,
  border: "none",
  borderRadius: 3,
  cursor: "pointer",
  fontFamily: "inherit",
  boxShadow: "0 4px 10px rgba(0,0,0,0.3)",
};
const ghostBtn = {
  padding: "10px 16px",
  fontSize: 13.5,
  background: "transparent",
  color: C.inkSoft,
  border: `1px solid ${C.inkSoft}`,
  borderRadius: 3,
  cursor: "pointer",
  fontFamily: "inherit",
};

export default function RoomPage() {
  const { code } = useParams();
  const router = useRouter();
  const roomCode = (code || "").toUpperCase();

  const [playerId, setPlayerId] = useState(null);
  const [nameInput, setNameInput] = useState("");
  const [needsName, setNeedsName] = useState(false);

  const [state, setState] = useState(null);
  const [error, setError] = useState("");

  const [titleDraft, setTitleDraft] = useState("");
  const [descDraft, setDescDraft] = useState("");
  const [voteChoice, setVoteChoice] = useState(null);
  const [voteReason, setVoteReason] = useState("");

  // Resolve who's playing (from localStorage, or ask)
  useEffect(() => {
    const storedId = localStorage.getItem("jtd_player_id");
    const storedName = localStorage.getItem("jtd_player_name");
    if (storedId && storedName) {
      setPlayerId(storedId);
    } else {
      setNeedsName(true);
    }
  }, []);

  const loadRoom = useCallback(async () => {
    const { data, error: dbError } = await supabase.from("rooms").select("*").eq("code", roomCode).single();
    if (dbError || !data) {
      setError("No case filed under that code.");
      return;
    }
    setState(data.state);
  }, [roomCode]);

  useEffect(() => {
    if (!roomCode) return;
    loadRoom();

    const channel = supabase
      .channel(`room-${roomCode}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "rooms", filter: `code=eq.${roomCode}` },
        (payload) => setState(payload.new.state)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomCode, loadRoom]);

  async function writeState(next) {
    setState(next);
    const { error: dbError } = await supabase.from("rooms").update({ state: next }).eq("code", roomCode);
    if (dbError) setError("That didn't save — check your connection and try again.");
  }

  async function joinAsNamed() {
    if (!nameInput.trim()) return;
    const id = genId();
    const { data } = await supabase.from("rooms").select("*").eq("code", roomCode).single();
    if (!data) {
      setError("No case filed under that code.");
      return;
    }
    const next = { ...data.state };
    if (!next.players.find((p) => p.name === nameInput.trim())) {
      next.players = [...next.players, { id, name: nameInput.trim(), role: null }];
    }
    localStorage.setItem("jtd_player_id", id);
    localStorage.setItem("jtd_player_name", nameInput.trim());
    setPlayerId(id);
    setNeedsName(false);
    await writeState(next);
  }

  async function claimRole(role) {
    if (!state) return;
    const taken = state.players.some((p) => p.role === role && p.id !== playerId && role !== "jury");
    if (taken) return;
    const next = { ...state, players: state.players.map((p) => (p.id === playerId ? { ...p, role } : p)) };
    await writeState(next);
  }

  async function convene() {
    if (!titleDraft.trim() || !descDraft.trim()) {
      setError("The design needs a name and a description before court can open.");
      return;
    }
    setError("");
    await writeState({ ...state, caseTitle: titleDraft.trim(), caseDescription: descDraft.trim(), phase: "arguments" });
  }

  async function openJury() {
    await writeState({ ...state, phase: "jury", votes: {} });
  }

  async function submitVote() {
    if (!voteChoice) return;
    await writeState({ ...state, votes: { ...state.votes, [playerId]: { vote: voteChoice, reason: voteReason.trim() } } });
  }

  async function readVerdict() {
    const { verdict, good, bad } = computeVerdict(state);
    await writeState({ ...state, phase: "verdict", verdict, tallyGood: good, tallyBad: bad });
  }

  async function newCase() {
    setTitleDraft("");
    setDescDraft("");
    setVoteChoice(null);
    setVoteReason("");
    await writeState({ ...state, phase: "lobby", caseTitle: "", caseDescription: "", votes: {}, verdict: null, round: (state.round || 1) + 1 });
  }

  const page = {
    minHeight: "100vh",
    background: `radial-gradient(ellipse at top, ${C.woodLight} 0%, ${C.woodDark} 65%)`,
    color: C.cream,
    padding: "28px 16px 60px",
  };

  if (error && !state) {
    return (
      <div style={page}>
        <div className="jd-fade" style={{ maxWidth: 420, margin: "60px auto", ...card, textAlign: "center" }}>
          <p style={{ color: C.burgundyBright }}>{error}</p>
          <button style={{ ...ghostBtn, marginTop: 10 }} onClick={() => router.push("/")}>
            Back home
          </button>
        </div>
      </div>
    );
  }

  if (needsName) {
    return (
      <div style={page}>
        <div className="jd-fade" style={{ maxWidth: 420, margin: "60px auto", ...card }}>
          <h2 className="jd-display" style={{ fontSize: 19, margin: "0 0 12px", color: C.ink }}>
            Join case {roomCode}
          </h2>
          <input style={inputStyle} value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="Your name" />
          <button style={brassBtn} onClick={joinAsNamed}>
            Enter the Courtroom
          </button>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div style={page}>
        <div className="jd-fade" style={{ textAlign: "center", marginTop: 80 }}>
          <GavelIcon size={36} />
          <p className="jd-display" style={{ color: C.parchmentDark, marginTop: 10 }}>
            Finding the courtroom...
          </p>
        </div>
      </div>
    );
  }

  const me = state.players.find((p) => p.id === playerId);
  const myRole = me ? me.role : null;
  const judgeTaken = state.players.find((p) => p.role === "judge");
  const prosecutionTaken = state.players.find((p) => p.role === "prosecution");
  const defenseTaken = state.players.find((p) => p.role === "defense");
  const jurors = state.players.filter((p) => p.role === "jury");
  const votesSoFar = Object.keys(state.votes || {}).length;

  return (
    <div style={page}>
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        <div
          className="jd-fade"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 18,
            padding: "10px 16px",
            background: "rgba(0,0,0,0.25)",
            borderRadius: 4,
            border: `1px solid ${C.brass}`,
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div style={{ fontSize: 13.5 }}>
            Case code: <strong style={{ letterSpacing: 3, color: C.brassBright }}>{roomCode}</strong>
            <span style={{ color: C.parchmentDark, opacity: 0.7 }}> — share this so others can join</span>
          </div>
          <button style={{ ...ghostBtn, color: C.parchmentDark, borderColor: C.parchmentDark }} onClick={() => router.push("/")}>
            Leave
          </button>
        </div>

        <div className="jd-fade" style={{ ...card, marginBottom: 18 }}>
          <div style={{ fontSize: 11.5, letterSpacing: 1, color: C.inkSoft, marginBottom: 10 }}>WHO'S HERE — pick your part</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
            {["judge", "prosecution", "defense", "jury"].map((role) => {
              const takenBy = role !== "jury" ? state.players.find((p) => p.role === role) : null;
              const disabled = role !== "jury" && takenBy && takenBy.id !== playerId;
              const mine = myRole === role;
              return (
                <button
                  key={role}
                  className="jd-role-btn"
                  disabled={disabled}
                  onClick={() => claimRole(role)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 3,
                    fontSize: 13,
                    border: `1.5px solid ${ROLE_COLOR[role]}`,
                    background: mine ? ROLE_COLOR[role] : "transparent",
                    color: mine ? C.ink : disabled ? C.inkSoft : C.ink,
                    opacity: disabled ? 0.4 : 1,
                    fontFamily: "inherit",
                    fontWeight: mine ? 700 : 500,
                  }}
                >
                  {ROLE_LABEL[role]}
                  {role !== "jury" && takenBy ? ` — ${takenBy.name}` : ""}
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: 12.5, color: C.inkSoft }}>
            In the room ({state.players.length}): {state.players.map((p) => `${p.name}${p.role ? ` (${ROLE_LABEL[p.role]})` : ""}`).join(", ")}
          </div>
        </div>

        {state.phase === "lobby" && (
          <div className="jd-fade" style={card}>
            {!judgeTaken ? (
              <p style={{ color: C.inkSoft, fontSize: 14 }}>Waiting for someone to take the bench as Judge before a case can be filed.</p>
            ) : myRole === "judge" ? (
              <>
                <h2 className="jd-display" style={{ fontSize: 19, margin: "0 0 12px", color: C.ink }}>
                  File the case
                </h2>
                <input style={inputStyle} value={titleDraft} onChange={(e) => setTitleDraft(e.target.value)} placeholder="Name of the design on trial" />
                <textarea
                  style={{ ...inputStyle, resize: "vertical" }}
                  rows={4}
                  value={descDraft}
                  onChange={(e) => setDescDraft(e.target.value)}
                  placeholder="Describe it so everyone's arguing about the same thing"
                />
                {error && <p style={{ color: C.burgundyBright, fontSize: 13 }}>{error}</p>}
                <button style={brassBtn} onClick={convene}>
                  Call the Court to Order
                </button>
              </>
            ) : (
              <p style={{ color: C.inkSoft, fontSize: 14 }}>
                The judge is filing the case. Pick your role above and get comfortable — you're on the call together, right?
              </p>
            )}
          </div>
        )}

        {state.phase === "arguments" && (
          <div className="jd-fade">
            <div style={{ ...card, marginBottom: 16 }}>
              <div style={{ fontSize: 11.5, letterSpacing: 1, color: C.inkSoft, marginBottom: 6 }}>ON TRIAL</div>
              <h2 className="jd-display" style={{ fontSize: 20, margin: "0 0 6px", color: C.ink }}>
                {state.caseTitle}
              </h2>
              <p style={{ fontSize: 14, color: C.inkSoft, margin: 0, lineHeight: 1.5 }}>{state.caseDescription}</p>
            </div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
              <div style={{ flex: "1 1 240px", ...card, borderTop: `4px solid ${C.burgundy}` }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.burgundy }}>Prosecution</div>
                <p style={{ fontSize: 13.5, color: C.inkSoft, marginTop: 6 }}>
                  {prosecutionTaken ? `${prosecutionTaken.name}, make your case out loud — why this design fails.` : "No one has taken this role yet."}
                </p>
              </div>
              <div style={{ flex: "1 1 240px", ...card, borderTop: `4px solid ${C.forest}` }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.forest }}>Defense</div>
                <p style={{ fontSize: 13.5, color: C.inkSoft, marginTop: 6 }}>
                  {defenseTaken ? `${defenseTaken.name}, make your case out loud — why this design works.` : "No one has taken this role yet."}
                </p>
              </div>
            </div>
            {myRole === "judge" ? (
              <button style={brassBtn} onClick={openJury}>
                Arguments Heard — Open the Jury
              </button>
            ) : (
              <p style={{ color: C.parchmentDark, fontSize: 13.5, textAlign: "center" }}>Waiting for the judge to open jury voting.</p>
            )}
          </div>
        )}

        {state.phase === "jury" && (
          <div className="jd-fade" style={card}>
            <div style={{ fontSize: 11.5, letterSpacing: 1, color: C.inkSoft, marginBottom: 10 }}>
              JURY VOTING — {votesSoFar} of {jurors.length} votes in
            </div>
            {myRole === "jury" ? (
              state.votes[playerId] ? (
                <p style={{ color: C.inkSoft, fontSize: 14 }}>
                  Your vote is in: <strong>{state.votes[playerId].vote === "good" ? "Good design" : "Bad design"}</strong>. Waiting on the rest of the jury.
                </p>
              ) : (
                <>
                  <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
                    <button
                      onClick={() => setVoteChoice("good")}
                      style={{
                        flex: 1,
                        padding: "12px",
                        borderRadius: 3,
                        cursor: "pointer",
                        fontFamily: "inherit",
                        fontWeight: 700,
                        border: `2px solid ${C.forest}`,
                        background: voteChoice === "good" ? C.forestBright : "transparent",
                        color: C.ink,
                      }}
                    >
                      Good design
                    </button>
                    <button
                      onClick={() => setVoteChoice("bad")}
                      style={{
                        flex: 1,
                        padding: "12px",
                        borderRadius: 3,
                        cursor: "pointer",
                        fontFamily: "inherit",
                        fontWeight: 700,
                        border: `2px solid ${C.burgundy}`,
                        background: voteChoice === "bad" ? C.burgundyBright : "transparent",
                        color: C.ink,
                      }}
                    >
                      Bad design
                    </button>
                  </div>
                  <input style={inputStyle} value={voteReason} onChange={(e) => setVoteReason(e.target.value)} placeholder="One line why (optional)" />
                  <button style={brassBtn} onClick={submitVote} disabled={!voteChoice}>
                    Cast Vote
                  </button>
                </>
              )
            ) : (
              <p style={{ color: C.inkSoft, fontSize: 14 }}>The jury is deliberating.</p>
            )}
            {myRole === "judge" && (
              <div style={{ marginTop: 16 }}>
                <button style={brassBtn} onClick={readVerdict}>
                  Read the Verdict
                </button>
              </div>
            )}
          </div>
        )}

        {state.phase === "verdict" && (
          <div className="jd-fade" style={{ textAlign: "center" }}>
            <GavelIcon size={38} />
            <div
              className="jd-display"
              style={{
                fontSize: 28,
                fontWeight: 900,
                marginTop: 8,
                color: state.verdict === "CONDEMNED" ? C.burgundyBright : state.verdict === "ACCLAIMED" ? C.forestBright : C.gold,
              }}
            >
              {state.verdict === "ACCLAIMED" ? "Verdict: Acclaimed" : state.verdict === "CONDEMNED" ? "Verdict: Condemned" : "Verdict: Hung Jury"}
            </div>
            <p style={{ color: C.parchmentDark, fontSize: 14, marginTop: 6 }}>
              {state.tallyGood} good — {state.tallyBad} bad
            </p>
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 6, maxWidth: 420, margin: "14px auto 0" }}>
              {jurors.map((j) => {
                const v = state.votes[j.id];
                if (!v) return null;
                return (
                  <div key={j.id} style={{ fontSize: 12.5, color: C.parchmentDark, opacity: 0.85 }}>
                    <strong>{j.name}</strong> — {v.vote === "good" ? "good" : "bad"}
                    {v.reason ? `: "${v.reason}"` : ""}
                  </div>
                );
              })}
            </div>
            {myRole === "judge" && (
              <button style={{ ...brassBtn, marginTop: 22 }} onClick={newCase}>
                File a New Case
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
