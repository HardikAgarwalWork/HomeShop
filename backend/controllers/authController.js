const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const sendEmail = require('../utils/sendEmail');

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

const createOtpPayload = () => ({
  otp: Math.floor(100000 + Math.random() * 900000).toString(),
  otpExpires: Date.now() + 10 * 60 * 1000,
});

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
    const { otp, otpExpires } = createOtpPayload();
    const user = await User.create({ 
      name: trimmedName,
      email: normalizedEmail, 
      password: hashedPassword,
      otp,
      otpExpires,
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

    const prevOtp = user.otp;
    const prevOtpExpires = user.otpExpires;
    const { otp, otpExpires } = createOtpPayload();

    user.otp = otp;
    user.otpExpires = otpExpires;
    await user.save();

    try {
      await sendOtpEmail(user.email, otp, 'Home-shop - New Verification OTP');
    } catch (emailError) {
      user.otp = prevOtp;
      user.otpExpires = prevOtpExpires;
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

        if (user.otp !== trimmedOtp) {
            return res.status(400).json({
                message: "Invalid OTP"
            });
        }

        if (user.otpExpires < Date.now()) {
            return res.status(400).json({
                message: "OTP has expired"
            });
        }

        user.isVerified = true;
        user.otp = undefined;
        user.otpExpires = undefined;
        await user.save();

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id)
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
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { registerUser, resendOTP, verifyOTP, loginUser, getMe, getUsers };