export type RegisterAgencyBody = {
  name: string;
  slug?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  hours: string;
  fullName: string;
  loginEmail: string;
  password: string;
  principalPhone?: string;
  privacyAccepted: true;
};

export type AgencyUpdate = {
  name?: string;
  slug?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  hours?: string;
};
