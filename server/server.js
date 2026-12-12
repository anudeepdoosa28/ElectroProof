
require('dotenv').config()

const express = require('express')
const cors = require('cors')
const fs = require('fs')
const path = require('path')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const multer = require('multer')
const { randomUUID } = require('crypto')

const app = express()
const PORT = process.env.PORT || 5000
const JWT_SECRET = process.env.JWT_SECRET || 'electroproof-local-demo-secret'

app.use(cors())
app.use(express.json())

const dataFolder = path.join(__dirname, 'data')
const uploadFolder = path.join(__dirname, 'uploads')
const usersFile = path.join(dataFolder, 'users.json')
const productsFile = path.join(dataFolder, 'products.json')
const transfersFile = path.join(dataFolder, 'transfers.json')

for (const folder of [dataFolder, uploadFolder]) {
  if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true })
}

for (const file of [usersFile, productsFile, transfersFile]) {
  if (!fs.existsSync(file)) fs.writeFileSync(file, '[]')
}

function readData(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function saveData(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
}

app.use('/uploads', express.static(uploadFolder))

// PRICE ESTIMATION
// This is a demo depreciation model, not a live marketplace price feed.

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

    const users = readData(usersFile)
    const normalizedEmail = email.trim().toLowerCase()

    if (users.find(u => u.email === normalizedEmail)) {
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

    users.push(user)
    saveData(usersFile, users)

    res.status(201).json({
      token: createToken(user),
      user: { id: user.id, name: user.name, email: user.email }
    })
  } catch (error) {
    console.error(error)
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

    const user = readData(usersFile).find(
      u => u.email === email.trim().toLowerCase()
    )

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    res.json({
      token: createToken(user),
      user: { id: user.id, name: user.name, email: user.email }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Login failed' })
  }
})

// CURRENT USER
app.get('/api/auth/me', authenticate, (req, res) => {
  const user = readData(usersFile).find(u => u.id === req.user.id)

  if (!user) return res.status(404).json({ message: 'User not found' })

  res.json({ id: user.id, name: user.name, email: user.email })
})

// GET MY PRODUCTS
app.get('/api/products', authenticate, (req, res) => {
  const products = readData(productsFile)
    .filter(p => p.userId === req.user.id)
    .map(p => ({ ...p, ...getProductPrices(p) }))

  res.json(products)
})

// ADD PRODUCT WITH IMAGE AND PRICE DETAILS
app.post('/api/products', authenticate, upload.single('image'), (req, res) => {
  try {
    const products = readData(productsFile)
    const users = readData(usersFile)
    const owner = users.find(u => u.id === req.user.id)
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

    products.push(product)
    saveData(productsFile, products)

    res.status(201).json(product)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Product registration failed' })
  }
})

// UPDATE PRODUCT; OLD IMAGE IS KEPT IF NO NEW IMAGE IS SELECTED
app.put('/api/products/:id', authenticate, upload.single('image'), (req, res) => {
  try {
    const products = readData(productsFile)
    const index = products.findIndex(
      p => p._id === req.params.id && p.userId === req.user.id
    )

    if (index === -1) {
      return res.status(404).json({ message: 'Product not found' })
    }

    const old = products[index]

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

    products[index] = {
      ...old,
      ...req.body,
      _id: old._id,
      userId: old.userId,
      purchasePrice,
      resalePrice,
      condition: req.body.condition || old.condition || 'Good',
      warrantyMonths: Number(req.body.warrantyMonths || old.warrantyMonths || 12),
      image: req.file ? `/uploads/${req.file.filename}` : (old.image || null),
      ownershipHistory: old.ownershipHistory
    }

    products[index].estimatedMarketPrice = calculateEstimatedMarketPrice(
      products[index].purchasePrice,
      products[index].purchaseDate,
      products[index].category,
      products[index].condition
    )

    saveData(productsFile, products)
    res.json(products[index])
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Product update failed' })
  }
})

// DELETE PRODUCT
app.delete('/api/products/:id', authenticate, (req, res) => {
  const products = readData(productsFile)
  const product = products.find(
    p => p._id === req.params.id && p.userId === req.user.id
  )

  if (!product) {
    return res.status(404).json({ message: 'Product not found' })
  }

  saveData(productsFile, products.filter(p => p._id !== req.params.id))

  if (product.image) {
    const imagePath = path.join(uploadFolder, path.basename(product.image))
    if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath)
  }

  res.json({ message: 'Product deleted successfully' })
})

