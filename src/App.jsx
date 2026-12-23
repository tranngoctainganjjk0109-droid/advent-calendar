import StampArt from './StampArt';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Papa from 'papaparse';
import {
  SOUND_KEY,
  getTodayVN,
  getTileStatus,
  loadOpenedDates,
  loadOpenedDays,
  normalizeDate,
  persistProgress,
  readValue,
  writeValue,
} from './utils/adventStorage';

const START_DATE = '2026-12-17';
const END_DATE = '2027-02-04';
const DAYS_TOTAL = 1 + (Date.parse(END_DATE) - Date.parse(START_DATE)) / 86_400_000;
const OFFSET_MS = 7 * 60 * 60 * 1000;
const END_UTC = Date.parse(END_DATE) - OFFSET_MS;

function createDays() {
  const [year, month, day] = START_DATE.split('-').map(Number);
  return Array.from({ length: DAYS_TOTAL }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day + index)).toISOString().slice(0, 10);
    return { day: index + 1, date };
  });
}

function normalizeAnswer(value) {
  return String(value || '')
    .normalize('NFC')
    .toLocaleLowerCase('vi-VN')
    .replace(/\p{P}+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function playTone(enabled, frequency = 660, duration = 0.1) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.06, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
    oscillator.onended = () => context.close();
  } catch {
    // Audio is decorative; a blocked audio context should not affect gameplay.
  }
}

const BADGES = [
  { id: 'first', title: 'Quà đầu tiên', code: '01', total: 1 },
  { id: 'week', title: 'Một tuần bên nhau', code: '07', total: 7 },
  { id: 'christmas', title: 'Noel ấm áp', code: '25/12', day: 9 },
  { id: 'newyear', title: 'Năm mới 2027', code: '01/01', day: 16 },
  { id: 'halfway', title: 'Nửa hành trình', code: '25/50', total: 25 },
  { id: 'speed', title: 'Tăng tốc', code: '30/50', total: 30 },
  { id: 'spring', title: 'Sắp Tết rồi', code: '35/50', total: 35 },
  { id: 'clock', title: 'Đếm ngược', code: '40/50', total: 40 },
  { id: 'finish', title: 'Cán đích', code: '45/50', total: 45 },
  { id: 'final', title: 'Ô cuối cùng', code: '50/50', total: DAYS_TOTAL },
];

function hasBadge(badge, opened) {
  return badge.day ? opened.has(badge.day) : opened.size >= badge.total;
}

