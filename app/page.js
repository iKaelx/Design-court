"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabaseClient";
import { C, genCode, genId, emptyState } from "../lib/gameState";
import { SealIcon } from "../lib/Icons";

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

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState("home"); // home | join
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function savePlayer(id, playerName) {
    localStorage.setItem("jtd_player_id", id);
    localStorage.setItem("jtd_player_name", playerName);
  }

  async function createRoom() {
    if (!name.trim()) {
      setError("Enter your name first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const roomCode = genCode();
      const playerId = genId();
      const state = emptyState();
      state.players.push({ id: playerId, name: name.trim(), role: null });

      const { error: dbError } = await supabase.from("rooms").insert({ code: roomCode, state });
      if (dbError) {
        if (dbError.code === "PGRST205") {
          throw new Error("The rooms table is missing. Run sql/schema.sql in Supabase SQL Editor.");
        }
        throw dbError;
      }

      savePlayer(playerId, name.trim());
      router.push(`/room/${roomCode}`);
    } catch (e) {
      setError(e.message || "Couldn't open the courthouse. Check your Supabase setup and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function joinRoom() {
    const roomCode = code.trim().toUpperCase();
    if (!name.trim() || !roomCode) {
      setError("Enter your name and the case code.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { data, error: dbError } = await supabase.from("rooms").select("*").eq("code", roomCode).single();
      if (dbError || !data) {
        setError("No case filed under that code.");
        setBusy(false);
        return;
      }
      const playerId = genId();
      const state = data.state;
      if (!state.players.find((p) => p.name === name.trim())) {
        state.players.push({ id: playerId, name: name.trim(), role: null });
        const { error: updateError } = await supabase.from("rooms").update({ state }).eq("code", roomCode);
        if (updateError) throw updateError;
      }
      savePlayer(playerId, name.trim());
      router.push(`/room/${roomCode}`);
    } catch (e) {
      setError("Couldn't join. Double check the code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: `radial-gradient(ellipse at top, ${C.woodLight} 0%, ${C.woodDark} 65%)`,
        color: C.cream,
        padding: "28px 16px 60px",
      }}
    >
      <div style={{ maxWidth: 720, margin: "0 auto 26px", textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>
          <SealIcon />
        </div>
        <h1 className="jd-display" style={{ fontSize: 32, fontWeight: 900, margin: 0, color: C.brassBright }}>
          Judge the Design
        </h1>
        <p style={{ margin: "6px 0 0", fontSize: 13.5, color: C.parchmentDark, opacity: 0.9 }}>
          Play it live with friends. Get on a call together — phone, Discord, Zoom, whatever — and use this as the shared courtroom.
        </p>
      </div>

      {mode === "home" && (
        <div className="jd-fade" style={{ maxWidth: 460, margin: "0 auto", ...card }}>
          <h2 className="jd-display" style={{ fontSize: 19, margin: "0 0 14px", color: C.ink }}>
            Your name
          </h2>
          <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sam" />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button style={{ ...brassBtn, flex: 1 }} onClick={createRoom} disabled={busy}>
              Open a New Courthouse
            </button>
            <button style={{ ...ghostBtn, flex: 1 }} onClick={() => setMode("join")}>
              Join with a Code
            </button>
          </div>
          {error && <p style={{ color: C.burgundyBright, fontSize: 13, marginTop: 12 }}>{error}</p>}
        </div>
      )}

      {mode === "join" && (
        <div className="jd-fade" style={{ maxWidth: 460, margin: "0 auto", ...card }}>
          <h2 className="jd-display" style={{ fontSize: 19, margin: "0 0 14px", color: C.ink }}>
            Join a case
          </h2>
          <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          <input
            style={{ ...inputStyle, textTransform: "uppercase", letterSpacing: 2 }}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="CASE CODE"
            maxLength={4}
          />
          <div style={{ display: "flex", gap: 10 }}>
            <button style={{ ...brassBtn, flex: 1 }} onClick={joinRoom} disabled={busy}>
              Enter the Courtroom
            </button>
            <button style={ghostBtn} onClick={() => setMode("home")}>
              Back
            </button>
          </div>
          {error && <p style={{ color: C.burgundyBright, fontSize: 13, marginTop: 12 }}>{error}</p>}
        </div>
      )}
    </div>
  );
}
