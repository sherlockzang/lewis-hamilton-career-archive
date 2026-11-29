const classifiedRetirements = {
  '2009-09-13-italy': { reason: 'Accident', source: 'f1Italy2009' },
  '2010-05-09-spain': { reason: 'Accident', source: 'f1Spain2010' },
  '2012-06-24-europe': { reason: 'Collision', source: 'f1Europe2012' },
  '2022-11-20-abu-dhabi': { reason: 'Hydraulics', source: 'f1AbuDhabi2022', report: 'mercedesAbuDhabi2022' }
};

export function correctRace(row) {
  const correction = classifiedRetirements[row.id];
  if (!correction) return row;
  return {
    ...row,
    status: correction.reason,
    finishType: 'dnf',
    dnf: true,
    dnfReason: correction.reason,
    sources: [...new Set([...row.sources, correction.source, ...(correction.report ? [correction.report] : [])])]
  };
}

export function correctVictory(row) {
  if (row.race !== '2024-07-28-belgium') return row;
  return { ...row, margin: '+0.647', sources: [...new Set([...row.sources, 'fiaBelgium2024'])] };
}
