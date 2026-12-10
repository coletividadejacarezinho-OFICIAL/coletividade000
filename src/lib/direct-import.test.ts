import { describe, expect, it } from "vitest";
import { parseSelectedContacts, mergeSelectedContacts, sharedToken } from "./direct-import";

describe("direct import", () => {
  it("normalizes selected contacts and preserves distinct numbers", () => {
    const result = parseSelectedContacts([{name:["Ana Exemplo"],tel:["(43) 99999-0001","+55 43 99999-0002"]}]);
    expect(result.names).toEqual({"phone:5543999990001":"Ana Exemplo","phone:5543999990002":"Ana Exemplo"});
  });
  it("rejects conflicting names and line injection", () => {
    const result = parseSelectedContacts([
      {name:["A"],tel:["43999990001"]},{name:["B"],tel:["43999990001"]},
      {name:["C"],tel:["43999990002\nTEL:43999990003"]}]);
    expect(result.names).toEqual({});
    expect(result.conflicts).toBe(1);
  });
  it("updates selected entries, retains the rest, and enforces capacity", () => {
    expect(mergeSelectedContacts({a:"A",b:"B"},{a:"New"})).toEqual({a:"New",b:"B"});
    expect(()=>mergeSelectedContacts(Object.fromEntries(Array.from({length:5000},(_,i)=>[String(i),"X"])),{extra:"Y"})).toThrow();
  });
  it("recognizes only the share fragment", () => {
    expect(sharedToken("#wa-share=12345678-1234-1234-1234-123456789abc")).not.toBeNull();
    expect(sharedToken("#wa-share=anything")).toBeNull();
  });
});
