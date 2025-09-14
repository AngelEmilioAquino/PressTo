const QRCode = require('qrcode');
const crypto = require('crypto');

const ENCRYPTION_KEY = process.env.QR_ENCRYPTION_KEY || 'pressto-secret-key-32-characters!';
const ALGORITHM = 'aes-256-cbc';

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const { action } = JSON.parse(event.body);

    if (action === 'generate') {
      return await generateQRCode(JSON.parse(event.body), headers);
    } else if (action === 'validate') {
      return await validateQRCode(JSON.parse(event.body), headers);
    }

    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid action' }) };
  } catch (error) {
    console.error('QR Code error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'QR processing failed' }) };
  }
};

async function generateQRCode(data, headers) {
  const { order_id, client_id, total_amount, created_at } = data;
  
  // Create secure QR data
  const qrData = {
    order_id: order_id,
    client_id: client_id,
    total_amount: total_amount,
    created_at: created_at,
    timestamp: Date.now(),
    verification_hash: generateVerificationHash(order_id, client_id, total_amount)
  };

  // Encrypt QR data
  const encryptedData = encryptData(JSON.stringify(qrData));
  
  // Generate QR code
  const qrCodeDataURL = await QRCode.toDataURL(encryptedData, {
    errorCorrectionLevel: 'H',
    type: 'image/png',
    quality: 0.92,
    margin: 1,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    },
    width: 256
  });

  // Generate human-readable code
  const humanCode = `PRESSTO-${order_id.slice(-6).toUpperCase()}-${Date.now().toString().slice(-4)}`;

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      qr_code_data_url: qrCodeDataURL,
      qr_code_string: encryptedData,
      human_readable_code: humanCode,
      verification_hash: qrData.verification_hash,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
    })
  };
}

async function validateQRCode(data, headers) {
  const { qr_code_string, scanner_user_id, scanner_role } = data;
  
  try {
    // Decrypt QR data
    const decryptedData = decryptData(qr_code_string);
    const qrData = JSON.parse(decryptedData);
    
    // Validate timestamp (not older than 30 days)
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    if (qrData.timestamp < thirtyDaysAgo) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          valid: false,
          error: 'QR code expired',
          error_code: 'EXPIRED'
        })
      };
    }

    // Validate verification hash
    const expectedHash = generateVerificationHash(qrData.order_id, qrData.client_id, qrData.total_amount);
    if (qrData.verification_hash !== expectedHash) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          valid: false,
          error: 'Invalid QR code',
          error_code: 'INVALID_HASH'
        })
      };
    }

    // Log scan event
    const scanEvent = {
      order_id: qrData.order_id,
      scanned_by: scanner_user_id,
      scanner_role: scanner_role,
      scanned_at: new Date().toISOString(),
      scan_location: 'mobile_app' // Could be enhanced with GPS
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        valid: true,
        order_data: {
          order_id: qrData.order_id,
          client_id: qrData.client_id,
          total_amount: qrData.total_amount,
          created_at: qrData.created_at
        },
        scan_event: scanEvent,
        permissions: getPermissionsForRole(scanner_role, qrData)
      })
    };

  } catch (error) {
    console.error('QR validation error:', error);
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({
        valid: false,
        error: 'Invalid QR code format',
        error_code: 'INVALID_FORMAT'
      })
    };
  }
}

function encryptData(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher(ALGORITHM, ENCRYPTION_KEY);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decryptData(encryptedText) {
  const textParts = encryptedText.split(':');
  const iv = Buffer.from(textParts.shift(), 'hex');
  const encryptedData = textParts.join(':');
  const decipher = crypto.createDecipher(ALGORITHM, ENCRYPTION_KEY);
  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

function generateVerificationHash(orderId, clientId, totalAmount) {
  const data = `${orderId}-${clientId}-${totalAmount}-${ENCRYPTION_KEY}`;
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 16);
}

function getPermissionsForRole(role, orderData) {
  const permissions = {
    cliente: {
      can_view_order: true,
      can_modify_order: false,
      can_update_status: false,
      can_process_payment: true
    },
    empleado: {
      can_view_order: true,
      can_modify_order: true,
      can_update_status: true,
      can_process_payment: false
    },
    delivery: {
      can_view_order: true,
      can_modify_order: false,
      can_update_status: true,
      can_process_payment: false,
      can_confirm_delivery: true
    },
    admin: {
      can_view_order: true,
      can_modify_order: true,
      can_update_status: true,
      can_process_payment: true,
      can_confirm_delivery: true,
      can_cancel_order: true
    }
  };

  return permissions[role] || permissions.cliente;
}
