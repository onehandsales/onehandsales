import { classify, nextOrder, type Origin, type Proof } from "./migration";

// 기능 : 실자격·주소를 소비하지 않는 독립 입력이다. 같은 표기와 같은 외부 근거를 분리한다.
function sample(n: number, subject: string, issuer = "issuer") {
  const account = "U" + n;
  const base = { account, parent: account, valid: true, collision: false, otherOwner: null };
  const link = { id: "O" + n, stored: "legacy" + n, issuer, provider: "GOOGLE", tenant: "none", subject };
  const rows: Origin[] = [{ ...base, id: account, rel: "User", provider: null, stored: null },
    { ...base, rel: "UserOAuthAccount", id: link.id, provider: link.provider, stored: link.stored }];
  const proof: Proof = { account, sessions: [], devices: [], current: true, comparisonKey: true, oldRequestsClosed: true, links: [link] };
  return { rows, proof, link };
}

test.each(["changed","unverified","reused","case"])("T02 주소 %s는 귀속·승격 근거가 아니다", value => {
  const a = sample(1, "p1");
  const b = sample(2, "p2");
  const observed = {
    changed: { email: "new@example.invalid", previous: "A@example.invalid" },
    unverified: { email: "a@example.invalid", verified: false },
    reused: { email: "A@example.invalid", priorOwner: "U1" },
    case: { email: "a@example.invalid" },
  };
  const signals = [{ ...a.proof, email: "A@example.invalid" }, { ...b.proof, ...observed[value as keyof typeof observed] }];
  expect([...classify([...a.rows,...b.rows],signals).values()].map(r => r.decision)).toEqual(["include","include"]);
});
test.each(["issuer","another",""])("T03 다른 저장 키·동일 주체 또는 불명 namespace %s", issuer => {
  const a = sample(1,"p1");
  const b = sample(2,"p1",issuer);
  expect([...classify([...a.rows,...b.rows],[a.proof,b.proof]).values()].map(r => r.decision))
    .toEqual(["quarantine","quarantine"]);
});
test("T03 동일 소유자의 중복 귀속도 합치지 않는다", () => {
  const { rows, proof, link } = sample(1,"p1");
  proof.links.push({ ...link, stored: "other", id: "O2" });
  rows.push({ ...rows[1]!, id: "O2", stored: "other" });
  expect(classify(rows,[proof]).get("U1")?.reason).toBe("subject");
});
test.each(["comparisonKey","current","oldRequestsClosed"])("T06 %s 공백은 관찰도 거부한다", missing => {
  const { rows, proof } = sample(1,"p1");
  expect(classify(rows,[{ ...proof, [missing]: false }]).get("U1")?.decision).toBe("quarantine");
});

// 기능 : M·W·사람을 새로 만들지 않고 현재 행을 모두 재대조하는 모의 입력이다.
function matches(actors: string[][], membership: string, user: string, joined: boolean,
  request = { space: "W1", member: "M1", person: "A1", user: "U1", access: 8, revision: 1 },
  current = { space: "W1", access: 8, revision: 1 }) {
  const people = actors.filter(([workspace, member, kind]) =>
    workspace === request.space && member === membership && kind === "PERSON");
  return current.space === request.space && current.access === request.access && current.revision === request.revision &&
    joined && membership === request.member && user === request.user &&
    people.length === 1 && people[0]?.[3] === request.person;
}

test("T10 사람 누락·복수·다른 공간·대기 중 SYSTEM 변경", () => {
  const a = ["W1","M1","PERSON","A1"];
  const b = ["W1","M1","SYSTEM","A2"];
  expect(matches([], "M1","U1",true)).toBe(false);
  expect(matches([["W2","M1","PERSON","A3"]], "M1","U1",true)).toBe(false);
  expect(matches([a,b], "M1","U1",true)).toBe(true);
  b[2]="PERSON";
  expect(matches([a,b], "M1","U1",true)).toBe(false);
  expect(matches([a], "M1","U2",true)).toBe(false);
});
test("T11 제거·초대·수락은 세 번의 독립 판 증가다", () => {
  const members = new Map([["M1",1]]);
  let workspace = 8;
  const versions = ["M1","M2","M2"].map(member => {
    members.set(member,(members.get(member) ?? -1)+1);
    return [++workspace,members.get(member)];
  });
  expect(versions).toEqual([[9,2],[10,0],[11,1]]);
  expect(members.get("M1")).toBe(2);
  expect(matches([["W1","M1","PERSON","A1"]], "M1","U1",false)).toBe(false);
  const current = [["W1","M2","PERSON","A2"]];
  expect(matches(current, "M2","U1",true)).toBe(false);
  const now = { space: "W1",access: workspace,revision: members.get("M2")! };
  const request = { ...now, member: "M2", person: "A2", user: "U1" };
  expect(matches(current, "M2","U1",true,request,now)).toBe(true);
  expect(matches(current, "M2","U1",true,{ ...request,access: 8 },now)).toBe(false);
  expect(matches(current, "M2","U1",true,{ ...request,revision: 0 },now)).toBe(false);
  expect(matches(current, "M2","U1",true,{ ...request,person: "A1" },now)).toBe(false);
  expect(matches(current, "M2","U1",true,request,{ ...now,space: "W2" })).toBe(false);
});

