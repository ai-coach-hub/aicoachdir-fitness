"use client";
import {useState} from "react";

export default function Cost({count}:{count:number}){
  const [rate,setRate]=useState("");
  const valid=/^(?:\d+\.?\d*|\.\d+)$/.test(rate)&&Number.isFinite(Number(rate)*count);
  return <section>
    <h2>AI cost estimate</h2>
    <label>Average cost per completed message in USD
      <input inputMode="decimal" type="text" placeholder="Enter your rate" value={rate}
        onChange={e=>setRate(e.target.value.trim().replace(",","."))}/>
    </label>
    <p aria-live="polite">{valid?(Number(rate)*count).toLocaleString("en-US",{style:"currency",currency:"USD"})+" estimated for "+count+" messages in 30 days.":"Enter a rate based on your provider’s usage statement."}</p>
    <small>The rate stays in this tab. This estimate excludes fixed costs and unmetered activity.</small>
  </section>;
}
