/**
 * Razorpay Configuration
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * MOCK MODE (currently active)
 * ─────────────────────────────────────────────────────────────────────────────
 * Razorpay initialisation is disabled. The app runs in mock-payment mode.
 * No valid RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are required.
 *
 * To RE-ENABLE live Razorpay:
 *   1. Set PAYMENT_MOCK=false  (or remove the env var) in server/.env
 *   2. Fill in RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env
 *   3. The payment.service.js already contains the real Razorpay calls –
 *      they are wrapped in  if (PAYMENT_MOCK) { … } else { … }  blocks,
 *      so flipping the flag is all that is needed.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/* ── REAL INITIALISATION (kept, but only activated when not in mock mode) ──
 *
 * const Razorpay = require('razorpay');
 *
 * const razorpay = new Razorpay({
 *   key_id:     process.env.RAZORPAY_KEY_ID,
 *   key_secret: process.env.RAZORPAY_KEY_SECRET,
 * });
 *
 * module.exports = razorpay;
 */

// Export null – payment.service.js checks PAYMENT_MOCK before using this.
module.exports = null;
