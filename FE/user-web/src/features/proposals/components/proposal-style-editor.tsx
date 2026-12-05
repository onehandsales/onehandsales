import { useRef, useState } from "react";
import { ProposalThemeIcon } from "./proposal-theme-icon";
import { LayoutPanelTop } from "lucide-react";
import { proposalCssColor, proposalTheme } from "../model/proposal-style";
import type { ProposalColor, ProposalStyle, ProposalTheme } from "../model/proposal-style";
import { ProposalColorPicker as ColorPicker } from "./proposal-color-picker";
import { useProposalCover } from "../hooks/use-proposal-cover";
import { useProposalComposition } from "../hooks/use-proposal-composition";
type ColorField="title"|"headerText"|"bodyText"|"background"|"border";
const colors:Record<ColorField,string>={title:"Title Color",headerText:"Text Color",bodyText:"Global Text Color",background:"Background Color",border:"Bottom Border Color"};
// 기능 : 테마·색·이미지 초안을 저장 전까지 문서 렌더러에만 전달한다.
export function ProposalStyleEditor({value,editable,pending,error,onChange,onSave,onCancel,isCurrent,onEditing}:{value:ProposalStyle;editable:boolean;pending:boolean;error:string;onChange(value:ProposalStyle,settle?:boolean):void;onSave():void;onCancel():void;isCurrent(cancel?:boolean,settle?:boolean):boolean;onEditing(value:boolean):void}){
 const [themes,setThemes]=useState(false);const [color,setColor]=useState<ColorField|null>(null);const colorBefore=useRef<{field:ColorField;value:ProposalColor;custom:boolean}|null>(null);
 const latest=useRef(value);latest.current=value;const stage=useRef(0);const rendered=stage.current;const mode=useRef<{themes:boolean;color:ColorField|null}>({themes:false,color:null});
 // 기능 : 현재 패널·방문·권한·저장 잠금을 모두 만족하는 입력만 허용한다.
 function current(){return rendered===stage.current&&isCurrent()&&editable;}
 const composition=useProposalComposition(String(rendered),current);
 // 기능 : 새 스타일 입력을 렌더 전에 합쳐 연속 입력을 보존한다.
 function change(next:ProposalStyle,settle=false){latest.current=next;onChange(next,settle);}
 const cover=useProposalCover(()=>isCurrent(false,true),file=>change({...latest.current,image:file,imageHidden:false},true),notify);
 // 기능 : 미확정 선택기나 파일 읽기를 다른 문서 명령과 분리한다.
 function notify(){onEditing(mode.current.themes||mode.current.color!==null||cover.blocked());}
 // 기능 : 패널 전환 즉시 이전 Close·Save·선택 이벤트를 무효화한다.
 function panel(themes:boolean,color:ColorField|null){stage.current++;mode.current={themes,color};setThemes(themes);setColor(color);notify();}
 // 기능 : 정상 재조회 중에도 전체 취소는 현재 파일 읽기와 스타일 초안을 함께 폐기한다.
 function close(){if(rendered!==stage.current||!isCurrent(true))return;stage.current++;cover.stop();onCancel();}
 // 기능 : 색 선택기 취소는 해당 색만 복원하고 다른 초안은 보존한다.
 function restoreColor(){const before=colorBefore.current;const base=latest.current;if(!before)return base;return {...base,[before.field]:before.value,customTitle:before.field==="title"?before.custom:base.customTitle,customHeader:before.field==="headerText"?before.custom:base.customHeader};}
 // 기능 : 현재 색 선택기만 닫고 해당 미적용 색을 되돌린다.
 function closeColor(){if(!current())return;change(restoreColor());colorBefore.current=null;panel(false,null);}
 // 기능 : 다른 선택기로 바뀔 때 이전 색만 되돌리고 새 색의 초기값을 보관한다.
 function openColor(field:ColorField){if(!current())return;if(mode.current.color===field){closeColor();return;}const base=restoreColor();change(base);colorBefore.current={field,value:{...base[field]},custom:field==="title"?base.customTitle:base.customHeader};panel(false,field);}
 // 기능 : 최신 스타일의 지정 속성만 변경한다.
 function changeColor(next:ProposalColor){if(!current()||!color)return;const base=latest.current;change({...base,[color]:next,customTitle:color==="title"||base.customTitle,customHeader:color==="headerText"||base.customHeader});}
 // 기능 : 읽기·오류·조합·다른 선택기의 우회 저장을 차단한다.
 function save(allowColor=false){if(!current()||cover.blocked()||composition.blocked()||(!allowColor&&mode.current.color!==null))return;onSave();}
 const renderedImage=value.image;const renderedHidden=value.imageHidden;
 // 기능 : 표시한 표지와 같은 대상만 제거하며 새 선택·읽기를 이전 Remove로 지우지 않는다.
 function remove(){if(!current()||cover.blocked()||latest.current.image!==renderedImage||latest.current.imageHidden!==renderedHidden)return;cover.stop();change({...latest.current,image:null,imageHidden:true});}
 return <div className="proposal-style-editor" onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDown={event=>{if(event.key==="Enter"&&(event.nativeEvent.isComposing||event.keyCode===229)){event.preventDefault();composition.confirm();}}}>{themes?<><button className="proposal-primary" disabled={!editable||pending} onClick={()=>save()}>Finish Styling</button><button className="proposal-link" onClick={close}>Cancel Styling</button><h3>Select a header theme:</h3><div className="proposal-themes">{["Cover","Classic","Alpine","Splash","Auburn","Pastel","Aerial","Misty"].map(theme=><button aria-label={`Theme ${theme}`} aria-pressed={value.theme===theme} key={theme} disabled={!editable||pending||!["Cover","Classic","Splash"].includes(theme)} title={["Cover","Classic","Splash"].includes(theme)?theme:"Full theme layout unavailable"} onClick={()=>{if(current())change(proposalTheme(latest.current,theme as ProposalTheme));}}><ProposalThemeIcon theme={theme}/>{theme}</button>)}</div></>:<><h3>Header Styles</h3><p>Theme <button disabled={!editable||pending} onClick={()=>{if(!current())return;change(restoreColor());colorBefore.current=null;panel(true,null);}}><LayoutPanelTop size={16}/>{value.theme}</button></p>{(["title","headerText","background","border"] as const).map(field=><div key={field} className="proposal-style-field"><span>{colors[field]}</span><button className="proposal-color-dot" aria-label={colors[field]} disabled={!editable||pending} style={{background:proposalCssColor(value[field])}} onClick={()=>openColor(field)}/>{color===field&&<ColorPicker key={field} value={value[field]} pending={!editable||pending} isCurrent={current} onChange={changeColor} onApply={()=>save(true)} onClose={closeColor}/>}</div>)}<label className="proposal-style-field">Bottom Border Width<input aria-label="Bottom Border Width" aria-invalid={!Number.isInteger(value.borderWidth)||value.borderWidth<0||value.borderWidth>10} type="number" min="0" max="10" value={Number.isFinite(value.borderWidth)?value.borderWidth:""} disabled={!editable||pending} onChange={event=>{if(current())change({...latest.current,borderWidth:event.target.value===""?NaN:Number(event.target.value)});}}/></label><h3>Global Styles</h3><label>Font<select disabled aria-label="Proposal font"><option>Brawler</option></select></label><div className="proposal-style-field"><span>Text Color</span><button className="proposal-color-dot" aria-label="Global Text Color" disabled={!editable||pending} style={{background:proposalCssColor(value.bodyText)}} onClick={()=>openColor("bodyText")}/>{color==="bodyText"&&<ColorPicker value={value.bodyText} pending={!editable||pending} isCurrent={current} onChange={changeColor} onApply={()=>save(true)} onClose={closeColor}/>}</div><label>Cover image<input aria-label="Proposal cover image" type="file" accept="image/png,image/jpeg,image/webp" disabled={!editable||pending} onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(current())void cover.select(file);}}/></label><p className="proposal-local-note">Local image preview · no upload</p><button disabled={!editable||pending} onClick={remove}>Remove cover image</button><div className="proposal-style-actions"><button disabled={!editable||pending||color!==null||cover.reading||!!cover.error} className="proposal-primary" onClick={()=>save()}>Save Style</button><button onClick={close}>Cancel Style</button></div></>}{pending&&<p role="status">Saving style…</p>}{cover.reading&&<p role="status">Reading local image… <button onClick={cover.cancel}>Cancel image reading</button></p>}{cover.error&&<p role="alert">{cover.error}<button onClick={cover.retry}>Retry image</button><button onClick={cover.cancel}>Keep previous image</button></p>}{error&&<p role="alert" tabIndex={-1}>{error}</p>}</div>;
}
