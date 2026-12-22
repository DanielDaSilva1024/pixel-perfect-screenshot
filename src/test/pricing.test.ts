import { describe, expect, it } from "vitest";

import { costForMinutes, secondsForPayment } from "@/utils/pricing";

describe("cálculo de sessões por pagamento", () => {
  it("250 Kz a 500 Kz por hora dão 30 minutos", () => {
    expect(secondsForPayment(250, 500)).toBe(30 * 60);
  });

  it("30 minutos a 500 Kz por hora custam 250 Kz", () => {
    expect(costForMinutes(30, 500)).toBe(250);
  });

  it("um pagamento de 0 Kz não compra tempo", () => {
    expect(secondsForPayment(0, 500)).toBe(0);
  });
});
