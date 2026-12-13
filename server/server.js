
require('dotenv').config()

const express = require('express')
const cors = require('cors')
const fs = require('fs')
const path = require('path')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const multer = require('multer')
const mongoose = require('mongoose')
const { randomUUID } = require('crypto')

const app = express()
const PORT = process.env.PORT || 5000
const JWT_SECRET = process.env.JWT_SECRET || 'electroproof-local-demo-secret'
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/electroproof'

app.use(cors())
app.use(express.json())

const uploadFolder = path.join(__dirname, 'uploads')
const dataFolder = path.join(__dirname, 'data')
const usersFile = path.join(dataFolder, 'users.json')
const productsFile = path.join(dataFolder, 'products.json')
const transfersFile = path.join(dataFolder, 'transfers.json')

for (const folder of [uploadFolder, dataFolder]) {
  if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true })
}

for (const file of [usersFile, productsFile, transfersFile]) {
  if (!fs.existsSync(file)) fs.writeFileSync(file, '[]')
}

function readLegacyData(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    console.error(`Could not read legacy data file ${path.basename(file)}:`, error.message)
    return []
  }
}

const flexibleOptions = {
  strict: false,
  versionKey: false,
  minimize: false
}

const userSchema = new mongoose.Schema({
  _id: { type: String },
  id: { type: String, required: true },
  name: String,
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true }
}, flexibleOptions)

const productSchema = new mongoose.Schema({
  _id: { type: String },
  userId: { type: String, required: true },
  name: String,
  ownershipHistory: { type: Array, default: [] }
}, flexibleOptions)

const transferSchema = new mongoose.Schema({
  _id: { type: String },
  id: { type: String, required: true },
  productId: { type: String, required: true },
  fromUserId: String,
  toUserId: String,
  status: String
}, flexibleOptions)

const migrationSchema = new mongoose.Schema({
  _id: String,
  completedAt: Date
}, { versionKey: false })

const User = mongoose.models.User || mongoose.model('User', userSchema)
const Product = mongoose.models.Product || mongoose.model('Product', productSchema)
const Transfer = mongoose.models.Transfer || mongoose.model('Transfer', transferSchema)
const Migration = mongoose.models.Migration || mongoose.model('Migration', migrationSchema)

async function migrateLegacyJsonOnce() {
  const migrationId = 'legacy-json-import-v1'
  const alreadyMigrated = await Migration.findById(migrationId).lean()

  if (alreadyMigrated) {
    console.log('Legacy JSON import already completed.')
    return
  }

  const users = readLegacyData(usersFile)
  const products = readLegacyData(productsFile)
  const transfers = readLegacyData(transfersFile)

  if (users.length && await User.countDocuments() === 0) {
    await User.insertMany(users.map(user => ({
      ...user,
      _id: user.id || user._id || randomUUID(),
      id: user.id || user._id
    })))
    console.log(`Imported ${users.length} users from JSON.`)
  }

 if (products.length && await Product.countDocuments() === 0) {
  const fallbackUserId = users[0]?.id || users[0]?._id

  if (!fallbackUserId) {
    throw new Error('No user found for product migration.')
  }

  await Product.insertMany(products.map(product => ({
    ...product,
    _id: String(product._id || randomUUID()),
    userId: product.userId || fallbackUserId
  })))

  console.log(`Imported ${products.length} products from JSON.`)
}

  if (transfers.length && await Transfer.countDocuments() === 0) {
    await Transfer.insertMany(transfers.map(transfer => ({
      ...transfer,
      _id: transfer.id || transfer._id || randomUUID(),
      id: transfer.id || transfer._id
    })))
    console.log(`Imported ${transfers.length} transfers from JSON.`)
  }

  await Migration.create({ _id: migrationId, completedAt: new Date() })
  console.log('Legacy JSON import check completed. Original JSON files were preserved.')
}

// PRICE ESTIMATION

