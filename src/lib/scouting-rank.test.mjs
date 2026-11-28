import assert from "node:assert/strict";
import test from "node:test";
import { rankScoutingCompanies } from "./scouting-rank.ts";

test("ranks recruiter prospects without startup-specific metadata", () => {
  const [company] = rankScoutingCompanies([
    {
      name: "Technical Search Partners",
      businessType: "recruiting_staffing",
      description: "Technical staffing firm placing software engineers.",
      evidence: [
        {
          source: "Company site",
          summary: "Specializes in software engineering placements.",
          url: "https://example.com/services",
        },
      ],
      jobs: [
        {
          title: "Senior Software Engineer",
          url: "https://example.com/jobs/senior-engineer",
        },
      ],
    },
  ]);

  assert.equal(company.name, "Technical Search Partners");
  assert.equal(company.signalRank, 3);
  assert.equal(company.geographyLabel, "Location unverified");
  assert.equal(company.evidence.length, 1);
});

test("excludes HR software and non-recruiting agencies", () => {
  const ranked = rankScoutingCompanies(
    ["hr_tech", "agency"].map((businessType) => ({
      name: businessType,
      businessType,
      industry: businessType === "agency" ? "Creative design agency" : "HR software",
      jobs: [{ title: "Software Engineer", url: "https://example.com/jobs/engineer" }],
    })),
  );

  assert.deepEqual(ranked, []);
});
