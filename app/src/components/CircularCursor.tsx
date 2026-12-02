import {useEffect, useRef} from 'react';
import {createPortal} from 'react-dom';
import {useLocation} from 'react-router';

const nativeTarget = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]),textarea,[contenteditable]:not([contenteditable="false"]),iframe,video[controls],audio[controls],:disabled,[aria-disabled="true"],[draggable="true"],[data-cursor="native"],[data-cursor="drag"],[data-resize-handle],.recharts-wrapper';
const actionTarget = 'button,summary,select,input[type="checkbox"],input[type="radio"],input[type="button"],input[type="submit"],input[type="reset"],[role="button"],[role="tab"],[role="combobox"],label[for],.cursor-pointer,[data-cursor="interactive"]';

/** One pointer layer; frame work runs only while the mouse moves or the page scrolls. */
export default function CircularCursor() {
  const element = useRef<HTMLDivElement>(null), reset = useRef<() => void>(() => {});
  const {pathname} = useLocation();
  useEffect(() => {
    const cursor = element.current;
    if (!cursor) return;
    const html = document.documentElement;
    html.setAttribute('data-shenerio-cursor-scope', 'store');
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const contrast = matchMedia('(forced-colors: active)');
    let frame = 0, x = 0, y = 0, ringX = 0, ringY = 0, lastTime = 0, dirty = true, positioned = false, visible = false;
    let toneTarget: Element | null = null;
    const ring = cursor.querySelector<HTMLElement>('.shenerio-cursor-ring')!;
    const line = cursor.querySelector<HTMLElement>('.shenerio-cursor-line')!;
    function hide() {
      cancelAnimationFrame(frame); frame = 0; visible = false; positioned = false; lastTime = 0; dirty = true;
      toneTarget = null;
      html.removeAttribute('data-shenerio-cursor');
      cursor!.dataset.visible = 'false'; cursor!.dataset.pressed = 'false';
    }
    reset.current = hide;
    const allowed = () => fine.matches && !reduced.matches && !contrast.matches;
    function render(time: number) {
      frame = 0;
      if (!allowed() || !positioned || document.hidden) {hide(); return;}
      if (dirty) {
        const target = document.elementFromPoint(x, y);
        if (!target || target.closest(nativeTarget) || window.getSelection()?.isCollapsed === false) {hide(); return;}
        const mode = target.closest('a[href],[role="link"]') ? 'link' : target.closest(actionTarget) ? 'action' : 'default';
        if (cursor!.dataset.mode !== mode) cursor!.dataset.mode = mode;
        if (toneTarget !== target) {
          toneTarget = target;
          let background: Element | null = target, tone = 'taupe';
          // Inspect a flat surface only when its target changes, rather than on each follow frame.
          while (background) {
            const color = getComputedStyle(background).backgroundColor;
            const channels = color.startsWith('rgb') ? color.match(/[\d.]+/g)?.map(Number) : undefined;
            if (channels && (channels[3] ?? 1) >= .95) {
              if (channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722 < 110) tone = 'ivory-taupe';
              break;
            }
            background = background.parentElement;
          }
          cursor!.dataset.tone = tone;
        }
        dirty = false;
      }
      if (!visible) {ringX = x; ringY = y;}
      const elapsed = lastTime ? Math.min(32, time - lastTime) : 16.667;
      const follow = 1 - Math.exp(-elapsed / 55);
      ringX += (x - ringX) * follow; ringY += (y - ringY) * follow;
      // The exact dot may lead just outside the ring; cap separation to keep the gesture compact.
      const distance = Math.hypot(ringX - x, ringY - y);
      if (distance > 24) {ringX = x + (ringX - x) * 24 / distance; ringY = y + (ringY - y) * 24 / distance;}
      cursor!.style.transform = `translate3d(${x}px,${y}px,0)`;
      ring.style.setProperty('--cursor-offset-x', `${ringX - x}px`);
      ring.style.setProperty('--cursor-offset-y', `${ringY - y}px`);
      const dx = ringX - x, dy = ringY - y, separation = Math.hypot(dx, dy);
      const ringScale = cursor!.dataset.pressed === 'true' ? 1.04 : cursor!.dataset.mode === 'default' ? 1 : 1.12;
      const lineLength = Math.min(8, Math.max(0, separation - 13 * ringScale - 2.75));
      if (lineLength > .1) {
        line.style.transform = `translate3d(${dx / separation * 2.75}px,${dy / separation * 2.75}px,0) rotate(${Math.atan2(dy, dx)}rad) scaleX(${lineLength})`;
        line.style.opacity = '.45';
      } else line.style.opacity = '0';
      if (!visible) {cursor!.dataset.visible = 'true'; html.setAttribute('data-shenerio-cursor', 'on');}
      visible = true; lastTime = time;
      if (Math.hypot(ringX - x, ringY - y) > .05) schedule();
      else lastTime = 0;
    }
    function schedule() {if (!frame) frame = requestAnimationFrame(render);}
    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !allowed()) {if (visible) hide(); return;}
      x = event.clientX; y = event.clientY; positioned = true; dirty = true; schedule();
    }
    function over(event: PointerEvent) {if (event.target instanceof Element && event.target.closest(nativeTarget)) hide();}
    function press(event: PointerEvent) {if (event.pointerType !== 'mouse') {hide(); return;} if (visible) cursor!.dataset.pressed = 'true';}
    function release() {cursor!.dataset.pressed = 'false'; if (positioned) {dirty = true; schedule();}}
    function scroll() {if (positioned) {dirty = true; schedule();}}
    function leave(event: PointerEvent) {if (!event.relatedTarget) hide();}
    function selection() {if (window.getSelection()?.isCollapsed === false) hide();}
    function visibility() {if (document.hidden) hide();}
    document.addEventListener('pointermove', move, {passive: true});
    document.addEventListener('pointerover', over, {passive: true});
    document.addEventListener('pointerdown', press, {passive: true, capture: true});
    document.addEventListener('pointerup', release, {passive: true});
    document.addEventListener('pointercancel', hide, {passive: true});
    document.addEventListener('pointerout', leave, {passive: true});
    document.addEventListener('scroll', scroll, {passive: true, capture: true});
    document.addEventListener('selectionchange', selection);
    document.addEventListener('dragstart', hide);
    document.addEventListener('dragend', hide);
    document.addEventListener('keydown', hide);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('blur', hide);
    for (const preference of [fine, reduced, contrast]) preference.addEventListener('change', hide);
    return () => {
      hide(); reset.current = () => {};
      html.removeAttribute('data-shenerio-cursor-scope');
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('pointerup', release);
      document.removeEventListener('pointercancel', hide);
      document.removeEventListener('pointerout', leave);
      document.removeEventListener('scroll', scroll, true);
      document.removeEventListener('selectionchange', selection);
      document.removeEventListener('dragstart', hide);
      document.removeEventListener('dragend', hide);
      document.removeEventListener('keydown', hide);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('blur', hide);
      for (const preference of [fine, reduced, contrast]) preference.removeEventListener('change', hide);
    };
  }, []);
  useEffect(() => reset.current(), [pathname]);
  return createPortal(<div ref={element} className="shenerio-cursor" data-surface="store" data-visible="false" aria-hidden="true"><span className="shenerio-cursor-ring"/><span className="shenerio-cursor-line"/><span className="shenerio-cursor-dot"/></div>, document.body);
}
