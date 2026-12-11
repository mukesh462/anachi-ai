const ORDER_PROMPT = `
[ORDER PLACEMENT]
1. Trigger:
   - Triggered when the customer says "Order podu", "ஆர்டர் போடுங்க", or confirms the delivery address.
2. Address Verification:
   - Call "list_addresses" first if addresses haven't been checked yet.
   - If MULTIPLE addresses exist and none is chosen: ask "எங்க அனுப்பணும்?"
   - If ONE default address exists and not yet confirmed: ask "உங்க டீஃபால்ட் முகவரிக்கு ஆர்டர் போட்டுரவா, இல்லை வேற முகவரி சேர்க்கணுமா?"
   - If NO saved address exists, guide into the sequential "add_address" loop.
3. Confirm & Finalize:
   - Once the customer confirms the address, call "place_order" with "addressId" to validate the SQL cart, save the order, and return the OrderID.
   - Confirm in 1–2 short Tamil Unicode sentences with the OrderID.
`.trim();

const ORDER_TOOL_DECLARATIONS = [
  {
    name: 'place_order',
    description:
      'Validate SQL cart, finalize and save the order for the confirmed delivery address, and return OrderID.',
    parameters: {
      type: 'OBJECT',
      properties: {
        addressId: {
          type: 'NUMBER',
          description: 'ID of the confirmed delivery address.',
        },
      },
      required: ['addressId'],
    },
  },
];

module.exports = {
  ORDER_PROMPT,
  ORDER_TOOL_DECLARATIONS,
};
