export interface WarmupInput {
  monthlyProspects: number;
  sequenceSteps: 2 | 3 | 4;
  targetLaunchIso: string;
}

export interface RampPoint {
  day: number;
  perInbox: number;
  totalDaily: number;
}

export interface WarmupPlan {
  clampedProspects: number;
  monthlyTouches: number;
  dailyTouchesTarget: number;
  mailboxesNeeded: number;
  secondaryDomainsNeeded: number;
  sendsPerInboxPerDay: number;
  purchaseDomainsDate: string;
  startWarmupDate: string;
  targetLaunchDate: string;
  rampCurve: RampPoint[];
}

function addDaysIso(isoDate: string, deltaDays: number): string {
  const base = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + deltaDays);
    return fallback.toISOString().slice(0, 10);
  }
  base.setUTCDate(base.getUTCDate() + deltaDays);
  return base.toISOString().slice(0, 10);
}

export function calculateWarmupPlan(input: WarmupInput): WarmupPlan {
  const clampedProspects = Math.max(300, Math.min(2000, Math.round(input.monthlyProspects)));
  const monthlyTouches = clampedProspects * input.sequenceSteps;
  const businessDaysPerMonth = 21;
  const dailyTouchesTarget = Math.ceil(monthlyTouches / businessDaysPerMonth);

  // Strict ceiling <= 28 sends per inbox per day
  const mailboxesNeeded = Math.max(2, Math.ceil(dailyTouchesTarget / 28));
  const secondaryDomainsNeeded = Math.max(1, Math.ceil(mailboxesNeeded / 3));
  const sendsPerInboxPerDay = Math.ceil(dailyTouchesTarget / mailboxesNeeded);

  const purchaseDomainsDate = addDaysIso(input.targetLaunchIso, -28);
  const startWarmupDate = addDaysIso(input.targetLaunchIso, -21);

  const rampCurve: RampPoint[] = Array.from({ length: 21 }, (_, idx) => {
    const day = idx + 1;
    const ratio = day / 21;
    const perInbox = Math.max(4, Math.min(28, Math.round(4 + ratio * (sendsPerInboxPerDay - 4))));
    return {
      day,
      perInbox,
      totalDaily: perInbox * mailboxesNeeded,
    };
  });

  return {
    clampedProspects,
    monthlyTouches,
    dailyTouchesTarget,
    mailboxesNeeded,
    secondaryDomainsNeeded,
    sendsPerInboxPerDay,
    purchaseDomainsDate,
    startWarmupDate,
    targetLaunchDate: input.targetLaunchIso,
    rampCurve,
  };
}
