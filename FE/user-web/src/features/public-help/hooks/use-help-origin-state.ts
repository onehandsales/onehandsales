import { useLocation } from "react-router-dom";
import { usePublicOrigin } from "@/features/public-web";

// 기능 : 목록·상세·문의에서 도움말로 이동할 때 출발 주소와 브라우저 읽기 위치를 함께 전달한다.
export function useHelpOriginState() {
  const location = useLocation();
  const entry = usePublicOrigin();
  return { helpOrigin: entry?.path ?? location.pathname + location.search + location.hash, helpOriginEntry: entry, helpReturnState: location.state };
}