function calculateEstimatedMarketPrice(purchasePrice, purchaseDate, category, condition) {
  const price = Number(purchasePrice)

  if (!Number.isFinite(price) || price <= 0 || !purchaseDate) {
    return null
  }

  const purchase = new Date(`${purchaseDate}T00:00:00`)
  if (Number.isNaN(purchase.getTime())) return null

  const ageInDays = Math.max(
    0,
    (Date.now() - purchase.getTime()) / (1000 * 60 * 60 * 24)
  )

  const ageInYears = ageInDays / 365.25

  const depreciationRates = {
    Mobile: 0.25,
    Laptop: 0.20,
    TV: 0.15,
    Refrigerator: 0.12,
    AC: 0.15,
    'Washing Machine': 0.12,
    Other: 0.15
  }

  const conditionFactors = {
    Excellent: 1,
    Good: 0.90,
    Fair: 0.75,
    Poor: 0.55
  }

  const annualDepreciation = depreciationRates[category] || 0.15
  const conditionFactor = conditionFactors[condition] || 0.90

  const remainingValue = price *
    Math.pow(1 - annualDepreciation, ageInYears) *
    conditionFactor

  return Math.max(0, Math.round(remainingValue / 100) * 100)
}

function getProductPrices(product) {
  const purchasePrice = Number(product.purchasePrice || 0)

  return {
    purchasePrice,
    resalePrice: product.resalePrice === '' ||
      product.resalePrice === null ||
      product.resalePrice === undefined
        ? null
        : Number(product.resalePrice),
    estimatedMarketPrice: calculateEstimatedMarketPrice(
      purchasePrice,
      product.purchaseDate,
      product.category,
      product.condition || 'Good'
    ),
    condition: product.condition || 'Good'
  }
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadFolder),
  filename: (req, file, cb) => {
    cb(null, randomUUID() + path.extname(file.originalname).toLowerCase())
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    if (allowed.includes(file.mimetype)) cb(null, true)
    else cb(new Error('Only JPG, PNG and WEBP images are allowed'))
  }
})

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  )
}

function authenticate(req, res, next) {
  const header = req.headers.authorization

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Please log in first' })
  }

  try {
    req.user = jwt.verify(header.split(' ')[1], JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({
      message: 'Invalid or expired login. Please log in again.'
    })
  }
}

app.use('/uploads', express.static(uploadFolder))

app.get('/', (req, res) => {
  res.send('ElectroProof Backend is running!')
})

// REGISTER
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please fill all fields' })
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Password must contain at least 6 characters'
      })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const existingUser = await User.findOne({ email: normalizedEmail }).lean()

    if (existingUser) {
      return res.status(409).json({
        message: 'Email already registered. Please log in.'
      })
    }

    const user = {
      id: randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 10)
    }

    await User.create({ ...user, _id: user.id })

    res.status(201).json({
      token: createToken(user),
      user: { id: user.id, name: user.name, email: user.email }
    })
  } catch (error) {
    console.error('Registration error:', error)
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email already registered. Please log in.' })
    }
    res.status(500).json({ message: 'Registration failed' })
  }
})

// LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ message: 'Enter email and password' })
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).lean()

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    res.json({
      token: createToken(user),
      user: { id: user.id, name: user.name, email: user.email }
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ message: 'Login failed' })
  }
})

// CURRENT USER
app.get('/api/auth/me', authenticate, async (req, res) => {
  try {
    const user = await User.findOne({ id: req.user.id }).lean()

    if (!user) return res.status(404).json({ message: 'User not found' })

    res.json({ id: user.id, name: user.name, email: user.email })
  } catch (error) {
    console.error('Current user error:', error)
    res.status(500).json({ message: 'Unable to load user' })
  }
})

// GET MY PRODUCTS
app.get('/api/products', authenticate, async (req, res) => {
  try {
    const products = await Product.find({ userId: req.user.id }).lean()
    res.json(products.map(product => ({ ...product, ...getProductPrices(product) })))
  } catch (error) {
    console.error('Get products error:', error)
    res.status(500).json({ message: 'Unable to load products' })
  }
})

