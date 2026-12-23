import i18n from './index.js';

export function zMsg(key: string) {
  return { error: () => i18n.t(key) };
}

const apiMessages: Record<string, string> = {
  'Invalid email or password': 'errors.invalidCredentials',
  'Current password is incorrect': 'errors.currentPassword',
  'Authentication required': 'errors.authRequired',
  'You do not have access to this resource': 'errors.forbidden',
  'Route not found': 'errors.notFoundRoute',
  'Request failed': 'errors.generic',
  'Internal server error': 'errors.generic',
  'Something went wrong': 'errors.generic',
  'Upload exceeds the 10MB limit': 'errors.fileTooLarge',
  'Expected multipart form data': 'errors.multipart',
  'reservationId, driverLicense, and signature are required':
    'errors.contractFields',
  'Contract not found': 'errors.contractNotFound',
  'document file is required': 'errors.documentRequired',
  'User data is invalid': 'errors.userInvalid',
  'User not found': 'errors.userNotFound',
  'Document not found': 'errors.documentNotFound',
  'Vehicle data is invalid': 'errors.vehicleInvalid',
  'Image not found': 'errors.imageNotFound',
  'Driver license is required': 'errors.licenseRequired',
  'Signature is required': 'errors.signatureRequired',
  'Driver license file type is not supported': 'errors.licenseType',
  'Signature file type is not supported': 'errors.signatureType',
  'Image must be PNG, JPEG, or WEBP': 'errors.imageType',
  'Reservation not found': 'errors.reservationNotFound',
  'A contract can only be created for an approved reservation':
    'errors.reservationNotApproved',
  'Could not create contract': 'errors.contractCreate',
  'This reservation already has a contract': 'errors.contractExists',
  'Reservation start date cannot be in the past': 'errors.startInPast',
  'Reservation dates are invalid': 'errors.datesInvalid',
  'Vehicle not found': 'errors.vehicleNotFound',
  'Vehicle cannot be reserved in its current status':
    'errors.vehicleUnavailable',
  'Vehicle is already reserved for those dates': 'errors.reservationOverlap',
  'Could not create reservation': 'errors.reservationCreate',
  'Only pending reservations can be rejected': 'errors.reservationNotPending',
  'Category name is invalid': 'errors.categoryNameInvalid',
  'Category description is invalid': 'errors.categoryDescriptionInvalid',
  'A category with this name already exists': 'errors.categoryNameInUse',
  'Category data is invalid': 'errors.categoryInvalid',
  'Could not create category': 'errors.categoryCreate',
  'Category not found': 'errors.categoryNotFound',
  'Could not update category': 'errors.categoryUpdate',
  'Category is assigned to vehicles': 'errors.categoryInUse',
  'License plate is required': 'validation.plateRequired',
  'Category is inactive': 'errors.categoryInactive',
  'License plate is already registered': 'errors.plateInUse',
  'Vehicle has reservations and cannot be deleted': 'errors.vehicleInUse',
  'Category is required': 'validation.categoryRequired',
  'Full name is required': 'validation.fullNameRequired',
  'Could not create vehicle': 'errors.vehicleCreate',
  'Could not update vehicle': 'errors.vehicleUpdate',
  'Email is invalid': 'errors.emailInvalid',
  'Phone is too long': 'errors.phoneTooLong',
  'Role is invalid': 'errors.roleInvalid',
  'Password must be at least 8 characters': 'errors.passwordLength',
  'Email is already registered': 'errors.emailInUse',
  'User has reservations and cannot be deleted': 'errors.userInUse',
  'Could not create user': 'errors.userCreate',
  'Could not update user': 'errors.userUpdate',
  'You cannot delete your own account': 'errors.cannotDeleteSelf',
};

export function translateApiMessage(message: string): string {
  const key = apiMessages[message];
  if (key) return i18n.t(key);
  if (/^Cannot change reservation from .+ to .+$/.test(message)) {
    return i18n.t('errors.invalidStatusTransition');
  }
  return i18n.t('errors.generic');
}
