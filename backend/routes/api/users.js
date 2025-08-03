import express from 'express';
import User from '../../models/User.js';
import { isAuthenticated } from '../../middlewares/auth.js';
import bcrypt from 'bcrypt';

const router = express.Router();

router.get('/', async (req, res) => {
  const users = await User.find({}, 'name bio');
  res.json(users);
});

router.get('/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

router.delete('/me', isAuthenticated, async (req, res) => {
  try {
    const userId = req.user._id;
    await User.deleteOne({ _id: userId });
    req.logout(() => {
      res.clearCookie('connect.sid');
      res.status(200).json({ message: 'User deleted' });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Помилка при видаленні акаунту' });
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, bio, password } = req.body;

  try {
    const updateData = {};

    if (name) updateData.name = name;
    if (bio) updateData.bio = bio;

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateData.password = hashedPassword;
    }

    const updatedUser = await User.findByIdAndUpdate(id, updateData, { new: true });

    if (!updatedUser) {
      return res.status(404).json({ message: 'Користувача не знайдено' });
    }

    res.json({ message: 'Користувач оновлений', user: updatedUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Помилка сервера' });
  }
});

router.get('/:userId/articles/:articleId', async (req, res) => {
  try {
    const { userId, articleId } = req.params;

    const user = await User.findById(userId, 'articles name');

    if (!user) {
      return res.status(404).json({ error: 'Користувача не знайдено' });
    }

    const article = user.articles.find(a => a.id.toString() === articleId);

    if (!article) {
      return res.status(404).json({ error: 'Стаття не знайдена' });
    }

    res.json({
      article
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

export default router;