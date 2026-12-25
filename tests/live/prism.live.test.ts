import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkRetelling } from "@/lib/teachback/check";
import { recordTiming } from "./timings";

/**
 * Real Prism on labelled retellings of the crow page (events e1 thirsty, e2 found the pitcher,
 * e3 dropped pebbles, e4 water rose and he drank). Prism's probabilities move a little between
 * identical calls, so each case checks the clear calls only, not every borderline one.
 */
const kit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));

describe("Prism checks a retelling (live)", () => {
  it("a full Hindi retelling covers at least 3 of 4 events", async () => {
    const started = Date.now();
    const check = await checkRetelling("कौआ बहुत प्यासा था। उसे एक घड़ा मिला जिसमें थोड़ा पानी था। उसने कंकड़ डाले और पानी ऊपर आ गया, फिर उसने पानी पिया।", kit.events);
    recordTiming("Prism: full Hindi retelling", Date.now() - started, { told: check.told });
    expect(check.onTopic).toBe(true);
    expect(check.told).toBeGreaterThanOrEqual(3);
  });

  it("a Marathi retelling of the Hindi page is understood across languages", async () => {
    const check = await checkRetelling("कावळ्याला खूप तहान लागली होती. त्याला एक माठ दिसला, त्यात थोडं पाणी होतं. त्याने खडे टाकले, पाणी वर आलं आणि तो प्यायला.", kit.events);
    expect(check.onTopic).toBe(true);
    expect(check.told).toBeGreaterThanOrEqual(3);
  });

  it("a half retelling misses the parts the child didn't tell", async () => {
    const started = Date.now();
    const check = await checkRetelling("कौए को एक घड़ा मिला। पानी ऊपर आया और उसने पी लिया।", kit.events);
    recordTiming("Prism: half retelling", Date.now() - started, { told: check.told });
    const told = Object.fromEntries(check.events.map((e) => [e.id, e.told]));
    expect(told.e2).toBe(true);
    expect(told.e4).toBe(true);
    expect(told.e3).toBe(false);
  });

  it("an unrelated answer counts nothing", async () => {
    const check = await checkRetelling("मेरे स्कूल में आज खेल का दिन था।", kit.events);
    expect(check.onTopic).toBe(false);
    expect(check.told).toBe(0);
  });
});
