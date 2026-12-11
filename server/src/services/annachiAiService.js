const { ERROR_FALLBACK_MESSAGE } = require('../prompts');
const productService = require('./productService');
const cartService = require('./cartService');
const addressService = require('./addressService');
const orderService = require('./orderService');

async function executeToolCall(customerId, customer, toolName, args = {}) {
  try {
    switch (toolName) {
      case 'propose_items': {
        const query = String(args.query || args.name || '').trim();
        const quantity = Math.max(1, Number(args.quantity) || 1);
        const product = await productService.searchSingleProduct(query);
        if (!product) {
          return {
            ok: true,
            toolName,
            result: { found: false, items: [], totalAmount: 0 },
            uiState: {
              mode: 'alternatives',
              displayMode: 'alternatives',
              requestedItem: query,
            },
          };
        }
        const totalAmount = Number((product.price * quantity).toFixed(2));
        return {
          ok: true,
          toolName,
          result: {
            found: true,
            exactSizeAvailable: product.exactSizeAvailable !== false,
            availableSizes: product.availableSizes || [],
            items: [{ ...product, quantity }],
            totalAmount,
          },
          uiState: {
            mode: 'single_product',
            displayMode: 'single_product',
            product,
            quantity,
            totalAmount,
          },
        };
      }

      case 'list_products': {
        const data = await productService.listFilteredProducts({
          brand: args.brand ? String(args.brand).trim() : undefined,
          query: args.query ? String(args.query).trim() : undefined,
          sortBy: args.sortBy ? String(args.sortBy) : 'default',
          page: args.page || 1,
          limit: args.limit || 6,
        });
        return {
          ok: true,
          toolName,
          result: data,
          uiState: {
            mode: 'category_grid',
            displayMode: 'category_grid',
            brand: data.brand,
            products: data.products,
            pagination: data.pagination,
          },
        };
      }

      case 'search_multiple_items': {
        const data = await productService.searchMultipleItems(args.items || []);
        return {
          ok: true,
          toolName,
          result: data,
          uiState: {
            mode: 'category_grid',
            displayMode: 'category_grid',
            brand: 'Requested Items',
            products: data.products,
            totalAmount: data.totalAmount,
          },
        };
      }

      case 'confirm_and_add_to_cart': {
        let cart;
        if (Array.isArray(args.items) && args.items.length > 0) {
          for (const entry of args.items) {
            cart = await cartService.addToCart(
              customerId,
              entry.productId,
              entry.quantity || 1
            );
          }
        } else {
          cart = await cartService.addToCart(
            customerId,
            args.productId,
            args.quantity || 1
          );
        }
        return {
          ok: true,
          toolName,
          result: { status: 'added', cart },
          uiState: {
            mode: 'summary',
            displayMode: 'summary',
            cart,
          },
        };
      }

      case 'list_addresses': {
        const addressContext = await addressService.getOrderAddressContext(
          customerId
        );
        return {
          ok: true,
          toolName,
          result: addressContext,
          uiState: {
            mode: 'address',
            displayMode: 'address',
            addresses: addressContext.addresses,
            defaultAddress: addressContext.defaultAddress,
            addressPromptMode: addressContext.mode,
          },
        };
      }

      case 'add_address': {
        const address = await addressService.createCustomerAddress(
          customerId,
          customer,
          args
        );
        const addresses = await addressService.listCustomerAddresses(customerId);
        return {
          ok: true,
          toolName,
          result: { status: 'created', address },
          uiState: {
            mode: 'address',
            displayMode: 'address',
            address,
            addresses,
          },
        };
      }

      case 'place_order': {
        const { order, deliveryAddress } = await orderService.placeOrderFromCart(
          customerId,
          customer,
          { addressId: args.addressId }
        );
        return {
          ok: true,
          toolName,
          result: {
            status: 'placed',
            orderId: order.orderNumber,
            order,
            deliveryAddress,
          },
          uiState: {
            mode: 'summary',
            displayMode: 'summary',
            order,
            deliveryAddress,
            cart: { items: [], itemCount: 0, itemTotal: 0 },
          },
        };
      }

      default:
        return {
          ok: false,
          toolName,
          error: `Unknown tool: ${toolName}`,
          fallbackReply: ERROR_FALLBACK_MESSAGE,
        };
    }
  } catch (err) {
    return {
      ok: false,
      toolName,
      error: err.message || 'Tool execution failed',
      fallbackReply: ERROR_FALLBACK_MESSAGE,
    };
  }
}

module.exports = {
  executeToolCall,
};
