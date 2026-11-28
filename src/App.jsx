import { useEffect, useRef, useState } from 'react';
import { createCinema, ROWS, LET } from './cinema.js';

const BASE = import.meta.env.BASE_URL;
// الأفلام: poster من public/posters، و yt هو معرّف فيديو يوتيوب (التريلر). لتشغيل ملف mp4 بدلاً منه استخدم src.
const MOVIES = [
  { id: 'm1', title: 'Charlie and the Chocolate Factory', year: 2005, genre: 'عائلي / خيال', poster: BASE + 'posters/01.jpg', yt: 'OFVGCUIXJls' },
  { id: 'm2', title: 'White Chicks', year: 2004, genre: 'كوميديا', poster: BASE + 'posters/02.jpg', yt: 'aeVkbNka9HM' },
  { id: 'm3', title: 'Mr. and Mrs. Smith', year: 2005, genre: 'أكشن / رومانسي', poster: BASE + 'posters/03.jpg', yt: 'CZ0B22z22pI' },
  { id: 'm4', title: 'Coraline', year: 2009, genre: 'رسوم متحركة / رعب', poster: BASE + 'posters/04.jpg', yt: 'm9bOpeuvNwY' },
  { id: 'm5', title: "Miss Peregrine’s Home for Peculiar Children", year: 2016, genre: 'خيال / مغامرة', poster: BASE + 'posters/05.jpg', yt: 'DN1uhnnKscY' },
  { id: 'm6', title: '500 Days of Summer', year: 2009, genre: 'رومانسي / كوميديا', poster: BASE + 'posters/06.jpg', yt: 'PsD0NpFSADM' },
  { id: 'm7', title: 'Black Swan', year: 2010, genre: 'دراما / إثارة', poster: BASE + 'posters/07.jpg', yt: 'B7nU1RCkrnQ' },
  { id: 'm8', title: 'Alice in Wonderland', year: 2010, genre: 'خيال / مغامرة', poster: BASE + 'posters/08.jpg', yt: 'anvGUW-vsLE' },
  { id: 'm9', title: 'Divergent', year: 2014, genre: 'خيال علمي / أكشن', poster: BASE + 'posters/09.jpg', yt: 'sToQ6ryDc04' },
  { id: 'm10', title: 'The Fault in Our Stars', year: 2014, genre: 'رومانسي / دراما', poster: BASE + 'posters/10.jpg', yt: '9ItBvH5J6ss' },
  { id: 'm11', title: 'Jumanji', year: 2019, genre: 'مغامرة / كوميديا', poster: BASE + 'posters/11.jpg', yt: 'v_TJKwJwN0E' },
  { id: 'm12', title: 'The Princess Diaries', year: 2001, genre: 'كوميديا / عائلي', poster: BASE + 'posters/12.jpg', yt: 'G3jzLo31DTk' },
  { id: 'm13', title: 'The Devil Wears Prada', year: 2006, genre: 'كوميديا / دراما', poster: BASE + 'posters/13.jpg', yt: '6ZOZwUQKu3E' },
  { id: 'm14', title: 'Harry Potter', year: '2001–2011', genre: 'خيال / مغامرة', poster: BASE + 'posters/14.jpg', yt: '80kuiBq95So' },
  { id: 'm15', title: 'Home Alone', year: 1990, genre: 'عائلي / كوميديا', poster: BASE + 'posters/15.jpg', yt: 'jEDaVHmw7r4' },
  { id: 'm16', title: 'Me Before You', year: 2016, genre: 'رومانسي / دراما', poster: BASE + 'posters/16.jpg', yt: 'T0MmkG_nG1U' },
  { id: 'm17', title: 'Terrifier', year: 2016, genre: 'رعب', poster: BASE + 'posters/17.jpg', yt: 'JJ9nrpdFE8o' },
  { id: 'm18', title: 'How to Lose a Guy in 10 Days', year: 2003, genre: 'رومانسي / كوميديا', poster: BASE + 'posters/18.jpg', yt: '2ZMGk_Ml1fc' },
];
const SNACKS = [
  { id: 'pop-s', k: 'popcorn', name: 'بوشار صغير', price: 4 },
  { id: 'pop-l', k: 'popcorn', name: 'بوشار كبير', price: 7 },
  { id: 'drink', k: 'drink', name: 'مشروب غازي', price: 3 },
];
const TAKEN = new Set(['4C', '4D', '5D', '5E', '6B', '6C', '6E', '7D', '7E', '7F', '3A', '8G', '8H', '9B']);