// ADD PRODUCT WITH IMAGE AND PRICE DETAILS
app.post('/api/products', authenticate, upload.single('image'), async (req, res) => {
  try {
    const owner = await User.findOne({ id: req.user.id }).lean()
    const now = new Date().toISOString()

    const purchasePrice = Number(req.body.purchasePrice)
    const resalePrice = req.body.resalePrice === ''
      ? null
      : Number(req.body.resalePrice)

    if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) {
      return res.status(400).json({
        message: 'Enter a valid original purchase price'
      })
    }

    if (resalePrice !== null &&
      (!Number.isFinite(resalePrice) || resalePrice <= 0)) {
      return res.status(400).json({
        message: 'Enter a valid resale price or leave it empty'
      })
    }

    const product = {
      ...req.body,
      _id: randomUUID(),
      userId: req.user.id,
      purchasePrice,
      resalePrice,
      condition: req.body.condition || 'Good',
      warrantyMonths: Number(req.body.warrantyMonths || 12),
      image: req.file ? `/uploads/${req.file.filename}` : null,
      createdAt: now,
      ownershipHistory: [{
        event: 'Product Registered',
        ownerId: req.user.id,
        ownerName: owner?.name || 'Product Owner',
        ownerEmail: owner?.email || req.user.email,
        date: now
      }]
    }

    product.estimatedMarketPrice = calculateEstimatedMarketPrice(
      product.purchasePrice,
      product.purchaseDate,
      product.category,
      product.condition
    )

    await Product.create(product)
    res.status(201).json(product)
  } catch (error) {
    console.error('Product registration error:', error)
    res.status(500).json({ message: 'Product registration failed' })
  }
})

// UPDATE PRODUCT
app.put('/api/products/:id', authenticate, upload.single('image'), async (req, res) => {
  try {
    const old = await Product.findOne({
      _id: req.params.id,
      userId: req.user.id
    }).lean()

    if (!old) {
      return res.status(404).json({ message: 'Product not found' })
    }

    const purchasePrice = req.body.purchasePrice === undefined
      ? Number(old.purchasePrice || 0)
      : Number(req.body.purchasePrice)

    const resalePrice = req.body.resalePrice === undefined
      ? (old.resalePrice ?? null)
      : req.body.resalePrice === ''
        ? null
        : Number(req.body.resalePrice)

    if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) {
      return res.status(400).json({
        message: 'Enter a valid original purchase price'
      })
    }

    if (resalePrice !== null &&
      (!Number.isFinite(resalePrice) || resalePrice <= 0)) {
      return res.status(400).json({
        message: 'Enter a valid resale price or leave it empty'
      })
    }

    const updated = {
      ...old,
      ...req.body,
      _id: old._id,
      userId: old.userId,
      purchasePrice,
      resalePrice,
      condition: req.body.condition || old.condition || 'Good',
      warrantyMonths: Number(req.body.warrantyMonths || old.warrantyMonths || 12),
      image: req.file ? `/uploads/${req.file.filename}` : (old.image || null),
      ownershipHistory: old.ownershipHistory || []
    }

    updated.estimatedMarketPrice = calculateEstimatedMarketPrice(
      updated.purchasePrice,
      updated.purchaseDate,
      updated.category,
      updated.condition
    )

    await Product.replaceOne({ _id: old._id }, updated)
    res.json(updated)
  } catch (error) {
    console.error('Product update error:', error)
    res.status(500).json({ message: 'Product update failed' })
  }
})

// DELETE PRODUCT
app.delete('/api/products/:id', authenticate, async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      userId: req.user.id
    }).lean()

    if (!product) {
      return res.status(404).json({ message: 'Product not found' })
    }

    await Product.deleteOne({ _id: product._id })

    if (product.image) {
      const imagePath = path.join(uploadFolder, path.basename(product.image))
      if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath)
    }

    res.json({ message: 'Product deleted successfully' })
  } catch (error) {
    console.error('Product delete error:', error)
    res.status(500).json({ message: 'Product deletion failed' })
  }
})

