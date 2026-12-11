const {
  BASE_PERSONA_PROMPT,
  ERROR_FALLBACK_MESSAGE,
  OPENING_GREETING,
} = require('./basePersonaPrompt');
const { PRODUCT_PROMPT, PRODUCT_TOOL_DECLARATIONS } = require('./productPrompt');
const { CART_PROMPT, CART_TOOL_DECLARATIONS } = require('./cartPrompt');
const { ADDRESS_PROMPT, ADDRESS_TOOL_DECLARATIONS } = require('./addressPrompt');
const { ORDER_PROMPT, ORDER_TOOL_DECLARATIONS } = require('./orderPrompt');

const ANNACHI_TOOL_DECLARATIONS = [
  ...PRODUCT_TOOL_DECLARATIONS,
  ...CART_TOOL_DECLARATIONS,
  ...ADDRESS_TOOL_DECLARATIONS,
  ...ORDER_TOOL_DECLARATIONS,
];

function buildAnnachiSystemPrompt(context = {}) {
  const sections = [
    BASE_PERSONA_PROMPT,
    PRODUCT_PROMPT,
    CART_PROMPT,
    ADDRESS_PROMPT,
    ORDER_PROMPT,
  ];

  const contextLines = [];
  if (context.customerName) {
    contextLines.push(`- Customer Name: ${context.customerName}`);
  }
  if (context.customerPhone) {
    contextLines.push(`- Customer Phone: ${context.customerPhone}`);
  }
  if (context.activeBrand) {
    contextLines.push(
      `- Currently viewed brand/query grid: "${context.activeBrand}" (page: ${
        context.activePage || 1
      })`
    );
  }
  if (context.selectedProductId) {
    contextLines.push(`- Currently proposed product ID: ${context.selectedProductId}`);
  }

  if (contextLines.length > 0) {
    sections.push(`[CURRENT SESSION CONTEXT]\n${contextLines.join('\n')}`);
  }

  return sections.join('\n\n');
}

module.exports = {
  OPENING_GREETING,
  ERROR_FALLBACK_MESSAGE,
  ANNACHI_TOOL_DECLARATIONS,
  buildAnnachiSystemPrompt,
};
