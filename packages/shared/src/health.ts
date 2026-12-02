export type HealthStatus = {
  status: 'ok';
};

export const healthStatus = {
  status: 'ok',
} as const satisfies HealthStatus;
