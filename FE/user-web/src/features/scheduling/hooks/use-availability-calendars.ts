import { useScheduling } from "./use-scheduling";
// 기능 : 가용성은 상위와 같은 현재 버전 조회를 소비해 정상 publish와 외부 방문의 수명을 일치시킨다.
export function useAvailabilityCalendars() { return useScheduling(); }