// SEND TRANSFER REQUEST
app.post('/api/transfers', authenticate, async (req, res) => {
  try {
    const { productId, recipientEmail } = req.body

    if (!productId || !recipientEmail) {
      return res.status(400).json({
        message: 'Product and recipient email are required'
      })
    }

    const product = await Product.findOne({
      _id: productId,
      userId: req.user.id
    }).lean()

    if (!product) {
      return res.status(404).json({ message: 'Your product was not found' })
    }

    const recipient = await User.findOne({
      email: recipientEmail.trim().toLowerCase()
    }).lean()

    if (!recipient) {
      return res.status(404).json({
        message: 'Recipient account does not exist. Ask them to register first.'
      })
    }

    if (recipient.id === req.user.id) {
      return res.status(400).json({
        message: 'You cannot transfer a product to yourself'
      })
    }

    const pendingTransfer = await Transfer.findOne({
      productId,
      status: 'Pending'
    }).lean()

    if (pendingTransfer) {
      return res.status(409).json({
        message: 'A transfer request is already pending for this product'
      })
    }

    const transfer = {
      id: randomUUID(),
      productId,
      productName: product.name,
      fromUserId: req.user.id,
      fromEmail: req.user.email,
      toUserId: recipient.id,
      toEmail: recipient.email,
      status: 'Pending',
      createdAt: new Date().toISOString()
    }

    await Transfer.create({ ...transfer, _id: transfer.id })

    res.status(201).json({
      message: 'Ownership transfer request sent successfully',
      transfer
    })
  } catch (error) {
    console.error('Create transfer error:', error)
    res.status(500).json({ message: 'Unable to send transfer request' })
  }
})

// INCOMING TRANSFERS
app.get('/api/transfers/incoming', authenticate, async (req, res) => {
  try {
    const transfers = await Transfer.find({
      toUserId: req.user.id,
      status: 'Pending'
    }).lean()
    res.json(transfers)
  } catch (error) {
    console.error('Incoming transfers error:', error)
    res.status(500).json({ message: 'Unable to load incoming transfers' })
  }
})

// ACCEPT TRANSFER
app.post('/api/transfers/:id/accept', authenticate, async (req, res) => {
  try {
    const transfer = await Transfer.findOne({
      id: req.params.id,
      toUserId: req.user.id,
      status: 'Pending'
    }).lean()

    if (!transfer) {
      return res.status(404).json({ message: 'Pending transfer request not found' })
    }

    const product = await Product.findOne({
      _id: transfer.productId,
      userId: transfer.fromUserId
    }).lean()

    if (!product) {
      return res.status(409).json({
        message: 'Product is no longer owned by the sender. Transfer cancelled.'
      })
    }

    const previousOwner = await User.findOne({ id: transfer.fromUserId }).lean()
    const newOwner = await User.findOne({ id: transfer.toUserId }).lean()
    const now = new Date().toISOString()

    if (!Array.isArray(product.ownershipHistory)) {
      product.ownershipHistory = []
    }

    if (product.ownershipHistory.length === 0) {
      product.ownershipHistory.push({
        event: 'Original Registration',
        ownerId: transfer.fromUserId,
        ownerName: previousOwner?.name || 'Original Owner',
        ownerEmail: previousOwner?.email || transfer.fromEmail,
        date: product.createdAt || null
      })
    }

    product.ownershipHistory.push({
      event: 'Ownership Transferred',
      fromOwnerId: transfer.fromUserId,
      fromOwnerName: previousOwner?.name || 'Previous Owner',
      fromEmail: previousOwner?.email || transfer.fromEmail,
      toOwnerId: transfer.toUserId,
      toOwnerName: newOwner?.name || 'New Owner',
      toEmail: newOwner?.email || transfer.toEmail,
      date: now
    })

    product.userId = req.user.id
    product.previousOwnerId = transfer.fromUserId
    product.transferredAt = now

    await Product.replaceOne({ _id: product._id }, product)
    await Transfer.updateOne(
      { _id: transfer._id },
      { $set: { status: 'Accepted', acceptedAt: now } }
    )

    res.json({
      message: 'Product ownership transferred successfully',
      product: { ...product, ...getProductPrices(product) }
    })
  } catch (error) {
    console.error('Accept transfer error:', error)
    res.status(500).json({ message: 'Unable to accept transfer' })
  }
})

