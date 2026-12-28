import './StatePanel.css';

/**
 * Shared F2 panel for error / not-found / empty states.
 * Same look as F1's tower-page error card (serif title, muted text, pill button).
 */
export default function StatePanel({ icon = '!', tone = 'neutral', title, text, children, role }) {
  return (
    <div className={`state-panel state-panel--${tone}`} role={role}>
      <span className="state-panel__icon" aria-hidden="true">{icon}</span>
      {title && <p className="state-panel__title">{title}</p>}
      {text && <p className="state-panel__text">{text}</p>}
      {children && <div className="state-panel__actions">{children}</div>}
    </div>
  );
}
