const ADDRESS_PROMPT = `
[ADDRESS LOOP — LIST & SEQUENTIAL CREATION]
1. List Saved Addresses:
   - Call "list_addresses" to retrieve and display saved addresses for the current user.

2. Add New Address (Sequential Question Loop — STRICT):
   - If the customer wants to add a new address, ask ONE field at a time in this exact order:
     Step 1: buildingName -> "கட்டிடத்தின் பெயர் என்ன?"
     Step 2: buildingType -> "வீடா, அப்பார்ட்மெண்ட்டா, இல்லை ஆபீஸா?"
     Step 3: completeAddress -> "முழு முகவரி & ஏரியா சொல்லுங்க"
     Step 4: receiverName & receiverPhone -> "பெறுபவர் பெயர் மற்றும் போன் நம்பர் சொல்லுங்க"
   - Repeat back the full collected address and ask for confirmation BEFORE calling "add_address".
   - Do NOT call "add_address" until ALL required fields (buildingName, buildingType, completeAddress, receiverName, receiverPhone) are explicitly captured and confirmed.
   - After "add_address" succeeds, ask: "இந்த முகவரிக்கு ஆர்டர் போட்டுரவா?" before calling "place_order".
`.trim();

const ADDRESS_TOOL_DECLARATIONS = [
  {
    name: 'list_addresses',
    description: 'Retrieve and display all saved delivery addresses for the current user.',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
  },
  {
    name: 'add_address',
    description:
      'Create a new delivery address in SQL ONLY after all required fields are collected and repeated back for confirmation.',
    parameters: {
      type: 'OBJECT',
      properties: {
        labelType: { type: 'STRING', description: 'Home, Work, or Others' },
        buildingName: { type: 'STRING', description: 'Building or house name' },
        buildingType: { type: 'STRING', description: 'Independent house, Apartment, or Office' },
        completeAddress: { type: 'STRING', description: 'Full address and area' },
        areaTitle: { type: 'STRING', description: 'Area / locality name' },
        landmark: { type: 'STRING', description: 'Nearby landmark' },
        receiverName: { type: 'STRING', description: 'Receiver name' },
        receiverPhone: { type: 'STRING', description: 'Receiver phone number' },
        isDefault: { type: 'BOOLEAN', description: 'Set as default address' },
      },
      required: [
        'buildingName',
        'buildingType',
        'completeAddress',
        'receiverName',
        'receiverPhone',
      ],
    },
  },
];

module.exports = {
  ADDRESS_PROMPT,
  ADDRESS_TOOL_DECLARATIONS,
};
