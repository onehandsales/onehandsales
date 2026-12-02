import { Navigate, useLocation } from "react-router-dom";
import { CommercialAudiences } from "@/features/public-commercial";
import { InvoiceGenerator } from "@/features/public-invoice";
import "@/styles/invoice-generator.css";

// 기능 : 생성기 별칭을 정식 주소로 정리하고 공개 청구서 입력과 고객군 탐색을 조립한다.
export function InvoiceGeneratorPage() {
  const location = useLocation();
  if (location.pathname !== "/invoice-generator") return <Navigate replace to={{ pathname: "/invoice-generator", search: location.search, hash: location.hash }} state={location.state} />;
  return <><CommercialAudiences /><InvoiceGenerator /></>;
}
