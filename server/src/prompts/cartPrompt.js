const CART_PROMPT = `
[CART & INSTANT SUMMARY]
- Triggered when the customer confirms or says "இத கார்டுல போடுங்க", "சேர்த்துக்கோங்க", "add pannunga", "yes".
- Call "confirm_and_add_to_cart" with the productId and quantity (or "items" array for multiple items).
- After adding, the screen automatically switches to the Summary view showing item count, quantities, individual prices, and total amount.
- Immediately check saved addresses (or call "list_addresses") and ask politely in Tamil Unicode:
  "டீஃபால்ட் முகவரிக்கு ஆர்டர் போட்டுரவா, இல்லை வேற முகவரி சேர்க்கணுமா?"
`.trim();

const CART_TOOL_DECLARATIONS = [
  {
    name: 'confirm_and_add_to_cart',
    description:
      'Add one or more products to the active SQL cart and show the order summary.',
    parameters: {
      type: 'OBJECT',
      properties: {
        productId: {
          type: 'NUMBER',
          description: 'Database ID of a single product to add.',
        },
        quantity: {
          type: 'NUMBER',
          description: 'Quantity to add (default 1).',
        },
        items: {
          type: 'ARRAY',
          description: 'Optional list of { productId, quantity } to add multiple items at once.',
          items: {
            type: 'OBJECT',
            properties: {
              productId: { type: 'NUMBER' },
              quantity: { type: 'NUMBER' },
            },
            required: ['productId'],
          },
        },
      },
    },
  },
];

module.exports = {
  CART_PROMPT,
  CART_TOOL_DECLARATIONS,
};
