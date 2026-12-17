export function parseSkills(input: unknown): string[] {
  if (Array.isArray(input)) {
    return Array.from(
      new Set(
        input
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter(Boolean),
      ),
    ).slice(0, 20);
  }
  if (typeof input === 'string') {
    return Array.from(
      new Set(
        input
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ).slice(0, 20);
  }
  return [];
}

export function computeSkillMatch(
  candidateSkills: string[],
  jobSkills: string[],
): { score: number; matched: string[] } {
  const normalizedJob = jobSkills.map((s) => s.trim()).filter(Boolean);
  if (normalizedJob.length === 0 || candidateSkills.length === 0) {
    return { score: 0, matched: [] };
  }

  const candidateSet = new Set(candidateSkills.map((s) => s.trim().toLowerCase()).filter(Boolean));
  const matched = normalizedJob.filter((skill) => candidateSet.has(skill.toLowerCase()));
  const score = Math.round((matched.length / normalizedJob.length) * 100);
  return { score, matched };
}
