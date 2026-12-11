const express = require('express');
const productController = require('../controllers/productController');

const router = express.Router();

router.get('/home', productController.getHomeFeed);
router.get('/image-proxy', productController.proxyImage);
router.get('/categories', productController.listCategories);
router.get('/products', productController.listProducts);
router.get('/products/:id', productController.getProductById);

module.exports = router;
