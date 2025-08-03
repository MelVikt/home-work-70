import { useEffect, useState } from 'react';

function App() {
  const [stats, setStats] = useState(null);
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    if (!document.querySelector('#main-style')) {
      const link = document.createElement('link');
      link.id = 'main-style';
      link.rel = 'stylesheet';
      link.href = 'http://localhost:4000/style.css?v=' + Date.now(); 
      document.head.appendChild(link);
    }
    fetch('/api/stats')
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(console.error);

    fetch('/api/me')
      .then(res => res.json())
      .then(data => {
        if (data.user) setUser(data.user);
        if (data.theme) setTheme(data.theme);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    document.body.dataset.theme = theme;
  }, [theme]);

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm('Ви впевнені, що хочете видалити свій акаунт?');
    if (!confirmed) return;

    const res = await fetch('/users/me', {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      window.location.href = '/';
    } else {
      alert('Помилка при видаленні акаунту');
    }
  };

  const handleToggleTheme = async () => {
    await fetch('/toggle-theme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `returnTo=/`
    });
    window.location.reload();
  };

  if (!stats) return <p>Завантаження...</p>;

  return (
    <div>
      <h1 className="heading">Ласкаво просимо на сайт!</h1>

      <h2>Статистика сайту</h2>
      <ul>
        <li>Середній вік користувачів: {stats.avgAge}</li>
        <li>Загальна кількість авторів: {stats.totalAuthors}</li>
        <li>Загальна кількість статей: {stats.totalArticles}</li>
        <li>Користувачів з фото: {stats.usersWithPhoto}</li>
      </ul>

      {user ? (
        <>
          <p>Вітаємо, {user.name}!</p>
          <a href="/logout">Вийти</a>
          <form>
            <button onClick={handleDeleteAccount} className="action-link">Видалити мій акаунт</button>
          </form>
        </>
      ) : (
        <>
          <a href="/login">Увійти</a> | <a href="/register">Зареєструватися</a>
        </>
      )}

      <p>Оберіть розділ:</p>
      <ul className="content-list">
        <li className="list-item"><a href="/users">Автори</a></li>
        <li className="list-item"><a href="/articles">Статті</a></li>
      </ul>

      <form className="theme-toggle-form">
        <button onClick={handleToggleTheme}>
          Перемкнути на {theme === 'dark' ? 'світлу' : 'темну'} тему
        </button>
      </form>
    </div>
  );
}

export default App;
