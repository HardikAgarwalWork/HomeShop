const crypto = require('crypto');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const sendEmail = require('../utils/sendEmail');

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 30 * 1000;

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findUserByEmail = async (normalizedEmail) => {
  if (!normalizedEmail) return null;
  let user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    user = await User.findOne({
      email: { $regex: `^${escapeRegex(normalizedEmail)}$`, $options: 'i' },
    });
  }
  return user;
};

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const hashOtp = (otp) =>
  crypto
    .createHmac('sha256', process.env.JWT_SECRET || 'homeshop-otp-fallback-secret')
    .update(String(otp))
    .digest('hex');

const isOtpMatch = (storedOtp, candidateOtp) => {
  if (!storedOtp || !candidateOtp) return false;
  // Compare hashed OTPs in constant time (supports legacy 6-digit plaintext OTPs if present)
  const expectedValue = storedOtp.length === 6 ? String(candidateOtp) : hashOtp(candidateOtp);
  const storedBuf = Buffer.from(String(storedOtp), 'utf8');
  const candidateBuf = Buffer.from(expectedValue, 'utf8');
  if (storedBuf.length !== candidateBuf.length) return false;
  return crypto.timingSafeEqual(storedBuf, candidateBuf);
};

const createOtpPayload = () => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  return {
    otp,
    otpHash: hashOtp(otp),
    otpExpires: new Date(Date.now() + OTP_EXPIRY_MS),
  };
};

