// =======================
// db.js
// =======================
const mongoose = require('mongoose')

mongoose.connect(
  process.env.MONGODB_URI || 'mongodb://root:example@localhost:27017/?authSource=admin',
  {
    useNewUrlParser: true,
    useUnifiedTopology: true
  }
)

module.exports = mongoose



// =======================
// products.js
// =======================
const cuid = require('cuid')
const db = require('./db')

const Product = db.model('Product', {
  _id: { type: String, default: cuid },
  description: { type: String },
  alt_description: { type: String },
  likes: { type: Number, required: true },
  urls: {
    regular: { type: String, required: true },
    small: { type: String, required: true },
    thumb: { type: String, required: true },
  },
  links: {
    self: { type: String, required: true },
    html: { type: String, required: true },
  },
  user: {
    id: { type: String, required: true },
    first_name: { type: String, required: true },
    last_name: { type: String },
    portfolio_url: { type: String },
    username: { type: String, required: true },
  },
  tags: [{
    title: { type: String, required: true },
  }],
})

/**
 * Create a new product
 * @param {Object} fields
 * @returns {Promise<Object>}
 */
async function create (fields) {
  const product = await new Product(fields).save()
  return product
}

/**
 * List products
 * @param {Object} options
 * @returns {Promise<Object[]>}
 */
async function list (options = {}) {
  const { offset = 0, limit = 25, tag } = options

  const query = tag ? {
    tags: {
      $elemMatch: {
        title: tag
      }
    }
  } : {}

  const products = await Product.find(query)
    .sort({ _id: 1 })
    .skip(offset)
    .limit(limit)

  return products
}

/**
 * Get a product
 * @param {String} _id
 * @returns {Promise<Object>}
 */
async function get (_id) {
  const product = await Product.findById(_id)
  return product
}

/**
 * Edit a product
 * @param {String} _id
 * @param {Object} change
 * @returns {Promise<Object>}
 */
async function edit (_id, change) {
  const product = await get(_id)

  Object.keys(change).forEach(function (key) {
    product[key] = change[key]
  })

  await product.save()
  return product
}

/**
 * Delete a product
 * @param {String} _id
 * @returns {Promise<Object>}
 */
async function destroy (_id) {
  return await Product.deleteOne({ _id })
}

module.exports = {
  create,
  list,
  get,
  edit,
  destroy
}



// =======================
// orders.js
// =======================
const cuid = require('cuid')
const db = require('./db')

const Order = db.model('Order', {
  _id: { type: String, default: cuid },
  buyerEmail: { type: String, required: true },
  products: [{
    type: String,
    ref: 'Product',
    index: true,
    required: true
  }],
  status: {
    type: String,
    index: true,
    default: 'CREATED',
    enum: ['CREATED', 'PENDING', 'COMPLETED']
  }
})

/**
 * List orders
 * @param {Object} options
 * @returns {Promise<Array>}
 */
async function list (options = {}) {
  const { offset = 0, limit = 25, productId, status } = options

  const productQuery = productId ? { products: productId } : {}
  const statusQuery = status ? { status } : {}

  const query = {
    ...productQuery,
    ...statusQuery
  }

  const orders = await Order.find(query)
    .sort({ _id: 1 })
    .skip(offset)
    .limit(limit)

  return orders
}

/**
 * Get an order
 * @param {String} _id
 * @returns {Promise<Object>}
 */
async function get (_id) {
  const order = await Order.findById(_id)
    .populate('products')
    .exec()

  return order
}

/**
 * Create an order
 * @param {Object} fields
 * @returns {Promise<Object>}
 */
async function create (fields) {
  const order = await new Order(fields).save()
  await order.populate('products')
  return order
}

/**
 * Edit an order
 * @param {String} _id
 * @param {Object} change
 * @returns {Promise<Object>}
 */
async function edit (_id, change) {
  const order = await get(_id)

  Object.keys(change).forEach((key) => {
    order[key] = change[key]
  })

  await order.save()
  await order.populate('products')
  return order
}

/**
 * Delete an order
 * @param {String} _id
 * @returns {Promise<void>}
 */
async function destroy (_id) {
  await Order.deleteOne({ _id })
}

module.exports = {
  list,
  get,
  create,
  edit,
  destroy
}



// =======================
// api.js
// =======================
const Products = require('./products')
const Orders = require('./orders')

/**
 * List products
 */
async function listProducts (req, res, next) {
  try {
    const { offset = 0, limit = 25, tag } = req.query

    const products = await Products.list({
      offset: Number(offset),
      limit: Number(limit),
      tag
    })

    res.json(products)
  } catch (err) {
    next(err)
  }
}

/**
 * Get a single product
 */
async function getProduct (req, res, next) {
  try {
    const product = await Products.get(req.params.id)
    res.json(product)
  } catch (err) {
    next(err)
  }
}

/**
 * Create a new product
 */
async function createProduct (req, res, next) {
  try {
    const product = await Products.create(req.body)
    res.json(product)
  } catch (err) {
    next(err)
  }
}

/**
 * Edit a product
 */
async function editProduct (req, res, next) {
  try {
    const product = await Products.edit(req.params.id, req.body)
    res.json(product)
  } catch (err) {
    next(err)
  }
}

/**
 * Delete a product
 */
async function deleteProduct (req, res, next) {
  try {
    const response = await Products.destroy(req.params.id)
    res.json(response)
  } catch (err) {
    next(err)
  }
}

/**
 * Create an order
 */
async function createOrder (req, res, next) {
  try {
    const order = await Orders.create(req.body)
    res.json(order)
  } catch (err) {
    next(err)
  }
}

/**
 * List orders
 */
async function listOrders (req, res, next) {
  try {
    const { offset = 0, limit = 25, productId, status } = req.query

    const orders = await Orders.list({
      offset: Number(offset),
      limit: Number(limit),
      productId,
      status
    })

    res.json(orders)
  } catch (err) {
    next(err)
  }
}

/**
 * Edit an order
 */
async function editOrder (req, res, next) {
  try {
    const order = await Orders.edit(req.params.id, req.body)
    res.json(order)
  } catch (err) {
    next(err)
  }
}

/**
 * Delete an order
 */
async function deleteOrder (req, res, next) {
  try {
    await Orders.destroy(req.params.id)
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
}

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  editProduct,
  deleteProduct,
  createOrder,
  listOrders,
  editOrder,
  deleteOrder
}



// =======================
// app.js
// (only the important parts – merge into your existing app.js)
// =======================
const express = require('express')
const morgan = require('morgan')
const cors = require('cors')
const api = require('./api')

const app = express()

app.use(morgan('dev'))
app.use(cors())
app.use(express.json())

// Product routes
app.get('/products', api.listProducts)
app.get('/products/:id', api.getProduct)
app.post('/products', api.createProduct)
app.put('/products/:id', api.editProduct)
app.delete('/products/:id', api.deleteProduct)

// Order routes
app.get('/orders', api.listOrders)
app.post('/orders', api.createOrder)
app.put('/orders/:id', api.editOrder)
app.delete('/orders/:id', api.deleteOrder)

// You may already have this in your starter code:
const port = process.env.PORT || 3000
app.listen(port, () => {
  console.log(`Server listening on port ${port}`)
})

module.exports = app
