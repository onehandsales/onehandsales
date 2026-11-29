import { FileImage } from "lucide-react";
import type { InvoicePresentation } from "../model/invoice-types";
// 기능 : 설정 초안을 수록 데모 문서에만 반영하며 청구서 저장·금액 계산과 분리한다.
export function InvoicePreview({ value }: { value: InvoicePresentation }) {
  return <article className={`invoice-demo invoice-demo-${value.layout.toLowerCase()}`} aria-label="Invoice layout preview">
    <header><span className="invoice-demo-logo">Joe Studio</span><h2>{value.layout === "Foundation" ? "Demo Invoice #1002" : "Demo Invoice"}</h2></header>
    <div className="invoice-demo-parties"><div><small>FROM</small><p>Joe Doe<br />Joe Studio<br />123 Main Street<br />Springfield, 123456<br />United States<br />joe@example.test</p></div><div><small>TO</small><p>Your Client<br />Demo Company<br />client@example.test</p></div><div className="invoice-demo-dates">{value.layout !== "Foundation" && <p>Invoice Number<br /><b>1002</b></p>}<p>Issued<br /><b>February 7, 2024</b></p><p>Due<br /><b>Upon Receipt</b></p></div></div>
    {value.projectName && <h3>Demo Project</h3>}<table><thead><tr><th>Item</th>{!value.hideUnits && <th>Quantity</th>}<th>Price</th><th>Total</th></tr></thead><tbody><tr><td>Example Item<br /><span>Your item description</span></td>{!value.hideUnits && <td>1</td>}<td>{value.preciseRate ? "$1,000.000" : "$1,000.00"}</td><td>$1,000.00</td></tr></tbody></table><div className="invoice-demo-total"><p>Subtotal <b>$0.00</b></p><p>Total <b>$0.00 USD</b></p></div><section><h4>Payment</h4><p>Contact joe@example.test for payment details.</p></section><section><h4>Attachments</h4><span><FileImage size={18} /> demo-filename.png</span>{value.lockAttachments && <p>Available after payment</p>}</section>
  </article>;
}
