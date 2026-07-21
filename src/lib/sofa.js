// Standard Sepsis-3 SOFA Score Calculator (0-24)
// Uses WORST values of the day across Tab 2 (hourly logs) + Tab 3 (daily labs, multiple per day allowed)

function scoreRespiration(pao2, fio2Pct, mechVent) {
  if (pao2 == null || fio2Pct == null || fio2Pct <= 0) return 0;
  const ratio = pao2 / (fio2Pct / 100);
  if (ratio < 100 && mechVent) return 4;
  if (ratio < 200 && mechVent) return 3;
  if (ratio < 300) return 2;
  if (ratio < 400) return 1;
  return 0;
}

function scoreCoagulation(plt) {
  if (plt == null) return 0;
  if (plt < 20) return 4;
  if (plt < 50) return 3;
  if (plt < 100) return 2;
  if (plt < 150) return 1;
  return 0;
}

function scoreLiver(bili) {
  if (bili == null) return 0;
  if (bili >= 12) return 4;
  if (bili >= 6) return 3;
  if (bili >= 2) return 2;
  if (bili >= 1.2) return 1;
  return 0;
}

function scoreCardio(mapVal, ne, adr, dopamine, dobutamine) {
  // Sepsis-3 cardiovascular component using catecholamine doses (mcg/kg/min)
  // 4: NE>0.1 or ADR>0.1 or Dopamine>15
  // 3: NE<=0.1 or ADR<=0.1 or Dopamine 5.1-15
  // 2: Dopamine <=5 or any Dobutamine
  // 1: MAP <70
  // 0: MAP >=70
  if ((ne != null && ne > 0.1) || (adr != null && adr > 0.1) || (dopamine != null && dopamine > 15)) return 4;
  if ((ne != null && ne > 0) || (adr != null && adr > 0) || (dopamine != null && dopamine > 5)) return 3;
  if ((dopamine != null && dopamine > 0) || (dobutamine != null && dobutamine > 0)) return 2;
  if (mapVal == null) return 0;
  if (mapVal < 70) return 1;
  return 0;
}

function scoreCNS(gcs) {
  if (gcs == null) return 0;
  if (gcs < 6) return 4;
  if (gcs <= 9) return 3;
  if (gcs <= 12) return 2;
  if (gcs <= 14) return 1;
  return 0;
}

function scoreRenal(creat, urineMlDay) {
  let sCr = 0;
  if (creat != null) {
    if (creat >= 5) sCr = 4;
    else if (creat >= 3.5) sCr = 3;
    else if (creat >= 2) sCr = 2;
    else if (creat >= 1.2) sCr = 1;
  }
  let sUO = 0;
  if (urineMlDay != null) {
    if (urineMlDay < 200) sUO = 4;
    else if (urineMlDay < 500) sUO = 3;
  }
  return Math.max(sCr, sUO);
}

function worst(values, pickMin = true) {
  const vs = values.filter((v) => v != null && !isNaN(v));
  if (!vs.length) return null;
  return pickMin ? Math.min(...vs) : Math.max(...vs);
}

/**
 * Compute SOFA score for a given study day.
 * @param {Array} dailyLabsForDay - list of daily lab entries (one or more per day)
 * @param {Array} hourlyForDay - hourly entries belonging to the same study day
 * @returns object with breakdown + total
 */
export function calculateSofa(dailyLabsForDay, hourlyForDay) {
  dailyLabsForDay = dailyLabsForDay || [];
  hourlyForDay = hourlyForDay || [];

  // Worst values across multiple lab entries
  const worstPlt = worst(dailyLabsForDay.map((d) => d.platelets), true);     // lowest
  const worstBili = worst(dailyLabsForDay.map((d) => d.bilirubin), false);    // highest
  const worstCreat = worst(dailyLabsForDay.map((d) => d.creatinine), false);  // highest
  const worstPao2 = worst(dailyLabsForDay.map((d) => d.pao2), true);          // lowest PaO2 -> worst ratio

  // Hourly-derived worst values
  const worstMap = worst(hourlyForDay.map((h) => h.map), true);
  const worstGcs = worst(hourlyForDay.map((h) => h.gcs), true);
  const worstNE = worst(hourlyForDay.map((h) => h.vaso_ne_dose), false);
  const worstADR = worst(hourlyForDay.map((h) => h.vaso_adr_dose), false);
  const worstDopa = worst(hourlyForDay.map((h) => h.vaso_dopamine_dose), false);
  const worstDobu = worst(hourlyForDay.map((h) => h.vaso_dobutamine_dose), false);
  const worstFio2 = worst(hourlyForDay.map((h) => h.fio2), false);
  const anyVent = hourlyForDay.some((h) => h.mech_vent === true);

  const urineSum = hourlyForDay.reduce((acc, h) => acc + (h.urine_output_ml_hr || 0), 0);
  const hasUrine = hourlyForDay.some((h) => h.urine_output_ml_hr != null);

  const resp = scoreRespiration(worstPao2, worstFio2, anyVent);
  const coag = scoreCoagulation(worstPlt);
  const liver = scoreLiver(worstBili);
  const cardio = scoreCardio(worstMap, worstNE, worstADR, worstDopa, worstDobu);
  const cns = scoreCNS(worstGcs);
  const renal = scoreRenal(worstCreat, hasUrine ? urineSum : null);

  return {
    respiration: resp,
    coagulation: coag,
    liver: liver,
    cardiovascular: cardio,
    cns: cns,
    renal: renal,
    total: resp + coag + liver + cardio + cns + renal,
  };
}

export function sofaSeverityColor(total) {
  if (total >= 11) return "#C25953";
  if (total >= 7) return "#D4A373";
  if (total >= 3) return "#457B9D";
  return "#4A5D4E";
}
