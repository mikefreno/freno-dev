/**
 * Two page contracts live in this file, and they are reconciled on purpose.
 *
 * NOOK-1038 (2026-11-09, Mike's correction) supersedes FRE-323's blanket remote
 * hold: one-click setup is a supported scoped claim for Tailscale peers and
 * authorized known hosts, so the Remote cards and the setup demo belong on the
 * page. Blanket authorization promises stay out.
 *
 * FRE-997 (2026-11-04) restored the agent count. The page listed thirteen of the
 * registry's eighteen rows, so FRE-359 verdict B dropped the count instead of
 * correcting it; FRE-997 put all eighteen rows on /agents and made the roster an
 * equality check again (`agents.test.ts`), so the count is publishable at 18 and
 * the stale counts stay banned.
 *
 * The two lines met in the FRE-1695 reconciliation (Gitea was 12 commits ahead,
 * GitHub 2). NOOK-1038's file repeated FRE-359's older "no coverage count"
 * clause; that clause is superseded by FRE-997's landed correction and is the
 * one line dropped here. Everything else from NOOK-1038 is taken verbatim, and
 * `marketing/positioning.md` records both decisions side by side (coverage row:
 * publishable at 18; remote row: approved, scoped). See `docs/deploy-source.md`.
 *
 * FRE-1992/NOOK-1079 adds the third discovery source the 0.17.0 release shipped:
 * a VM on this Mac, reported by its hypervisor (`RemoteHostDiscovery.Source.vm`,
 * `VMGuest`/`VMCatalog`). The VM claim is scoped to the five hypervisors whose
 * own guest exec mirrors a guest with Remote Login off — Parallels, Tart, Lima,
 * OrbStack, Multipass (`VMGuest.Hypervisor.runsCommandsInGuest`). UTM, VMware
 * Fusion and VirtualBox are dialled over ssh by address, so the no-SSH wording
 * must never cover them, and "any VM" / "no SSH needed" join the banned list.
 * The phone's read-only VM session list (NOOK-1051) had not shipped when this
 * copy was written and stays out.
 *
 * STATIC SOURCE AUDIT, the same pattern as `agents.test.ts` and
 * `downloads.test.ts` (SolidJS does not render under `bun:test`).
 */
