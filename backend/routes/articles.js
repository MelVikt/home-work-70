import express from 'express';
import { randomUUID } from 'crypto';
import Joi from 'joi';
import User from '../models/User.js';
import { isAuthenticated } from '../middlewares/auth.js';

const router = express.Router();

const articleSchema = Joi.object({
  title: Joi.string().min(3).max(100).required(),
  content: Joi.string().min(5).required()
});

router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 2; 
    const skip = (page - 1) * limit;

    const totalUsers = await User.countDocuments();

    const usersWithArticles = await User.find({}, { name: 1, articles: 1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const totalPages = Math.ceil(totalUsers / limit);

    const articles = usersWithArticles.flatMap(user =>
      (user.articles || []).map(article => ({
        ...article,
        author: user.name,
        userId: user._id.toString()
      }))
    );

    res.render('articles', {
      articles,
      page,
      totalPages,
      req,
    });
    
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка при отриманні статей');
  }
});

router.get('/create', isAuthenticated, (req, res) => {
  res.render('create-article', { req });
});

router.post('/create', isAuthenticated, async (req, res) => {
  const { error, value } = articleSchema.validate(req.body);
  if (error) {
    return res.status(400).send('Невірні дані: ' + error.details[0].message);
  }

  try {
    const userId = req.user._id;

    const newArticle = {
      id: randomUUID(),
      title: value.title,
      content: value.content
    };

    await User.updateOne(
      { _id: userId },
      { $push: { articles: newArticle } }
    );

    res.redirect(`/users/${userId.toString()}`);
  } catch (err) {
    console.error('Помилка при створенні статті:', err);
    res.status(500).send('Внутрішня помилка сервера');
  }
});

router.get('/:id', async (req, res) => {
  const articleId = req.params.id;

  try {
    const user = await User.findOne({ 'articles.id': articleId });

  if (!user) {
      return res.status(404).send('Статтю не знайдено');
    }

    const article = user.articles.find(a => a.id === articleId);

    res.render('article', {
      article,
      user,
      from: req.query.from || 'list',
      req,
      theme: req.cookies.theme || 'light'
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка сервера');
  }
});

router.get('/:id/edit', isAuthenticated, async (req, res) => {
  const articleId = req.params.id;
  const userId = req.user._id;

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).send('Користувача не знайдено');

    const article = (user.articles || []).find(a => a.id === articleId);
    if (!article) return res.status(404).send('Статтю не знайдено');

    res.render('edit-article', { article, req });
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка сервера');
  }
});

router.post('/:id/edit', isAuthenticated, async (req, res) => {
  const articleId = req.params.id;
  const { error, value } = articleSchema.validate(req.body);
  if (error) {
    return res.status(400).send('Невірні дані: ' + error.details[0].message);
  }

  try {
    const userId = req.user._id;

    await User.updateOne(
      { _id: userId, 'articles.id': articleId },
      {
        $set: {
          'articles.$.title': value.title,
          'articles.$.content': value.content
        }
      }
    );

    res.redirect(`/users/${userId.toString()}`);
  } catch (err) {
    console.error('Помилка при оновленні статті:', err);
    res.status(500).send('Внутрішня помилка сервера');
  }
});

router.post('/:id/delete', isAuthenticated, async (req, res) => {
  const articleId = req.params.id;
  const userId = req.user._id;

  try {
    await User.updateOne(
      { _id: userId },
      { $pull: { articles: { id: articleId } } }
    );

    res.redirect(`/users/${userId.toString()}`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Помилка сервера');
  }
});

router.post('/deleteMany', async (req, res) => {
  try {
    const result = await User.updateMany(
      {},
      { $set: { articles: [] } }
    );

    console.log(`Очищено статті у ${result.modifiedCount} користувачів`);
    res.redirect('/articles');
  } catch (err) {
    console.error('Помилка при видаленні всіх статей:', err);
    res.status(500).send('Помилка при видаленні всіх статей');
  }
});

export default router;
