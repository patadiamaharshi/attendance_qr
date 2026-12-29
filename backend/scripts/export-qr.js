const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const secret = process.env.QR_SIGNING_SECRET || 'dev_qr_signing_secret_change_me';
const locationName = process.argv[2] || 'HQ Main Entrance';
const expiryMinutes = parseInt(process.argv[3] || '15', 10);

const now = new Date();
const validUntil = new Date(now.getTime() + expiryMinutes * 60 * 1000);

const payload = {
  nonce: crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex'),
  loc: locationName,
  iat: now.getTime(),
  exp: validUntil.getTime(),
};

const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
const signature = crypto.createHmac('sha256', secret).update(encoded).digest('hex');
const token = `${encoded}.${signature}`;
const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

const outDir = path.resolve(__dirname, '..', '..', 'exported-qr');
fs.mkdirSync(outDir, { recursive: true });

const output = {
  locationName,
  validFrom: now.toISOString(),
  validUntil: validUntil.toISOString(),
  expiryMinutes,
  tokenHash,
  token,
  sqlInsert: `INSERT INTO qr_codes (token_hash, location_name, geofence_radius_meters, valid_from, valid_until, is_active, created_by) VALUES ('${tokenHash}', '${locationName.replace(/'/g, "''")}', 200, '${now.toISOString().slice(0, 19).replace('T', ' ')}', '${validUntil.toISOString().slice(0, 19).replace('T', ' ')}', 1, 1);`,
};

const jsonPath = path.join(outDir, 'attendance-qr-token.json');
fs.writeFileSync(jsonPath, JSON.stringify(output, null, 2), 'utf8');

// Also generate PNG if qrcode package is installed
try {
  const QRCode = require('qrcode');
  const pngPath = path.join(outDir, 'attendance-qr.png');
  QRCode.toFile(pngPath, token, { errorCorrectionLevel: 'M', width: 320, margin: 2 }, (err) => {
    if (err) {
      console.error('Failed to write QR PNG:', err.message);
      process.exit(1);
    }
    console.log('Exported QR PNG:', pngPath);
    console.log('Exported QR JSON:', jsonPath);
  });
} catch {
  console.log('Exported QR JSON:', jsonPath);
  console.log('NOTE: Install backend dependencies (npm install) to also export attendance-qr.png.');
}
