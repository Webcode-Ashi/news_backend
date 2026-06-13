const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');

// Create reusable transporter object using ethereal email
// This is perfect for testing since it logs a URL to view the email instead of actually sending it.
let transporter;

const setupTransporter = async () => {
  try {
    let testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: testAccount.user, // generated ethereal user
        pass: testAccount.pass, // generated ethereal password
      },
    });
    console.log('✅ Nodemailer (Ethereal) ready for Magic Links');
  } catch (error) {
    console.error('❌ Failed to setup Nodemailer:', error);
  }
};
setupTransporter();

exports.login = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    // Find or create user
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ email });
    }

    // Generate random token (32 bytes -> 64 hex characters)
    const token = crypto.randomBytes(32).toString('hex');
    
    // Hash token for saving in DB (security best practice)
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    
    // Set token and expiry (15 mins)
    user.magicLinkToken = hashedToken;
    user.magicLinkExpires = Date.now() + 15 * 60 * 1000;
    await user.save();

    // The token sent via email is unhashed
    const verificationUrl = `http://localhost:5175/verify?token=${token}`;

    // Send email
    const info = await transporter.sendMail({
      from: '"magni-fi-Idea" <noreply@magni-fi-idea.com>',
      to: user.email,
      subject: "Sign in to magni-fi-Idea",
      html: `
        <h2>Sign in to magni-fi-Idea</h2>
        <p>Click the link below to securely sign in to your account. This link will expire in 15 minutes.</p>
        <a href="${verificationUrl}" style="display:inline-block;padding:10px 20px;background-color:#1A1A1A;color:#FFFFFF;text-decoration:none;border-radius:5px;">Sign In</a>
        <p>Or copy and paste this link: <br/> ${verificationUrl}</p>
      `,
    });

    console.log("-----------------------------------------");
    console.log("📧 MAGIC LINK EMAIL SENT TO: ", user.email);
    console.log("👉 Preview URL: ", nodemailer.getTestMessageUrl(info));
    console.log("-----------------------------------------");

    res.status(200).json({ 
      success: true, 
      message: 'Magic link sent. Check your email (or terminal log for preview)!' 
    });

  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ success: false, error: 'Failed to send magic link' });
  }
};

exports.verify = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ success: false, error: 'Token is required' });
    }

    // Hash the token from the URL to compare with DB
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      magicLinkToken: hashedToken,
      magicLinkExpires: { $gt: Date.now() } // Ensure it hasn't expired
    });

    if (!user) {
      return res.status(400).json({ success: false, error: 'Token is invalid or has expired' });
    }

    // Token is valid, clear it
    user.magicLinkToken = undefined;
    user.magicLinkExpires = undefined;
    await user.save();

    // Generate JWT
    const jwtSecret = process.env.JWT_SECRET || 'fallback_secret_for_development_only';
    const jwtToken = jwt.sign(
      { id: user._id, email: user.email }, 
      jwtSecret, 
      { expiresIn: '30d' }
    );

    res.status(200).json({
      success: true,
      token: jwtToken,
      user: {
        id: user._id,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Verify Error:', error);
    res.status(500).json({ success: false, error: 'Failed to verify token' });
  }
};
