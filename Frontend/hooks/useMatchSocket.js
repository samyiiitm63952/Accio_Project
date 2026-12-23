"use client"
import { useState,useEffect,useRef } from "react"
import {API_BASE_URL,NEXT_PUBLIC_WS_URL} from "../utils/data.js"

export const useMatchSocket = (matchId = "demo")=>{
    const [balls, setBalls] = useState([]);
    const [scoreboard, setScoreboard] = useState({
        runs:0,
        wickets:0,
        legalBalls:0,
        overs: "0.0",
        runRate:0
    });
    const [chats, setChats] = useState([]);
    const [status, setStatus] = useState("connecting");
    const lastseqref = useRef(0);

    useEffect(()=>{
        let ws;
        let timer;
        let active = true;
        const connect = () =>{
             ws = new WebSocket(`${NEXT_PUBLIC_WS_URL}/ws?matchId=${matchId}&since=${lastseqref.current}`)
        ws.onopen = () => setStatus("live");
        ws.onerror = (e) => console.log("WS Error:", NEXT_PUBLIC_WS_URL, e);
        ws.onmessage = (event)=>{
            const msg = JSON.parse(event.data);
            if(msg.type === "ball"){
                lastseqref.current = msg.seq
                setBalls((prev) =>
                  prev.some((b) => b.seq === msg.seq) ? prev : [msg.ball, ...prev]
                );
                if (msg.scoreboard) setScoreboard(msg.scoreboard);
            }
            if(msg.type === "commentary")setBalls((prev)=> prev.map((b)=> (b.seq === msg.seq)? {...b,commentary:msg.commentary}:b))
            if(msg.type === "chat") setChats((prev)=> [...prev,msg.chat]);
        }
          ws.onclose = () => {
            if (active) {
              setStatus("reconnecting");
              timer = setTimeout(connect, 2000);
            }
          };
        };
        connect();
        return () => {
          active = false;
          clearTimeout(timer);
          ws?.close();
        };
    }, [matchId])

    return {
        balls,scoreboard,chats,status
    }

}