const sendOtpEmail = async (email, otp, subject = 'Welcome to Home-shop - Your OTP') => {
  const message = `
    <h2>Verify Your Email</h2>
    <p>Your one-time verification OTP is: <strong>${otp}</strong></p>
    <p>This code expires in 10 minutes.</p>
    <p>If you didn't create this account, you can safely ignore this email.</p>
  `;

  await sendEmail({
    email,
    subject,
    message,
  });
};

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);
    const trimmedName = String(name || '').trim();

    if (!trimmedName || !normalizedEmail || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    
    const userExists = await findUserByEmail(normalizedEmail);
    if (userExists && userExists.isVerified) return res.status(400).json({ message: 'User already exists' });
        // Remove old unverified user (if any)
    if (userExists && !userExists.isVerified) {
      await User.deleteOne({ _id: userExists._id });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const { otp, otpHash, otpExpires } = createOtpPayload();
    const user = await User.create({ 
      name: trimmedName,
      email: normalizedEmail, 
      password: hashedPassword,
      otp: otpHash,
      otpExpires,
      otpAttempts: 0,
      otpLastSentAt: new Date(),
      isVerified: false
    });
    if (user) {
      try {
        await sendOtpEmail(user.email, otp);
      } catch (emailError) {
        // Roll back newly created unverified user so failed emails don't leave broken signups
        await User.deleteOne({ _id: user._id });
        return res.status(502).json({
          message: 'Could not send verification OTP email. Please try again.',
        });
      }

      res.status(201).json({
        //_id: user._id,
        message: "OTP sent successfully. Please verify your email.",
        name: user.name,
        email: user.email,
        // role: user.role,
        // token: generateToken(user._id)
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const resendOTP = async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body?.email);
    if (!normalizedEmail) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await findUserByEmail(normalizedEmail);
    if (!user) {
      return res.status(404).json({ message: 'User not found. Please register again.' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Email is already verified. Please log in.' });
    }

    if (user.otpLastSentAt) {
      const elapsedMs = Date.now() - new Date(user.otpLastSentAt).getTime();
      if (elapsedMs < RESEND_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
        return res.status(429).json({
          message: `Please wait ${waitSeconds}s before requesting a new OTP.`,
        });
      }
    }

    const prevOtp = user.otp;
    const prevOtpExpires = user.otpExpires;
    const prevOtpAttempts = user.otpAttempts;
    const prevOtpLastSentAt = user.otpLastSentAt;
    const { otp, otpHash, otpExpires } = createOtpPayload();

    user.otp = otpHash;
    user.otpExpires = otpExpires;
    user.otpAttempts = 0;
    user.otpLastSentAt = new Date();
    await user.save();

    try {
      await sendOtpEmail(user.email, otp, 'Home-shop - New Verification OTP');
    } catch (emailError) {
      user.otp = prevOtp;
      user.otpExpires = prevOtpExpires;
      user.otpAttempts = prevOtpAttempts;
      user.otpLastSentAt = prevOtpLastSentAt;
      await user.save().catch((rollbackErr) =>
        console.error('Failed to roll back OTP after email error:', rollbackErr.message)
      );
      return res.status(502).json({
        message: 'Could not send verification OTP email. Please try again.',
      });
    }

    res.json({ message: 'A new OTP has been sent to your email.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const verifyOTP = async (req, res) => {
    try {

        const { email, otp } = req.body;
        const normalizedEmail = normalizeEmail(email);
        const trimmedOtp = String(otp || '').trim();

        if (!normalizedEmail || !trimmedOtp) {
            return res.status(400).json({
                message: "Email and OTP are required"
            });
        }

        const user = await findUserByEmail(normalizedEmail);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (user.isVerified) {
            return res.status(400).json({
                message: "Email is already verified. Please log in."
            });
        }

        if (!user.otp || !user.otpExpires) {
            return res.status(400).json({
                message: "No active OTP found. Please request a new OTP."
            });
        }

        if (new Date(user.otpExpires).getTime() < Date.now()) {
            await User.updateOne(
                { _id: user._id },
                { $unset: { otp: 1, otpExpires: 1 }, $set: { otpAttempts: 0 } }
            );
            return res.status(400).json({
                message: "OTP has expired. Please request a new OTP."
            });
        }

        if ((user.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
            await User.updateOne(
                { _id: user._id },
                { $unset: { otp: 1, otpExpires: 1 } }
            );
            return res.status(429).json({
                message: "Too many invalid OTP attempts. Please request a new OTP."
            });
        }

        if (!isOtpMatch(user.otp, trimmedOtp)) {
            const updatedUser = await User.findOneAndUpdate(
                { _id: user._id, otp: user.otp, otpAttempts: { $lt: MAX_OTP_ATTEMPTS } },
                { $inc: { otpAttempts: 1 } },
                { new: true }
            );

            const attemptsUsed = updatedUser ? updatedUser.otpAttempts : MAX_OTP_ATTEMPTS;
            if (attemptsUsed >= MAX_OTP_ATTEMPTS) {
                await User.updateOne(
                    { _id: user._id },
                    { $unset: { otp: 1, otpExpires: 1 } }
                );
                return res.status(429).json({
                    message: "Too many invalid OTP attempts. Please request a new OTP."
                });
            }

            const remaining = MAX_OTP_ATTEMPTS - attemptsUsed;
            return res.status(400).json({
                message: `Invalid OTP. ${remaining} attempt(s) remaining.`
            });
        }

        const verifiedUser = await User.findOneAndUpdate(
            { _id: user._id, otp: user.otp, otpAttempts: { $lt: MAX_OTP_ATTEMPTS } },
            {
                $set: { isVerified: true, otpAttempts: 0 },
                $unset: { otp: 1, otpExpires: 1, otpLastSentAt: 1 }
            },
            { new: true }
        );

        if (!verifiedUser) {
            return res.status(429).json({
                message: "Too many invalid OTP attempts. Please request a new OTP."
            });
        }

        res.json({
            _id: verifiedUser._id,
            name: verifiedUser.name,
            email: verifiedUser.email,
            role: verifiedUser.role,
            token: generateToken(verifiedUser._id)
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// const loginUser = async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     const user = await User.findOne({ email });

//     if (user && (await bcrypt.compare(password, user.password))) {
//       res.json({
//         _id: user._id,
//         name: user.name,
//         email: user.email,
//         role: user.role,
//         token: generateToken(user._id)
//       });
//     } else {
//       res.status(401).json({ message: 'Invalid email or password' });
//     }
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// ================= LOGIN =================
const loginUser = async (req, res) => {
  try {

    const { email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(400).json({
        message: 'Email and password are required',
      });
    }

    const user = await findUserByEmail(normalizedEmail);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    if (!user.isVerified) {
      return res.status(401).json({
        message: 'Please verify your email first.',
        needsVerification: true,
        email: user.email,
      });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


const getMe = async (req, res) => {
  res.json({
    _id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
  });
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password -otp -otpExpires -otpAttempts -otpLastSentAt');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { registerUser, resendOTP, verifyOTP, loginUser, getMe, getUsers };