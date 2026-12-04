import { useCallback, useMemo } from "react";
import { useProjectEntry } from "@/features/projects";
import { useTaskEntry } from "@/features/tasks";
import { useTemplateEntry } from "./use-template-entry";

// 기능 : 적용이 읽고 쓰는 세 원본의 방문과 실행 범위를 결합하되 정상 데이터 저장은 허용한다.
export function useTemplateApplyEntry() {
  const template = useTemplateEntry(); const project = useProjectEntry(); const task = useTaskEntry();
  // 기능 : 세 원본 중 하나라도 범위가 달라지면 이전 적용 제어를 거부한다.
  const isCurrent = useCallback(function isCurrent() { return template.isCurrent() && project.isCurrent() && task.isCurrent(); }, [template, project, task]);
  // 기능 : 실행 범위가 바뀌는 즉시 대기 중 적용 요청을 중단한다.
  const signal = useCallback(function signal() { return AbortSignal.any([template.signal(), project.lifetime.controller.signal, task.signal()]); }, [template, project, task]);
  return useMemo(() => ({ ...template, key: `${template.key}:${project.key}:${task.key}`, isCurrent, signal }), [template, project.key, task.key, isCurrent, signal]);
}
