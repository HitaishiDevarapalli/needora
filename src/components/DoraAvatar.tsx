'use client';
import {useId} from 'react';
export default function DoraAvatar({large=false,perched=false}:{large?:boolean;perched?:boolean}){const id=useId().replaceAll(':','');return <svg viewBox="0 0 120 120" className={'dora-avatar'+(large?' dora-avatar-large':'')} role="img" aria-label="Dora AI"><defs><radialGradient id={id+'halo'}><stop stopColor="#DAE7C7"/><stop offset="1" stopColor="#60b99a" stopOpacity="0"/></radialGradient><linearGradient id={id+'body'} x2="1" y2="1"><stop stopColor="#fff"/><stop offset=".48" stopColor="#e0f8ec"/><stop offset="1" stopColor="#65b89c"/></linearGradient><linearGradient id={id+'face'} x2="0" y2="1"><stop stopColor="#0a5140"/><stop offset="1" stopColor="#021b15"/></linearGradient></defs>{perched ? <>
  <path d="M50 80C40 85 36 96 40 104Q60 114 80 104C84 96 80 85 70 80" fill={'url(#'+id+'body)'} stroke="#e9fff5" strokeWidth="2"/>
  <path d="M44 89Q35 88 32 99" stroke="#c7ede0" strokeWidth="11" strokeLinecap="round" fill="none"/>
  <g className="dora-wave">
    <path d="M77 91Q96 95 103 76" fill="none" stroke="#76bca6" strokeWidth="11" strokeLinecap="round"/>
    <ellipse cx="104" cy="72" rx="8" ry="10" fill={'url(#'+id+'body)'} stroke="#f4fff9" strokeWidth="1.5"/>
  </g>
  {[46,74].map(x=><g key={x}>
    <ellipse cx={x} cy="104" rx="10" ry="9" fill={'url(#'+id+'body)'} stroke="#f4fff9" strokeWidth="1.5"/>
    <ellipse cx={x} cy="106" rx="5.5" ry="4" fill="#70cbb0"/>
  </g>)}
  </> : <><circle cx="60" cy="60" r="59" fill={'url(#'+id+'halo)'}/><ellipse cx="60" cy="108" rx="25" ry="5" fill="#584632" opacity=".14"/><path d="M50 82h20l9 20c-8 8-30 8-38 0z" fill={'url(#'+id+'body)'}/><path d="M45 91 31 98M76 91l12-13" stroke="#c4efdf" strokeWidth="11" strokeLinecap="round"/></>}
  <g className={perched?'dora-nod':undefined}>
  {perched && <>
    <ellipse cx="60" cy="14" rx="22" ry="5" fill="none" stroke="#d5b059" strokeWidth="2"/><ellipse cx="60" cy="16" rx="16" ry="3.6" fill="none" stroke="#ffe2a0" strokeWidth="1.4"/>
    <rect x="15" y="47" width="90" height="25" rx="11" fill="#53af94" stroke="#d9fff2" strokeWidth="2"/>
    <circle cx="60" cy="12" r="8" fill="#83f7c0" opacity=".28"/>
  </>}
  <path d="M60 23v-9" stroke="#8fd7b9" strokeWidth="4"/><circle cx="60" cy="12" r="5" fill="#DAE7C7"/><rect x="23" y="29" width="74" height="58" rx="27" fill={'url(#'+id+'body)'} stroke="#fff" strokeWidth="2"/><rect x="31" y="37" width="58" height="41" rx="19" fill={'url(#'+id+'face)'}/><g className="dora-avatar-eyes" stroke="#9df4d6" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M42 57q5-9 10 0M68 57q5-9 10 0"/></g><path d="M53 67q7 5 14 0" fill="none" stroke="#9df4d6" strokeWidth="2" strokeLinecap="round"/>{perched && <path d="M36 49Q44 36 76 40Q56 42 36 56Z" fill="white" opacity=".17"/>}
  </g><path d="M56 94q4-4 8 0l-4 6z" fill="#61bea0"/></svg>;}
