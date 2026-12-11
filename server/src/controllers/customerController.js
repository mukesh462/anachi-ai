const addressModel = require('../models/addressModel');
const customerModel = require('../models/customerModel');
const AppError = require('../utils/AppError');
const { isValidPhone, normalizeLang, normalizePhone } = require('../utils/phone');

const VALID_LABEL_TYPES = new Set(['Home', 'Work', 'Others']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getProfile(req, res, next) {
  try {
    const addresses = await addressModel.listByCustomerId(req.customer.id);
    return res.status(200).json({
      success: true,
      data: {
        customer: req.customer,
        addressCount: addresses.length,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { name, email, preferredLang } = req.body || {};
    const updates = {};

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        throw new AppError('Name cannot be empty', 400, 'INVALID_NAME');
      }
      updates.name = trimmedName.slice(0, 120);
    }

    if (email !== undefined) {
      if (email === null || String(email).trim() === '') {
        updates.email = null;
      } else {
        const trimmedEmail = String(email).trim().toLowerCase();
        if (!EMAIL_REGEX.test(trimmedEmail)) {
          throw new AppError('Please enter a valid email address', 400, 'INVALID_EMAIL');
        }
        updates.email = trimmedEmail;
      }
    }

    if (preferredLang !== undefined) {
      if (preferredLang !== 'en' && preferredLang !== 'ta') {
        throw new AppError('Language must be "en" or "ta"', 400, 'INVALID_LANGUAGE');
      }
      updates.preferredLang = normalizeLang(preferredLang);
    }

    const updatedCustomer = await customerModel.updateProfile(req.customer.id, updates);

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        customer: updatedCustomer,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateLanguage(req, res, next) {
  try {
    const lang = req.body?.lang;
    if (lang !== 'en' && lang !== 'ta') {
      throw new AppError('Language must be "en" or "ta"', 400, 'INVALID_LANGUAGE');
    }

    const updatedCustomer = await customerModel.updateLanguage(req.customer.id, lang);
    return res.status(200).json({
      success: true,
      message: 'Language preference updated',
      data: {
        customer: updatedCustomer,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteAccount(req, res, next) {
  try {
    await customerModel.softDelete(req.customer.id);
    return res.status(200).json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
}

async function listAddresses(req, res, next) {
  try {
    const addresses = await addressModel.listByCustomerId(req.customer.id);
    return res.status(200).json({
      success: true,
      data: {
        addresses,
      },
    });
  } catch (error) {
    return next(error);
  }
}

function validateAddressPayload(body, { isPartial = false } = {}) {
  const payload = {};

  if (body.labelType !== undefined) {
    if (!VALID_LABEL_TYPES.has(body.labelType)) {
      throw new AppError('labelType must be Home, Work, or Others', 400, 'INVALID_LABEL_TYPE');
    }
    payload.labelType = body.labelType;
  } else if (!isPartial) {
    payload.labelType = 'Home';
  }

  if (body.customLabel !== undefined) {
    payload.customLabel = body.customLabel ? String(body.customLabel).trim().slice(0, 60) : null;
  }

  if (body.buildingType !== undefined) {
    payload.buildingType = String(body.buildingType).trim().slice(0, 60) || 'Independent house';
  } else if (!isPartial) {
    payload.buildingType = 'Independent house';
  }

  if (body.completeAddress !== undefined) {
    const trimmedAddress = String(body.completeAddress).trim();
    if (!trimmedAddress) {
      throw new AppError('Complete address is required', 400, 'INVALID_ADDRESS');
    }
    payload.completeAddress = trimmedAddress.slice(0, 500);
  } else if (!isPartial) {
    throw new AppError('Complete address is required', 400, 'INVALID_ADDRESS');
  }

  const optionalStrings = ['buildingName', 'landmark', 'areaTitle', 'areaSubtitle'];
  for (const field of optionalStrings) {
    if (body[field] !== undefined) {
      payload[field] = body[field] ? String(body[field]).trim() : null;
    }
  }

  if (body.receiverName !== undefined) {
    const trimmedReceiver = String(body.receiverName).trim();
    if (!trimmedReceiver) {
      throw new AppError('Receiver name is required', 400, 'INVALID_RECEIVER_NAME');
    }
    payload.receiverName = trimmedReceiver.slice(0, 120);
  } else if (!isPartial) {
    throw new AppError('Receiver name is required', 400, 'INVALID_RECEIVER_NAME');
  }

  if (body.receiverPhone !== undefined) {
    const normalizedReceiverPhone = normalizePhone(body.receiverPhone);
    if (!isValidPhone(normalizedReceiverPhone)) {
      throw new AppError('Receiver phone must be a valid 10-digit number', 400, 'INVALID_RECEIVER_PHONE');
    }
    payload.receiverPhone = normalizedReceiverPhone;
  } else if (!isPartial) {
    throw new AppError('Receiver phone is required', 400, 'INVALID_RECEIVER_PHONE');
  }

  if (body.lat !== undefined) {
    if (body.lat === null) {
      payload.lat = null;
    } else {
      const lat = Number(body.lat);
      if (Number.isNaN(lat) || lat < -90 || lat > 90) {
        throw new AppError('Invalid latitude', 400, 'INVALID_COORDINATES');
      }
      payload.lat = lat;
    }
  }

  if (body.lng !== undefined) {
    if (body.lng === null) {
      payload.lng = null;
    } else {
      const lng = Number(body.lng);
      if (Number.isNaN(lng) || lng < -180 || lng > 180) {
        throw new AppError('Invalid longitude', 400, 'INVALID_COORDINATES');
      }
      payload.lng = lng;
    }
  }

  if (body.isDefault !== undefined) {
    payload.isDefault = Boolean(body.isDefault);
  }

  return payload;
}

function parseAddressId(rawId) {
  const id = Number.parseInt(rawId, 10);
  if (Number.isNaN(id) || id <= 0) {
    throw new AppError('Invalid address ID', 400, 'INVALID_ADDRESS_ID');
  }
  return id;
}

async function createAddress(req, res, next) {
  try {
    const payload = validateAddressPayload(req.body || {}, { isPartial: false });
    const address = await addressModel.createAddress(req.customer.id, payload);
    return res.status(201).json({
      success: true,
      message: 'Address saved successfully',
      data: { address },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateAddress(req, res, next) {
  try {
    const addressId = parseAddressId(req.params.id);
    const existing = await addressModel.findByIdForCustomer(addressId, req.customer.id);
    if (!existing) {
      throw new AppError('Address not found', 404, 'ADDRESS_NOT_FOUND');
    }

    const payload = validateAddressPayload(req.body || {}, { isPartial: true });
    const address = await addressModel.updateAddress(addressId, req.customer.id, payload);
    return res.status(200).json({
      success: true,
      message: 'Address updated successfully',
      data: { address },
    });
  } catch (error) {
    return next(error);
  }
}

async function setDefaultAddress(req, res, next) {
  try {
    const addressId = parseAddressId(req.params.id);
    const address = await addressModel.setDefaultAddress(addressId, req.customer.id);
    if (!address) {
      throw new AppError('Address not found', 404, 'ADDRESS_NOT_FOUND');
    }
    return res.status(200).json({
      success: true,
      message: 'Default address updated',
      data: { address },
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteAddress(req, res, next) {
  try {
    const addressId = parseAddressId(req.params.id);
    const deleted = await addressModel.deleteAddress(addressId, req.customer.id);
    if (!deleted) {
      throw new AppError('Address not found', 404, 'ADDRESS_NOT_FOUND');
    }
    return res.status(200).json({
      success: true,
      message: 'Address deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  updateLanguage,
  deleteAccount,
  listAddresses,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
};
