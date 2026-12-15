import type { UploadFile } from '../client.js';

export type ContractCreate = {
  reservationId: string;
  driverLicense?: UploadFile;
  signature: UploadFile;
};
