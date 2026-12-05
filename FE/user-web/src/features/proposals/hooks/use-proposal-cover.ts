import { useEffect, useRef, useState } from "react";
import { useProposalEntry } from "./use-proposal-entry";

// 기능 : 로컬 표지 디코딩을 스타일 저장과 분리하고 새 선택·취소·이탈 뒤 이전 결과를 폐기한다.
export function useProposalCover(isCurrent:()=>boolean,onChange:(file:File)=>void,onActivity:()=>void) {
 const entry=useProposalEntry();const latest=useRef({isCurrent,onChange,onActivity});latest.current={isCurrent,onChange,onActivity};
 const request=useRef<AbortController|null>(null);const attempt=useRef<File|null>(null);const issue=useRef("");const [reading,setReading]=useState(false);const [error,setError]=useState("");
 const renderedRequest=request.current;const renderedAttempt=attempt.current;
 // 기능 : 디코더가 취소를 지원하지 않아도 완료 시 bitmap을 해제하고 결과 반영은 차단한다.
 function abort(){request.current?.abort();request.current=null;attempt.current=null;issue.current="";}
 useEffect(function lifetime(){const signal=entry.lifetime.controller.signal;signal.addEventListener('abort',abort);return ()=>{signal.removeEventListener('abort',abort);abort();};},[entry]);
 // 기능 : 선택 취소는 이전 표지를 유지하고 실제 새 파일만 검증·디코딩한다.
 async function select(file?:File){if(!file||!latest.current.isCurrent())return;abort();attempt.current=file;setReading(false);issue.current=!["image/png","image/jpeg","image/webp"].includes(file.type)||!file.size||file.size>2*1024*1024?"Choose a PNG, JPEG or WebP image up to 2 MB (local preview limit).":"";setError(issue.current);latest.current.onActivity();if(issue.current)return;
  const controller=new AbortController();request.current=controller;setReading(true);latest.current.onActivity();
  try {const bitmap=await createImageBitmap(file);bitmap.close();controller.signal.throwIfAborted();if(request.current===controller&&entry.isCurrent()&&latest.current.isCurrent()){latest.current.onChange(file);attempt.current=null;}}
  catch {if(!controller.signal.aborted&&request.current===controller&&entry.isCurrent()){issue.current="Unable to read this local image. Retry or keep the previous image.";setError(issue.current);}}
  finally {if(request.current===controller){request.current=null;if(entry.isCurrent()){setReading(false);latest.current.onActivity();}}}
 }
 // 기능 : 현재 읽기·실패만 취소하고 저장된 표지와 다른 스타일 입력은 유지한다.
 function stop(){abort();setReading(false);setError("");latest.current.onActivity();}
 // 기능 : 이전 읽기 취소·오류 닫기가 다음 파일에 적용되지 않게 한다.
 function cancel(){if(!latest.current.isCurrent()||request.current!==renderedRequest||attempt.current!==renderedAttempt)return;stop();}
 // 기능 : 표시된 실패 파일만 같은 선택 의도로 다시 읽는다.
 function retry(){if(latest.current.isCurrent()&&!request.current&&renderedAttempt&&attempt.current===renderedAttempt)void select(renderedAttempt);}
 // 기능 : 렌더 전 읽기와 읽기 오류를 저장 잠금으로 전달한다.
 function blocked(){return !!request.current||!!issue.current;}
 return {select,stop,cancel,retry,blocked,reading,error};
}
