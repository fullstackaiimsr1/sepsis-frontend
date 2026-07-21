// Royal College of Physicians NEWS / NEWS2 Score (0-20)
// Reference: Royal College of Physicians (2017). National Early Warning Score (NEWS) 2.

function scoreRespRate(rr) {
  if (rr == null) return 0;
  if (rr < 8) return 3;
  if (rr <= 11) return 1;
  if (rr <= 20) return 0;
  if (rr <= 24) return 2;
  return 3; // >=25
}

function scoreSpo2Scale1(spo2) {
  if (spo2 == null) return 0;
  if (spo2 < 91) return 3;     // <=91 in original spec; using <91 → 92 maps to +2
  if (spo2 <= 93) return 2;
  if (spo2 <= 95) return 1;
  return 0;
}

// NEWS2 Scale 2 used for confirmed hypercapnic respiratory failure (commonly COPD)
function scoreSpo2Scale2(spo2, onOxygen) {
  if (spo2 == null) return 0;
  if (spo2 <= 83) return 3;
  if (spo2 <= 85) return 2;
  if (spo2 <= 87) return 1;
  if (spo2 <= 92) return 0;
  // 93+ : score depends on oxygen status
  if (!onOxygen) return 0;
  if (spo2 <= 94) return 1;
  if (spo2 <= 96) return 2;
  return 3;
}

function scoreOnOxygen(onOxygen) {
  return onOxygen ? 2 : 0;
}

function scoreTempC(tempC) {
  if (tempC == null) return 0;
  if (tempC <= 35.0) return 3;
  if (tempC <= 36.0) return 1;
  if (tempC <= 38.0) return 0;
  if (tempC <= 39.0) return 1;
  return 2;  // >=39.1
}

function scoreSbp(sbp) {
  if (sbp == null) return 0;
  if (sbp <= 90) return 3;
  if (sbp <= 100) return 2;
  if (sbp <= 110) return 1;
  if (sbp <= 219) return 0;
  return 3; // >=220
}

function scoreHr(hr) {
  if (hr == null) return 0;
  if (hr <= 40) return 3;
  if (hr <= 50) return 1;
  if (hr <= 90) return 0;
  if (hr <= 110) return 1;
  if (hr <= 130) return 2;
  return 3;
}

function scoreConsciousness(gcs) {
  if (gcs == null) return 0;
  if (gcs >= 15) return 0;
  if (gcs <= 14) return 3;
  return 0;
}

/**
 * Calculate NEWS score
 * @param {object} v - vitals { resp_rate, spo2, temp_c, systolic_bp, heart_rate, gcs }
 * @param {object} opts - { onOxygen: bool, copd: bool }
 */
export function calculateNEWS(v, opts) {
  v = v || {}; opts = opts || {};
  const rr = scoreRespRate(v.resp_rate);
  const spo2 = opts.copd
    ? scoreSpo2Scale2(v.spo2, !!opts.onOxygen)
    : scoreSpo2Scale1(v.spo2);
  const ox = scoreOnOxygen(!!opts.onOxygen);
  const temp = scoreTempC(v.temp_c);
  const sbp = scoreSbp(v.systolic_bp);
  const hr = scoreHr(v.heart_rate);
  const cns = scoreConsciousness(v.gcs);
  const total = rr + spo2 + ox + temp + sbp + hr + cns;
  return { rr, spo2, ox, temp, sbp, hr, cns, total };
}

export function newsSeverityColor(total) {
  if (total >= 7) return "#C25953";   // critical (urgent response)
  if (total >= 5) return "#D4A373";   // medium
  if (total >= 1) return "#457B9D";   // low
  return "#4A5D4E";                   // ok
}

export function fToC(f) {
  if (f == null || f === "" || isNaN(Number(f))) return null;
  return (Number(f) - 32) * 5 / 9;
}