test("T17·19 독립 상한 누락·역행·고갈과 마지막 후보", () => {
  const max = 9223372036854775807n;
  expect(nextOrder(1n,false,[0n])).toBe(1n);
  expect(nextOrder(50n,true,[57n])).toBe(58n);
  expect(nextOrder(61n,false,[57n])).toBe(61n);
  expect(nextOrder(max-1n,true,[max-1n])).toBe(max);
  for (const bound of [max,-1n,null]) expect(() => nextOrder(1n,false,[bound])).toThrow("unavailable");
  expect(() => nextOrder(max,true,[1n])).toThrow("unavailable");
});

test("T06 원래 비었던 자식과 손실·바꿔치기를 구분한다", () => {
  const { rows, proof } = sample(1, "p1");
  const plan = { ...proof, devices: ["D1"], sessions: [{ id: "S1",device: "D1" }] };
  expect(classify(rows,[plan]).get("U1")?.decision).toBe("quarantine");
  const withChildren: Origin[] = [...rows,{ ...rows[0]!, rel: "AuthDevice", id: "D1" },
    { ...rows[0]!,rel: "AuthSession",id: "S1",parent: "D1" }];
  expect(classify(withChildren,[plan]).get("U1")?.decision).toBe("include");
  withChildren.at(-1)!.id = "S2";
  expect(classify(withChildren,[plan]).get("U1")?.decision).toBe("quarantine");
});

test.each(["rotation","suspension","order","generation"])("T06 과거 %s 공백은 독립 대조한 관찰까지만 허용", gap => {
  const { rows, proof } = sample(1,"p1");
  const knownCurrent = { ...proof, past: { [gap]: null } };
  expect(classify(rows,[knownCurrent]).get("U1")).toEqual({ decision: "include", reason: "verified" });
  expect(classify(rows,[{ ...knownCurrent, current: false }]).get("U1")?.decision).toBe("quarantine");
});

test("T03 한 연결 ID에 서로 다른 주체가 중복된 증명은 사용할 수 없다", () => {
  const { rows, proof, link } = sample(1, "current");
  proof.links.unshift({ ...link, subject: "previous" });
  expect(classify(rows, [proof]).get("U1")?.decision).toBe("quarantine");
});

test("T03 유실된 쪽의 연결 ID가 다른 정상 계정에 섞이면 양쪽을 격리한다", () => {
  const a = sample(1,"p1");
  const b = sample(2,"p2");
  b.proof.links.push({ ...a.link, subject: "foreign" });
  const decisions = classify([...a.rows,...b.rows], [a.proof,b.proof]);
  for (const owner of ["U1","U2"]) expect(decisions.get(owner)?.decision).toBe("quarantine");
});

test("T06 실제 행 중복으로 명세의 다른 자식을 대신할 수 없다", () => {
  const { rows, proof } = sample(1,"p1");
  proof.devices = ["D1","D2"];
  const d: Origin = { ...rows[0]!, rel: "AuthDevice", id: "D1" };
  expect(classify([...rows,d,d],[proof]).get("U1")?.decision).toBe("quarantine");
});

test("T06 명세에만 다른 부모를 넣거나 존재하지 않는 기기를 지정하면 승인하지 않는다", () => {
  const { rows, proof } = sample(1,"p1");
  proof.sessions = [{ id: "S1", device: "D9" }];
  rows.push({ ...rows[0]!, rel: "AuthSession", id: "S1", parent: "D9" });
  expect(classify(rows,[proof]).get("U1")?.decision).toBe("quarantine");
});

test("T03·06 자료형 누락과 공백 저장 키는 승인하지 않는다", () => {
  const { rows, proof, link } = sample(1,"p1");
  for (const override of [{ sessions: null }, { devices: "" }, { links: [{}] }, { outside: 0 }]) {
    expect(() => classify(rows,[Object.assign({}, proof, override)])).toThrow("Invalid ownership evidence");
  }
  rows[1]!.stored = link.stored = "   ";
  expect(classify(rows,[proof]).get("U1")?.decision).toBe("quarantine");
});

test("T17 숫자형 혼입과 비교 상한 소실은 낮은 후보를 반환하지 않는다", () => {
  for (const value of [undefined, "57", NaN]) {
    expect(() => nextOrder(50n,true,[value as unknown as bigint])).toThrow("unavailable");
  }
});

test("T03 별도 연결 ID로 기존 저장 키를 잘못 주장한 쪽과 원 소유자만 보류한다", () => {
  const a = sample(1,"p1");
  const b = sample(2,"p2");
  const c = sample(3,"p3");
  b.link.stored = a.link.stored;
  const decisions = classify([...a.rows,...b.rows,...c.rows],[a.proof,b.proof,c.proof]);
  expect([...decisions].filter(([,v]) => v.decision === "quarantine").map(([key]) => key).sort()).toEqual(["U1","U2"]);
  expect(decisions.get("U3")?.decision).toBe("include");
});
