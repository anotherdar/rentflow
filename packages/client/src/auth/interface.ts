export type LoginBody = {
  email: string;
  password: string;
};

export type RegisterBody = {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  privacyAccepted: true;
};

export type { RegisterAgencyBody } from '../agencies/interface.js';