const priceFor = (r) => 9 + (r >= 5 && r <= 7 ? 3 : r <= 2 ? -2 : 0);
function notesFor(r, l) {
  const n = [];
  if (r <= 2) n.push('قريب جداً من الشاشة: ستحتاج أن ترفع رأسك.');
  else if (r >= 5 && r <= 7) n.push('المنتصف: أفضل زاوية للمشاهدة.');
  else if (r >= 9) n.push('الصفوف الخلفية: ترى الشاشة كاملة وبعيد عن الزحام.');
  if (l === 'A' || l === 'H') n.push('جانب القاعة: الصورة تبدو بزاوية مائلة قليلاً.');
  if (l === 'D' || l === 'E') n.push('بجانب الممر: خروج سهل بدون إزعاج أحد.');
  return n;
}

export default function App() {
  const stageRef = useRef(null), hall = useRef(null);
  const [movie, setMovie] = useState(null);
  const [sel, setSel] = useState({ r: 6, l: 'D' });
  const [playing, setPlaying] = useState(false);
  const [order, setOrder] = useState({});

  useEffect(() => {
    if (!movie) return;
    hall.current = createCinema(stageRef.current);
    hall.current.setMovie(movie);
    hall.current.select(sel.r, sel.l);
    return () => { hall.current.dispose(); setPlaying(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movie]);
  useEffect(() => { hall.current && hall.current.select(sel.r, sel.l); }, [sel]);
  useEffect(() => { hall.current && hall.current.setPlaying(playing); }, [playing]);
  useEffect(() => {
    const has = (k) => SNACKS.some((s) => s.k === k && order[s.id] > 0);
    hall.current && hall.current.setSnack({ popcorn: has('popcorn'), drink: has('drink') });
  }, [order]);

  if (!movie) {
    return (
      <main className="pick">
        <h1>سينما مقعدي</h1>
        <p>اختر فيلماً، ثم اجلس في مقعدك قبل أن تحجز.</p>
        <div className="movies">
          {MOVIES.map((m) => (
            <button key={m.id} className="movie" aria-label={`${m.title} (${m.year})`} onClick={() => setMovie(m)}>
              <img src={m.poster} alt="" loading="lazy" />
              <span>{m.genre}</span>
            </button>
          ))}
        </div>
      </main>
    );
  }

  const total = SNACKS.reduce((s, x) => s + (order[x.id] || 0) * x.price, 0);
  const bump = (id, d) => setOrder((o) => ({ ...o, [id]: Math.max(0, (o[id] || 0) + d) }));

  return (
    <main className="hall">
      <section className="mapcol" aria-label="خريطة المقاعد">
        <button className="back" onClick={() => setMovie(null)}>تغيير الفيلم</button>
        <div className="screenbar">الشاشة</div>
        <div className="seats">
          {Array.from({ length: ROWS }, (_, i) => i + 1).map((r) => (
            <div className="row" key={r}>
              {LET.map((l, i) => {
                const id = r + l, taken = TAKEN.has(id);
                return (
                  <span key={l} style={{ display: 'contents' }}>
                    {i === 4 && <span className="num">{r}</span>}
                    <button className="seat" disabled={taken} aria-label={`المقعد ${id}${taken ? ' محجوز' : ''}`}
                      aria-pressed={sel.r === r && sel.l === l} onClick={() => setSel({ r, l })}>{l}</button>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <section className="view">
        <div className="stage" ref={stageRef}>
          <div className="hint">اسحب لتنظر حولك</div>
        </div>
        <div className="info" aria-live="polite">
          <h2>{movie.title} <small>{movie.year}</small> <b>{sel.r}{sel.l}</b></h2>
          <div className="price"><b>${priceFor(sel.r)}</b> <span>سعر تقريبي للتجربة</span></div>
          <ul>{notesFor(sel.r, sel.l).map((t) => <li key={t}>{t}</li>)}</ul>
          <button className="btn" onClick={() => setPlaying((p) => !p)}>{playing ? 'أوقف الفيلم' : 'شغّل الفيلم'}</button>
          <div className="snacks">
            {SNACKS.map((s) => (
              <div key={s.id} className="snack">
                <span>{s.name} <i>${s.price}</i></span>
                <span className="qty">
                  <button aria-label={`أنقص ${s.name}`} onClick={() => bump(s.id, -1)}>−</button>
                  <b>{order[s.id] || 0}</b>
                  <button aria-label={`أضف ${s.name}`} onClick={() => bump(s.id, 1)}>+</button>
                </span>
              </div>
            ))}
            <div className="total">مجموع الطلبات: <b>${total}</b></div>
          </div>
        </div>
      </section>
    </main>
  );
}
