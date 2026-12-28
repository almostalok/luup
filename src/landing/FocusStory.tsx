import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Wordmark } from '../icons'
import './focus-story.css'

const tasks = [
  {
    title: 'Reply to a pilot customer',
    minutes: 10,
    why: 'The customer needs an answer today. You have 15 minutes before your next call.',
  },
  {
    title: 'Fix the checkout error',
    minutes: 25,
    why: 'This bug blocks launch. You can fix it in 25 minutes and still make your call.',
  },
  {
    title: 'Test the full purchase flow',
    minutes: 50,
    why: 'With an hour free, you can test the release from sign-up to payment.',
  },
]
const stages = [
  ['What fits', 'right now?', 'Start focus'],
  ['Take your', 'focus with you.', 'Continue on phone'],
  ['Same task.', 'Same timer.', 'Complete on phone'],
  ['One task', 'closer to launch.', 'Try another task'],
]
function Dial({ seconds, done, minutes }: { minutes: number; seconds: number; done: boolean }) {
  const label = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')
  return (
    <div className="fs-dial">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="54" stroke="#ffffff30" strokeDasharray="1.6 4.055" />
        <circle
          className="fs-progress"
          cx="60"
          cy="60"
          r="46"
          pathLength="100"
          stroke="var(--accent)"
          strokeDasharray="100"
          strokeDashoffset={done ? 0 : Math.max(0, 100 - (seconds / 60 / minutes) * 100)}
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
        />
      </svg>
      <b>{done ? <Check size={26} /> : label}</b>
    </div>
  )
}
export function FocusStory({ paused }: { paused: boolean }) {
  const [choice, pick] = useState(1),
    [step, go] = useState(0),
    [seconds, clock] = useState(0)
  const root = useRef<HTMLElement>(null)
  const task = tasks[choice],
    done = step === 3
  const [lead, end, action] = stages[step]
  useEffect(() => {
    if (paused || step === 0 || done) return
    let timer = 0,
      visible = false
    function refresh() {
      window.clearInterval(timer)
      if (visible && !document.hidden) timer = window.setInterval(() => clock((t) => t + 1), 1000)
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      refresh()
    })
    io.observe(root.current!)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      io.disconnect()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [paused, step, done])
  function advance() {
    if (step === 0) clock(5 * 60 + 12)
    if (done) {
      clock(0)
      pick((choice + 1) % 3)
    }
    go((step + 1) % 4)
  }
  const reason = [
    task.why,
    'Five minutes in, you need to leave your desk. Try a handoff.',
    'Finish the task on your phone and watch your desktop update.',
    'Try a different time window to see another suggestion.',
  ][step]
  return (
    <section className="wrap fs-story reveal" id="focus" ref={root} data-stage={step}>
      <div className="fs-copy">
        <div className="kicker">Founder Command Centre</div>
        <h2 key={step}>
          {lead} <em>{end}</em>
        </h2>
        <p>
          {
            [
              'How long until your next call? Choose a time to see how Luup balances urgency, impact and effort.',
              'Start on your desktop. Your paired phone can pick up the same task once both devices sync.',
              'Your session continues on your phone, with every minute from your desktop preserved.',
              'Check off a task on either device. Luup updates your list and keeps a single focus record.',
            ][step]
          }
        </p>
      </div>
      <div className="fs-stage" aria-hidden="true">
        <div className="fs-orbits">
          <i />
          <i />
          <i />
        </div>
        <div className="fs-monitor">
          <div className="fs-screen">
            <header>
              <Wordmark />
              <span>Today</span>
              <span>9:00 AM</span>
            </header>
            <div className="fs-goal">
              Daily goal <strong>Launch checkout</strong>
            </div>
            <div className="fs-panel">
              <div>
                <small>{['Suggested next', 'In focus', 'On your phone', 'Completed'][step]}</small>
                <strong key={choice}>{task.title}</strong>
              </div>
              {step ? (
                <Dial minutes={task.minutes} seconds={seconds} done={done} />
              ) : (
                <b className="fs-min" key={choice}>
                  {task.minutes}
                  <small>min</small>
                </b>
              )}
            </div>
            <div className="fs-rows">
              {tasks.map((t, i) => (
                <div key={t.title} data-selected={choice === i}>
                  <i>{choice === i && done ? '✓' : ''}</i>
                  {t.title}
                  <span>{t.minutes}m</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="fs-phone">
          <small>{['Paired', 'Ready to switch', 'In focus', 'Completed'][step]}</small>
          <Dial minutes={task.minutes} seconds={step ? seconds : 0} done={done} />
          <strong>{step ? task.title : 'Launch checkout'}</strong>
          <span>{['Connected', 'Continue here', 'On this phone', 'Synced'][step]}</span>
        </div>
        {step >= 2 && (
          <div className="fs-signal" key={step}>
            <i />
            <i />
            <i />
          </div>
        )}
      </div>
      <div className="fs-controls">
        {step === 0 ? (
          <div className="fs-times" role="group" aria-label="Time before your next call">
            {[15, 30, 60].map((n, i) => (
              <button key={n} aria-pressed={choice === i} onClick={() => pick(i)}>
                {n} min
              </button>
            ))}
          </div>
        ) : (
          <div className="fs-steps" aria-hidden="true">
            {['Desktop', 'Phone', 'Done'].map((name, i) => (
              <span key={name} data-lit={i < step}>
                {name}
              </span>
            ))}
          </div>
        )}
        <div aria-live="polite" aria-atomic="true">
          <strong>
            {done ? 'Done · ' : ''}
            {task.title}
          </strong>
          <p>{reason}</p>
        </div>
        <div className="fs-actions">
          <button className="cta" onClick={advance}>
            {action}
            <ArrowRight size={18} />
          </button>
          {step > 0 && (
            <button
              onClick={() => {
                clock(0)
                go(0)
              }}
            >
              Reset demo
            </button>
          )}
        </div>
        <small>Interactive demo · Sample data only</small>
      </div>
    </section>
  )
}
