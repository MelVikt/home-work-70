import express from 'express';
import User from '../models/User.js';
import { isAuthenticated } from '../middlewares/auth.js';
import bcrypt from 'bcrypt';
import methodOverride from 'method-override';

const router = express.Router();
router.use(methodOverride('_method')); 

router.get('/manage', async (req, res) => {
  try {
    const users = await User.find({}, 'name bio');
    res.render('manage-users', { users, theme: req.theme || 'light', req });
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка сервера');
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, bio, password } = req.body;
    if (!name || !password) {
      return res.status(400).send('Імʼя та пароль обовʼязкові');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      bio: bio || '',
      password: hashedPassword,
      articles: [],
      resetToken: null,
    });

    await newUser.save();

    res.redirect('/users/manage');
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка сервера');
  }
});

router.post('/insertMany', async (req, res) => {
  try {
    const { name = [], bio = [], password = [] } = req.body;

    const users = [];

    for (let i = 0; i < name.length; i++) {
      if (!name[i] || !password[i]) continue;

      const hashedPassword = await bcrypt.hash(password[i], 10);

      users.push({
        name: name[i],
        bio: bio[i] || '',
        password: hashedPassword,
        articles: [],
        resetToken: null
      });
    }

    if (users.length === 0) {
      return res.status(400).send('Жодного коректного користувача для вставки');
    }

    await User.insertMany(users);
    res.redirect('/users/manage');
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка при масовому додаванні користувачів');
  }
});

router.get('/:id/edit', async (req, res) => {
  const { id } = req.params;
  try {
    const users = await User.find();
    const editUser = await User.findById(id);

    if (!editUser) return res.status(404).send('Користувача не знайдено');

    res.render('manage-users', { users, editUser, theme: req.theme || 'light', req });
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка при завантаженні форми редагування');
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, bio, password } = req.body;

  try {
    const update = {
      name,
      bio,
    };

    if (password && password.trim() !== '') {
      const hashed = await bcrypt.hash(password, 10);
      update.password = hashed;
    }

    const result = await User.updateOne({ _id: id }, { $set: update });


    if (result.modifiedCount === 0) {
      return res.status(404).send('Користувача не знайдено або нічого не змінено');
    }

    res.redirect('/users/manage');
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка при оновленні користувача');
  }
});

router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1; 
    const limit = 2; 
    const skip = (page - 1) * limit;

    const users = await User.find({}, 'name bio').skip(skip).limit(limit).lean();
    const totalUsers = await User.countDocuments();
    const totalPages = Math.ceil(totalUsers / limit);

    res.render('users', {
      users,
      page,
      totalPages,
      req,
     });

  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка сервера');
  }
});

router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).render('error', { req });

    user.id = user._id.toString();
    res.render('user', { user, articles: user.articles || [], req });
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка сервера');
  }
});

router.get('/:id/articles/:articleId', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).send('User not found');

    const article = (user.articles || []).find(a => a.id.toString() === req.params.articleId);
    if (!article) return res.status(404).send('Article not found');

    user.id = user._id.toString();
    const from = req.query.from || 'user';

    res.render('article', { article, user, from, req, theme: req.cookies.theme || 'light' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка сервера');
  }
});

router.delete('/me', isAuthenticated, async (req, res) => {
  try {
    const userId = req.user._id;

    await User.deleteOne({ _id: userId });

    req.logout(err => {
      if (err) {
        console.error('Помилка при logout після видалення:', err);
        return res.status(500).json({ error: 'Logout error' });
      }

      res.clearCookie('connect.sid');
      res.json({ success: true });
    });
  } catch (err) {
    console.error('Помилка при видаленні користувача:', err);
    res.status(500).json({ error: 'Помилка при видаленні акаунту' });
  }
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await User.deleteOne({ _id: id });

    if (result.deletedCount === 0) {
      return res.status(404).send('Користувача не знайдено');
    }

    res.redirect('/users/manage');
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка при видаленні користувача');
  }
});

export default router;