// REJECT TRANSFER
app.post('/api/transfers/:id/reject', authenticate, async (req, res) => {
  try {
    const transfer = await Transfer.findOne({
      id: req.params.id,
      toUserId: req.user.id,
      status: 'Pending'
    }).lean()

    if (!transfer) {
      return res.status(404).json({ message: 'Pending transfer request not found' })
    }

    await Transfer.updateOne(
      { _id: transfer._id },
      { $set: { status: 'Rejected' } }
    )

    res.json({ message: 'Transfer request rejected' })
  } catch (error) {
    console.error('Reject transfer error:', error)
    res.status(500).json({ message: 'Unable to reject transfer' })
  }
})

// OWNERSHIP HISTORY

app.get('/api/products/:id/history', authenticate, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).lean()

    if (!product) {
      return res.status(404).json({
        message: 'Product not found'
      })
    }

    if (String(product.userId) !== String(req.user.id)) {
      return res.status(403).json({
        message: 'Only the current owner can view this history'
      })
    }

    const accepted = await Transfer.find({
      productId: product._id,
      status: 'Accepted'
    }).sort({ acceptedAt: 1, createdAt: 1 }).lean()

    const history = []

    if (accepted.length > 0) {
      const first = accepted[0]
      const original = await User.findOne({
        id: first.fromUserId
      }).lean()

      history.push({
        event: 'Original Registration',
        ownerName: original?.name || 'Original Owner',
        ownerEmail: original?.email || first.fromEmail || '',
        date: product.createdAt || first.createdAt || null
      })

      for (const transfer of accepted) {
        const from = await User.findOne({
          id: transfer.fromUserId
        }).lean()

        const to = await User.findOne({
          id: transfer.toUserId
        }).lean()

        history.push({
          event: 'Ownership Transferred',
          fromOwnerName: from?.name || 'Previous Owner',
          fromEmail: from?.email || transfer.fromEmail || '',
          toOwnerName: to?.name || 'New Owner',
          toEmail: to?.email || transfer.toEmail || '',
          date: transfer.acceptedAt || transfer.createdAt || null
        })
      }
    } else {
      const owner = await User.findOne({
        id: product.userId
      }).lean()

      history.push({
        event: 'Original Registration',
        ownerName: owner?.name || 'Product Owner',
        ownerEmail: owner?.email || '',
        date: product.createdAt || null
      })
    }

    const currentOwner = await User.findOne({
      id: product.userId
    }).lean()

    res.set('Cache-Control', 'no-store')

    return res.status(200).json({
      product,
      currentOwner: currentOwner?.name || 'Not available',
      currentOwnerEmail: currentOwner?.email || '',
      totalOwnershipRecords: history.length,
      history
    })

  } catch (error) {
    console.error('Ownership history error:', error)

    return res.status(500).json({
      message: 'Unable to load ownership history'
    })
  }
})


