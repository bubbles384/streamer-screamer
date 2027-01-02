import { useEffect, useRef, useState } from 'react';
import { ABILITY_RULES, DREAD_TIERS } from '../data/abilities';
import { VIEWER_BASE, VIEWERS_PER_SQUARED_DREAD } from '../data/balance';
import { DIALOGUE } from '../data/dialogue';
import { COMBOS } from '../data/layers';
import { ROOMS } from '../data/rooms';
import { GameSession } from '../session/GameSession';
import type { StageGameFactory, StageGameHandle } from '../session/gameFactory';
import type { AbilityId, GameState, RejectReason, SimEvent } from '../sim/types';
import { STAGE_HEIGHT, STAGE_WIDTH } from './stageScale';
import { useStageScale } from './useStageScale';

type Screen = 'note' | 'title' | 'settings' | 'night' | 'pause' | 'results';
const ABILITIES: AbilityId[] = ['nudge', 'flicker', 'knock', 'whisper', 'blackout', 'apparition', 'scream'];
const REJECT_TEXT: Record<RejectReason, string> = {
  drifting: 'The Hush is still drifting.', cooldown: 'That ability is resting.', presence: 'Not enough Presence.', locked: 'That ability has not unlocked yet.',
  target: 'That target is not available here.', light_off: 'The light is already out.', dread: 'Scream needs more Dread.', objective: 'Wren needs to investigate three rooms.',
  room: 'Scream only works from the Studio.', streamer: 'Wait until Wren is streaming at the desk.', ending: 'The night has ended.', secured: 'Wren has blocked that. Try something else.',
};

const SCREAM_NEEDS: Partial<Record<RejectReason, string>> = {
  dread: 'Needs Dread 80', objective: 'Needs 3 rooms', room: 'Go to Studio', streamer: 'Wait for desk', presence: '60 Presence',
};
const TIER_CAPTIONS = { 1: 'Wren is uneasy. Blackout is unlocked.', 2: 'Wren is frightened. Apparition is unlocked.', 3: 'Wren is terrified. She will not leave her desk to investigate.' } as const;
const OBJECTIVE_CAPTIONS = { 1: 'Objective complete: Unsettle her.', 2: 'Objective complete: Draw her out.', 3: null } as const;
const CHATTERS = ['mothlight', 'softstatic', 'paperboat', 'nightjar'];

/** Says why the meters moved, so the player can learn from each scare. */
function meterReason(events: readonly SimEvent[]): string | null {
  const perceived = events.find((event) => event.type === 'perceived');
  if (perceived?.type === 'perceived') {
    const reasons: string[] = [];
    if (perceived.pacing < 1) reasons.push('too soon');
    if (perceived.repeat > 1) reasons.push('repeated here');
    if (perceived.ability === 'nudge' && perceived.perception === 1) reasons.push('she saw it move');
    if (reasons.length === 0) reasons.push(perceived.pacing > 1 ? 'good timing' : 'fresh scare');
    const combo = perceived.combo ? `COMBO ${COMBOS[perceived.combo].name}! ` : '';
    return `${combo}Dread +${perceived.dreadGain.toFixed(1)}, Suspicion +${perceived.suspicionGain.toFixed(1)}: ${reasons.join(', ')}`;
  }
  const used = events.find((event) => event.type === 'abilityUsed');
  if (used?.type !== 'abilityUsed' || used.ability === 'scream') return null;
  return used.ability === 'apparition' ? 'Chat will notice first…' : 'Too far away: she did not notice.';
}

function captionFor(event: SimEvent): string | null {
  if (event.type === 'abilityUsed') {
    const verbs: Record<AbilityId, string> = {
      nudge: 'A small object shifts.', flicker: 'A light flickers.', knock: 'Three knocks sound.', whisper: 'A wordless whisper crosses the room.',
      blackout: 'The lights fail.', apparition: 'A reflection changes.', scream: 'The scream begins to build.',
    };
    return event.ability === 'whisper' || event.ability === 'scream' ? verbs[event.ability] : `${verbs[event.ability]} (${ROOMS[event.room].name})`;
  }
  if (event.type === 'commandRejected') return REJECT_TEXT[event.reason];
  if (event.type === 'line') return DIALOGUE[event.lineId as keyof typeof DIALOGUE] ?? event.lineId;
  if (event.type === 'investigationStarted') return `Wren: “What was that?” ${ROOMS[event.room].name}.`;
  if (event.type === 'lightChanged' && event.on) return `The light is back on in the ${ROOMS[event.room].name}.`;
  if (event.type === 'perceived' && event.combo) return `Combo: ${COMBOS[event.combo].name}. ${event.combo === 'lightsOut' ? 'Wren freezes in the dark.' : event.combo === 'behindYou' ? 'She turns, and it is there.' : 'She doubts her own eyes.'}`;
  if (event.type === 'tierReached') return TIER_CAPTIONS[event.tier];
  if (event.type === 'objectiveComplete') return OBJECTIVE_CAPTIONS[event.objective];
  if (event.type === 'screamStarted') return 'The house falls quiet.';
  if (event.type === 'ended') return event.outcome === 'clipped' ? 'The clip is ready.' : event.outcome === 'walkout' ? 'Wren leaves the house.' : 'Wren signs off for the night.';
  return null;
}

