import type { TokenizedSection } from "@/hooks/useTokens";
import type { BillCounts } from "@/lib/heroBill";
import type { SectionId } from "@/data/sample";

export function billCountsFromSections(
  sections: TokenizedSection[],
): BillCounts {
  const byId = Object.fromEntries(
    sections.map((section) => [section.id, section]),
  ) as Record<SectionId, TokenizedSection | undefined>;

  const system = byId.system?.tokens.length ?? 0;
  const examples =
    (byId.example1?.tokens.length ?? 0) +
    (byId.example2?.tokens.length ?? 0);
  const user = byId.user?.tokens.length ?? 0;

  return { system, examples, user, input: system + examples + user };
}