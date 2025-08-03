import express from 'express';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import passport from 'passport';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import User from '../models/User.js';

dotenv.config();

const router = express.Router();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,       
    pass: process.env.GMAIL_PASS       
  }
});

router.get('/register', (req, res) => {
  res.render('register', { req });
});

router.post('/register', async (req, res) => {
  const { username, password, name } = req.body;

  if (!name || !username || !password) {
    return res.status(400).send('Усі поля обовʼязкові');
  }

  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).send('Користувач уже існує');
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);
    await User.create({ name, username, password: hash });


    res.redirect('/login');
  } catch {
    res.status(500).send('Помилка сервера');
  }
});

router.get('/login', (req, res) => {
  const error = req.session.messages?.[0];
  req.session.messages = []; 
  res.render('login', { req, error });
});

router.post('/login',
  passport.authenticate('local', {
    successRedirect: '/',
    failureRedirect: '/login',
    failureMessage: true
  })
);

router.get('/logout', (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.redirect('/');
  });
});

router.get('/reset-request', (req, res) => {
  res.render('reset-request');
});

router.post('/reset-request', async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ username: email });

  if (!user) {
    return res.status(404).send('Користувача не знайдено');
  }

  const token = crypto.randomBytes(32).toString('hex');
  user.resetToken = token;
  user.resetTokenExp = Date.now() + 3600000;
  await user.save();

  await transporter.sendMail({
    from: '"My App" <noreply@myapp.com>',
    to: email,
    subject: "Відновлення пароля",
    html: `
      <p>Щоб скинути пароль, натисніть:</p>
      <a href="http://localhost:4000/auth/reset-password/${token}">Відновити пароль</a>
    `
  });

  res.send('Інструкція для скидання пароля надіслана на email.');
});

router.get('/forgot-password', (req, res) => {
  res.render('forgot-password', { req });
});

router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ username: email });

  if (!user) {
    return res.status(404).send('Користувача не знайдено');
  }

  const token = crypto.randomBytes(32).toString('hex');
  user.resetToken = token;
  user.resetTokenExp = Date.now() + 3600000;
  await user.save();

  try {
    await transporter.sendMail({
      from: `"My App" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: "Відновлення пароля",
      html: `
        <p>Щоб скинути пароль, натисніть на посилання:</p>
        <a href="http://${req.headers.host}/auth/reset-password/${token}">Відновити пароль</a>
      `
    });

    res.send('Інструкція для скидання пароля надіслана на email.');
  } catch {
    res.status(500).send('Помилка при відправці листа');
  }
});

router.get('/reset-password/:token', async (req, res) => {
  const user = await User.findOne({
    resetToken: req.params.token,
    resetTokenExp: { $gt: Date.now() }
  });

  if (!user) {
    return res.status(400).send('Недійсний або прострочений токен');
  }

  res.render('reset-password', { token: req.params.token });
});

router.post('/reset-password/:token', async (req, res) => {
  const user = await User.findOne({
    resetToken: req.params.token,
    resetTokenExp: { $gt: Date.now() }
  });

  if (!user) {
    return res.status(400).send('Недійсний або прострочений токен');
  }

  user.password = await bcrypt.hash(req.body.password, 10);
  user.resetToken = null;
  user.resetTokenExp = null;
  await user.save();

  res.redirect('/login');
});

router.get('/auth/forgot-password', (req, res) => {
  res.render('forgot-password', { theme: req.theme || 'light' });
});

router.post('/auth/forgot-password', async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ username: email });

  if (!user) {
    return res.status(404).send('Користувача не знайдено');
  }

  const token = crypto.randomBytes(32).toString('hex');
  user.resetToken = token;
  user.resetTokenExp = Date.now() + 3600000;
  await user.save();


  await transporter.sendMail({
    from: '"My App" <noreply@myapp.com>',
    to: email,
    subject: "Відновлення пароля",
    html: `
      <p>Щоб скинути пароль, натисніть:</p>
      <a href="http://localhost:4000/auth/reset-password/${token}">Відновити пароль</a>
    `
  });

  res.send('Інструкція для скидання пароля надіслана на email.');
});

router.get('/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/auth/google/callback',
  passport.authenticate('google', {
    failureRedirect: '/login',
    successRedirect: '/'
  })
);

router.get('/reset', (req, res) => {
  res.render('reset-request', { req });
});

router.post('/reset', async (req, res) => {
  const { username } = req.body;
  const user = await User.findOne({ username });

  if (!user) return res.status(400).send('Користувача не знайдено');

  const token = crypto.randomBytes(20).toString('hex');
  user.resetToken = token;
  await user.save();

  const resetUrl = `http://localhost:${process.env.PORT || 4000}/reset/${token}`;
  
transporter.sendMail({
  to: user.username,
  subject: 'Відновлення пароля',
  html: `<p>Натисніть <a href="${resetUrl}">тут</a>, щоб скинути пароль.</p>`
}, (err, info) => {
  if (err) {
    console.error('Помилка надсилання:', err);
    return res.status(500).send('Не вдалося надіслати листа');
  } else {
    console.log('Email надіслано:', info.response);
    res.send('Лист надіслано! Перевірте пошту.');
  }
});
  res.send('Лист надіслано! Перевірте пошту.');
});

router.get('/reset/:token', async (req, res) => {
  const user = await User.findOne({ resetToken: req.params.token });
  if (!user) return res.status(400).send('Недійсний токен');

  res.render('reset-password', { token: req.params.token, req });
});

router.post('/reset/:token', async (req, res) => {
  const user = await User.findOne({ resetToken: req.params.token });
  if (!user) return res.status(400).send('Токен недійсний або застарілий');

  const bcrypt = await import('bcrypt');
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(req.body.password, salt);

  user.password = hash;
  user.resetToken = null;
  await user.save();

  res.redirect('/login');
});

export default router;