// PUBLIC QR VERIFICATION
app.get('/api/verify/:id', async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id }).lean()

    if (!product) {
      return res.status(404).json({
        verified: false,
        message: 'Product not found in ElectroProof'
      })
    }

    const currentOwner = await User.findOne({ id: product.userId }).lean()
    const acceptedTransfers = await Transfer.find({
      productId: product._id,
      status: 'Accepted'
    }).sort({ acceptedAt: 1, createdAt: 1 }).lean()

    const serial = product.serialNumber || ''
    const maskedSerial =
      serial.length > 4 ? '******' + serial.slice(-4) : serial

    function calculateWarranty(purchaseDate, warrantyMonths) {
      if (!purchaseDate || !warrantyMonths) {
        return { expiryDate: null, status: 'Unknown' }
      }

      const match = String(purchaseDate).match(/^(\d{4})-(\d{2})-(\d{2})/)
      if (!match) return { expiryDate: null, status: 'Unknown' }

      const year = Number(match[1])
      const month = Number(match[2]) - 1
      const day = Number(match[3])
      const months = Number(warrantyMonths)

      if (!Number.isFinite(months) || months <= 0) {
        return { expiryDate: null, status: 'Unknown' }
      }

      const totalMonths = month + months
      const expiryYear = year + Math.floor(totalMonths / 12)
      const expiryMonth = totalMonths % 12

      const lastDay = new Date(
        Date.UTC(expiryYear, expiryMonth + 1, 0)
      ).getUTCDate()

      const expiryDay = Math.min(day, lastDay)
      const expiry = new Date(Date.UTC(expiryYear, expiryMonth, expiryDay))
      const expiryDate = expiry.toISOString().slice(0, 10)
      const today = new Date().toISOString().slice(0, 10)

      return {
        expiryDate,
        status: today <= expiryDate ? 'Active' : 'Expired'
      }
    }

    const warranty = calculateWarranty(
      product.purchaseDate,
      product.warrantyMonths
    )

    const ownershipHistory = []

    if (acceptedTransfers.length > 0) {
      const firstTransfer = acceptedTransfers[0]
      const originalOwner = await User.findOne({
        id: firstTransfer.fromUserId
      }).lean()

      ownershipHistory.push({
        event: 'Original Registration',
        ownerName:
          originalOwner?.name ||
          product.ownershipHistory?.[0]?.ownerName ||
          'Original Owner',
        date:
          product.createdAt ||
          product.ownershipHistory?.[0]?.date ||
          firstTransfer.createdAt ||
          null
      })

      for (const transfer of acceptedTransfers) {
        const fromOwner = await User.findOne({ id: transfer.fromUserId }).lean()
        const toOwner = await User.findOne({ id: transfer.toUserId }).lean()

        ownershipHistory.push({
          event: 'Ownership Transferred',
          fromOwnerName: fromOwner?.name || 'Previous Owner',
          toOwnerName: toOwner?.name || 'New Owner',
          date: transfer.acceptedAt || transfer.createdAt || null
        })
      }
    } else {
      const originalRecord = product.ownershipHistory?.[0]

      ownershipHistory.push({
        event: 'Original Registration',
        ownerName:
          originalRecord?.ownerName ||
          currentOwner?.name ||
          'Product Owner',
        date:
          originalRecord?.date ||
          product.createdAt ||
          null
      })
    }

    const prices = getProductPrices(product)

    res.json({
      verified: true,
      message: 'Product successfully verified by ElectroProof',
      product: {
        id: product._id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        serialNumber: maskedSerial,
        purchaseDate: product.purchaseDate || null,
        warrantyMonths: Number(product.warrantyMonths || 0),
        image: product.image || null,
        ...prices
      },
      currentOwner: currentOwner?.name || 'Owner information unavailable',
      warranty: {
        expiryDate: warranty.expiryDate,
        status: warranty.status
      },
      totalOwnershipRecords: ownershipHistory.length,
      ownershipHistory
    })
  } catch (error) {
    console.error('Public verification error:', error)
    res.status(500).json({
      verified: false,
      message: 'Unable to verify product at this time'
    })
  }
})

// UPLOAD ERROR HANDLER
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Image must be smaller than 5 MB' })
  }

  if (error) {
    return res.status(400).json({ message: error.message || 'Upload failed' })
  }

  next()
})

async function startServer() {
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 10000
    })
    console.log('Connected to MongoDB:', mongoose.connection.name)

    await migrateLegacyJsonOnce()

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`ElectroProof Backend running on port ${PORT}`)
    })
  } catch (error) {
    console.error('MongoDB startup error:', error.message)
    process.exit(1)
  }
}

startServer()
