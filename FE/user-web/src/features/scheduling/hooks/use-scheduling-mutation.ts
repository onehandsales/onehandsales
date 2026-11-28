import { useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useSchedulingStore } from "../data/scheduling-context";
// 기능 : 예약 변경의 중복 제출·실패·취소와 실행 문맥 수명을 격리한다.
export function useSchedulingMutation(){
  const location = useLocation();
  const {state:preview}=usePreviewEnvironment();const {state}=useSchedulingStore();const request=useRef<AbortController|null>(null);const [pending,setPending]=useState(false);const [error,setError]=useState("");
  // 기능 : 동기 요청 잠금으로 빠른 중복 클릭을 막고 같은 초안 재시도를 허용한다.
  async function run<T>(operation:(signal:AbortSignal)=>Promise<T>):Promise<T|undefined>{if(request.current)return;const controller=new AbortController();request.current=controller;setPending(true);try{const result=await operation(controller.signal);if(!controller.signal.aborted&&request.current===controller){setError("");return result;}}catch(reason){if(!controller.signal.aborted)setError(reason instanceof Error?reason.message:"Unable to save. Please try again.");}finally{if(request.current===controller){request.current=null;setPending(false);}}}
  // 기능 : 모달 닫기나 이탈에서 늦은 결과와 새 저장을 차단한다.
  function cancel(){request.current?.abort();request.current=null;setPending(false);setError("");}
  // 기능 : 계정·workspace·장애 설정이 바뀌면 진행 요청을 정리한다.
  useEffect(function lifetime(){setPending(false);setError("");return function cleanup(){request.current?.abort();request.current=null;};},[preview.revision,state.scenario,location.key]);
  return {run,cancel,pending,error};
}
