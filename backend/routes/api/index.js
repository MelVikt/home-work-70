import express from 'express';
import usersApi from './users.js';
import articlesApi from './articles.js';
import User from '../../models/User.js';

const router = express.Router();

router.use('/users', usersApi);
router.use('/articles', articlesApi);

router.get('/stats', async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $facet: {
          avgAge: [
            { $match: { age: { $exists: true, $type: 'number' } } },
            { $group: { _id: null, avgAge: { $avg: '$age' } } }
          ],
          totalAuthors: [{ $count: 'count' }],
          totalArticles: [
            { $unwind: '$articles' },
            { $group: { _id: null, totalArticles: { $sum: 1 } } }
          ],
          usersWithPhoto: [
            { $match: { photo: { $exists: true, $ne: '' } } },
            { $count: 'count' }
          ]
        }
      }
    ]);

    const data = stats[0] || {};
    res.json({
      avgAge: data.avgAge?.[0]?.avgAge?.toFixed(1) || '–',
      totalAuthors: data.totalAuthors?.[0]?.count || 0,
      totalArticles: data.totalArticles?.[0]?.totalArticles || 0,
      usersWithPhoto: data.usersWithPhoto?.[0]?.count || 0
    });
  } catch (err) {
    res.status(500).json({ error: 'Помилка при отриманні статистики' });
  }
});

router.get('/me', (req, res) => {
  res.json({
    user: req.user ? { name: req.user.name, _id: req.user._id } : null,
    theme: req.cookies.theme || 'light'
  });
});

export default router;
