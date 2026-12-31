import type { AgencyOffice, AgencyPlan } from '@rentflow/shared';

export type PlanAction =
  | 'cars'
  | 'staff'
  | 'boosts'
  | 'deals'
  | 'campaigns';

export function planLocked(
  office: AgencyOffice | undefined,
  action: PlanAction,
): boolean {
  if (!office) return true;
  if (action === 'cars') return office.vehicleCount >= office.vehicleCap;
  if (action === 'staff') return office.staffCount >= office.staffCap;
  if (action === 'boosts') return office.boostCount >= office.boostCap;
  if (action === 'deals') return office.dealCount >= office.dealCap;
  return office.campaignCount >= office.campaignCap;
}

export function upsellKey(
  plan: AgencyPlan,
  action: PlanAction,
): string {
  if (plan === 'PLUS') {
    if (action === 'cars') return 'plan.limitCars';
    if (action === 'staff') return 'plan.limitStaff';
    if (action === 'boosts') return 'plan.limitBoosts';
    if (action === 'deals') return 'plan.limitDeals';
    return 'plan.limitCampaigns';
  }
  if (plan === 'FLEET') {
    if (action === 'cars') return 'plan.upgradePlusCars';
    if (action === 'boosts') return 'plan.upgradePlusBoosts';
    if (action === 'deals') return 'plan.upgradePlusDeals';
    if (action === 'campaigns') return 'plan.upgradePlusCampaigns';
    return 'plan.upgradeFleetStaff';
  }
  if (action === 'cars') return 'plan.upgradeFleetCars';
  if (action === 'staff') return 'plan.upgradeFleetStaff';
  if (action === 'boosts') return 'plan.upgradeFleetBoosts';
  if (action === 'deals') return 'plan.upgradeFleetDeals';
  return 'plan.upgradeFleetCampaigns';
}
