import express from 'express';
import User from '../../models/User.js';
import { isAuthenticated } from '../../middlewares/auth.js';
import { randomUUID } from 'crypto';

const router = express.Router();

router.get('/', async (req, res) => {
  const usersWithArticles = await User.find({}, { name: 1, articles: 1 });
  const articles = usersWithArticles.flatMap(user =>
    (user.articles || []).map(article => ({
      ...article,
      author: user.name,
      userId: user._id.toString()
    }))
  );
  res.json(articles);
});

router.post('/', isAuthenticated, async (req, res) => {
  const { title, content } = req.body;
  const newArticle = { id: randomUUID(), title, content };

  await User.updateOne(
    { _id: req.user._id },
    { $push: { articles: newArticle } }
  );

  res.status(201).json(newArticle);
});

router.put('/:id', isAuthenticated, async (req, res) => {
  const { title, content } = req.body;
  await User.updateOne(
    { _id: req.user._id, 'articles.id': req.params.id },
    { $set: { 'articles.$.title': title, 'articles.$.content': content } }
  );
  res.status(200).json({ message: 'Article updated' });
});

router.delete('/:id', isAuthenticated, async (req, res) => {
  await User.updateOne(
    { _id: req.user._id },
    { $pull: { articles: { id: req.params.id } } }
  );
  res.status(200).json({ message: 'Article deleted' });
});

export default router;