import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();
const SECRET_KEY = process.env.SECRET_KEY;

export async function userFromToken(req, res, next) {
  const token = req.cookies.token;
  if (token) {
    try {
      const payload = jwt.verify(token, SECRET_KEY);
      const user = await User.findOne({ name: payload.name });
      if (user) {
        req.user = user;
      }
    } catch (err) {
      res.clearCookie('token');
    }
  }
  next();
}

export function isAuthenticated(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/login');
}