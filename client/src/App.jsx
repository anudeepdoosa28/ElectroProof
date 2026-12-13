
import { useState, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import Verify from './Verify'

const API = 'http://192.168.1.5:5000'
const FRONTEND = 'http://192.168.1.5:5173'

function formatPrice(value) {
  if (value === null || value === undefined || value === '') {
    return 'Not available'
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(value))
}

function App() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('electroproof_token'))
  const [authMode, setAuthMode] = useState('login')
  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  const [products, setProducts] = useState([])
  const [transfers, setTransfers] = useState([])
  const [transferEmails, setTransferEmails] = useState({})
  const [qrProductId, setQrProductId] = useState(null)

  const [ownershipHistory, setOwnershipHistory] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')

  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [category, setCategory] = useState('Mobile')
  const [serialNumber, setSerialNumber] = useState('')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [warrantyMonths, setWarrantyMonths] = useState('12')

  const [purchasePrice, setPurchasePrice] = useState('')
  const [resalePrice, setResalePrice] = useState('')
  const [condition, setCondition] = useState('Good')

  const [editingId, setEditingId] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function request(url, options = {}) {
    const isFormData = options.body instanceof FormData

    const response = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong')
    }

    return data
  }

  async function loadProducts() {
    try {
      setLoading(true)
      const data = await request('/api/products')

      setProducts(
        Array.isArray(data)
          ? data.filter(p => p && typeof p === 'object')
          : Array.isArray(data.products)
            ? data.products.filter(p => p && typeof p === 'object')
            : []
      )
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadTransfers() {
    try {
      const data = await request('/api/transfers/incoming')
      setTransfers(Array.isArray(data) ? data.filter(Boolean) : [])
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function viewOwnershipHistory(product) {
    setOwnershipHistory(null)
    setHistoryError('')
    setHistoryLoading(true)

    try {
      const data = await request(`/api/products/${product._id}/history`)

      const history = Array.isArray(data)
        ? data
        : Array.isArray(data.history)
          ? data.history
          : []

      const lastRecord = history[history.length - 1]

      setOwnershipHistory({
        product: data.product || product,
        currentOwner:
          data.currentOwner ||
          lastRecord?.toOwnerName ||
          lastRecord?.ownerName ||
          'Not available',
        currentOwnerEmail:
          data.currentOwnerEmail ||
          lastRecord?.toEmail ||
          lastRecord?.ownerEmail ||
          '',
        totalOwnershipRecords:
          data.totalOwnershipRecords ?? history.length,
        history
      })
    } catch (error) {
      setHistoryError(error.message)
    } finally {
      setHistoryLoading(false)
    }
  }

  function closeOwnershipHistory() {
    setOwnershipHistory(null)
    setHistoryError('')
    setHistoryLoading(false)
  }

  useEffect(() => {
    if (user) {
      loadProducts()
      loadTransfers()
    }
  }, [user])

  async function handleAuth(e) {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    try {
      const endpoint = authMode === 'register'
        ? '/api/auth/register'
        : '/api/auth/login'

      const body = authMode === 'register'
        ? { name: authName, email: authEmail, password: authPassword }
        : { email: authEmail, password: authPassword }

      const response = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed')
      }

      localStorage.setItem('electroproof_token', data.token)
      setToken(data.token)
      setUser(data.user)
      setAuthPassword('')
    } catch (error) {
      setAuthError(error.message)
    } finally {
      setAuthLoading(false)
    }
  }

  function logout() {
    localStorage.removeItem('electroproof_token')
    setToken(null)
    setUser(null)
    setProducts([])
    setTransfers([])
    setQrProductId(null)
    closeOwnershipHistory()
    resetForm()
  }

  function resetForm() {
    setName('')
    setBrand('')
    setCategory('Mobile')
    setSerialNumber('')
    setPurchaseDate('')
    setWarrantyMonths('12')
    setPurchasePrice('')
    setResalePrice('')
    setCondition('Good')
    setEditingId(null)
    setImageFile(null)
    setImagePreview('')
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!name || !brand || !serialNumber || !purchaseDate) {
      setMessage('Please fill all product fields')
      return
    }

    if (
      purchasePrice === '' ||
      !Number.isFinite(Number(purchasePrice)) ||
      Number(purchasePrice) <= 0
    ) {
      setMessage('Please enter a valid purchase price greater than zero')
      return
    }

    if (
      resalePrice !== '' &&
      (!Number.isFinite(Number(resalePrice)) || Number(resalePrice) <= 0)
    ) {
      setMessage('Resale price must be greater than zero, or leave it empty')
      return
    }

    const formData = new FormData()

    formData.append('name', name)
    formData.append('brand', brand)
    formData.append('category', category)
    formData.append('serialNumber', serialNumber)
    formData.append('purchaseDate', purchaseDate)
    formData.append('warrantyMonths', warrantyMonths)
    formData.append('purchasePrice', purchasePrice)
    formData.append('resalePrice', resalePrice)
    formData.append('condition', condition)

    if (imageFile) {
      formData.append('image', imageFile)
    }

    try {
      if (editingId) {
        await request(`/api/products/${editingId}`, {
          method: 'PUT',
          body: formData
        })
        setMessage('Product updated successfully!')
      } else {
        await request('/api/products', {
          method: 'POST',
          body: formData
        })
        setMessage('Product registered successfully!')
      }

      resetForm()
      await loadProducts()
    } catch (error) {
      setMessage(error.message)
    }
  }

  function editProduct(product) {
    setName(product.name || '')
    setBrand(product.brand || '')
    setCategory(product.category || 'Mobile')
    setSerialNumber(product.serialNumber || '')
    setPurchaseDate(product.purchaseDate || '')
    setWarrantyMonths(String(product.warrantyMonths || 12))

    setPurchasePrice(
      product.purchasePrice !== undefined && product.purchasePrice !== null
        ? String(product.purchasePrice)
        : ''
    )

    setResalePrice(
      product.resalePrice !== undefined && product.resalePrice !== null
        ? String(product.resalePrice)
        : ''
    )

    setCondition(product.condition || 'Good')
    setEditingId(product._id)
    setImageFile(null)

    const existingImage = product.image || product.imageUrl || ''

    setImagePreview(
      existingImage.startsWith('http')
        ? existingImage
        : existingImage
          ? `${API}${existingImage}`
          : ''
    )

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function deleteProduct(id) {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return
    }

    try {
      await request(`/api/products/${id}`, { method: 'DELETE' })
      setMessage('Product deleted successfully!')
      await loadProducts()
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function sendTransfer(product) {
    const recipientEmail = transferEmails[product._id] || ''

    if (!recipientEmail.trim()) {
      setMessage('Enter the recipient registered email address')
      return
    }

    try {
      const result = await request('/api/transfers', {
        method: 'POST',
        body: JSON.stringify({
          productId: product._id,
          recipientEmail
        })
      })

      setMessage(result.message)

      setTransferEmails(previous => ({
        ...previous,
        [product._id]: ''
      }))
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function respondToTransfer(id, action) {
    try {
      const result = await request(`/api/transfers/${id}/${action}`, {
        method: 'POST'
      })

      setMessage(result.message)
      await loadProducts()
      await loadTransfers()
    } catch (error) {
      setMessage(error.message)
    }
  }

  function getWarrantyStatus(product) {
    if (!product || !product.purchaseDate) return 'Unknown'

    const purchase = new Date(product.purchaseDate)
    if (Number.isNaN(purchase.getTime())) return 'Unknown'

    const expiry = new Date(purchase)
    expiry.setMonth(expiry.getMonth() + Number(product.warrantyMonths || 12))

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const daysLeft = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24))

    if (daysLeft < 0) return 'Expired'
    if (daysLeft <= 30) return 'Expiring Soon'
    return 'Active'
  }

  function getImageUrl(product) {
    const image = product.image || product.imageUrl || ''
    if (!image) return ''
    return image.startsWith('http') ? image : `${API}${image}`
  }

  const safeProducts = products.filter(
    product => product && typeof product === 'object'
  )

  const filteredProducts = safeProducts.filter(product => {
    const status = getWarrantyStatus(product)

    const matchesSearch = [
      product.name,
      product.brand,
      product.serialNumber
    ].some(value =>
      String(value || '').toLowerCase().includes(search.toLowerCase())
    )

    return matchesSearch && (filter === 'All' || status === filter)
  })

  const activeCount = safeProducts.filter(
    p => getWarrantyStatus(p) === 'Active'
  ).length

  const expiringCount = safeProducts.filter(
    p => getWarrantyStatus(p) === 'Expiring Soon'
  ).length

  const expiredCount = safeProducts.filter(
    p => getWarrantyStatus(p) === 'Expired'
  ).length

  if (window.location.pathname.startsWith('/verify/')) {
    return <Verify />
  }

  if (!user) {
    return (
      <div style={styles.authPage}>
        <form onSubmit={handleAuth} style={styles.authCard}>
          <h1 style={styles.authLogo}>ElectroProof</h1>
          <p style={styles.subtitle}>
            Digital Product Ownership & Warranty Management
          </p>

          <h2>
            {authMode === 'login' ? 'Welcome Back' : 'Create Your Account'}
          </h2>

          {authMode === 'register' && (
            <input
              style={styles.input}
              placeholder="Full Name"
              value={authName}
              onChange={e => setAuthName(e.target.value)}
              required
            />
          )}

          <input
            style={styles.input}
            type="email"
            placeholder="Email Address"
            value={authEmail}
            onChange={e => setAuthEmail(e.target.value)}
            required
          />

          <input
            style={styles.input}
            type="password"
            placeholder="Password (minimum 6 characters)"
            value={authPassword}
            onChange={e => setAuthPassword(e.target.value)}
            minLength={6}
            required
          />

          {authError && <p style={styles.error}>{authError}</p>}

          <button style={styles.primaryButton} disabled={authLoading}>
            {authLoading
              ? 'Please wait...'
              : authMode === 'login'
                ? 'Login'
                : 'Register'}
          </button>

          <p style={styles.switchText}>
            {authMode === 'login'
              ? "Don't have an account?"
              : 'Already have an account?'}

            <button
              type="button"
              style={styles.linkButton}
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login')
                setAuthError('')
              }}
            >
              {authMode === 'login' ? ' Register' : ' Login'}
            </button>
          </p>
        </form>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.headerLogo}>ElectroProof</h1>
          <p style={styles.headerSubtitle}>
            Digital Ownership Management
          </p>
        </div>

        <div style={styles.userArea}>
          <span>
            Welcome, <strong>{user.name}</strong>
          </span>
          <button onClick={logout} style={styles.logoutButton}>
            Logout
          </button>
        </div>
      </header>

      <main style={styles.main}>
        <h2>My Dashboard</h2>

        <p style={styles.subtitle}>
          Manage your registered electronics, warranties and product values.
        </p>

        {message && (
          <div style={styles.message}>
            {message}
            <button
              onClick={() => setMessage('')}
              style={styles.closeButton}
            >
              ×
            </button>
          </div>
        )}

        <div style={styles.stats}>
          {[
            ['Total Products', products.length],
            ['Active Warranties', activeCount],
            ['Expiring Soon', expiringCount],
            ['Expired', expiredCount]
          ].map(([label, value]) => (
            <div key={label} style={styles.statCard}>
              <h3>{label}</h3>
              <p>{value}</p>
            </div>
          ))}
        </div>

        <section style={styles.formCard}>
          <h2>
            {editingId ? 'Update Product' : 'Register New Product'}
          </h2>

          <form onSubmit={handleSubmit} style={styles.productForm}>
            <input
              style={styles.input}
              placeholder="Product Name"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />

            <input
              style={styles.input}
              placeholder="Brand"
              value={brand}
              onChange={e => setBrand(e.target.value)}
              required
            />

            <select
              style={styles.input}
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              {[
                'Mobile',
                'Laptop',
                'TV',
                'Refrigerator',
                'AC',
                'Washing Machine',
                'Other'
              ].map(item => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <input
              style={styles.input}
              placeholder="Serial Number"
              value={serialNumber}
              onChange={e => setSerialNumber(e.target.value)}
              required
            />

            <label style={styles.fieldLabel}>Purchase Date</label>

            <input
              style={styles.input}
              type="date"
              value={purchaseDate}
              onChange={e => setPurchaseDate(e.target.value)}
              required
            />

            <input
              style={styles.input}
              type="number"
              min="1"
              max="120"
              placeholder="Warranty in months"
              value={warrantyMonths}
              onChange={e => setWarrantyMonths(e.target.value)}
              required
            />

            <div style={styles.priceSection}>
              <h3 style={styles.priceHeading}>Product Price Details</h3>

              <label style={styles.fieldLabel}>
                Original Purchase Price (₹)
              </label>

              <input
                style={styles.input}
                type="number"
                min="1"
                step="0.01"
                placeholder="Example: 50000"
                value={purchasePrice}
                onChange={e => setPurchasePrice(e.target.value)}
                required
              />

              <label style={styles.fieldLabel}>
                Current Resale Price (₹) — Optional
              </label>

              <input
                style={styles.input}
                type="number"
                min="1"
                step="0.01"
                placeholder="Example: 35000"
                value={resalePrice}
                onChange={e => setResalePrice(e.target.value)}
              />

              <label style={styles.fieldLabel}>
                Current Product Condition
              </label>

              <select
                style={styles.input}
                value={condition}
                onChange={e => setCondition(e.target.value)}
              >
                {['Excellent', 'Good', 'Fair', 'Poor'].map(item => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>

              <p style={styles.priceNote}>
                The estimated market value is calculated automatically using
                the purchase price, product age, category and condition.
                This is an indicative demo estimate, not a live market price.
              </p>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={styles.fieldLabel}>
                Product Image (JPG, PNG or WEBP — maximum 5 MB)
              </label>

              <input
                style={styles.input}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={e => {
                  const file = e.target.files[0]
                  if (!file) return

                  if (file.size > 5 * 1024 * 1024) {
                    setMessage('Image must be smaller than 5 MB')
                    e.target.value = ''
                    return
                  }

                  setImageFile(file)
                  setImagePreview(URL.createObjectURL(file))
                }}
              />

              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Product preview"
                  style={styles.previewImage}
                />
              )}
            </div>

            <button style={styles.primaryButton}>
              {editingId ? 'Update Product' : 'Register Product'}
            </button>

            {editingId && (
              <button
                type="button"
                style={styles.cancelButton}
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            )}
          </form>
        </section>

        <section style={styles.transferSection}>
          <h2>Incoming Ownership Requests</h2>

          {transfers.length === 0 && (
            <p style={styles.empty}>No pending transfer requests.</p>
          )}

          {transfers.map(transfer => (
            <div key={transfer.id} style={styles.transferCard}>
              <div>
                <h3>{transfer.productName}</h3>
                <p>From: {transfer.fromEmail}</p>
                <p>Status: <strong>Pending</strong></p>
              </div>

              <div style={styles.actions}>
                <button
                  style={styles.acceptButton}
                  onClick={() => respondToTransfer(transfer.id, 'accept')}
                >
                  Accept
                </button>

                <button
                  style={styles.deleteButton}
                  onClick={() => respondToTransfer(transfer.id, 'reject')}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </section>

        <section style={styles.listSection}>
          <h2>My Registered Products</h2>

          <div style={styles.filters}>
            <input
              style={styles.input}
              placeholder="Search name, brand or serial number"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <select
              style={styles.input}
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              {['All', 'Active', 'Expiring Soon', 'Expired'].map(item => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>

          {loading && <p>Loading products...</p>}

          {!loading && filteredProducts.length === 0 && (
            <p style={styles.empty}>
              No products found. Register your first product above.
            </p>
          )}

          <div style={styles.productGrid}>
            {filteredProducts.map(product => {
              const status = getWarrantyStatus(product)
              const imageUrl = getImageUrl(product)

              return (
                <article key={product._id} style={styles.productCard}>
                  {imageUrl && (
                    <div style={styles.productImageContainer}>
                      <img
                        src={imageUrl}
                        alt={product.name}
                        style={styles.productImage}
                        onError={e => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    </div>
                  )}

                  <h3>{product.name}</h3>
                  <p><strong>Brand:</strong> {product.brand}</p>
                  <p><strong>Category:</strong> {product.category}</p>
                  <p><strong>Serial Number:</strong> {product.serialNumber}</p>
                  <p><strong>Purchase Date:</strong> {product.purchaseDate}</p>
                  <p><strong>Warranty:</strong> {product.warrantyMonths} months</p>

                  <div style={styles.productPriceBox}>
                    <h4>Product Value Details</h4>

                    <p>
                      <strong>Purchase Price:</strong>{' '}
                      {formatPrice(product.purchasePrice)}
                    </p>

                    <p>
                      <strong>Current Resale Price:</strong>{' '}
                      {formatPrice(product.resalePrice)}
                    </p>

                    <p>
                      <strong>Condition:</strong>{' '}
                      {product.condition || 'Good'}
                    </p>

                    <div style={styles.estimatedPrice}>
                      <span>Estimated Market Value</span>
                      <strong>
                        {formatPrice(product.estimatedMarketPrice)}
                      </strong>
                    </div>

                    <small style={styles.priceDisclaimer}>
                      Indicative estimate based on depreciation. Not a live
                      marketplace quotation.
                    </small>
                  </div>

                  <p>
                    <strong>Status:</strong>{' '}
                    <span style={{
                      ...styles.status,
                      background: status === 'Active'
                        ? '#dcfce7'
                        : status === 'Expiring Soon'
                          ? '#fef3c7'
                          : '#fee2e2',
                      color: status === 'Active'
                        ? '#166534'
                        : status === 'Expiring Soon'
                          ? '#92400e'
                          : '#991b1b'
                    }}>
                      {status}
                    </span>
                  </p>

                  <div style={styles.historyBox}>
                    <button
                      style={styles.historyButton}
                      onClick={() => viewOwnershipHistory(product)}
                    >
                      View Ownership History
                    </button>
                  </div>

                  <div style={styles.qrBox}>
                    <button
                      style={styles.qrButton}
                      onClick={() =>
                        setQrProductId(
                          qrProductId === product._id ? null : product._id
                        )
                      }
                    >
                      {qrProductId === product._id
                        ? 'Hide QR Code'
                        : 'Show QR Code'}
                    </button>

                    {qrProductId === product._id && (
                      <div style={styles.qrDisplay}>
                        <QRCodeSVG
                          value={`${FRONTEND}/verify/${product._id}`}
                          size={180}
                          level="M"
                        />
                        <p><strong>{product.name}</strong></p>
                        <p>Scan to verify product registration</p>
                        <small>ElectroProof Product Verification</small>
                      </div>
                    )}
                  </div>

                  <div style={styles.actions}>
                    <button
                      style={styles.editButton}
                      onClick={() => editProduct(product)}
                    >
                      Edit
                    </button>

                    <button
                      style={styles.deleteButton}
                      onClick={() => deleteProduct(product._id)}
                    >
                      Delete
                    </button>
                  </div>

                  <div style={styles.transferBox}>
                    <h4>Transfer Ownership</h4>

                    <input
                      style={styles.input}
                      type="email"
                      placeholder="Recipient's registered email"
                      value={transferEmails[product._id] || ''}
                      onChange={e =>
                        setTransferEmails(previous => ({
                          ...previous,
                          [product._id]: e.target.value
                        }))
                      }
                    />

                    <button
                      style={styles.transferButton}
                      onClick={() => sendTransfer(product)}
                    >
                      Send Transfer Request
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </main>

      {(historyLoading || historyError || ownershipHistory) && (
        <div style={styles.modalOverlay}>
          <div style={styles.historyModal}>
            <button
              style={styles.modalClose}
              onClick={closeOwnershipHistory}
            >
              ×
            </button>

            <h2>Product Ownership History</h2>
            <p style={styles.subtitle}>ElectroProof ownership records</p>

            {historyLoading && <p>Loading ownership history...</p>}
            {historyError && <p style={styles.error}>{historyError}</p>}

            {ownershipHistory?.product && (
              <>
                <div style={styles.historyProduct}>
                  <h3>{ownershipHistory.product.name}</h3>
                  <p>Brand: {ownershipHistory.product.brand}</p>

                  <p>
                    Current Owner:{' '}
                    <strong>
                      {ownershipHistory.currentOwner || 'Not available'}
                    </strong>
                  </p>

                  {ownershipHistory.currentOwnerEmail && (
                    <p>Email: {ownershipHistory.currentOwnerEmail}</p>
                  )}

                  <p>
                    Ownership Records:{' '}
                    <strong>
                      {ownershipHistory.totalOwnershipRecords ??
                        ownershipHistory.history?.length ?? 0}
                    </strong>
                  </p>

                  {ownershipHistory.product.purchasePrice !== undefined && (
                    <p>
                      Purchase Price:{' '}
                      {formatPrice(ownershipHistory.product.purchasePrice)}
                    </p>
                  )}

                  {ownershipHistory.product.estimatedMarketPrice !== undefined && (
                    <p>
                      Estimated Market Value:{' '}
                      {formatPrice(
                        ownershipHistory.product.estimatedMarketPrice
                      )}
                    </p>
                  )}
                </div>

                <h3>Ownership Timeline</h3>

                <div style={styles.timeline}>
                  {(ownershipHistory.history || []).map((item, index) => (
                    <div
                      key={`${item.date}-${index}`}
                      style={styles.timelineItem}
                    >
                      <div style={styles.timelineDot}>✓</div>

                      <div style={styles.timelineContent}>
                        <strong>
                          {item.event === 'Product Registered' ||
                          item.event === 'Original Registration'
                            ? 'Original Product Registration'
                            : 'Ownership Transferred'}
                        </strong>

                        {item.event === 'Product Registered' ||
                        item.event === 'Original Registration' ? (
                          <>
                            <p>Registered by: {item.ownerName}</p>
                            {item.ownerEmail && <p>Email: {item.ownerEmail}</p>}
                          </>
                        ) : (
                          <>
                            <p>Previous Owner: {item.fromOwnerName}</p>
                            {item.fromEmail && <p>Email: {item.fromEmail}</p>}
                            <p>New Owner: {item.toOwnerName}</p>
                            {item.toEmail && <p>Email: {item.toEmail}</p>}
                          </>
                        )}

                        <small>
                          {item.date
                            ? new Date(item.date).toLocaleString()
                            : 'Registration date not available'}
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <footer style={styles.footer}>
        ElectroProof © 2026 | Digital Product Ownership Management
      </footer>
    </div>
  )
}

const styles = {
  authPage: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: '#eef2ff',
    padding: 20,
    fontFamily: 'Arial, sans-serif'
  },

  authCard: {
    background: 'white',
    padding: 35,
    borderRadius: 14,
    width: '100%',
    maxWidth: 420,
    boxShadow: '0 5px 25px rgba(0,0,0,0.08)'
  },

  authLogo: { margin: 0, color: '#2563eb', fontSize: 28 },

  page: {
    minHeight: '100vh',
    background: '#f4f6fb',
    fontFamily: 'Arial, sans-serif',
    color: '#172033'
  },

  header: {
    background: '#172554',
    color: 'white',
    padding: '18px 6%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15
  },

  headerLogo: { margin: 0, color: 'white', fontSize: 28 },
  subtitle: { color: '#64748b', marginTop: 5 },
  headerSubtitle: { margin: '5px 0 0', color: '#cbd5e1' },

  userArea: {
    display: 'flex',
    alignItems: 'center',
    gap: 18,
    flexWrap: 'wrap'
  },

  logoutButton: {
    background: '#ef4444',
    color: 'white',
    border: 0,
    padding: '10px 18px',
    borderRadius: 7,
    cursor: 'pointer'
  },

  main: { maxWidth: 1150, margin: 'auto', padding: 25 },

  stats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: 15,
    margin: '25px 0'
  },

  statCard: {
    background: 'white',
    padding: 20,
    borderRadius: 10,
    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
  },

  formCard: {
    background: 'white',
    padding: 25,
    borderRadius: 10,
    marginBottom: 30
  },

  productForm: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 12
  },

  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: 12,
    border: '1px solid #cbd5e1',
    borderRadius: 7,
    fontSize: 14,
    background: 'white'
  },

  fieldLabel: {
    display: 'block',
    alignSelf: 'center',
    color: '#475569',
    marginBottom: 8
  },

  priceSection: {
    gridColumn: '1 / -1',
    background: '#f8fafc',
    border: '1px solid #dbeafe',
    borderRadius: 9,
    padding: 18,
    display: 'flex',
    flexDirection: 'column',
    gap: 10
  },

  priceHeading: {
    margin: '0 0 5px',
    color: '#172554'
  },

  priceNote: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 1.5,
    margin: '5px 0 0'
  },

  productPriceBox: {
    background: '#f8fafc',
    border: '1px solid #dbeafe',
    borderRadius: 8,
    padding: 13,
    margin: '15px 0',
    lineHeight: 1.5
  },

  estimatedPrice: {
    background: '#dbeafe',
    color: '#1e3a8a',
    padding: 12,
    borderRadius: 7,
    marginTop: 10,
    display: 'flex',
    flexDirection: 'column',
    gap: 5
  },

  priceDisclaimer: {
    display: 'block',
    color: '#64748b',
    fontSize: 11,
    lineHeight: 1.5,
    marginTop: 8
  },

  primaryButton: {
    background: '#2563eb',
    color: 'white',
    border: 0,
    padding: 13,
    borderRadius: 7,
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: 15
  },

  cancelButton: {
    background: '#64748b',
    color: 'white',
    border: 0,
    padding: 13,
    borderRadius: 7,
    cursor: 'pointer'
  },

  switchText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#475569'
  },

  linkButton: {
    border: 0,
    background: 'none',
    color: '#2563eb',
    cursor: 'pointer',
    fontWeight: 'bold'
  },

  error: {
    color: '#dc2626',
    background: '#fee2e2',
    padding: 10,
    borderRadius: 6
  },

  message: {
    background: '#dbeafe',
    color: '#1e40af',
    padding: 12,
    borderRadius: 7,
    margin: '15px 0'
  },

  closeButton: {
    float: 'right',
    border: 0,
    background: 'none',
    cursor: 'pointer'
  },

  transferSection: {
    background: 'white',
    padding: 22,
    borderRadius: 10,
    marginBottom: 30
  },

  transferCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    border: '1px solid #e2e8f0',
    padding: 15,
    borderRadius: 8,
    marginTop: 12
  },

  transferBox: {
    borderTop: '1px solid #e2e8f0',
    marginTop: 18,
    paddingTop: 12
  },

  transferButton: {
    width: '100%',
    marginTop: 9,
    background: '#7c3aed',
    color: 'white',
    border: 0,
    padding: 11,
    borderRadius: 6,
    cursor: 'pointer'
  },

  acceptButton: {
    background: '#16a34a',
    color: 'white',
    border: 0,
    padding: '9px 18px',
    borderRadius: 6,
    cursor: 'pointer'
  },

  listSection: { marginTop: 30 },

  filters: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: 12,
    margin: '15px 0'
  },

  productGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: 15
  },

  productCard: {
    background: 'white',
    padding: 20,
    borderRadius: 10,
    boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
    minWidth: 0
  },

  productImageContainer: {
    width: '100%',
    height: 230,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    background: '#f8fafc',
    borderRadius: 8,
    marginBottom: 12
  },

  productImage: {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    display: 'block'
  },

  previewImage: {
    width: '100%',
    maxWidth: 250,
    height: 180,
    objectFit: 'contain',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    marginTop: 10,
    display: 'block'
  },

  status: {
    padding: '4px 9px',
    borderRadius: 20,
    fontSize: 12
  },

  actions: {
    display: 'flex',
    gap: 10,
    marginTop: 15
  },

  editButton: {
    background: '#2563eb',
    color: 'white',
    border: 0,
    padding: '9px 18px',
    borderRadius: 6,
    cursor: 'pointer'
  },

  deleteButton: {
    background: '#dc2626',
    color: 'white',
    border: 0,
    padding: '9px 18px',
    borderRadius: 6,
    cursor: 'pointer'
  },

  empty: {
    background: '#f8fafc',
    padding: 18,
    borderRadius: 8,
    color: '#64748b'
  },

  footer: {
    textAlign: 'center',
    padding: 25,
    color: '#64748b'
  },

  qrBox: {
    borderTop: '1px solid #e2e8f0',
    marginTop: 15,
    paddingTop: 12
  },

  qrButton: {
    width: '100%',
    background: '#0f766e',
    color: 'white',
    border: 0,
    padding: 11,
    borderRadius: 6,
    cursor: 'pointer',
    fontWeight: 'bold'
  },

  qrDisplay: {
    marginTop: 15,
    padding: 18,
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: 5
  },

  historyBox: { marginTop: 15 },

  historyButton: {
    width: '100%',
    background: '#172554',
    color: 'white',
    border: 0,
    padding: 11,
    borderRadius: 6,
    cursor: 'pointer',
    fontWeight: 'bold'
  },

  modalOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.65)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
    zIndex: 1000
  },

  historyModal: {
    position: 'relative',
    background: 'white',
    width: '100%',
    maxWidth: 550,
    maxHeight: '85vh',
    overflowY: 'auto',
    padding: 25,
    borderRadius: 14,
    boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
  },

  modalClose: {
    position: 'absolute',
    top: 12,
    right: 16,
    background: 'none',
    border: 0,
    fontSize: 28,
    cursor: 'pointer',
    color: '#475569'
  },

  historyProduct: {
    background: '#f1f5f9',
    padding: 16,
    borderRadius: 9,
    margin: '20px 0'
  },

  timeline: {
    borderLeft: '2px solid #cbd5e1',
    marginLeft: 10,
    paddingLeft: 20
  },

  timelineItem: {
    position: 'relative',
    paddingBottom: 25
  },

  timelineDot: {
    position: 'absolute',
    left: -32,
    top: 0,
    width: 22,
    height: 22,
    borderRadius: '50%',
    background: '#16a34a',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 13,
    fontWeight: 'bold'
  },

  timelineContent: {
    background: '#f8fafc',
    padding: 14,
    borderRadius: 8,
    lineHeight: 1.6
  }
}

export default App