function clockLabel(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}

export function App({ gameFactory }: { gameFactory: StageGameFactory }) {
  const gameHost = useRef<HTMLDivElement>(null);
  const pendingDestroy = useRef<number | null>(null);
  const game = useRef<StageGameHandle | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const sessionRef = useRef<GameSession | null>(null);
  if (!sessionRef.current) {
    sessionRef.current = new GameSession(1);
    sessionRef.current.pause();
  }
  const session = sessionRef.current;
  // Lets browser tests fast-forward a night. Stripped from production builds.
  if (import.meta.env.DEV) (window as unknown as { __session?: GameSession }).__session = session;
  const [screen, setScreen] = useState<Screen>('note');
  const [snapshot, setSnapshot] = useState<GameState>(() => session.snapshot());
  const [selected, setSelected] = useState<AbilityId | null>(null);
  const [chat, setChat] = useState<Array<{ id: number; name: string; text: string }>>([]);
  const chatId = useRef(0);
  const [reason, setReason] = useState('');
  const [caption, setCaption] = useState('Captions are on. Every sound cue is also shown here.');
  const [lessonStep, setLessonStep] = useState(0);
  const [settingsReturn, setSettingsReturn] = useState<Screen>('title');
  const [reducedFlashing, setReducedFlashing] = useState(false);
  const [softenSounds, setSoftenSounds] = useState(false);
  const layout = useStageScale();

  useEffect(() => {
    stateRef.current = snapshot;
  }, [snapshot]);

  useEffect(() => {
    if (!gameHost.current) return;
    if (pendingDestroy.current !== null) {
      cancelAnimationFrame(pendingDestroy.current);
      pendingDestroy.current = null;
    } else if (!game.current) {
      game.current = gameFactory(gameHost.current, session, () => setSelected(null));
    }
    return () => {
      pendingDestroy.current = requestAnimationFrame(() => {
        game.current?.destroy(true);
        game.current = null;
        pendingDestroy.current = null;
      });
    };
  }, [gameFactory, session]);

  useEffect(() => {
    const interval = window.setInterval(() => setSnapshot(session.snapshot()), 100);
    return () => window.clearInterval(interval);
  }, [session]);

  useEffect(() => session.onEvents((events) => {
    const why = meterReason(events);
    if (why) setReason(why);
    for (const event of events) {
      if (event.type === 'chatMessage') {
        chatId.current += 1;
        const message = { id: chatId.current, name: CHATTERS[chatId.current % CHATTERS.length]!, text: event.text };
        setChat((current) => [...current, message].slice(-8));
      }
      if (event.type === 'abilityUsed' && event.ability === 'knock' && event.anchor === 'landing.knock') {
        setLessonStep((step) => step === 1 ? 2 : step);
      }
      const line = captionFor(event);
      if (line) setCaption(line);
    }
  }), [session]);

  useEffect(() => {
    if (lessonStep !== 2) return;
    const timeout = window.setTimeout(() => setLessonStep(3), 4000);
    return () => window.clearTimeout(timeout);
  }, [lessonStep]);

  useEffect(() => {
    if (screen === 'night' && snapshot.hushRoom === 'landing' && lessonStep === 0) setLessonStep(1);
  }, [screen, snapshot.hushRoom, lessonStep]);

  useEffect(() => {
    if (!snapshot.outcome || screen !== 'night') return;
    const timeout = window.setTimeout(() => setScreen('results'), snapshot.outcome === 'clipped' ? 0 : 1400);
    return () => window.clearTimeout(timeout);
  }, [snapshot.outcome, screen]);

  useEffect(() => {
    game.current?.setSelectedAbility(selected);
  }, [selected]);

  useEffect(() => {
    game.current?.setReducedFlashing(reducedFlashing);
  }, [reducedFlashing]);

  const screaming = snapshot.ending?.phase === 'scream';
  useEffect(() => {
    if (screaming) setCaption('Wren screams, live on camera.');
  }, [screaming]);

  useEffect(() => {
    if (screen !== 'night') return;
    const pauseNight = () => {
      if (session.snapshot().outcome) return;
      session.pause();
      setSelected(null);
      setScreen('pause');
    };
    const onVisibility = () => { if (document.hidden) pauseNight(); };
    if (!layout.supported) pauseNight();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [screen, layout.supported, session]);

  useEffect(() => {
    if (screen !== 'night') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const keyIndex = Number(event.key) - 1;
      if (keyIndex >= 0 && keyIndex < ABILITIES.length) {
        event.preventDefault();
        const ability = ABILITIES[keyIndex]!;
        chooseAbility(ability);
      } else if (event.key === 'Tab' && selected) {
        event.preventDefault();
        game.current?.cycleTarget();
      } else if (event.key === 'Enter' && selected) {
        event.preventDefault();
        game.current?.confirmTarget();
        setSelected(null);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        if (selected) setSelected(null);
        else {
          session.pause();
          setScreen('pause');
        }
      } else if (event.key.startsWith('Arrow')) {
        event.preventDefault();
        const room = stateRef.current?.hushRoom;
        if (!room) return;
        const destination = room === 'studio' && event.key === 'ArrowRight' ? 'landing'
          : room === 'landing' && event.key === 'ArrowLeft' ? 'studio'
            : room === 'landing' && event.key === 'ArrowRight' ? 'bathroom'
              : room === 'bathroom' && event.key === 'ArrowLeft' ? 'landing'
                : room === 'landing' && event.key === 'ArrowDown' ? 'living'
                  : room === 'living' && event.key === 'ArrowUp' ? 'landing'
                    : room === 'living' && event.key === 'ArrowRight' ? 'kitchen'
                      : room === 'kitchen' && event.key === 'ArrowLeft' ? 'living' : null;
        if (destination) session.dispatch({ type: 'drift', room: destination });
      }
    };
    const onContextMenu = (event: MouseEvent) => {
      if (selected) {
        event.preventDefault();
        setSelected(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('contextmenu', onContextMenu);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }, [screen, selected, session]);

  function chooseAbility(ability: AbilityId): void {
    const target = ABILITY_RULES[ability].target;
    if (target === 'room' || ability === 'scream') {
      setSelected(null);
      session.dispatch({ type: 'use', ability });
      return;
    }
    if (selected === ability) {
      game.current?.confirmTarget();
      setSelected(null);
    } else setSelected(ability);
  }

  function startNight(): void {
    const seed = Number(new URLSearchParams(window.location.search).get('seed')) || Math.floor(Math.random() * 0x7fffffff) + 1;
    session.start(seed);
    setSnapshot(session.snapshot());
    setChat([]);
    setCaption('The stream is live. Wren is at her desk.');
    setReason('Vary your scares and leave time between them.');
    setLessonStep((step) => step >= 3 ? 3 : 0);
    setSelected(null);
    setScreen('night');
  }

  function openSettings(): void {
    setSettingsReturn(screen);
    if (screen === 'night') session.pause();
    setScreen('settings');
  }

  function returnFromSettings(): void {
    if (settingsReturn === 'night') session.resume();
    setScreen(settingsReturn);
  }

  const stageStyle = {
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    transform: `translate(${layout.offsetX}px, ${layout.offsetY}px) scale(${layout.scale})`,
  };
  const screamFailure = session.screamFailure();
  const viewers = VIEWER_BASE + Math.round(VIEWERS_PER_SQUARED_DREAD * snapshot.dread ** 2);

  return (
    <main className="viewport" aria-label="Streamer Screamer game">
      <div className="phaser-host" ref={gameHost} aria-hidden="true" />
      <div className="react-stage" style={stageStyle}>
        <div className="feed-accessible" role="region" aria-label="Streamer feed"><span className="visually-hidden">Wren is {snapshot.wren.state.toLowerCase()} in the {ROOMS[snapshot.wren.room].name}.</span></div>
        {(screen === 'note' || screen === 'title' || screen === 'settings' || screen === 'pause' || screen === 'results') && (
          <div className={`screen-overlay screen-overlay--${screen}`}>
            {screen === 'note' && <section className="modal-card" aria-labelledby="content-note-title">
              <p className="eyebrow">STREAMER SCREAMER · CONTENT NOTE</p>
              <h1 id="content-note-title">Before you enter</h1>
              <p>This night contains sustained fear, stalking themes, and a sudden loud sound in the finale.</p>
              <p>Captions are always on. You can soften sudden sounds or reduce visual effects in Settings.</p>
              <button className="primary-button" onClick={() => setScreen('title')}>I understand</button>
            </section>}
            {screen === 'title' && <section className="modal-card title-card" aria-labelledby="title-heading">
              <p className="eyebrow">A HOUSE IS LIVE</p>
              <h1 id="title-heading">STREAMER<br />SCREAMER</h1>
              <p>Haunt the house. Keep Wren live. Take her voice.</p>
              <button className="primary-button" onClick={startNight}>Start night</button>
              <button className="quiet-button" onClick={openSettings}>Settings</button>
              <p className="controls-hint">Move: click a room or use arrow keys · Abilities: 1–7 · Choose target: click, Tab, Enter · Pause: Esc</p>
            </section>}
            {screen === 'settings' && <section className="modal-card settings-card" aria-labelledby="settings-heading">
              <p className="eyebrow">COMFORT</p><h1 id="settings-heading">Settings</h1>
              <label className="setting-row"><span>Reduced flashing</span><input type="checkbox" checked={reducedFlashing} onChange={(event) => setReducedFlashing(event.target.checked)} /></label>
              <label className="setting-row"><span>Soften sudden sounds</span><input type="checkbox" checked={softenSounds} onChange={(event) => setSoftenSounds(event.target.checked)} /></label>
              <p className="settings-caption">Captions stay on for every meaningful sound.</p>
              <button className="primary-button" onClick={returnFromSettings}>Back</button>
            </section>}
            {screen === 'pause' && <section className="modal-card pause-card" aria-labelledby="pause-heading">
              <p className="eyebrow">THE STREAM IS PAUSED</p><h1 id="pause-heading">Take a breath</h1>
              <ul className="combo-list" aria-label="Combos">{Object.values(COMBOS).map((combo) => <li key={combo.name}><b>{combo.name}</b> {ABILITIES.indexOf(combo.first) + 1} {combo.first} → {ABILITIES.indexOf(combo.then) + 1} {combo.then}<span>{combo.hint}</span></li>)}<li><b>Remember</b> Same room as Wren, 1 to 10 seconds apart, once per room.<span>She blocks what you overuse, and finds a torch if you keep killing the lights.</span></li></ul>
              <button className="primary-button" onClick={() => { session.resume(); setScreen('night'); }}>Resume night</button>
              <button className="quiet-button" onClick={openSettings}>Settings</button>
              <button className="quiet-button" onClick={() => { session.pause(); setScreen('title'); }}>Leave to title</button>
            </section>}
            {screen === 'results' && <section className="modal-card results-card" aria-labelledby="results-heading">
              <p className="eyebrow">THE STREAM HAS ENDED</p>
              <h1 id="results-heading">{snapshot.outcome === 'clipped' ? `Clipped · Rank ${session.winRank()}` : snapshot.outcome === 'walkout' ? 'Wren walked out' : 'Wren signed off'}</h1>
              <p>{snapshot.outcome === 'clipped' ? 'The clip spreads. Viewers say they can hear breathing after it ends.' : snapshot.outcome === 'walkout' ? 'The house is empty and quiet.' : 'She sleeps. Tomorrow’s stream is already scheduled.'}</p>
              <dl className="result-stats"><div><dt>Night time</dt><dd>{clockLabel(snapshot.clockMs)}</dd></div><div><dt>Peak viewers</dt><dd>{snapshot.peakViewers.toLocaleString()}</dd></div><div><dt>Peak Dread</dt><dd>{Math.round(snapshot.peakDread)}</dd></div></dl>
              <button className="primary-button" onClick={startNight}>Play again</button>
              <button className="quiet-button" onClick={() => setScreen('title')}>Title</button>
            </section>}
          </div>
        )}

        {screen === 'night' && <>
          <header className="stream-bar"><span className="live-pill"><i /> LIVE</span><span>{clockLabel(snapshot.clockMs)}</span><span>{viewers.toLocaleString()} viewers</span><button className="pause-button" onClick={() => { session.pause(); setScreen('pause'); }} aria-label="Pause">Ⅱ</button></header>
          <section className="chat-panel" aria-label="Live chat"><h2>CHAT</h2><div className="chat-lines">{chat.length === 0 ? <p className="chat-placeholder">The stream is live. Chat is settling in…</p> : chat.map((message) => <p key={message.id}><b>{message.name}</b> {message.text}</p>)}</div></section>
          <section className="objective-panel" aria-label="Objectives"><h2>TONIGHT</h2>
            <p className={snapshot.objectives.unsettled ? 'complete' : ''}><span>{snapshot.objectives.unsettled ? '✓' : '○'}</span> Unsettle her</p>
            <p className={snapshot.objectives.investigateCount >= 3 ? 'complete' : ''}><span>{snapshot.objectives.investigateCount >= 3 ? '✓' : '○'}</span> Draw her out <small>{snapshot.objectives.investigateCount}/3 rooms</small></p>
            <p className={snapshot.objectives.screamLanded ? 'complete' : ''}><span>{snapshot.objectives.screamLanded ? '✓' : '○'}</span> Take her voice</p>
          </section>
          <section className="ability-panel" aria-label="Abilities">
            <div className="presence-row"><span>PRESENCE</span><div className="meter-track" role="meter" aria-label="Presence" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(snapshot.presence)}><i className="meter-fill meter-fill--presence" style={{ width: `${snapshot.presence}%` }} /></div><b>{Math.floor(snapshot.presence)}</b><span className="room-label">Hush · {ROOMS[snapshot.hushRoom].name}{snapshot.drift ? ` · drifting to ${ROOMS[snapshot.drift.to].name}` : ''}</span></div>
            <div className="ability-buttons">{ABILITIES.map((ability, index) => {
              const rule = ABILITY_RULES[ability];
              const cooldown = snapshot.cooldowns[ability];
              const locked = ability === 'scream' ? screamFailure !== null : snapshot.tier < rule.tier;
              const detail = ability === 'scream' ? (screamFailure ? SCREAM_NEEDS[screamFailure] : 'Ready')
                : locked ? `Needs Dread ${DREAD_TIERS[rule.tier]!.at}` : cooldown > 0 ? `${Math.ceil(cooldown / 1000)} s` : `${rule.presence} Presence`;
              const combo = !locked && cooldown === 0 && snapshot.presence >= rule.presence && session.readyCombo(ability) !== null;
              const waiting = !locked && (cooldown > 0 || snapshot.presence < rule.presence);
              return <button key={ability} className={`ability-button ${selected === ability ? 'is-selected' : ''} ${locked ? 'is-locked' : ''} ${waiting ? 'is-waiting' : ''} ${combo ? 'is-combo' : ''}`} onClick={() => chooseAbility(ability)} aria-pressed={selected === ability}>
                <img src={`${import.meta.env.BASE_URL}assets/ui/ui_ability_${ability}.svg`} alt="" width="44" height="44" /><kbd>{index + 1}</kbd><strong>{ability[0]!.toUpperCase()}{ability.slice(1)}</strong><small>{combo ? 'COMBO READY' : detail}</small>
              </button>;
            })}</div>
          </section>
          <section className="meters-panel" aria-label="Wren">
            <div className="meter-row"><span>DREAD · {['Settled', 'Uneasy', 'Frightened', 'Terrified'][snapshot.tier]}</span><b>{Math.floor(snapshot.dread)}</b></div>
            <div className="meter-track" role="meter" aria-label="Dread" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(snapshot.dread)}><i className="meter-fill meter-fill--dread" style={{ width: `${snapshot.dread}%` }} />{[30, 50, 75].map((at) => <i key={at} className="meter-tick" style={{ left: `${at}%` }} />)}<i className="meter-tick meter-tick--goal" style={{ left: '80%' }} /></div>
            <div className="meter-row"><span>SUSPICION</span><b>{Math.floor(snapshot.suspicion)}</b></div>
            <div className="meter-track" role="meter" aria-label="Suspicion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(snapshot.suspicion)}><i className="meter-fill meter-fill--suspicion" style={{ width: `${snapshot.suspicion}%` }} />{[50, 75].map((at) => <i key={at} className="meter-tick" style={{ left: `${at}%` }} />)}</div>
            <p data-testid="meter-reason">{reason}</p>
          </section>
          <div className="caption-bar" role="status" aria-live="polite"><span>CAPTION</span>{caption}</div>
          {lessonStep < 3 && !snapshot.ending && <div className="lesson-prompt" aria-live="polite"><span>FIRST NIGHT</span>{lessonStep === 0 ? 'Drift to the Landing' : lessonStep === 1 ? 'Knock on the hatch' : 'Now wait. Repeating yourself makes her suspicious.'}</div>}
          {selected && <div className="target-help">Click the green outline, or press {ABILITIES.indexOf(selected) + 1} again · Esc cancels</div>}
        </>}

        {!layout.supported && <div className="size-warning" role="status"><div className="size-warning__panel"><h1>Window too small</h1><p>Streamer Screamer needs a landscape window at least 1280 × 720.</p></div></div>}
      </div>
    </main>
  );
}
