/**
 * Regression guard for the published Nessa support address (FRE-1670).
 *
 * The app tells users to mail `nessa-support@freno.me` from the subscription
 * screen and Help & Support. Before this guard, no published Nessa page named
 * that address: a user who left the app to read the terms, privacy policy,
 * contact page, or deletion page found no way to reach support. That is a
 * privacy-policy contact gap (GDPR/CCPA-style) and an App Review question
 * waiting to happen.
 *
 * The address lives in one place (`SUPPORT_EMAIL`), and every page that
 * offers a contact route must render it. Reading the route sources is
 * deliberate: the defect is a page that exists but does not mention the
 * address, which no runtime assertion over a single page can observe.
 */
import { describe, it, expect } from "bun:test";
import { readFileSync } from "fs";
import { SUPPORT_EMAIL } from "./content";

const CONTACT_ROUTE_FILES = [
  "src/routes/nessa/terms.tsx",
  "src/routes/nessa/privacy.tsx",
  "src/routes/nessa/contact.tsx",
  "src/routes/nessa/deletion.tsx"
];

describe("Nessa published support address", () => {
  it("is the address the app shows", () => {
    expect(SUPPORT_EMAIL).toBe("nessa-support@freno.me");
  });

  it.each(CONTACT_ROUTE_FILES)("%s renders it", (file) => {
    const source = readFileSync(file, "utf8");
    expect(source).toContain("SUPPORT_EMAIL");
  });
});
