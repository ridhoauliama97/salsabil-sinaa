import { describe, expect, it } from "vitest";

import {
  ALL_UNITS,
  FEE_TYPE_FORM_DEFAULTS,
  feeTypeSchema,
  generateInvoicesSchema,
  PAYMENT_FORM_DEFAULTS,
  paymentSchema,
  toFeeTypeInput,
  toGenerateInvoicesInput,
  toPaymentInput,
} from "@/features/keuangan/schema";

describe("feeTypeSchema", () => {
  it("accepts a minimal valid entry", () => {
    const result = feeTypeSchema.safeParse({
      ...FEE_TYPE_FORM_DEFAULTS,
      code: "SPP-RA",
      name: "SPP RA",
      amount: "250000",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a lowercase or symbol-laden code", () => {
    const result = feeTypeSchema.safeParse({
      ...FEE_TYPE_FORM_DEFAULTS,
      code: "spp ra!",
      name: "SPP RA",
      amount: "250000",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("huruf kapital");
  });

  it("rejects a non-numeric or empty amount", () => {
    for (const amount of ["", "12.500", "abc"]) {
      const result = feeTypeSchema.safeParse({
        ...FEE_TYPE_FORM_DEFAULTS,
        code: "SPP-RA",
        name: "SPP RA",
        amount,
      });
      expect(result.success).toBe(false);
    }
  });

  it("caps the amount at Rp100.000.000", () => {
    const result = feeTypeSchema.safeParse({
      ...FEE_TYPE_FORM_DEFAULTS,
      code: "SPP-RA",
      name: "SPP RA",
      amount: "100000001",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("maksimal");
  });
});

describe("toFeeTypeInput", () => {
  it("uppercases the code and converts the amount once", () => {
    const input = toFeeTypeInput({
      ...FEE_TYPE_FORM_DEFAULTS,
      code: "spp-ra",
      name: " SPP RA ",
      amount: "250000",
      unit_id: ALL_UNITS,
    });

    expect(input.code).toBe("SPP-RA");
    expect(input.name).toBe("SPP RA");
    expect(input.amount).toBe(250000);
    expect(input.unit_id).toBeNull();
  });

  it("keeps a real unit id and turns empty text into null", () => {
    const input = toFeeTypeInput({
      ...FEE_TYPE_FORM_DEFAULTS,
      code: "SPP-RA",
      name: "SPP RA",
      amount: "250000",
      description: "",
      unit_id: "unit-uuid-1",
    });

    expect(input.unit_id).toBe("unit-uuid-1");
    expect(input.description).toBeNull();
  });
});

describe("generateInvoicesSchema", () => {
  it("requires a fee type and a YYYY-MM month", () => {
    const missing = generateInvoicesSchema.safeParse({ feeTypeId: "", month: "2026-1" });
    expect(missing.success).toBe(false);
  });

  it("accepts a complete entry", () => {
    const result = generateInvoicesSchema.safeParse({
      feeTypeId: "fee-uuid-1",
      month: "2026-10",
      unitId: ALL_UNITS,
      dueDate: "",
    });
    expect(result.success).toBe(true);
  });

  it("maps the all-units sentinel and empty due date to undefined", () => {
    const input = toGenerateInvoicesInput({
      feeTypeId: "fee-uuid-1",
      month: "2026-10",
      unitId: ALL_UNITS,
      dueDate: "",
    });

    expect(input.unitId).toBeUndefined();
    expect(input.dueDate).toBeUndefined();
  });
});

describe("paymentSchema", () => {
  it("accepts a minimal valid payment", () => {
    const result = paymentSchema.safeParse({
      ...PAYMENT_FORM_DEFAULTS,
      amount: "250000",
      paid_at: "2026-10-05",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a formatted or negative amount", () => {
    for (const amount of ["250.000", "-5", "Rp250000"]) {
      const result = paymentSchema.safeParse({
        ...PAYMENT_FORM_DEFAULTS,
        amount,
        paid_at: "2026-10-05",
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects an unknown method", () => {
    const result = paymentSchema.safeParse({
      ...PAYMENT_FORM_DEFAULTS,
      amount: "250000",
      paid_at: "2026-10-05",
      method: "qris",
    });
    expect(result.success).toBe(false);
  });
});

describe("toPaymentInput", () => {
  it("converts the date input to an ISO timestamp and the amount to a number", () => {
    const input = toPaymentInput(
      {
        ...PAYMENT_FORM_DEFAULTS,
        amount: "125000",
        paid_at: "2026-10-05",
        received_by: "",
        reference: "",
        notes: "",
      },
      "invoice-uuid-1",
    );

    expect(input.invoice_id).toBe("invoice-uuid-1");
    expect(input.amount).toBe(125000);
    expect(input.paid_at).toMatch(/^2026-10-0[45]T/); // local midnight, depending on the test machine's zone
    expect(input.received_by).toBeNull();
    expect(input.reference).toBeNull();
    expect(input.notes).toBeNull();
  });
});
