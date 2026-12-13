
import { useEffect, useState } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function Verify() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const id = window.location.pathname.split('/').pop()

    fetch(`${API}/api/verify/${id}`)
      .then(async response => {
        const result = await response.json()

        if (!response.ok || !result.verified) {
          throw new Error(result.message || 'Product verification failed')
        }

        setData(result)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const styles = {
    page: {
      minHeight: '100vh',
      background: '#f1f5f9',
      fontFamily: 'Arial, sans-serif',
      padding: '35px 15px',
      boxSizing: 'border-box',
      color: '#172033'
    },
    card: {
      width: '100%',
      maxWidth: 720,
      margin: 'auto',
      background: '#ffffff',
      borderRadius: 18,
      padding: 28,
      boxSizing: 'border-box',
      boxShadow: '0 10px 35px rgba(15,23,42,0.09)'
    },
    header: {
      textAlign: 'center',
      borderBottom: '1px solid #e2e8f0',
      paddingBottom: 20
    },
    logo: {
      color: '#2563eb',
      fontSize: 30,
      margin: 0,
      fontWeight: 800
    },
    subtitle: {
      color: '#64748b',
      marginTop: 7,
      fontSize: 13,
      letterSpacing: 1
    },
    verified: {
      background: '#dcfce7',
      border: '1px solid #86efac',
      color: '#166534',
      padding: '16px',
      borderRadius: 12,
      textAlign: 'center',
      margin: '24px 0',
      fontWeight: 'bold'
    },
    image: {
      display: 'block',
      width: '100%',
      maxHeight: 300,
      objectFit: 'contain',
      borderRadius: 12,
      margin: '15px auto',
      background: '#f8fafc'
    },
    productName: {
      textAlign: 'center',
      fontSize: 25,
      margin: '15px 0 25px',
      color: '#0f172a'
    },
    sectionTitle: {
      fontSize: 18,
      color: '#0f172a',
      marginTop: 28,
      marginBottom: 12
    },
    detail: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
      padding: '14px 2px',
      borderBottom: '1px solid #e2e8f0',
      fontSize: 14
    },
    label: {
      color: '#64748b',
      fontWeight: 600
    },
    value: {
      color: '#172033',
      fontWeight: 700,
      textAlign: 'right',
      overflowWrap: 'anywhere'
    },
    priceCard: {
      background: '#f8fafc',
      border: '1px solid #cbd5e1',
      padding: 18,
      borderRadius: 12,
      marginTop: 15
    },
    estimatedPrice: {
      background: '#eff6ff',
      border: '1px solid #bfdbfe',
      padding: 18,
      borderRadius: 12,
      marginTop: 15
    },
    warrantyCard: {
      background: '#eff6ff',
      border: '1px solid #bfdbfe',
      padding: 18,
      borderRadius: 12,
      marginTop: 15
    },
    ownerCard: {
      background: '#f8fafc',
      border: '1px solid #e2e8f0',
      padding: 18,
      borderRadius: 12,
      marginTop: 15
    },
    timeline: {
      marginTop: 15,
      paddingLeft: 5
    },
    historyItem: {
      borderLeft: '3px solid #2563eb',
      padding: '4px 0 20px 18px',
      marginLeft: 5,
      position: 'relative'
    },
    historyEvent: {
      fontWeight: 700,
      color: '#1e293b',
      marginBottom: 8
    },
    historyText: {
      color: '#475569',
      fontSize: 14,
      margin: '6px 0'
    },
    footer: {
      textAlign: 'center',
      color: '#64748b',
      borderTop: '1px solid #e2e8f0',
      marginTop: 28,
      paddingTop: 20,
      fontSize: 12,
      lineHeight: 1.8
    },
    error: {
      background: '#fee2e2',
      color: '#991b1b',
      padding: 20,
      borderRadius: 12,
      textAlign: 'center'
    }
  }

  function formatDate(date) {
    if (!date) return 'Not available'

    const parsed = new Date(date)

    return Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })
  }

  function formatPrice(price) {
    if (price === null || price === undefined || price === '') {
      return 'Not provided'
    }

    const amount = Number(price)

    if (!Number.isFinite(amount)) return 'Not available'

    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <h1 style={styles.logo}>ElectroProof</h1>
          <p style={{ textAlign: 'center' }}>
            Verifying product registration...
          </p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <div style={styles.header}>
            <h1 style={styles.logo}>ElectroProof</h1>
            <p style={styles.subtitle}>DIGITAL PRODUCT OWNERSHIP</p>
          </div>

          <div style={styles.error}>
            <h3>✕ PRODUCT NOT VERIFIED</h3>
            <p>{error || 'Product not found'}</p>
          </div>
        </div>
      </div>
    )
  }

  const product = data.product
  const warranty = data.warranty || {}
  const history = data.ownershipHistory || []
  const warrantyActive = warranty.status === 'Active'

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        {/* HEADER */}
        <div style={styles.header}>
          <h1 style={styles.logo}>ElectroProof</h1>
          <p style={styles.subtitle}>
            DIGITAL PRODUCT OWNERSHIP & VERIFICATION
          </p>
        </div>

        {/* VERIFIED BADGE */}
        <div style={styles.verified}>
          <div style={{ fontSize: 27 }}>✓</div>
          <div style={{ fontSize: 17 }}>
            GENUINE REGISTRATION RECORD FOUND
          </div>
          <small>Verified in the ElectroProof database</small>
        </div>

        {/* PRODUCT */}
        {product.image && (
          <img
            src={`${API}${product.image}`}
            alt={product.name}
            style={styles.image}
          />
        )}

        <h2 style={styles.productName}>
          {product.name}
        </h2>

        {/* PRODUCT DETAILS */}
        <h3 style={styles.sectionTitle}>Product Information</h3>

        <div style={styles.detail}>
          <span style={styles.label}>Brand</span>
          <span style={styles.value}>{product.brand || 'Not available'}</span>
        </div>

        <div style={styles.detail}>
          <span style={styles.label}>Category</span>
          <span style={styles.value}>{product.category || 'Not available'}</span>
        </div>

        <div style={styles.detail}>
          <span style={styles.label}>Serial Number</span>
          <span style={styles.value}>{product.serialNumber || 'Not available'}</span>
        </div>

        <div style={styles.detail}>
          <span style={styles.label}>Purchase Date</span>
          <span style={styles.value}>{formatDate(product.purchaseDate)}</span>
        </div>

        <div style={styles.detail}>
          <span style={styles.label}>Warranty Duration</span>
          <span style={styles.value}>
            {product.warrantyMonths ?? 'Not available'} months
          </span>
        </div>

        {/* PRICE INFORMATION */}
        <h3 style={styles.sectionTitle}>Product Price Information</h3>

        <div style={styles.priceCard}>
          <div style={styles.detail}>
            <span style={styles.label}>Original Purchase Price</span>
            <span style={styles.value}>
              {formatPrice(product.purchasePrice)}
            </span>
          </div>

          <div style={styles.detail}>
            <span style={styles.label}>Current Resale Price</span>
            <span style={styles.value}>
              {formatPrice(product.resalePrice)}
            </span>
          </div>

          <div style={styles.detail}>
            <span style={styles.label}>Product Condition</span>
            <span style={styles.value}>
              {product.condition || 'Good'}
            </span>
          </div>

          <div style={{ ...styles.detail, borderBottom: 'none' }}>
            <span style={styles.label}>Estimated Market Value</span>
            <span style={{ ...styles.value, color: '#166534', fontSize: 17 }}>
              {formatPrice(product.estimatedMarketPrice)}
            </span>
          </div>
        </div>

        <div style={styles.estimatedPrice}>
          <strong style={{ color: '#1d4ed8' }}>
            About the estimated market value
          </strong>
          <p style={{
            color: '#475569',
            fontSize: 13,
            lineHeight: 1.7,
            marginBottom: 0
          }}>
            This is an indicative estimate calculated using the original
            purchase price, product category, age and condition.
            It is a demonstration-based depreciation estimate, not a
            verified live marketplace price or guaranteed selling price.
          </p>
        </div>

        {/* WARRANTY */}
        <h3 style={styles.sectionTitle}>Warranty Information</h3>

        <div style={styles.warrantyCard}>
          <div style={{
            fontSize: 17,
            fontWeight: 'bold',
            color: warrantyActive ? '#166534' :
              warranty.status === 'Expired' ? '#991b1b' : '#475569'
          }}>
            {warranty.status === 'Active'
              ? '✓ Warranty Active'
              : warranty.status === 'Expired'
                ? '✕ Warranty Expired'
                : 'Warranty Status Unknown'}
          </div>

          <p style={{ marginBottom: 0, color: '#334155' }}>
            Expiry Date: <strong>{formatDate(warranty.expiryDate)}</strong>
          </p>
        </div>

        {/* CURRENT OWNER */}
        <h3 style={styles.sectionTitle}>Current Ownership</h3>

        <div style={styles.ownerCard}>
          <div style={{ color: '#64748b', fontSize: 13 }}>
            CURRENT REGISTERED OWNER
          </div>

          <div style={{
            fontSize: 21,
            fontWeight: 'bold',
            marginTop: 8,
            color: '#1d4ed8'
          }}>
            {data.currentOwner || 'Not available'}
          </div>
        </div>

        {/* OWNERSHIP HISTORY */}
        <h3 style={styles.sectionTitle}>
          Ownership History
        </h3>

        <p style={{ color: '#64748b', fontSize: 13 }}>
          Total ownership records: {data.totalOwnershipRecords ?? history.length}
        </p>

        <div style={styles.timeline}>
          {history.map((item, index) => (
            <div key={index} style={styles.historyItem}>
              <div style={styles.historyEvent}>
                {item.event === 'Original Registration'
                  ? '✓ Original Product Registration'
                  : '✓ Ownership Transferred'}
              </div>

              {item.ownerName && (
                <p style={styles.historyText}>
                  Registered by: <strong>{item.ownerName}</strong>
                </p>
              )}

              {item.fromOwnerName && (
                <p style={styles.historyText}>
                  Previous Owner: <strong>{item.fromOwnerName}</strong>
                </p>
              )}

              {item.toOwnerName && (
                <p style={styles.historyText}>
                  New Owner: <strong>{item.toOwnerName}</strong>
                </p>
              )}

              <small style={{ color: '#64748b' }}>
                Date: {formatDate(item.date)}
              </small>
            </div>
          ))}
        </div>

        {/* FOOTER */}
        <div style={styles.footer}>
          <strong>ElectroProof Digital Verification Certificate</strong>
          <br />
          This product has a registration record in the ElectroProof system.
          <br />
          This confirms the stored registration details, not independent
          manufacturer authentication or physical inspection.
          <br />
          © 2026 ElectroProof
        </div>

      </div>
    </div>
  )
}
