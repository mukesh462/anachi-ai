const {
  ANNACHI_TOOL_DECLARATIONS,
  ERROR_FALLBACK_MESSAGE,
  OPENING_GREETING,
  buildAnnachiSystemPrompt,
} = require('../prompts');
const annachiAiService = require('../services/annachiAiService');
const cartService = require('../services/cartService');

async function getSessionConfig(req, res) {
  const systemInstruction = buildAnnachiSystemPrompt({
    customerName: req.customer?.name,
    customerPhone: req.customer?.phone,
  });

  return res.status(200).json({
    success: true,
    data: {
      openingGreeting: OPENING_GREETING,
      errorFallback: ERROR_FALLBACK_MESSAGE,
      keepMicActive: true,
      systemInstruction,
      tools: ANNACHI_TOOL_DECLARATIONS,
    },
  });
}

async function runTool(req, res) {
  const { toolName } = req.params;
  const args = req.body || {};

  const result = await annachiAiService.executeToolCall(
    req.customer.id,
    req.customer,
    toolName,
    args
  );

  if (!result.ok) {
    return res.status(200).json({
      success: false,
      message: result.fallbackReply || ERROR_FALLBACK_MESSAGE,
      data: result,
    });
  }

  return res.status(200).json({
    success: true,
    data: result,
  });
}

async function getCart(req, res) {
  try {
    const cart = await cartService.getCart(req.customer.id);
    return res.status(200).json({ success: true, data: { cart } });
  } catch {
    return res.status(500).json({
      success: false,
      message: ERROR_FALLBACK_MESSAGE,
    });
  }
}

async function addToCart(req, res) {
  try {
    const { productId, quantity } = req.body || {};
    const cart = await cartService.addToCart(req.customer.id, productId, quantity);
    return res.status(200).json({ success: true, data: { cart } });
  } catch {
    return res.status(500).json({
      success: false,
      message: ERROR_FALLBACK_MESSAGE,
    });
  }
}

async function updateCartItem(req, res) {
  try {
    const { productId } = req.params;
    const { quantity } = req.body || {};
    const cart = await cartService.updateCartItem(
      req.customer.id,
      productId,
      quantity
    );
    return res.status(200).json({ success: true, data: { cart } });
  } catch {
    return res.status(500).json({
      success: false,
      message: ERROR_FALLBACK_MESSAGE,
    });
  }
}

async function clearCart(req, res) {
  try {
    const cart = await cartService.clearCart(req.customer.id);
    return res.status(200).json({ success: true, data: { cart } });
  } catch {
    return res.status(500).json({
      success: false,
      message: ERROR_FALLBACK_MESSAGE,
    });
  }
}

module.exports = {
  getSessionConfig,
  runTool,
  getCart,
  addToCart,
  updateCartItem,
  clearCart,
};
