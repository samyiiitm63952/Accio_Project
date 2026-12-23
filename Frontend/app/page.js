"use client"
import Image from "next/image";
import { useMatchSocket } from "@/hooks/useMatchSocket.js";

export default function Home() {
  const {scoreboard,balls,status} = useMatchSocket("demo");
  return (
  <div style={{ padding: "20px", fontFamily: "Arial" }}>
    <h2>Live Cricket Score</h2>

    <div style={{ padding: "15px", background: "#eee", marginBottom: "20px" }}>
      <h3>Status: {status}</h3>
      <h3>Score: {scoreboard?.runs ?? 0}</h3>
    </div>

    <h3>Ball Updates</h3>

    {balls.slice(0,20).map((ball, index) => (
      <div
        key={ball.seq ?? index}
        style={{
          border: "1px solid #ccc",
          padding: "12px",
          marginBottom: "10px",
          borderRadius: "5px",
        }}
      >
        <p>Ball: {ball.seq}</p>
        <p>Batsman: {ball.batsman}</p>
        <p>Bowler: {ball.bowler}</p>
        <p>Runs: {ball.runsOffBat}</p>
        {ball.commentary && <p>{ball.commentary}</p>}
      </div>
    ))}

    {balls.length === 0 && <p>No balls received yet.</p>}
  </div>
  );
}