// SEND TRANSFER REQUEST
app.post('/api/transfers', authenticate, (req, res) => {
  const { productId, recipientEmail } = req.body

  if (!productId || !recipientEmail) {
    return res.status(400).json({
      message: 'Product and recipient email are required'
    })
  }

  const products = readData(productsFile)
  const users = readData(usersFile)
  const transfers = readData(transfersFile)

  const product = products.find(
    p => p._id === productId && p.userId === req.user.id
  )

  if (!product) {
    return res.status(404).json({ message: 'Your product was not found' })
  }

  const recipient = users.find(
    u => u.email === recipientEmail.trim().toLowerCase()
  )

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

  if (transfers.some(t => t.productId === productId && t.status === 'Pending')) {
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

  transfers.push(transfer)
  saveData(transfersFile, transfers)

  res.status(201).json({
    message: 'Ownership transfer request sent successfully',
    transfer
  })
})

// INCOMING TRANSFERS
app.get('/api/transfers/incoming', authenticate, (req, res) => {
  res.json(readData(transfersFile).filter(
    t => t.toUserId === req.user.id && t.status === 'Pending'
  ))
})

// ACCEPT TRANSFER
app.post('/api/transfers/:id/accept', authenticate, (req, res) => {
  const transfers = readData(transfersFile)
  const products = readData(productsFile)
  const users = readData(usersFile)

  const transfer = transfers.find(
    t => t.id === req.params.id &&
      t.toUserId === req.user.id &&
      t.status === 'Pending'
  )

  if (!transfer) {
    return res.status(404).json({ message: 'Pending transfer request not found' })
  }

  const product = products.find(
    p => p._id === transfer.productId && p.userId === transfer.fromUserId
  )

  if (!product) {
    return res.status(409).json({
      message: 'Product is no longer owned by the sender. Transfer cancelled.'
    })
  }

  const previousOwner = users.find(u => u.id === transfer.fromUserId)
  const newOwner = users.find(u => u.id === transfer.toUserId)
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
  transfer.status = 'Accepted'
  transfer.acceptedAt = now

  saveData(productsFile, products)
  saveData(transfersFile, transfers)

  res.json({
    message: 'Product ownership transferred successfully',
    product: { ...product, ...getProductPrices(product) }
  })
})

// REJECT TRANSFER
app.post('/api/transfers/:id/reject', authenticate, (req, res) => {
  const transfers = readData(transfersFile)

  const transfer = transfers.find(
    t => t.id === req.params.id &&
      t.toUserId === req.user.id &&
      t.status === 'Pending'
  )

  if (!transfer) {
    return res.status(404).json({ message: 'Pending transfer request not found' })
  }

  transfer.status = 'Rejected'
  saveData(transfersFile, transfers)
  res.json({ message: 'Transfer request rejected' })
})

// OWNERSHIP HISTORY
app.get('/api/products/:id/history', authenticate, (req, res) => {
  try {
    const products = readData(productsFile)
    const users = readData(usersFile)
    const transfers = readData(transfersFile)

    const product = products.find(p => p._id === req.params.id)

    if (!product) return res.status(404).json({ message: 'Product not found' })

    if (product.userId !== req.user.id) {
      return res.status(403).json({
        message: 'Only the current owner can view this history'
      })
    }

    const accepted = transfers
      .filter(t => t.productId === product._id && t.status === 'Accepted')
      .sort((a, b) =>
        new Date(a.acceptedAt || a.createdAt) -
        new Date(b.acceptedAt || b.createdAt)
      )

    const history = []

    if (accepted.length) {
      const first = accepted[0]
      const original = users.find(u => u.id === first.fromUserId)

      history.push({
        event: 'Original Registration',
        ownerName: original?.name || 'Original Owner',
        ownerEmail: original?.email || first.fromEmail || '',
        date: product.createdAt || first.createdAt
      })

      accepted.forEach(t => {
        const from = users.find(u => u.id === t.fromUserId)
        const to = users.find(u => u.id === t.toUserId)

        history.push({
          event: 'Ownership Transferred',
          fromOwnerName: from?.name || 'Previous Owner',
          fromEmail: from?.email || t.fromEmail || '',
          toOwnerName: to?.name || 'New Owner',
          toEmail: to?.email || t.toEmail || '',
          date: t.acceptedAt || t.createdAt
        })
      })
    } else {
      const owner = users.find(u => u.id === product.userId)
      history.push({
        event: 'Original Registration',
        ownerName: owner?.name || 'Product Owner',
        ownerEmail: owner?.email || '',
        date: product.createdAt || null
      })
    }

    const currentOwner = users.find(u => u.id === product.userId)

    res.json({
      product: {
        id: product._id,
        name: product.name,
        brand: product.brand,
        ...getProductPrices(product)
      },
      currentOwner: currentOwner?.name || 'Current Owner',
      currentOwnerEmail: currentOwner?.email || '',
      totalOwnershipRecords: history.length,
      history
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Failed to load ownership history' })
  }
})

// PUBLIC QR VERIFICATION
app.get('/api/verify/:id', (req, res) => {
  try {
    const products = readData(productsFile)
    const users = readData(usersFile)
    const transfers = readData(transfersFile)

    const product = products.find(p => p._id === req.params.id)

    if (!product) {
      return res.status(404).json({
        verified: false,
        message: 'Product not found in ElectroProof'
      })
    }

    const currentOwner = users.find(u => u.id === product.userId)

    const serial = product.serialNumber || ''
    const maskedSerial =
      serial.length > 4 ? '******' + serial.slice(-4) : serial

    function calculateWarranty(purchaseDate, warrantyMonths) {
      if (!purchaseDate || !warrantyMonths) {
        return { expiryDate: null, status: 'Unknown' }
      }

      const match = String(purchaseDate).match(
        /^(\d{4})-(\d{2})-(\d{2})/
      )

      if (!match) {
        return { expiryDate: null, status: 'Unknown' }
      }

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

      const expiry = new Date(
        Date.UTC(expiryYear, expiryMonth, expiryDay)
      )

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

    const acceptedTransfers = transfers
      .filter(t =>
        t.productId === product._id &&
        t.status === 'Accepted'
      )
      .sort((a, b) =>
        new Date(a.acceptedAt || a.createdAt) -
        new Date(b.acceptedAt || b.createdAt)
      )

    const ownershipHistory = []

    if (acceptedTransfers.length > 0) {
      const firstTransfer = acceptedTransfers[0]
      const originalOwner = users.find(
        u => u.id === firstTransfer.fromUserId
      )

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

      acceptedTransfers.forEach(transfer => {
        const fromOwner = users.find(
          u => u.id === transfer.fromUserId
        )

        const toOwner = users.find(
          u => u.id === transfer.toUserId
        )

        ownershipHistory.push({
          event: 'Ownership Transferred',
          fromOwnerName: fromOwner?.name || 'Previous Owner',
          toOwnerName: toOwner?.name || 'New Owner',
          date: transfer.acceptedAt || transfer.createdAt || null
        })
      })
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

app.listen(PORT, '0.0.0.0', () => {
  console.log(`ElectroProof Backend running on port ${PORT}`)
})
