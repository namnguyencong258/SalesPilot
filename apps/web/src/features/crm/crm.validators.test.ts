import { describe, expect, it } from "vitest";
import { createContactSchema, createDealSchema, createLeadSchema } from "./crm.validators";

describe("createLeadSchema", () => {
  it("accepts valid input", () => {
    const parsed = createLeadSchema.safeParse({
      fullName: "Jane Doe",
      email: "jane@example.com",
      company: "Acme",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects short full name", () => {
    const parsed = createLeadSchema.safeParse({ fullName: "A" });
    expect(parsed.success).toBe(false);
  });
});

describe("createContactSchema", () => {
  it("allows empty optional email", () => {
    const parsed = createContactSchema.safeParse({
      fullName: "Sam Smith",
      email: "",
    });
    expect(parsed.success).toBe(true);
  });
});

describe("createDealSchema", () => {
  it("coerces string value to number", () => {
    const parsed = createDealSchema.safeParse({ name: "Big deal", value: "1200" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.value).toBe(1200);
    }
  });

  it("rejects negative value", () => {
    const parsed = createDealSchema.safeParse({ name: "Bad", value: -1 });
    expect(parsed.success).toBe(false);
  });
});