import { describe, it, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../../..");
const AUDITED = [
  "src/routes/nook/index.tsx",
  "src/routes/nook/agents.tsx",
  "src/routes/nook/faq.tsx",
  "src/components/nook/FeatureCollage.tsx",
  "src/components/nook/FeatureBreakdowns.tsx",
  "src/components/nook/IslandExtras.tsx"
];

/** User-facing copy only: comments are not copy and may name the old wording. */
function copyOf(file: string): string {
  return readFileSync(join(ROOT, file), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

describe("remote marketing reflects the supported setup (NOOK-1038)", () => {
  it("fills the collage's grid slot with host-labelled sessions, one of them in a VM", () => {
    const collage = copyOf("src/components/nook/FeatureCollage.tsx");
    // The hero spans two columns; four regular cards fill the other slots.
    expect(collage.match(/<CollageCell\b/g)).toHaveLength(4);
    expect(collage).toContain('kicker="Remote"');
    expect(collage).toContain("One-click setup for Tailscale and authorized known hosts");
    expect(collage).toContain("VMs on this Mac appear on their own");
    expect(collage).toContain('host="build-box"');
    expect(collage).toContain('host="ci-linux"');
    expect(collage).toContain("Remote agent sessions on build-box and ci-linux");
  });

  it("restores the detailed setup section with all three discovery sources", () => {
    const breakdowns = copyOf("src/components/nook/FeatureBreakdowns.tsx");
    expect(breakdowns).toContain('kicker="Remote"');
    expect(breakdowns).toContain('title="Set up remote agents in one click"');
    expect(breakdowns).toContain("Tailscale peer or an authorized host from your SSH config");
    expect(breakdowns).toContain("VMs running on this Mac show up on their own");
    expect(breakdowns).toContain("found from the hypervisor rather than your SSH config or the tailnet");
    expect(breakdowns).toContain("<RemoteHostDemo />");
  });

  it("publishes the VM claims 0.17.0 actually shipped", () => {
    const breakdowns = copyOf("src/components/nook/FeatureBreakdowns.tsx");
    for (const claim of [
      "VMs on this Mac appear in the Remote Hosts list on their own",
      "A guest with Remote Login off still mirrors over Parallels, Tart, Lima, OrbStack or Multipass",
      "VM sessions are ordinary rows, labelled by the machine they run on",
      "click one to bring its VM window and terminal forward"
    ])
      expect(breakdowns).toContain(claim);
  });

  it("scopes the no-SSH-server claim to the five guest-exec hypervisors", () => {
    const breakdowns = copyOf("src/components/nook/FeatureBreakdowns.tsx");
    // A line that promises a guest works with Remote Login off is the no-SSH
    // claim; it may only name the hypervisors that run commands in the guest.
    const noLogin = breakdowns
      .split("\n")
      .filter((line) => line.includes("Remote Login off"));
    expect(noLogin.length).toBeGreaterThan(0);
    for (const line of noLogin) {
      for (const hypervisor of ["Parallels", "Tart", "Lima", "OrbStack", "Multipass"])
        expect(line).toContain(hypervisor);
      for (const sshOnly of ["UTM", "VMware", "VirtualBox"])
        expect(line).not.toContain(sshOnly);
    }
    // The ssh-only hypervisors are still named, with the requirement stated.
    expect(breakdowns).toContain(
      "UTM, VMware Fusion and VirtualBox guests connect over SSH, so Remote Login is still required there"
    );
  });

  it("demonstrates setup progressing to Live, beside a discovered VM already Live", () => {
    const demos = copyOf("src/components/nook/MoreDemos.tsx");
    for (const label of [
      "connecting",
      "pushing the hook binary",
      "configuring agents",
      "checking the host can reach this Mac",
      "Live",
      "Set up"
    ])
      expect(demos).toContain(label);
    expect(demos).toContain('host="gpu-rig"');
    expect(demos).toContain('host="ci-linux"');
    expect(demos).toContain("OrbStack VM · linux");
    expect(demos).toContain("Remote setup preview: a discovered OrbStack VM");
  });

  it("anchors the setup cursor to the card that owns Set up, not the demo column", () => {
    // FRE-1992 review: FakeCursor positions itself with percentages of its nearest
    // positioned ancestor. In RemoteHostDemo that used to be the demo column, so
    // inserting the VM card above the gpu-rig card left the cursor ~138px above the
    // pill it is meant to click. It must stay inside the card that owns the button.
    const demos = copyOf("src/components/nook/MoreDemos.tsx");
    const demo = demos.slice(demos.indexOf("export function RemoteHostDemo"));
    expect(demo).not.toBe("");
    const card = /<ModuleCard class="relative">([\s\S]*?)<\/ModuleCard>/.exec(demo)?.[1];
    expect(card).toBeDefined();
    expect(card).toContain("gpu-rig");
    expect(card).toContain("Set up");
    expect(card).toContain("<FakeCursor");
  });

  it("keeps the phone's read-only VM list out of the landing copy (NOOK-1051)", () => {
    for (const file of AUDITED) {
      for (const line of copyOf(file).split("\n")) {
        if (!/\bVM\b|virtual machine/i.test(line)) continue;
        expect(line.toLowerCase()).not.toContain("iphone");
        expect(line.toLowerCase()).not.toContain("apple watch");
      }
    }
  });

  for (const file of AUDITED) {
    it(`${file} makes no blanket authorization promise`, () => {
      const copy = copyOf(file).toLowerCase();
      for (const phrase of [
        "Any SSH box",
        "Works across every hooked agent, local or remote",
        "no SSH authorization needed",
        "any VM",
        "no SSH needed",
        "every agent"
      ])
        expect(copy).not.toContain(phrase.toLowerCase());
    });
  }

  it("records the current decision without deleting the historical copy", () => {
    for (const file of [
      "marketing/drafts/remote-ssh/copy.md",
      "marketing/drafts/remote-ssh/rationale.md",
      "marketing/positioning.md"
    ]) {
      const text = readFileSync(join(ROOT, file), "utf8");
      expect(text).toContain("NOOK-1038");
      expect(text).toContain("Tailscale and authorized known hosts");
    }
    expect(
      readFileSync(join(ROOT, "marketing/drafts/remote-ssh/copy.md"), "utf8")
    ).toContain("Any SSH box, one click away");
    // The current note sits above the historical wording and names the VM scope.
    const copy = readFileSync(join(ROOT, "marketing/drafts/remote-ssh/copy.md"), "utf8");
    expect(copy).toContain("NOOK-1079");
    expect(copy).toContain("Parallels, Tart, Lima, OrbStack and Multipass");
    const positioning = readFileSync(join(ROOT, "marketing/positioning.md"), "utf8");
    expect(positioning).toContain("NOOK-1079");
    expect(positioning).toContain("RemoteHostDiscovery.Source.vm");
  });
});

describe("the agent count is corrected, not dropped (FRE-997)", () => {
  /** FRE-359 verdict B, minus the phrasings FRE-997 re-grounded in the full roster. */
  const BANNED_COVERAGE = ["all thirteen", "thirteen coding agents", "13 agents"];

  for (const file of AUDITED) {
    it(`${file} states no stale count`, () => {
      const copy = copyOf(file).toLowerCase();
      for (const phrase of BANNED_COVERAGE) expect(copy).not.toContain(phrase);
    });
  }

  it("/agents states the registry's size", () => {
    expect(copyOf("src/routes/nook/agents.tsx")).toContain("Supported agents");
  });

  it("the landing copy states the count the roster actually has", () => {
    expect(copyOf("src/components/nook/FeatureBreakdowns.tsx")).toContain("18 agents");
  });
});
