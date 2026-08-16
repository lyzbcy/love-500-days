const MS_PER_DAY = 86400000;

export function daysTogether(now = new Date(), startStr = "2025-04-09") {
  const start = new Date(startStr + "T00:00:00+08:00");
  return Math.floor((now - start) / MS_PER_DAY);
}

export function isAnniversary(now = new Date(), target = 500, startStr = "2025-04-09") {
  return daysTogether(now, startStr) === target;
}
