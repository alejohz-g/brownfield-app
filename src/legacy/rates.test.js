const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const { baseRate, isPeak, rateFor } = require("./rates.js");

const PEAK_SLOT = "2026-07-04T09";
const OFF_PEAK_SLOT = "2026-03-16T09";

describe("baseRate", () => {
  test("returns 119 floor rate for unknown stage", () => {
    assert.equal(baseRate("unknown"), 119);
  });
});

describe("isPeak", () => {
  test("returns true for July peak-season slot", () => {
    assert.equal(isPeak(PEAK_SLOT), true);
  });

  test("returns false for March off-peak slot", () => {
    assert.equal(isPeak(OFF_PEAK_SLOT), false);
  });
});

describe("rateFor — existing contract", () => {
  test("stage-a off-peak crew of 3", () => {
    assert.equal(rateFor("stage-a", OFF_PEAK_SLOT, 3), 477);
  });

  test("stage-a peak crew of 3", () => {
    assert.equal(rateFor("stage-a", PEAK_SLOT, 3), 596.25);
  });

  test("stage-a peak crew of 5 applies surge then 8% volume discount", () => {
    assert.equal(rateFor("stage-a", PEAK_SLOT, 5), 914.25);
  });

  test("unknown stage off-peak crew of 1 uses floor rate", () => {
    assert.equal(rateFor("unknown", OFF_PEAK_SLOT, 1), 119);
  });

  test("stage-a peak crew of 8 gets volume discount only", () => {
    assert.equal(rateFor("stage-a", PEAK_SLOT, 8), 1462.8);
  });
});

describe("rateFor — large-crew discount", () => {
  test("stage-a off-peak crew of 9 stacks volume and large-crew discounts", () => {
    assert.equal(rateFor("stage-a", OFF_PEAK_SLOT, 9), 1119.04);
  });

  test("stage-a peak crew of 9 stacks surge, volume, and large-crew discounts", () => {
    assert.equal(rateFor("stage-a", PEAK_SLOT, 9), 1398.8);
  });

  test("stage-a peak crew of 10 stacks surge, volume, and large-crew discounts", () => {
    assert.equal(rateFor("stage-a", PEAK_SLOT, 10), 1554.23);
  });
});
