import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useProposalComposition } from "../hooks/use-proposal-composition";
import { proposalColor } from "../model/proposal-style";
import type { ProposalColor } from "../model/proposal-style";

// 기능 : 열린 색 선택기의 최신 Hex/RGB/알파 입력과 오류·조합·초점 수명을 분리한다.
export function ProposalColorPicker({value,onChange,onApply,onClose,pending,isCurrent}:{value:ProposalColor;onChange(value:ProposalColor):void;onApply():void;onClose():void;pending:boolean;isCurrent():boolean}) {
 const { t } = useLocale();
 const hexInput = useRef<HTMLInputElement>(null);
 const root=useRef<HTMLDivElement>(null);const id=useId();const alive=useRef(true);const currentCheck=useRef(isCurrent);currentCheck.current=isCurrent;
 const initial={hex:value.hex,alpha:String(value.alpha),rgb:[0,2,4].map(i=>String(parseInt(value.hex.slice(i,i+2),16))),error:""};
 const [draft,setDraft]=useState(initial);const latest=useRef(draft);
 // 기능 : 정리된 선택기와 저장 중 입력을 렌더 전에 차단한다.
 function current(){return alive.current&&currentCheck.current();}
 const composition=useProposalComposition(id,current);
 useEffect(function focusPicker(){alive.current=true;const previous=document.activeElement;const element=root.current;hexInput.current?.focus();return function cleanup(){alive.current=false;const active=document.activeElement;if((active===document.body||element?.contains(active))&&previous instanceof HTMLElement&&previous.isConnected)previous.focus();};},[]);
 // 기능 : 최신 입력을 먼저 보관하여 연속 채널 변경이 서로 덮어쓰지 않게 한다.
 function update(next:typeof draft){latest.current=next;setDraft(next);}
 // 기능 : 유효한 색만 상위 초안으로 전달하고 불완전 입력은 오류로 유지한다.
 function change(hex:string,alpha:string){if(!current())return;const next={...latest.current,hex,alpha};try{const color=proposalColor(hex,alpha);next.rgb=[0,2,4].map(i=>String(parseInt(color.hex.slice(i,i+2),16)));next.error="";update(next);onChange(color);}catch(reason){update({...next,error:(reason as Error).message});}}
 // 기능 : RGB 입력을 현재 나머지 채널과 합쳐 변환한다.
 function channel(index:number,text:string){if(!current())return;const rgb=latest.current.rgb.map((v,i)=>i===index?text:v);update({...latest.current,rgb});if(rgb.some(v=>!/^\d{1,3}$/.test(v)||Number(v)>255)){update({...latest.current,error:"Use RGB integers from 0 to 255."});return;}change(rgb.map(v=>Number(v).toString(16).padStart(2,"0")).join(""),latest.current.alpha);}
 // 기능 : 오류·조합 확정 중의 이전 Apply가 마지막 유효 색을 우회 저장하지 못하게 한다.
 function apply(){if(!current()||composition.blocked())return;if(latest.current.error){root.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();return;}onApply();}
 // 기능 : 입력기 조합을 취소하는 Escape나 확정하는 Enter가 색 적용·닫기로 이어지지 않게 한다.
 function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
   if (event.key !== "Escape" && event.key !== "Enter") return;
   if (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) {
     if (event.nativeEvent.isComposing || event.keyCode === 229) composition.confirm();
     event.preventDefault();
     event.stopPropagation();
     return;
   }
   if (event.key === "Escape") {
     event.stopPropagation();
     if (current()) onClose();
     return;
   }
   event.preventDefault();
   apply();
 }
 const invalid=!!draft.error;const aria={"aria-invalid":invalid,"aria-describedby":invalid?id:undefined};
 return <div ref={root} className="proposal-color-picker" role="group" aria-label={t({ key: "proposal.picker" })} onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) composition.clear(); }} onKeyDown={handleKeyDown}>
  <input type="color" aria-label={t({ key: "proposal.spectrum" })} value={/^[\da-f]{6}$/i.test(draft.hex)?`#${draft.hex}`:"#000000"} disabled={pending} onChange={e=>change(e.target.value.slice(1),latest.current.alpha)}/>
  <input type="range" aria-label={t({ key: "proposal.alphaSlider" })} min="0" max="100" value={Number(draft.alpha)||0} disabled={pending} onChange={e=>change(latest.current.hex,e.target.value)}/>
  <div className="proposal-color-fields"><label>Hex<input ref={hexInput} {...aria} aria-label={t({ key: "proposal.hex" })} value={draft.hex} disabled={pending} onChange={e=>change(e.target.value,latest.current.alpha)}/></label>{["R","G","B"].map((label,i)=><label key={label}>{label}<input {...aria} aria-label={t({ key: "proposal.channel", values: { channel: label } })} value={draft.rgb[i]} disabled={pending} onChange={e=>channel(i,e.target.value)}/></label>)}<label>A<input {...aria} aria-label={t({ key: "proposal.channel", values: { channel: "A" } })} value={draft.alpha} disabled={pending} onChange={e=>change(latest.current.hex,e.target.value)}/></label></div>
  <div className="proposal-color-swatches">{["E46848","64542B","51A53B","23B154","365EC5","0F72B5","00120E","4F43A7","E45B56","CE2828","C6681B","722A98","633D8C","FFFFFF","000000","17B390","919C9A"].map(color=><button type="button" key={color} aria-label={t({ key: "proposal.swatch", values: { color } })} style={{background:`#${color}`}} disabled={pending} onClick={()=>change(color,latest.current.alpha)}/>)}</div>
  {invalid&&<p id={id} role="alert">{t({ key: "proposal.colorInvalid" })}</p>}<button type="button" className="proposal-primary" disabled={pending||invalid} onClick={apply}>{t({ key: "proposal.applyColor" })}</button><button type="button" disabled={pending} onClick={()=>{if(current())onClose();}}>{t({ key: "proposal.closePicker" })}</button>
 </div>;
}
