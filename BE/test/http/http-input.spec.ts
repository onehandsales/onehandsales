import { HttpFailure, trustedId, validatePurpose } from "@/shared/presentation/http/http-contract";
import { parseJsonObject, parsePath, parseQuery } from "@/shared/presentation/http/http-input";
import { collectFields } from "@/shared/presentation/http/http-origin";

const id = "81000000-0000-4000-8000-000000000001";
describe("공통 원시 입력", () => {
  it.each(['{"v":1,"\\u0076":2}', '{"n":[{"a":0,"a":1}]}', '{"__proto__":{}}',
    '{"a":{"constructor":null}}', '{"prototype":1}', '[]', 'null', ' ', '{"v":9007199254740993}',
    '{"v":1e2}', '{"v":1.0}', '{"v":-0}', '{"a":'])("객체화 전 거절 %s", raw => {
    expect(() => parseJsonObject(Buffer.from(raw))).toThrow(HttpFailure);
  });
  it("다른 객체의 같은 키와 구두점은 유지한다", () => {
    const value = { rows: [{ v: 0 }, { v: false }, { v: null }, { v: [] }, { v: '"}:1e3' }, {}] };
    expect(parseJsonObject(Buffer.from(JSON.stringify(value)))).toEqual(value);
  });
  it("치환 문자로 잘못된 UTF-8을 복구하지 않는다", () => {
    expect(() => parseJsonObject(Buffer.from([123, 34, 255, 34, 58, 48, 125]))).toThrow(HttpFailure);
  });
  it.each(["/x?view=1&%76iew=1", "/x?%ff=x", "/x?a[]=1", "/x?%="])("query %s", url => {
    expect(() => parseQuery(url)).toThrow(HttpFailure);
  });
  it("공백과 리터럴 +를 구분한다", () => {
    expect(parseQuery("/x?q=a+%2B").get("q")).toBe("a +");
  });
  it.each(["/x/%2F", "/x/%252F", "/x/%2e%2e", "/x/%f0", "/x/%5c"])("경로 %s", url => {
    expect(() => parsePath(url)).toThrow(HttpFailure);
  });
  it("신뢰 선행자가 한 번 보낸 독립 ID만 잇는다", () => {
    const raw = ["X-Request-Id", id];
    expect(trustedId(collectFields(raw), true)).toBe(id);
    expect(trustedId(collectFields(raw), false)).toBeUndefined();
    for (const other of ["x-request-id", "Idempotency-Key", "Cookie", "Authorization"]) {
      expect(trustedId(collectFields([...raw, other, id]), true)).toBeUndefined();
    }
  });
  it.each(["0", "2147483647", "-1", "", "00", "2147483648", "1e1"])("판본 %s", revision => {
    const headers = new Map([["x-workspace-membership", id], ["x-membership-revision", revision], ["idempotency-key", id]]);
    if (revision === "0" || revision === "2147483647") validatePurpose(headers, true, true);
    else expect(() => validatePurpose(headers, true, true)).toThrow(HttpFailure);
    expect(() => validatePurpose(headers, false, false)).toThrow(HttpFailure);
    headers.set("idempotency-key", id.replace("4000", "1000"));
    expect(() => validatePurpose(headers, true, true)).toThrow(HttpFailure);
  });
});
