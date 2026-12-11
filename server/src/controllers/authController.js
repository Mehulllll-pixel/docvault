const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const userResponse = (u) => ({ id: u._id, name: u.name, email: u.email });

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const user = await User.create({ name, email, password });
    res.status(201).json({ success: true, token: signToken(user._id), user: userResponse(user) });
  } catch (err) { next(err); }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError('Email and password are required', 400);

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    // Same message for both cases so attackers can't tell which emails exist
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Invalid email or password', 401);
    }
    res.json({ success: true, token: signToken(user._id), user: userResponse(user) });
  } catch (err) { next(err); }
};

// GET /api/auth/me
exports.me = (req, res) => res.json({ success: true, user: userResponse(req.user) });