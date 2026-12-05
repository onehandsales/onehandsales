// 기능 : 원본에서 관찰한 여덟 카드의 배치 도식만 표시하며 미지원 테마 결과는 생성하지 않는다.
export function ProposalThemeIcon({theme}:{theme:string}) {
 const box=theme==="Alpine"?14:theme==="Splash"?28:theme==="Pastel"?5:theme==="Aerial"?24:theme==="Misty"?31:null;
 const text=box===null?theme==="Auburn"?9:23:box+5;
 return <svg width="48" height="60" viewBox="0 0 40 50" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
  <rect x="1" y="1" width="38" height="48" rx="2"/>
  {theme==="Cover"&&<path d="M1 13H39"/>}
  {["Cover","Classic","Splash"].includes(theme)&&<rect x={theme==="Cover"?16:6} y={theme==="Cover"?10:6} width="6" height="6" rx="1" fill="currentColor"/>}
  {box!==null&&<rect x="5" y={box} width="30" height={theme==="Alpine"?23:17} rx="1"/>}
  <path d={`M10 ${text}H30M9 ${text+8}H14M20 ${text+8}H23M28 ${text+8}H31M9 ${text+11}H17M23 ${text+11}H31`} strokeWidth="1.8" strokeLinecap="round"/>
  {theme==="Auburn"&&<rect x="5" y="25" width="30" height="19" rx="1"/>}
  {theme==="Aerial"&&<path d="M9 13H31" strokeWidth="2.5" strokeLinecap="round"/>}
 </svg>;
}
