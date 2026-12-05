import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { contractSetup, contractSignal } from "../data/contract-test-setup";
import { initialContractBasics } from "../model/contract-basics";
import { initialContractPayment } from "../model/contract-payment";
import { ContractDocument } from "./contract-editor";
// 기능 : 계약의 저장 브랜드 파일은 바꾸지 않고 표시마다 만든 Object URL을 해제한다.
it("G42 releases document logo URLs on replacement, remount and StrictMode cleanup", async () => {
  const {store,scope}=contractSetup();const data=await store.read(scope,contractSignal()); const row=await store.create(scope,{...initialContractBasics(data,"studio-a:team-project-2"),templateId:"contract-template:design",region:"CA",businessType:"sole proprietorship",scopeText:"Preserved"},{...initialContractPayment(),deposit:"0"},"logo",contractSignal());
  const active=new Set<string>();let sequence=0;const create=Object.getOwnPropertyDescriptor(URL,"createObjectURL"), revoke=Object.getOwnPropertyDescriptor(URL,"revokeObjectURL");
  Object.defineProperty(URL,"createObjectURL",{configurable:true,value:vi.fn(()=>{const value=`blob:memory-${++sequence}`;active.add(value);return value;})});Object.defineProperty(URL,"revokeObjectURL",{configurable:true,value:vi.fn((url:string)=>active.delete(url))});
  const container=document.createElement("div");document.body.append(container);const root=createRoot(container);const logo=new File(["memory bytes"],"logo.png",{type:"image/png"});
  try { await act(async()=>root.render(<StrictMode><ContractDocument row={{...row,branding:{...row.branding,logo}}}/></StrictMode>));expect(active.size).toBe(1);expect(container.querySelector("img")?.src).toBe([...active][0]);
    await act(async()=>root.render(<StrictMode><ContractDocument row={row}/></StrictMode>));expect(active.size).toBe(0);expect(container.querySelector("img")).toBeNull();await act(async()=>root.render(<StrictMode><ContractDocument key="reopen" row={{...row,branding:{...row.branding,logo}}}/></StrictMode>));expect(active.size).toBe(1);expect(store.current(scope,row.id)).toEqual(row);
  } finally {await act(async()=>root.unmount());container.remove();if(create)Object.defineProperty(URL,"createObjectURL",create);else Reflect.deleteProperty(URL,"createObjectURL");if(revoke)Object.defineProperty(URL,"revokeObjectURL",revoke);else Reflect.deleteProperty(URL,"revokeObjectURL");}
  expect(active.size).toBe(0);
});
