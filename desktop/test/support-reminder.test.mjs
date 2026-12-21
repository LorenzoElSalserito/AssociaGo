import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { claimSupportReminder, monthKey } from "../src/main/support-reminder.mjs";

const tempFile = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "associago-support-")), "config", "support-reminder.json");
const at = (iso) => new Date(iso);

test("first launch of an installation shows the appeal and records it", () => {
    const file = tempFile();
    assert.equal(claimSupportReminder(file, { now: at("2026-12-07T10:00:00"), version: "0.2.0" }), "month");
    assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).firstSeenMonth, "2026-12");
    assert.equal(claimSupportReminder(file, { now: at("2026-12-07T11:00:00"), version: "0.2.0" }), null);
    if (process.platform !== "win32") assert.equal(fs.statSync(file).mode & 0o077, 0);
});

test("appears once at the first launch of each new month", () => {
    const file = tempFile();
    claimSupportReminder(file, { now: at("2026-12-07T10:00:00"), version: "0.2.0" });
    assert.equal(claimSupportReminder(file, { now: at("2026-12-31T23:00:00"), version: "0.2.0" }), null);
    assert.equal(claimSupportReminder(file, { now: at("2027-01-01T08:00:00"), version: "0.2.0" }), "month");
    assert.equal(claimSupportReminder(file, { now: at("2027-01-01T09:00:00"), version: "0.2.0" }), null);
    assert.equal(claimSupportReminder(file, { now: at("2027-03-15T09:00:00"), version: "0.2.0" }), "month");
});

test("appears after an update, once per version", () => {
    const file = tempFile();
    claimSupportReminder(file, { now: at("2026-12-07T10:00:00"), version: "0.2.0" });
    assert.equal(claimSupportReminder(file, { now: at("2026-12-08T10:00:00"), version: "0.2.1" }), "update");
    assert.equal(claimSupportReminder(file, { now: at("2026-12-09T10:00:00"), version: "0.2.1" }), null);
});

test("a clock moved back still counts as a different month", () => {
    const file = tempFile();
    claimSupportReminder(file, { now: at("2026-12-07T10:00:00"), version: "0.2.0" });
    assert.equal(claimSupportReminder(file, { now: at("2026-11-30T10:00:00"), version: "0.2.0" }), "month");
});

test("an unreadable state file is treated as due and repaired", () => {
    const file = tempFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "{not json");
    assert.equal(claimSupportReminder(file, { now: at("2026-12-07T10:00:00"), version: "0.2.0" }), "month");
    assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).lastShownMonth, "2026-12");
});

test("month key uses local calendar month", () => {
    assert.equal(monthKey(new Date(2027, 0, 1, 0, 5)), "2027-01");
});

test("installed on 31 December, the appeal appears on 31 December and again on 1 January", () => {
    const file = tempFile();
    assert.equal(claimSupportReminder(file, { now: at("2026-12-31T21:00:00"), version: "0.2.0" }), "month");
    assert.equal(claimSupportReminder(file, { now: at("2026-12-31T23:59:00"), version: "0.2.0" }), null);
    assert.equal(claimSupportReminder(file, { now: at("2027-01-01T00:01:00"), version: "0.2.0" }), "month");
});

test("a state recorded without ever showing the appeal (0.2.0 first launch) is due", () => {
    const file = tempFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ firstSeenMonth: "2026-12", lastShownMonth: "2026-12", lastShownVersion: "0.2.0" }));
    assert.equal(claimSupportReminder(file, { now: at("2026-12-07T14:00:00"), version: "0.2.0" }), "month");
    assert.equal(claimSupportReminder(file, { now: at("2026-12-07T15:00:00"), version: "0.2.0" }), null);
});