function Progress({ opened, pending, onFinish }) {
  const count = BADGES.filter((badge) => hasBadge(badge, opened)).length;

  return (
    <section className="play-stats" aria-label="Tiến độ và bộ sưu tập huy hiệu">
      <div className="streak-card">
        <span className="stat-icon">🔥</span>
        <div>
          <small>TỔNG NGÀY ĐÃ MỞ</small>
          <strong aria-live="polite">{opened.size} ngày</strong>
        </div>
      </div>
      <div className="badges-card">
        <div className="badges-heading">
          <div>
            <small>BADGE COLLECTION</small>
            <strong aria-live="polite">{count} / {BADGES.length} huy hiệu</strong>
          </div>
        </div>
        <div className="badge-list">
          {BADGES.map((badge) => {
            const earned = hasBadge(badge, opened);
            return (
              <div
                key={badge.id}
                title={badge.day ? `Mở ô ngày ${badge.code}` : `Mở ${badge.total} ô khác nhau`}
                className={`badge ${earned ? 'earned' : ''} ${pending?.includes(badge.id) ? 'unlocking' : ''}`}
                aria-label={`${badge.title}, ${earned ? 'đã nhận' : 'chưa mở khóa'}`}
                onAnimationEnd={(event) => {
                  if (event.animationName === 'badge-glow') onFinish();
                }}
              >
                <span className="stamp-code">{badge.code}</span>
                <StampArt id={badge.id} />
                <small>{badge.title}</small>
                <b>{earned && 'ĐÃ NHẬN'}</b>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function puzzleKey(date) {
  return `tet_quest_puzzle_v1_${date}`;
}

function App() {
  const [screen, setScreen] = useState('welcome');
  const [content, setContent] = useState([]);
  const [csvState, setCsvState] = useState('loading');
  const [openedDays, setOpenedDays] = useState(() => loadOpenedDays(DAYS_TOTAL));
  const [openedDates, setOpenedDates] = useState(() => loadOpenedDates());
  const [storageWarning, setStorageWarning] = useState(false);
  const [soundOn, setSoundOn] = useState(() => readValue(SOUND_KEY) !== 'false');
  const today = getTodayVN();
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [modal, setModal] = useState(null);
  const [pendingBadges, setPendingBadges] = useState(null);
  const [answer, setAnswer] = useState('');
  const [toast, setToast] = useState('');
  const [noPosition, setNoPosition] = useState(null);
  const [celebrate, setCelebrate] = useState(false);
  const noButtonRef = useRef(null);
  const noAreaRef = useRef(null);
  const toastTimer = useRef(null);

  const opened = useMemo(() => new Set(openedDays), [openedDays]);
  const days = useMemo(createDays, []);
  const contentByDate = useMemo(() => new Map(content.map((entry) => [entry.date, entry])), [content]);

  useEffect(() => {
    let request;
    const refresh = () => {
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      fetch('/content.csv', { cache: 'no-store', signal })
        .then((response) => {
          if (!response.ok) throw new Error(`content.csv HTTP ${response.status}`);
          return response.text();
        })
        .then((csv) => {
          const parsed = Papa.parse(csv, {
            header: true,
            skipEmptyLines: 'greedy',
            transformHeader: (header) => header.trim(),
          });
          const rows = parsed.data
            .map((row) => ({
              day: Number.parseInt(row.day, 10),
              date: normalizeDate(row.date),
              title: String(row.title || '').trim(),
              message: String(row.message || '').trim(),
              image: String(row.image || '').trim(),
              puzzle_question: String(row.puzzle_question || '').trim(),
              puzzle_answer: String(row.puzzle_answer || '').trim(),
            }))
            .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && row.date >= START_DATE && row.date <= END_DATE);
          if (signal.aborted) return;
          setContent(rows);
          setCsvState('ready');
        })
        .catch((error) => {
          if (signal.aborted) return;
          console.error('Không tải được content.csv:', error);
          setCsvState('error');
        });
    };
    const resume = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    refresh();
    document.addEventListener('visibilitychange', resume);
    return () => {
      request?.abort();
      document.removeEventListener('visibilitychange', resume);
    };
  }, [today]);

  useEffect(() => {
    const tick = () => {
      const remain = Math.max(0, END_UTC - Date.now());
      setCountdown({
        days: Math.floor(remain / 86_400_000),
        hours: Math.floor((remain % 86_400_000) / 3_600_000),
        minutes: Math.floor((remain % 3_600_000) / 60_000),
        seconds: Math.floor((remain % 60_000) / 1_000),
      });
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    window.addEventListener('focus', tick);
    window.addEventListener('pageshow', tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
      window.removeEventListener('pageshow', tick);
    };
  }, []);

  useEffect(() => {
    // Migrate on first render even if pageshow fired before React mounted.
    setStorageWarning(!persistProgress(loadOpenedDays(DAYS_TOTAL), loadOpenedDates()));
  }, []);

  // Safari can restore an older page snapshot. Keep any progress still in memory.
  const syncProgress = useCallback((day) => {
    const days = loadOpenedDays(DAYS_TOTAL, day ? [...openedDays, day] : openedDays);
    const dates = loadOpenedDates(day ? [...openedDates, getTodayVN()] : openedDates);
    setStorageWarning(!persistProgress(days, dates));
    setOpenedDays(days);
    setOpenedDates(dates);
  }, [openedDays, openedDates]);

  useEffect(() => {
    const resume = () => {
      if (document.visibilityState === 'visible') syncProgress();
    };
    window.addEventListener('storage', resume);
    window.addEventListener('pageshow', resume);
    window.addEventListener('focus', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      window.removeEventListener('storage', resume);
      window.removeEventListener('pageshow', resume);
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [syncProgress]);

  useEffect(() => {
    writeValue(SOUND_KEY, String(soundOn));
  }, [soundOn]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  useEffect(() => {
    const resize = () => setNoPosition(null);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useEffect(() => {
    if (!modal) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setModal(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [modal]);

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  const dodgeNo = useCallback(() => {
    const area = noAreaRef.current?.getBoundingClientRect();
    const button = noButtonRef.current?.getBoundingClientRect();
    if (!area || !button) return;
    const maxX = Math.max(0, area.width - button.width);
    const maxY = Math.max(0, area.height - button.height);
    setNoPosition({ x: Math.random() * maxX, y: Math.random() * maxY });
    notify(['Hông cho bấm đâu nha!', 'Né rồi nè!', 'Thử lại đi cưng ✨'][Math.floor(Math.random() * 3)]);
  }, [notify]);

  const startCalendar = () => {
    playTone(soundOn, 880, 0.2);
    setCelebrate(true);
    window.setTimeout(() => {
      setCelebrate(false);
      setScreen('calendar');
    }, 1450);
  };

  // Older versions recorded opened gifts even when the CSV lacked a puzzle.
  const needsPuzzle = (entry) => Boolean(entry?.puzzle_question &&
    (!opened.has(entry.day) || readValue(puzzleKey(entry.date)) !== entry.puzzle_question));

  const recordGiftOpen = (day) => {
    if (day.puzzle_question) {
      writeValue(puzzleKey(day.date), day.puzzle_question);
    }
    if (!opened.has(day.day)) {
      const next = new Set(opened).add(day.day);
      setPendingBadges(BADGES.filter(badge => !hasBadge(badge, opened) && hasBadge(badge, next))
        .map(badge => badge.id));
    }
    // Persist before showing the gift, even if the page is immediately reloaded.
    syncProgress(day.day);
    playTone(soundOn, 740, 0.13);
  };

  const showGift = (day, entry) => {
    recordGiftOpen(day);
    setModal({ mode: 'gift', ...day, ...entry });
  };

  const clickDay = (day) => {
    const currentDate = getTodayVN();
    const status = getTileStatus(day, opened, currentDate);
    const entry = contentByDate.get(day.date);

    if (status === 'locked') {
      playTone(soundOn, 220, 0.08);
      notify('Ô quà này chưa tới ngày mở đâu nè 🎁');
      return;
    }

    const hasRegularContent = Boolean(
      entry && (entry.image || entry.title || entry.message || entry.puzzle_question)
    );
    if (!hasRegularContent) {
      playTone(soundOn, 220, 0.08);
      notify('Món quà này đang được chuẩn bị bí mật 💌');
      return;
    }

    if (needsPuzzle(entry)) {
      setAnswer('');
      setModal({ mode: 'puzzle', ...day, ...entry });
      return;
    }

    showGift(day, entry || {});
  };

  useEffect(() => {
    if (modal?.mode !== 'puzzle' || !modal.solved) return;
    const timer = window.setTimeout(() => {
      setModal((current) => (current === modal ? { ...modal, mode: 'gift' } : current));
    }, 620);
    return () => window.clearTimeout(timer);
  }, [modal]);

  const submitAnswer = (event) => {
    event.preventDefault();
    if (modal.solved) return;
    const expected = modal.puzzle_answer.split('|').map(normalizeAnswer).filter(Boolean);
    if (expected.includes(normalizeAnswer(answer))) {
      recordGiftOpen(modal);
      setModal({ ...modal, solved: true, wrong: false });
      return;
    }
    playTone(soundOn, 240, 0.1);
    setModal({ ...modal, wrong: true });
    const input = event.currentTarget.elements.answer;
    input.focus();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      input.animate(
        [0, -5, 4, -3, 2, 0].map((x) => ({
          transform: `translateX(${x}px)`,
          backgroundColor: x ? '#ffdce3' : '#fff6f8',
        })),
        { duration: 340, easing: 'ease-out' }
      );
    }
  };

  const unlockAnyway = () => {
    const { mode, ...gift } = modal;
    const entry = contentByDate.get(gift.date);
    showGift(gift, entry || {});
  };

  const toggleSound = () =>
    setSoundOn((previous) => {
      const next = !previous;
      if (next) playTone(true, 660, 0.1);
      return next;
    });

  const openedCount = opened.size;
  const percent = Math.round((100 * openedCount) / DAYS_TOTAL);
  const dayHasContent = (day) => {
    const row = contentByDate.get(day.date);
    return Boolean(row && (row.image || row.title || row.message || row.puzzle_question));
  };

  return (
    <main className="app-shell">
      <span className="sparkle sparkle-a" aria-hidden="true">✦</span>
      <span className="sparkle sparkle-b" aria-hidden="true">✳</span>
      {screen === 'welcome' ? (
        <section className="welcome-screen">
          <h1 className="calendar-brand">ADVENT CALENDAR</h1>
          <div className="welcome-card">
            <div className="welcome-divider" aria-hidden="true" />
            <div className="mascot" aria-hidden="true">
              <span>૮ ˶ᵔ ᵕ ᵔ˶ ა</span>
              <b>♥</b>
            </div>
            <p className="eyebrow">MỘT CÂU HỎI NHỎ THÔI...</p>
            <h2>
              anh có iu
              <br className="mobile-break" /> em hong<span>?</span>
            </h2>
            <p className="welcome-caption">Trả lời thật lòng nha, em đang nhìn đó 👀</p>
            <div
              className="choice-area"
              ref={noAreaRef}
              onPointerMove={(event) => {
                if (event.pointerType !== 'mouse' || !noButtonRef.current) return;
                const rect = noButtonRef.current.getBoundingClientRect();
                if (
                  Math.hypot(
                    event.clientX - rect.left - rect.width / 2,
                    event.clientY - rect.top - rect.height / 2
                  ) < 76
                ) {
                  dodgeNo();
                }
              }}
            >
              <button
                ref={noButtonRef}
                className={`game-button no-button${noPosition ? ' is-dodging' : ''}`}
                style={noPosition ? { left: `${noPosition.x}px`, top: `${noPosition.y}px` } : undefined}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') dodgeNo();
                }}
                onPointerDown={(event) => {
                  event.preventDefault();
                  dodgeNo();
                }}
                aria-label="Không(nút này cứ né đi mất)"
              >
                Không <span>✕</span>
              </button>
              <button className="game-button yes-button" onClick={startCalendar}>
                Có <span>♡</span>
              </button>
            </div>
            <div className="welcome-divider welcome-divider-bottom" aria-hidden="true" />
          </div>
          {celebrate && (
            <div className="celebration" aria-live="assertive">
              <div className="heart-burst" aria-hidden="true">
                {Array.from({ length: 18 }, (_, i) => (
                  <span
                    key={i}
                    style={{
                      left: `${8 + i * 4.9}%`,
                      '--x': `${(i - 9) * 9}px`,
                      '--delay': `${i * 18}ms`,
                    }}
                  >
                    ♥
                  </span>
                ))}
              </div>
              <div className="celebrate-card">
                <small>✦ BẮT ĐẦU ✦</small>
                <strong>YAY, BIẾT NGAY MÀ!</strong>
                <span>Đang mở những ngày thương nhớ... 💗</span>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="calendar-screen">
          <header className="calendar-header">
            <div className="header-actions">
              <button className="back-button" onClick={() => setScreen('welcome')}>
                ← Chơi lại
              </button>
              <button className="sound-button" onClick={toggleSound} aria-pressed={soundOn}>
                {soundOn ? '♫ Sound On' : '♪ Sound Off'}
              </button>
            </div>
            <div className="header-mascot" aria-hidden="true">
              🐐
            </div>
            <p className="eyebrow">TẾT ĐINH MÙI · 2027</p>
            <h1>
              Còn bao lâu
              <br />
              <span>mình gặp nhau?</span>
            </h1>
            <p className="header-date">28 TẾT · 04.02.2027</p>
            <div className="countdown" aria-label="Đếm ngược tới 28 Tết theo giờ Việt Nam">
              {[
                ['days', 'NGÀY'],
                ['hours', 'GIỜ'],
                ['minutes', 'PHÚT'],
                ['seconds', 'GIÂY'],
              ].map(([key, label]) => (
                <div className="count-box" key={key}>
                  <strong>{String(countdown[key]).padStart(2, '0')}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
            {csvState === 'error' && (
              <p className="data-warning" role="status">
                Không tải được content.csv — hãy kiểm tra file dữ liệu trong thư mục project.
              </p>
            )}
          </header>

          {storageWarning && <p className="data-warning" role="alert">
            Trình duyệt chưa lưu được tiến độ lâu dài. Hãy giữ tab này mở và kiểm tra quyền lưu dữ liệu trang web.
          </p>}
          <Progress
            opened={opened}
            pending={modal ? null : pendingBadges}
            onFinish={() => setPendingBadges(null)}
          />

          <section className="journey" aria-label="Tiến độ mở quà">
            <div className="journey-label">
              <span>HÀNH TRÌNH TỚI 28 TẾT (04.02.2027)</span>
              <strong aria-live="polite">
                ĐÃ MỞ {openedCount}/{DAYS_TOTAL} Ô · {percent}%
              </strong>
            </div>
            <div
              className="journey-track"
              role="progressbar"
              aria-label="Số ô quà đã mở"
              aria-valuemin={0}
              aria-valuemax={DAYS_TOTAL}
              aria-valuenow={openedCount}
            >
              <div style={{ width: `${percent}%` }} />
            </div>
          </section>
          <div className="section-heading">
            <div>
              <h2>
                Chọn một món quà <span>♡</span>
              </h2>
            </div>
            <div className="legend">
              <span>
                <i className="ready-dot" /> Đã tới ngày
              </span>
              <span>
                <i className="locked-dot" /> Còn khóa
              </span>
            </div>
          </div>
          <div className="gift-grid" aria-label={`${DAYS_TOTAL} ô quà`}>
            {days.map((day) => {
              const status = getTileStatus(day, opened, today);
              const ready = status !== 'locked' && dayHasContent(day);
              const isOpened = status === 'opened' && !needsPuzzle(contentByDate.get(day.date));
              return (
                <button
                  key={day.day}
                  onClick={() => clickDay(day)}
                  className={`gift-tile ${ready ? 'ready' : 'locked'} ${isOpened ? 'opened' : ''} ${
                    day.day === DAYS_TOTAL ? 'last-day' : ''
                  }`}
                  aria-label={`Ngày ${day.day}, ${
                    ready ? (isOpened ? 'đã mở' : 'có thể mở') : 'đang khóa'
                  }`}
                >
                  {isOpened && !(modal?.mode === 'puzzle' && modal.day === day.day) && (
                    <TilePhoto file={contentByDate.get(day.date)?.image} />
                  )}
                  <span className="tile-number">{String(day.day).padStart(2, '0')}</span>
                  <span className="tile-state" aria-hidden="true">
                    {isOpened ? '♡' : ready ? '✿' : '🔒'}
                  </span>
                </button>
              );
            })}
          </div>
          {csvState === 'loading' && (
            <p className="loading-caption">Đang xếp những chiếc thư vào hộp quà... ✨</p>
          )}
          <footer className="calendar-footer">
            Made by Tài Ngân for Huy Hoàng <span>♥</span> · 17.12.2026 — 04.02.2027 · {DAYS_TOTAL} NGÀY
          </footer>
        </section>
      )}

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          {modal.mode === 'puzzle' ? (
            <section
              className="puzzle-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="puzzle-title"
            >
              <button className="modal-close" onClick={() => setModal(null)} aria-label="Đóng">
                ×
              </button>
              <p className="eyebrow">MỘT CÂU ĐỐ NHỎ · NGÀY {String(modal.day).padStart(2, '0')}</p>
              <div className="puzzle-icon" aria-hidden="true">
                {modal.solved ? <span className="puzzle-stars">✦ ♥ ✦</span> : '🧩'}
              </div>
              <h2 id="puzzle-title">Giải câu đố để mở quà</h2>
              <p className="puzzle-question">{modal.puzzle_question}</p>
              {modal.puzzle_question && modal.puzzle_answer ? (
                <form onSubmit={submitAnswer}>
                  <label htmlFor="puzzle-answer">Đáp án của anh</label>
                  <input
                    id="puzzle-answer"
                    name="answer"
                    readOnly={modal.solved}
                    aria-invalid={!!modal.wrong}
                    aria-describedby="answer-feedback"
                    value={answer}
                    onChange={(event) => {
                      setAnswer(event.target.value);
                      if (modal.wrong) setModal({ ...modal, wrong: false });
                    }}
                    autoComplete="off"
                    placeholder="Viết câu trả lời ở đây..."
                  />
                  <div id="answer-feedback" role="status" aria-live="polite">
                    {modal.solved
                      ? 'Đúng rồi anh ơi! Mở quà thôi ✨'
                      : modal.wrong
                      ? 'Chưa đúng rùi anh ơi, thử lại nè ♡'
                      : ''}
                  </div>
                  <button className="primary-button" disabled={modal.solved} type="submit">
                    Trả lời <span>♡</span>
                  </button>
                </form>
              ) : (
                <p role="status">Hãy kiểm tra câu hỏi và đáp án trong content.csv.</p>
              )}
              <button className="skip-puzzle" disabled={modal.solved} onClick={unlockAnyway}>
                Bí quá / Mở quà luôn →
              </button>
            </section>
          ) : (
            <section className="gift-modal" role="dialog" aria-modal="true" aria-labelledby="gift-title">
              <button
                className="modal-close"
                onClick={() => setModal(null)}
                aria-label="Đóng món quà"
              >
                ×
              </button>
              <h2 id="gift-title" className="modal-ribbon">
                DAY {String(modal.day).padStart(2, '0')}
              </h2>
              {modal.image && (
                <MediaContent key={`${modal.day}-${modal.image}`} file={modal.image} day={modal.day} />
              )}
              <p className="gift-message">{modal.message || modal.title}</p>
            </section>
          )}
        </div>
      )}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </main>
  );
}

function buildMediaCandidates(file) {
  const relative = String(file || '')
    .trim()
    .replace(/^\/+/, '')
    .replace(/^(?:(?:public|images|media|\.)\/+)+/i, '')
    .trim();
  const parts = relative.split('/').filter(Boolean);
  if (!parts.length || parts.includes('..')) return [];

  const path = parts.map(encodeURIComponent).join('/');
  const names = new Set([path]);
  const imageExtension = /\.(jpe?g|png|webp)$/i;
  if (imageExtension.test(path)) {
    const stem = path.replace(imageExtension, '');
    for (const extension of ['jpeg', 'jpg', 'png', 'webp']) {
      names.add(`${stem}.${extension}`);
      names.add(`${stem}.${extension.toUpperCase()}`);
    }
  }
  return [...names].flatMap((name) => [`/images/${name}`, `/${name}`, `/media/${name}`]);
}

function TilePhoto({ file }) {
  if (!file || /\.(mp4|webm)$/i.test(file)) return null;
  return <MediaContent key={file} file={file} thumbnail />;
}

function MediaContent({ file, day, thumbnail = false }) {
  const candidates = buildMediaCandidates(file);
  const [activeIndex, setActiveIndex] = useState(0);
  const src = candidates[activeIndex];

  const onMediaError = () => setActiveIndex(activeIndex + 1);
  if (thumbnail) {
    return src ? (
      <img
        key={src}
        className="tile-photo"
        alt=""
        src={src}
        loading="lazy"
        onError={onMediaError}
      />
    ) : null;
  }

  if (!candidates.length) {
    return (
      <div className="media-fallback" role="status">
        <strong>
          {file?.trim()
            ? 'Đường dẫn media không hợp lệ.'
            : 'CSV chưa khai báo file media cho ngày này.'}
        </strong>
      </div>
    );
  }
  if (!src) {
    return (
      <div className="media-fallback" role="status">
        <strong>Ngày {day} thiếu file hoặc file không đọc được.</strong>
        <span>
          Hãy kiểm tra <code>public{decodeURIComponent(candidates[0])}</code> và tên file trong CSV.
        </span>
        <span>
          src cuối cùng: <code>{candidates.at(-1)}</code>
        </span>
        <details>
          <summary>Đường dẫn đã thử</summary>
          <ul>
            {candidates.map((url) => (
              <li key={url}>
                <code>{url}</code>
              </li>
            ))}
          </ul>
        </details>
      </div>
    );
  }

  if (/\.(mp4|webm)(?:$|[?#])/i.test(src)) {
    return (
      <video
        key={src}
        className="gift-media"
        src={src}
        controls
        playsInline
        preload="metadata"
        aria-label={`Video kỷ niệm ngày ${day}`}
        onError={onMediaError}
      />
    );
  }
  return (
    <div key={src} className="gift-photo">
      <img
        className="gift-media"
        src={src}
        alt={`Kỷ niệm ngày ${day}`}
        onError={onMediaError}
      />
    </div>
  );
}

export default App;