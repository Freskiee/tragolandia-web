// Pruebas sin red. Los importes y las fechas son ejemplos aislados.
import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultDeal,
  defaultService,
  period,
  priceOrder,
  running,
  shipping,
  storeStatus,
} from "../src/lib/site/model.ts";

const now = Date.parse("2026-12-19T00:30:00-06:00");
const end = Date.parse("2026-12-19T01:00:00-06:00");
const target = { product: "ejemplo", option: "A", qty: 1 };
const promo = (mode, amount = null, settings = {}) => ({
  id: mode,
  title: mode,
  active: true,
  published: true,
  ...period,
  deal: { ...defaultDeal, targets: [target], mode, amount, ...settings },
});
const quote = (...offers) =>
  priceOrder(
    {
      lines: [
        { productId: target.product, variant: "A", unitPrice: 80, quantity: 3 },
        { productId: target.product, variant: "B", unitPrice: 25, quantity: 1 },
      ],
      total: 265,
    },
    offers,
    now,
  );
test("2x1 solo en la opción participante, sin redondear pares incompletos", () => {
  assert.equal(quote(promo("pair")).total, 185);
});
test("Porcentaje, importe por unidad, precio final y límite de descuento", () => {
  assert.equal(quote(promo("percent", 12.5)).total, 235);
  assert.equal(quote(promo("fixed", 8.25)).total, 240.25);
  assert.equal(quote(promo("price", 70)).total, 235);
  assert.equal(quote(promo("fixed", 100)).total, 25);
});
test("Aplica solo el mayor ahorro y respeta los paquetes completos", () => {
  const pack = promo("bundle", 90, {
    targets: [
      { ...target, qty: 2 },
      { ...target, option: "B" },
    ],
  });
  const result = quote(promo("pair"), pack, promo("percent", 10));
  assert.equal(result.total, 170);
  assert.equal(result.deal.id, "bundle");
});
test("Excluye promociones vencidas, futuras, inactivas o sin publicar", () => {
  const p = promo("pair");
  const limit = new Date(now).toISOString();
  for (const patch of [
    { ends_at: limit },
    { starts_at: new Date(end).toISOString() },
    { active: false },
    { published: false },
  ])
    assert.equal(quote({ ...p, ...patch }).total, 265);
});
test("Una promoción del viernes puede terminar el sábado en Ciudad de México", () => {
  const p = promo("pair", null, { days: [5], from: "22:00", to: "01:00" });
  assert(running(p, now));
  assert(!running(p, end));
});
test("Recogida, envío por cotizar, mínimos y envío gratuito tras descuentos", () => {
  assert.deepEqual(shipping(defaultService, 10, false), { cost: 0, error: "" });
  assert.deepEqual(shipping(defaultService, 10, true), { cost: null, error: "" });
  const rate = { ...defaultService, minimum: 100, free: 200, cost: 15 };
  assert(shipping(rate, 99, true).error);
  assert.equal(shipping(rate, quote(promo("pair")).total, true).cost, 15);
  assert.equal(shipping(rate, 200, true).cost, 0);
  assert(shipping({ ...rate, delivery: false }, 250, true).error);
  assert(shipping({ ...rate, pickup: false }, 250, false).error);
});
test("Hora de cierre exclusiva, festivo, cierre temporal y control manual", () => {
  const closed = { opens: null, closes: null };
  const hours = Array(7).fill(closed);
  hours[4] = { opens: "13:00", closes: "01:00" };
  const shop = { manual: "auto", special: [], hours, closure: period };
  assert.equal(storeStatus(shop, now), "Abierto");
  assert.equal(storeStatus(shop, end), "Cerrado");
  assert.equal(
    storeStatus({ ...shop, special: [{ date: "2026-12-19", ...closed }] }, now),
    "Cerrado",
  );
  assert.equal(
    storeStatus(
      {
        ...shop,
        closure: { ...period, ends_at: new Date(end).toISOString(), message: "Pausa" },
      },
      now,
    ),
    "Pausa",
  );
  assert.equal(storeStatus({ ...shop, manual: "closed" }, now), "Cerrado");
  assert.equal(storeStatus({ ...shop, manual: "open" }, end), "Abierto");
});
