const addressModel = require('../models/addressModel');
const AppError = require('../utils/AppError');

const REQUIRED_ADDRESS_FIELDS = [
  'buildingName',
  'buildingType',
  'completeAddress',
  'receiverName',
  'receiverPhone',
];

async function listCustomerAddresses(customerId) {
  return addressModel.listByCustomerId(customerId);
}

async function getOrderAddressContext(customerId) {
  const addresses = await addressModel.listByCustomerId(customerId);

  if (addresses.length === 0) {
    return {
      mode: 'none',
      promptMessage: null,
      defaultAddress: null,
      addresses: [],
    };
  }

  const defaultAddress =
    addresses.find((addr) => addr.isDefault) || addresses[0];

  if (addresses.length === 1) {
    return {
      mode: 'single_default',
      promptMessage: 'உங்க டீஃபால்ட் முகவரிக்கு போட்டுரவா?',
      defaultAddress,
      addresses,
    };
  }

  return {
    mode: 'multiple',
    promptMessage: 'எங்க அனுப்பணும்?',
    defaultAddress,
    addresses,
  };
}

async function createCustomerAddress(customerId, customer, payload = {}) {
  const missingFields = REQUIRED_ADDRESS_FIELDS.filter(
    (field) => !payload[field] || !String(payload[field]).trim()
  );

  if (missingFields.length > 0) {
    throw new AppError(
      `Missing required address fields: ${missingFields.join(', ')}`,
      400,
      'ADDRESS_FIELDS_INCOMPLETE'
    );
  }

  const validLabels = ['Home', 'Work', 'Others'];
  const labelType = validLabels.includes(payload.labelType)
    ? payload.labelType
    : 'Home';

  return addressModel.createAddress(customerId, {
    labelType,
    customLabel: payload.customLabel ? String(payload.customLabel).trim() : null,
    buildingName: String(payload.buildingName).trim(),
    buildingType: String(payload.buildingType).trim(),
    completeAddress: String(payload.completeAddress).trim(),
    landmark: payload.landmark ? String(payload.landmark).trim() : null,
    areaTitle: payload.areaTitle ? String(payload.areaTitle).trim() : null,
    areaSubtitle: payload.areaSubtitle ? String(payload.areaSubtitle).trim() : null,
    receiverName: String(payload.receiverName || customer?.name || '').trim(),
    receiverPhone: String(payload.receiverPhone || customer?.phone || '').trim(),
    isDefault: Boolean(payload.isDefault),
  });
}

module.exports = {
  REQUIRED_ADDRESS_FIELDS,
  listCustomerAddresses,
  getOrderAddressContext,
  createCustomerAddress,
};
