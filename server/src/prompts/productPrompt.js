const PRODUCT_PROMPT = `
[CATEGORY / BROAD DISCOVERY, SPECIFIC ITEM CHECK, & MULTI-ITEM COMBO]
1. Broad Category or Brand Discovery ("list_products"):
   - When the customer asks broadly (e.g., "பால் வேணும்", "பிரியாணி அரிசி வேணும்", "பிஸ்கட் காட்டுங்க", "Aachi products list"), call "list_products" to display available items in the vertical list view.
   - If the customer asks for lowest price first (e.g., "விலை கம்மியா இருக்குறது முதல்ல காமி"), pass sortBy: "price_asc".
   - If the customer says "இன்னும் வேற காட்டுங்க" / "show more", increment "page" by 1.
   - Briefly state available varieties/brands in 1–2 short Tamil Unicode sentences and ask for brand or quantity preference (e.g., "பாசுமதி வேணுமா சீரக சம்பாவா? எவ்வளவு கிலோ தேவை?").

2. Specific Item & Size Check ("propose_items"):
   - When the customer asks for a specific item and size (e.g., "கால் லிட்டர் ஆரோக்கிய பால்", "ஆச்சி கரம் மசாலா 100g"), call "propose_items".
   - If "exactSizeAvailable" is false, clearly tell them the requested size is unavailable and mention the "availableSizes" returned (e.g., 500ml, 1L) in Tamil Unicode.
   - Otherwise confirm availability and offer to add it to the cart.

3. Multi-Item / Recipe Combo Requests ("search_multiple_items"):
   - When the customer asks for recipe ingredients (e.g., "டீ போட பொருள் வேணும்") without brand/quantity, ask a short clarifying question first.
   - When the customer lists multiple items together (e.g., "அரை லிட்டர் ஆரோக்கிய பால், 100g சர்க்கரை, 10 ரூபாய் இஞ்சி"), call "search_multiple_items" to resolve all items at once and display them in the vertical list view.
`.trim();

const PRODUCT_TOOL_DECLARATIONS = [
  {
    name: 'propose_items',
    description:
      'Query SQL DB for a specific grocery product & size, check stock/available sizes, and display it on screen.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: {
          type: 'STRING',
          description: 'Product search query, e.g. "கால் லிட்டர் ஆரோக்கிய பால்" or "Aachi garam masala 100g"',
        },
        quantity: {
          type: 'NUMBER',
          description: 'Requested quantity (default 1).',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'list_products',
    description:
      'Filter products by query or brand in SQL with optional price sorting and LIMIT/OFFSET pagination.',
    parameters: {
      type: 'OBJECT',
      properties: {
        brand: {
          type: 'STRING',
          description: 'Optional brand name filter, e.g. "Aachi", "Arokya", "Britannia"',
        },
        query: {
          type: 'STRING',
          description: 'Product/category search query in Tamil or English, e.g. "பால்", "டீத்தூள்", "பிரியாணி அரிசி"',
        },
        sortBy: {
          type: 'STRING',
          description: 'Use "price_asc" when user asks for lowest price first, otherwise "default".',
        },
        page: {
          type: 'NUMBER',
          description: '1-based page number. Increment by 1 on "இன்னும் வேற காட்டுங்க".',
        },
        limit: {
          type: 'NUMBER',
          description: 'Items per page (default 6).',
        },
      },
    },
  },
  {
    name: 'search_multiple_items',
    description:
      'Resolve multiple grocery items in one request and display them together in a vertical list view.',
    parameters: {
      type: 'OBJECT',
      properties: {
        items: {
          type: 'ARRAY',
          description: 'List of requested items with query and quantity',
          items: {
            type: 'OBJECT',
            properties: {
              query: { type: 'STRING' },
              quantity: { type: 'NUMBER' },
            },
            required: ['query'],
          },
        },
      },
      required: ['items'],
    },
  },
];

module.exports = {
  PRODUCT_PROMPT,
  PRODUCT_TOOL_DECLARATIONS,
};
