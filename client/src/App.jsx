
import { useState, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import Verify from './Verify'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const FRONTEND = window.location.origin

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
        <div style={styles.authVisual}>
          <div style={styles.authBrand}>
            <div style={styles.brandMark}>E</div>
            <span>ElectroProof</span>
          </div>

          <div style={styles.authVisualContent}>
            <span style={styles.eyebrow}>DIGITAL OWNERSHIP PLATFORM</span>
            <h1>Every product has a story. Keep its ownership secure.</h1>
            <p>
              Register electronics, track warranties and verify ownership
              through one simple platform.
            </p>

            <div style={styles.authFeatureList}>
              <div style={styles.authFeature}>
                <span style={styles.featureIcon}>✓</span>
                Secure product records
              </div>
              <div style={styles.authFeature}>
                <span style={styles.featureIcon}>✓</span>
                Warranty tracking
              </div>
              <div style={styles.authFeature}>
                <span style={styles.featureIcon}>✓</span>
                QR-based verification
              </div>
            </div>
          </div>

          <p style={styles.authCopyright}>© 2026 ElectroProof</p>
        </div>

        <div style={styles.authFormSide}>
          <form onSubmit={handleAuth} style={styles.authCard}>
            <div style={styles.mobileBrand}>
              <div style={styles.brandMark}>E</div>
              <strong>ElectroProof</strong>
            </div>

            <span style={styles.formEyebrow}>
              {authMode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}
            </span>

            <h2 style={styles.authHeading}>
              {authMode === 'login' ? 'Sign in to your account' : 'Create your account'}
            </h2>

            <p style={styles.authDescription}>
              {authMode === 'login'
                ? 'Enter your details to access your dashboard.'
                : 'Create an account to start managing your products.'}
            </p>

            {authMode === 'register' && (
              <label style={styles.authLabel}>
                Full name
                <input
                  style={styles.input}
                  placeholder="Enter your full name"
                  value={authName}
                  onChange={e => setAuthName(e.target.value)}
                  required
                />
              </label>
            )}

            <label style={styles.authLabel}>
              Email address
              <input
                style={styles.input}
                type="email"
                placeholder="you@example.com"
                value={authEmail}
                onChange={e => setAuthEmail(e.target.value)}
                required
              />
            </label>

            <label style={styles.authLabel}>
              Password
              <input
                style={styles.input}
                type="password"
                placeholder="Minimum 6 characters"
                value={authPassword}
                onChange={e => setAuthPassword(e.target.value)}
                minLength={6}
                required
              />
            </label>

            {authError && <p style={styles.error}>{authError}</p>}

            <button
              style={styles.primaryButton}
              disabled={authLoading}
            >
              {authLoading
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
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
                {authMode === 'login' ? ' Create account' : ' Sign in'}
              </button>
            </p>

            <p style={styles.authSecureNote}>
              Your product records are managed through your secure account.
            </p>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <aside style={styles.sidebar}>
        <div style={styles.sidebarBrand}>
          <div style={styles.brandMark}>E</div>
          <div>
            <strong>ElectroProof</strong>
            <small>OWNERSHIP PLATFORM</small>
          </div>
        </div>

        <div style={styles.sidebarLabel}>WORKSPACE</div>
        <a href="#dashboard" style={styles.sidebarLinkActive}>
          <span>▦</span> Dashboard
        </a>
        <a href="#register" style={styles.sidebarLink}>
          <span>＋</span> Register Product
        </a>
        <a href="#products" style={styles.sidebarLink}>
          <span>▣</span> My Products
        </a>
        <a href="#transfers" style={styles.sidebarLink}>
          <span>⇄</span> Transfers
          {transfers.length > 0 && (
            <span style={styles.sidebarCount}>{transfers.length}</span>
          )}
        </a>

        <div style={styles.sidebarBottom}>
          <div style={styles.sidebarHelp}>
            <span style={styles.helpIcon}>?</span>
            <strong>Need help?</strong>
            <small>Manage your products and ownership records in one place.</small>
          </div>
          <div style={styles.sidebarUser}>
            <div style={styles.avatar}>
              {(user.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div style={styles.sidebarUserInfo}>
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </div>
            <button onClick={logout} style={styles.sidebarLogout} title="Logout">
              ↗
            </button>
          </div>
        </div>
      </aside>

      <div style={styles.dashboardArea}>
        <header style={styles.topbar}>
          <div>
            <span style={styles.topbarLabel}>WORKSPACE / OVERVIEW</span>
            <h2 style={styles.topbarTitle}>My Dashboard</h2>
          </div>
          <div style={styles.topbarRight}>
            <span style={styles.onlineIndicator}>● System online</span>
            <div style={styles.topbarAvatar}>
              {(user.name || 'U').charAt(0).toUpperCase()}
            </div>
            <span style={styles.topbarName}>{user.name}</span>
            <button onClick={logout} style={styles.topbarLogout}>Logout</button>
          </div>
        </header>

        <main style={styles.main} id="dashboard">
          <div style={styles.welcomeRow}>
            <div>
              <h1 style={styles.welcomeTitle}>Welcome back, {user.name} 👋</h1>
              <p style={styles.subtitle}>
                Here's an overview of your registered electronics and warranties.
              </p>
            </div>
            <a href="#register" style={styles.addProductLink}>＋ Add Product</a>
          </div>

          {message && (
            <div style={styles.message}>
              <span>{message}</span>
              <button onClick={() => setMessage('')} style={styles.closeButton}>×</button>
            </div>
          )}

          <div style={styles.stats}>
            <div style={styles.statCard}>
              <div style={styles.statTop}>
                <span style={styles.statIconBlue}>▣</span>
                <span style={styles.statHint}>ALL RECORDS</span>
              </div>
              <p style={styles.statValue}>{products.length}</p>
              <h3 style={styles.statTitle}>Total Products</h3>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statTop}>
                <span style={styles.statIconGreen}>✓</span>
                <span style={styles.statHint}>IN GOOD STANDING</span>
              </div>
              <p style={styles.statValue}>{activeCount}</p>
              <h3 style={styles.statTitle}>Active Warranties</h3>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statTop}>
                <span style={styles.statIconAmber}>◷</span>
                <span style={styles.statHint}>NEXT 30 DAYS</span>
              </div>
              <p style={styles.statValue}>{expiringCount}</p>
              <h3 style={styles.statTitle}>Expiring Soon</h3>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statTop}>
                <span style={styles.statIconRed}>!</span>
                <span style={styles.statHint}>NEEDS ATTENTION</span>
              </div>
              <p style={styles.statValue}>{expiredCount}</p>
              <h3 style={styles.statTitle}>Expired</h3>
            </div>
          </div>

          <section style={styles.formCard} id="register">
            <div style={styles.sectionHeading}>
              <div>
                <span style={styles.sectionEyebrow}>PRODUCT MANAGEMENT</span>
                <h2>{editingId ? 'Update Product' : 'Register New Product'}</h2>
                <p>Add your electronics details to create a digital ownership record.</p>
              </div>
              <span style={styles.sectionIcon}>＋</span>
            </div>

            <form onSubmit={handleSubmit} style={styles.productForm}>
              <div style={styles.formField}>
                <label style={styles.fieldLabel}>Product Name</label>
                <input
                  style={styles.input}
                  placeholder="e.g. Galaxy S24"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                />
              </div>

              <div style={styles.formField}>
                <label style={styles.fieldLabel}>Brand</label>
                <input
                  style={styles.input}
                  placeholder="e.g. Samsung"
                  value={brand}
                  onChange={e => setBrand(e.target.value)}
                  required
                />
              </div>

              <div style={styles.formField}>
                <label style={styles.fieldLabel}>Product Category</label>
                <select
                  style={styles.input}
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  {['Mobile', 'Laptop', 'TV', 'Refrigerator', 'AC', 'Washing Machine', 'Other'].map(item => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div style={styles.formField}>
                <label style={styles.fieldLabel}>Serial Number / IMEI</label>
                <input
                  style={styles.input}
                  placeholder="Enter unique product number"
                  value={serialNumber}
                  onChange={e => setSerialNumber(e.target.value)}
                  required
                />
              </div>

              <div style={styles.formField}>
                <label style={styles.fieldLabel}>Purchase Date</label>
                <input
                  style={styles.input}
                  type="date"
                  value={purchaseDate}
                  onChange={e => setPurchaseDate(e.target.value)}
                  required
                />
              </div>

              <div style={styles.formField}>
                <label style={styles.fieldLabel}>Warranty Duration (months)</label>
                <input
                  style={styles.input}
                  type="number"
                  min="1"
                  max="120"
                  placeholder="12"
                  value={warrantyMonths}
                  onChange={e => setWarrantyMonths(e.target.value)}
                  required
                />
              </div>

              <div style={styles.formDivider}>
                <h3>Product Price Details</h3>
                <p>Enter purchase and resale values to estimate the product's current value.</p>
              </div>

              <div style={styles.formField}>
                <label style={styles.fieldLabel}>Original Purchase Price (₹)</label>
                <input
                  style={styles.input}
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="e.g. 50000"
                  value={purchasePrice}
                  onChange={e => setPurchasePrice(e.target.value)}
                  required
                />
              </div>

              <div style={styles.formField}>
                <label style={styles.fieldLabel}>Current Resale Price (₹) — Optional</label>
                <input
                  style={styles.input}
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="e.g. 35000"
                  value={resalePrice}
                  onChange={e => setResalePrice(e.target.value)}
                />
              </div>

              <div style={styles.formField}>
                <label style={styles.fieldLabel}>Current Product Condition</label>
                <select
                  style={styles.input}
                  value={condition}
                  onChange={e => setCondition(e.target.value)}
                >
                  {['Excellent', 'Good', 'Fair', 'Poor'].map(item => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div style={styles.priceNote}>
                Estimated market value is an indicative demo estimate based on purchase price,
                product age, category and condition. It is not a live market quotation.
              </div>

              <div style={styles.uploadField}>
                <label style={styles.fieldLabel}>Product Image</label>
                <p>JPG, PNG or WEBP · Maximum 5 MB</p>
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
                  <img src={imagePreview} alt="Product preview" style={styles.previewImage} />
                )}
              </div>

              <div style={styles.formActions}>
                <button style={styles.primaryButton}>
                  {editingId ? 'Save Product Changes' : 'Register Product'}
                </button>

                {editingId && (
                  <button type="button" style={styles.cancelButton} onClick={resetForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <section style={styles.transferSection} id="transfers">
            <div style={styles.sectionHeading}>
              <div>
                <span style={styles.sectionEyebrow}>OWNERSHIP MANAGEMENT</span>
                <h2>Incoming Ownership Requests</h2>
                <p>Review requests from users who want to receive product ownership.</p>
              </div>
              <span style={styles.transferCount}>{transfers.length} pending</span>
            </div>

            {transfers.length === 0 && (
              <p style={styles.empty}>No pending transfer requests.</p>
            )}

            {transfers.map(transfer => (
              <div key={transfer.id} style={styles.transferCard}>
                <div>
                  <h3>{transfer.productName}</h3>
                  <p>From: {transfer.fromEmail}</p>
                  <span style={styles.pendingBadge}>Pending approval</span>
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

          <section style={styles.listSection} id="products">
            <div style={styles.sectionHeading}>
              <div>
                <span style={styles.sectionEyebrow}>YOUR INVENTORY</span>
                <h2>My Registered Products</h2>
                <p>View and manage all electronics linked to your account.</p>
              </div>
              <span style={styles.inventoryCount}>{products.length} products</span>
            </div>

            <div style={styles.filters}>
              <input
                style={styles.searchInput}
                placeholder="⌕  Search name, brand or serial number..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <select
                style={styles.filterInput}
                value={filter}
                onChange={e => setFilter(e.target.value)}
              >
                {['All', 'Active', 'Expiring Soon', 'Expired'].map(item => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            {loading && <p style={styles.loadingText}>Loading products...</p>}

            {!loading && filteredProducts.length === 0 && (
              <p style={styles.empty}>No products found. Register your first product above.</p>
            )}

            <div style={styles.productGrid}>
              {filteredProducts.map(product => {
                const status = getWarrantyStatus(product)
                const imageUrl = getImageUrl(product)

                return (
                  <article key={product._id} style={styles.productCard}>
                    <div style={styles.productImageContainer}>
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={product.name}
                          style={styles.productImage}
                          onError={e => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                      ) : (
                        <div style={styles.imagePlaceholder}>
                          <span>▣</span>
                          <small>No product image</small>
                        </div>
                      )}

                      <span style={{
                        ...styles.status,
                        ...(status === 'Active'
                          ? styles.statusActive
                          : status === 'Expiring Soon'
                            ? styles.statusExpiring
                            : status === 'Expired'
                              ? styles.statusExpired
                              : styles.statusUnknown)
                      }}>
                        {status}
                      </span>
                    </div>

                    <div style={styles.productCardBody}>
                      <div style={styles.productTitleRow}>
                        <div>
                          <span style={styles.productCategory}>{product.category || 'Product'}</span>
                          <h3>{product.name}</h3>
                        </div>
                        <span style={styles.brandPill}>{product.brand}</span>
                      </div>

                      <div style={styles.productDetails}>
                        <div>
                          <span>Serial Number</span>
                          <strong>{product.serialNumber || 'Not available'}</strong>
                        </div>
                        <div>
                          <span>Purchase Date</span>
                          <strong>{product.purchaseDate || 'Not available'}</strong>
                        </div>
                        <div>
                          <span>Warranty</span>
                          <strong>{product.warrantyMonths || 12} months</strong>
                        </div>
                        <div>
                          <span>Condition</span>
                          <strong>{product.condition || 'Good'}</strong>
                        </div>
                      </div>

                      <div style={styles.productPriceBox}>
                        <h4>Product Value</h4>
                        <div style={styles.priceLine}>
                          <span>Purchase Price</span>
                          <strong>{formatPrice(product.purchasePrice)}</strong>
                        </div>
                        <div style={styles.priceLine}>
                          <span>Current Resale Price</span>
                          <strong>{formatPrice(product.resalePrice)}</strong>
                        </div>
                        <div style={styles.estimatedPrice}>
                          <span>Estimated Market Value</span>
                          <strong>{formatPrice(product.estimatedMarketPrice)}</strong>
                        </div>
                        <small style={styles.priceDisclaimer}>
                          Indicative estimate, not a live marketplace quotation.
                        </small>
                      </div>

                      <button
                        style={styles.historyButton}
                        onClick={() => viewOwnershipHistory(product)}
                      >
                        ◷ View Ownership History
                      </button>

                      <div style={styles.qrBox}>
                        <button
                          style={styles.qrButton}
                          onClick={() =>
                            setQrProductId(
                              qrProductId === product._id ? null : product._id
                            )
                          }
                        >
                          {qrProductId === product._id ? 'Hide QR Code' : '▦ Show QR Code'}
                        </button>

                        {qrProductId === product._id && (
                          <div style={styles.qrDisplay}>
                            <QRCodeSVG
                              value={`${FRONTEND}/verify/${product._id}`}
                              size={180}
                              level="M"
                            />
                            <strong>{product.name}</strong>
                            <p>Scan to verify product registration</p>
                            <small>ElectroProof Product Verification</small>
                          </div>
                        )}
                      </div>

                      <div style={styles.actions}>
                        <button style={styles.editButton} onClick={() => editProduct(product)}>
                          Edit
                        </button>
                        <button style={styles.deleteButton} onClick={() => deleteProduct(product._id)}>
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
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        </main>
      </div>

      {(historyLoading || historyError || ownershipHistory) && (
        <div style={styles.modalOverlay}>
          <div style={styles.historyModal}>
            <button style={styles.modalClose} onClick={closeOwnershipHistory}>×</button>

            <span style={styles.sectionEyebrow}>OWNERSHIP RECORD</span>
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
                    <strong>{ownershipHistory.currentOwner || 'Not available'}</strong>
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
                    <p>Purchase Price: {formatPrice(ownershipHistory.product.purchasePrice)}</p>
                  )}
                  {ownershipHistory.product.estimatedMarketPrice !== undefined && (
                    <p>
                      Estimated Market Value:{' '}
                      {formatPrice(ownershipHistory.product.estimatedMarketPrice)}
                    </p>
                  )}
                </div>

                <h3>Ownership Timeline</h3>
                <div style={styles.timeline}>
                  {(ownershipHistory.history || []).map((item, index) => (
                    <div key={`${item.date}-${index}`} style={styles.timelineItem}>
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
        <strong>ElectroProof</strong>
        <span>© 2026 Digital Product Ownership Management</span>
        <span>Secure ownership · Warranty tracking · QR verification</span>
      </footer>
    </div>
  )
}

const styles = {
  authPage: {
    minHeight: '100vh',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    background: '#f8fafc',
    fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
    color: '#172033'
  },

  authVisual: {
    background: 'linear-gradient(145deg, #101d3a, #1e3a70 65%, #2563eb)',
    color: 'white',
    padding: '55px 9%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '100vh'
  },

  authBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    fontSize: 23,
    fontWeight: 800
  },

  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 12,
    background: '#3b82f6',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 23,
    fontWeight: 900,
    boxShadow: '0 5px 15px rgba(37,99,235,0.3)'
  },

  authVisualContent: {
    maxWidth: 510,
    margin: '60px auto'
  },

  eyebrow: {
    color: '#93c5fd',
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 2
  },

  authVisualContent: {
    maxWidth: 510,
    margin: '60px auto'
  },

  authFeatureList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 18,
    marginTop: 35
  },

  authFeature: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    fontSize: 15,
    color: '#e2e8f0'
  },

  featureIcon: {
    width: 25,
    height: 25,
    borderRadius: '50%',
    background: 'rgba(96,165,250,0.2)',
    color: '#93c5fd',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800
  },

  authCopyright: {
    color: '#94a3b8',
    fontSize: 12
  },

  authFormSide: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 35
  },

  authCard: {
    width: '100%',
    maxWidth: 430,
    background: 'white',
    padding: '38px 35px',
    borderRadius: 18,
    boxShadow: '0 15px 50px rgba(15,23,42,0.07)',
    border: '1px solid #e8edf5'
  },

  mobileBrand: {
    display: 'none',
    alignItems: 'center',
    gap: 10,
    marginBottom: 35,
    color: '#172554',
    fontSize: 19
  },

  formEyebrow: {
    color: '#2563eb',
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: 800
  },

  authHeading: {
    fontSize: 27,
    color: '#172554',
    margin: '12px 0 8px',
    lineHeight: 1.3
  },

  authDescription: {
    color: '#64748b',
    fontSize: 14,
    lineHeight: 1.6,
    marginBottom: 28
  },

  authLabel: {
    display: 'flex',
    flexDirection: 'column',
    gap: 9,
    marginBottom: 19,
    color: '#334155',
    fontSize: 13,
    fontWeight: 700
  },

  page: {
    minHeight: '100vh',
    background: '#f5f7fb',
    fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
    color: '#172033',
    display: 'flex'
  },

  sidebar: {
    width: 245,
    flexShrink: 0,
    background: '#111d35',
    color: 'white',
    padding: '25px 17px',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100vh',
    boxSizing: 'border-box'
  },

  sidebarBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: 11,
    padding: '0 8px 35px',
    fontSize: 17
  },

  sidebarLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: 1.5,
    padding: '0 12px',
    marginBottom: 13
  },

  sidebarLink: {
    color: '#bdc9dc',
    textDecoration: 'none',
    padding: '13px 12px',
    borderRadius: 8,
    marginBottom: 5,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    fontSize: 13,
    fontWeight: 600
  },

  sidebarLinkActive: {
    color: 'white',
    textDecoration: 'none',
    background: '#263e67',
    padding: '13px 12px',
    borderRadius: 8,
    marginBottom: 5,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    fontSize: 13,
    fontWeight: 700
  },

  sidebarCount: {
    marginLeft: 'auto',
    background: '#2563eb',
    color: 'white',
    padding: '3px 8px',
    borderRadius: 20,
    fontSize: 10
  },

  sidebarBottom: {
    marginTop: 'auto'
  },

  sidebarHelp: {
    background: '#1d2d4c',
    border: '1px solid #304362',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    display: 'flex',
    flexDirection: 'column',
    gap: 8
  },

  helpIcon: {
    width: 25,
    height: 25,
    borderRadius: '50%',
    background: '#334f7d',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontWeight: 800
  },

  sidebarUser: {
    borderTop: '1px solid #30415e',
    paddingTop: 18,
    display: 'flex',
    alignItems: 'center',
    gap: 9
  },

  avatar: {
    width: 35,
    height: 35,
    borderRadius: '50%',
    background: '#2563eb',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800
  },

  sidebarUserInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    minWidth: 0,
    flex: 1,
    fontSize: 12
  },

  sidebarLogout: {
    border: 0,
    background: '#263e67',
    color: 'white',
    borderRadius: 7,
    padding: 8,
    cursor: 'pointer'
  },

  dashboardArea: {
    flex: 1,
    minWidth: 0
  },

  topbar: {
    minHeight: 78,
    background: 'white',
    borderBottom: '1px solid #e8edf4',
    padding: '13px 4%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 15,
    flexWrap: 'wrap'
  },

  topbarLabel: {
    color: '#94a3b8',
    fontSize: 9,
    fontWeight: 800,
    letterSpacing: 1.3
  },

  topbarTitle: {
    margin: '5px 0 0',
    color: '#172554',
    fontSize: 19
  },

  topbarRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 13
  },

  onlineIndicator: {
    color: '#15803d',
    fontSize: 11,
    fontWeight: 700
  },

  topbarAvatar: {
    width: 34,
    height: 34,
    borderRadius: '50%',
    background: '#dbeafe',
    color: '#1d4ed8',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontWeight: 800
  },

  topbarName: {
    color: '#334155',
    fontSize: 12,
    fontWeight: 700
  },

  topbarLogout: {
    background: '#fff1f2',
    color: '#be123c',
    border: '1px solid #ffe4e6',
    padding: '8px 12px',
    borderRadius: 7,
    cursor: 'pointer',
    fontSize: 11,
    fontWeight: 700
  },

  main: {
    maxWidth: 1450,
    margin: '0 auto',
    padding: '30px 4%'
  },

  welcomeRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 25
  },

  welcomeTitle: {
    color: '#172554',
    fontSize: 25,
    margin: 0
  },

  subtitle: {
    color: '#64748b',
    marginTop: 7,
    fontSize: 13,
    lineHeight: 1.6
  },

  addProductLink: {
    background: '#2563eb',
    color: 'white',
    textDecoration: 'none',
    borderRadius: 8,
    padding: '11px 17px',
    fontSize: 12,
    fontWeight: 700
  },

  stats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
    gap: 16,
    margin: '25px 0 30px'
  },

  statCard: {
    background: 'white',
    padding: 19,
    borderRadius: 12,
    border: '1px solid #e9eef5',
    boxShadow: '0 3px 12px rgba(15,23,42,0.025)'
  },

  statTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  statIconBlue: {
    background: '#dbeafe',
    color: '#1d4ed8',
    width: 35,
    height: 35,
    borderRadius: 9,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontWeight: 800
  },

  statIconGreen: {
    background: '#dcfce7',
    color: '#15803d',
    width: 35,
    height: 35,
    borderRadius: 9,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontWeight: 800
  },

  statIconAmber: {
    background: '#fef3c7',
    color: '#b45309',
    width: 35,
    height: 35,
    borderRadius: 9,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontWeight: 800
  },

  statIconRed: {
    background: '#fee2e2',
    color: '#b91c1c',
    width: 35,
    height: 35,
    borderRadius: 9,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontWeight: 800
  },

  statHint: {
    color: '#94a3b8',
    fontSize: 8,
    fontWeight: 800,
    letterSpacing: 0.8
  },

  statValue: {
    color: '#172554',
    fontSize: 29,
    fontWeight: 800,
    margin: '17px 0 3px'
  },

  statTitle: {
    color: '#64748b',
    fontSize: 12,
    margin: 0,
    fontWeight: 600
  },

  formCard: {
    background: 'white',
    padding: 25,
    borderRadius: 13,
    border: '1px solid #e8edf4',
    marginBottom: 25,
    boxShadow: '0 3px 12px rgba(15,23,42,0.025)'
  },

  sectionHeading: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 23
  },

  sectionEyebrow: {
    color: '#2563eb',
    fontSize: 9,
    fontWeight: 800,
    letterSpacing: 1.3
  },

  sectionIcon: {
    background: '#eff6ff',
    color: '#2563eb',
    width: 38,
    height: 38,
    borderRadius: 10,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontSize: 21
  },

  transferCount: {
    background: '#fef3c7',
    color: '#92400e',
    padding: '7px 12px',
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 700
  },

  inventoryCount: {
    background: '#eff6ff',
    color: '#1d4ed8',
    padding: '7px 12px',
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 700
  },

  productForm: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 17
  },

  formField: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8
  },

  fieldLabel: {
    color: '#475569',
    fontSize: 12,
    fontWeight: 700
  },

  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '12px 13px',
    border: '1px solid #dbe2ec',
    borderRadius: 8,
    fontSize: 13,
    background: 'white',
    color: '#172033',
    outlineColor: '#93c5fd'
  },

  formDivider: {
    gridColumn: '1 / -1',
    borderTop: '1px solid #edf1f6',
    paddingTop: 17,
    marginTop: 5
  },

  priceNote: {
    gridColumn: '1 / -1',
    background: '#eff6ff',
    color: '#475569',
    border: '1px solid #dbeafe',
    borderRadius: 8,
    padding: 13,
    fontSize: 11,
    lineHeight: 1.6
  },

  uploadField: {
    gridColumn: '1 / -1',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    background: '#f8fafc',
    padding: 15,
    border: '1px dashed #cbd5e1',
    borderRadius: 9
  },

  formActions: {
    gridColumn: '1 / -1',
    display: 'flex',
    gap: 10,
    flexWrap: 'wrap'
  },

  primaryButton: {
    width: '100%',
    background: '#2563eb',
    color: 'white',
    border: 0,
    padding: 13,
    borderRadius: 8,
    cursor: 'pointer',
    fontWeight: 700,
    fontSize: 13
  },

  cancelButton: {
    background: '#64748b',
    color: 'white',
    border: 0,
    padding: '12px 18px',
    borderRadius: 8,
    cursor: 'pointer'
  },

  switchText: {
    textAlign: 'center',
    marginTop: 22,
    color: '#64748b',
    fontSize: 13
  },

  linkButton: {
    border: 0,
    background: 'none',
    color: '#2563eb',
    cursor: 'pointer',
    fontWeight: 800
  },

  authSecureNote: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 10,
    borderTop: '1px solid #edf1f6',
    paddingTop: 18,
    marginTop: 22
  },

  error: {
    color: '#b91c1c',
    background: '#fee2e2',
    padding: 11,
    borderRadius: 7,
    fontSize: 12
  },

  message: {
    background: '#eff6ff',
    color: '#1e40af',
    border: '1px solid #bfdbfe',
    padding: 13,
    borderRadius: 8,
    margin: '15px 0',
    display: 'flex',
    justifyContent: 'space-between',
    gap: 10,
    fontSize: 13
  },

  closeButton: {
    border: 0,
    background: 'none',
    cursor: 'pointer',
    color: 'inherit',
    fontSize: 20
  },

  transferSection: {
    background: 'white',
    padding: 24,
    borderRadius: 13,
    border: '1px solid #e8edf4',
    marginBottom: 25
  },

  transferCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    border: '1px solid #e2e8f0',
    padding: 16,
    borderRadius: 9,
    marginTop: 12
  },

  pendingBadge: {
    background: '#fef3c7',
    color: '#92400e',
    padding: '5px 9px',
    borderRadius: 20,
    fontSize: 10,
    fontWeight: 700
  },

  acceptButton: {
    background: '#16a34a',
    color: 'white',
    border: 0,
    padding: '9px 18px',
    borderRadius: 7,
    cursor: 'pointer'
  },

  listSection: {
    marginTop: 30
  },

  filters: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 2fr) minmax(150px, 1fr)',
    gap: 12,
    margin: '15px 0 22px'
  },

  searchInput: {
    width: '100%',
    boxSizing: 'border-box',
    padding: 13,
    border: '1px solid #dbe2ec',
    borderRadius: 8,
    background: 'white',
    fontSize: 13
  },

  filterInput: {
    width: '100%',
    boxSizing: 'border-box',
    padding: 12,
    border: '1px solid #dbe2ec',
    borderRadius: 8,
    background: 'white',
    fontSize: 13
  },

  loadingText: {
    color: '#64748b',
    padding: 15,
    fontSize: 13
  },

  productGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(285px, 1fr))',
    gap: 18,
    alignItems: 'start'
  },

  productCard: {
    background: 'white',
    border: '1px solid #e5eaf1',
    borderRadius: 13,
    overflow: 'hidden',
    minWidth: 0,
    boxShadow: '0 4px 15px rgba(15,23,42,0.035)'
  },

  productImageContainer: {
    width: '100%',
    height: 195,
    position: 'relative',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    background: '#f1f5f9'
  },

  productImage: {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    display: 'block',
    padding: 8,
    boxSizing: 'border-box'
  },

  imagePlaceholder: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    alignItems: 'center',
    color: '#94a3b8',
    fontSize: 13
  },

  productCardBody: {
    padding: 17
  },

  productTitleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 16
  },

  productCategory: {
    color: '#2563eb',
    fontSize: 10,
    fontWeight: 800,
    textTransform: 'uppercase',
    letterSpacing: 0.7
  },

  brandPill: {
    background: '#f1f5f9',
    color: '#475569',
    padding: '5px 8px',
    borderRadius: 6,
    fontSize: 10,
    fontWeight: 700
  },

  productDetails: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 13,
    padding: '13px 0',
    borderTop: '1px solid #edf1f6',
    borderBottom: '1px solid #edf1f6'
  },

  productPriceBox: {
    background: '#f8fafc',
    border: '1px solid #e7edf5',
    borderRadius: 9,
    padding: 13,
    margin: '14px 0',
    lineHeight: 1.5
  },

  priceLine: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 8,
    fontSize: 11,
    margin: '8px 0',
    color: '#64748b'
  },

  estimatedPrice: {
    background: '#eaf2ff',
    color: '#1e40af',
    padding: 11,
    borderRadius: 7,
    marginTop: 11,
    display: 'flex',
    flexDirection: 'column',
    gap: 5,
    fontSize: 12
  },

  priceDisclaimer: {
    display: 'block',
    color: '#94a3b8',
    fontSize: 9,
    lineHeight: 1.5,
    marginTop: 8
  },

  previewImage: {
    width: '100%',
    maxWidth: 250,
    height: 180,
    objectFit: 'contain',
    background: '#f1f5f9',
    borderRadius: 8,
    marginTop: 10
  },

  status: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: '6px 10px',
    borderRadius: 20,
    fontSize: 10,
    fontWeight: 800
  },

  statusActive: {
    background: '#dcfce7',
    color: '#166534'
  },

  statusExpiring: {
    background: '#fef3c7',
    color: '#92400e'
  },

  statusExpired: {
    background: '#fee2e2',
    color: '#991b1b'
  },

  statusUnknown: {
    background: '#e2e8f0',
    color: '#475569'
  },

  actions: {
    display: 'flex',
    gap: 9,
    marginTop: 13
  },

  editButton: {
    flex: 1,
    background: '#eff6ff',
    color: '#1d4ed8',
    border: '1px solid #dbeafe',
    padding: 10,
    borderRadius: 7,
    cursor: 'pointer',
    fontWeight: 700
  },

  deleteButton: {
    background: '#fff1f2',
    color: '#be123c',
    border: '1px solid #ffe4e6',
    padding: '9px 15px',
    borderRadius: 7,
    cursor: 'pointer',
    fontWeight: 700
  },

  empty: {
    background: '#f8fafc',
    padding: 18,
    borderRadius: 8,
    color: '#64748b',
    fontSize: 13
  },

  qrBox: {
    borderTop: '1px solid #edf1f6',
    marginTop: 14,
    paddingTop: 12
  },

  qrButton: {
    width: '100%',
    background: '#eff6ff',
    color: '#1d4ed8',
    border: '1px solid #dbeafe',
    padding: 10,
    borderRadius: 7,
    cursor: 'pointer',
    fontWeight: 700,
    fontSize: 12
  },

  qrDisplay: {
    marginTop: 13,
    padding: 16,
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: 9,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: 7,
    fontSize: 12
  },

  historyButton: {
    width: '100%',
    background: '#172554',
    color: 'white',
    border: 0,
    padding: 11,
    borderRadius: 7,
    cursor: 'pointer',
    fontWeight: 700,
    fontSize: 12
  },

  transferBox: {
    borderTop: '1px solid #edf1f6',
    marginTop: 15,
    paddingTop: 13
  },

  transferButton: {
    width: '100%',
    marginTop: 9,
    background: '#6d45c5',
    color: 'white',
    border: 0,
    padding: 11,
    borderRadius: 7,
    cursor: 'pointer',
    fontWeight: 700
  },

  modalOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15,23,42,0.7)',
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
    maxWidth: 580,
    maxHeight: '85vh',
    overflowY: 'auto',
    padding: 27,
    borderRadius: 15,
    boxShadow: '0 15px 50px rgba(0,0,0,0.2)'
  },

  modalClose: {
    position: 'absolute',
    top: 12,
    right: 16,
    background: 'none',
    border: 0,
    fontSize: 27,
    cursor: 'pointer',
    color: '#475569'
  },

  historyProduct: {
    background: '#f1f5f9',
    padding: 17,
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
    fontWeight: 800
  },

  timelineContent: {
    background: '#f8fafc',
    padding: 14,
    borderRadius: 8,
    lineHeight: 1.6,
    fontSize: 12
  },

  footer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    padding: 25,
    color: '#94a3b8',
    fontSize: 10,
    borderTop: '1px solid #e8edf4'
  }
}

export default App
