import fs from 'fs';
import path from 'path';
import { Page, TestInfo, expect } from '@playwright/test';
import { SCREENSHOT_DIR, TARGET } from './target';

// ------------------------------------------------------------------ console errors and failed requests

export type Issue = { kind: 'console error' | 'page error' | 'request failed' | 'HTTP error'; text: string; page: string };

// The browser cancelling a request itself (a link was followed before a prefetch finished) is not a
// failure: Chromium/Edge reports it as net::ERR_ABORTED, Firefox as NS_BINDING_ABORTED. Those are
// still recorded and attached to the report, just not counted as errors.
const CANCELLED = /net::ERR_ABORTED|NS_BINDING_ABORTED/;

export class IssueLog {
  readonly issues: Issue[] = [];
  readonly cancelled: Issue[] = [];
  readonly expected: Issue[] = [];
  private expectedPatterns: RegExp[] = [];

  /**
   * From now on, an error matching `pattern` is the response the test asked for (e.g. the server's
   * 400 "Email and password are required"). It is recorded under "expected", not counted.
   */
  expect(pattern: RegExp) {
    this.expectedPatterns.push(pattern);
  }

  private add(issue: Issue) {
    (this.expectedPatterns.some((p) => p.test(issue.text)) ? this.expected : this.issues).push(issue);
  }

  watch(page: Page) {
    const where = () => { try { return new URL(page.url()).pathname; } catch { return page.url(); } };
    page.on('console', (m) => {
      if (m.type() === 'error') this.add({ kind: 'console error', text: m.text(), page: where() });
    });
    page.on('pageerror', (e) => this.add({ kind: 'page error', text: e.message, page: where() }));
    page.on('requestfailed', (r) => {
      const reason = r.failure()?.errorText || 'unknown';
      const issue: Issue = { kind: 'request failed', text: `${r.method()} ${r.url()} (${reason})`, page: where() };
      if (CANCELLED.test(reason)) this.cancelled.push(issue); else this.add(issue);
    });
    page.on('response', (r) => {
      if (r.status() >= 400) this.add({ kind: 'HTTP error', text: `${r.status()} ${r.request().method()} ${r.url()}`, page: where() });
    });
  }
}

// ------------------------------------------------------------------ layout

/**
 * Layout problems on the page as it is now:
 *  - a horizontal scrollbar on the page itself;
 *  - a button, link, heading, label, table header or form field sticking out of the window
 *    (unless it sits inside a box that is meant to scroll sideways, like a wide table);
 *  - text clipped inside its button/link/heading (text cut off without an intentional "…");
 *  - two buttons/links overlapping each other.
 */
export async function layoutProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    const root = document.documentElement;
    const vw = root.clientWidth;
    if (root.scrollWidth > vw + 1) problems.push(`horizontal scrollbar: the page is ${root.scrollWidth}px wide in a ${vw}px window`);

    const shown = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0.05;
    };
    const inSidewaysScroller = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (['auto', 'scroll'].includes(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return true;
      }
      return false;
    };
    const name = (el: Element) =>
      `${el.tagName.toLowerCase()} "${((el as HTMLElement).innerText || el.getAttribute('aria-label') || el.getAttribute('name') || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;

    const els = [...document.querySelectorAll('button, a[href], h1, h2, h3, label, th, input:not([type=hidden]), select, textarea')].filter(shown);
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (!inSidewaysScroller(el) && (r.left < -1 || r.right > vw + 1)) {
        problems.push(`${name(el)} is cut off at the window edge (x ${Math.round(r.left)} to ${Math.round(r.right)}, window ${vw}px)`);
      }
      const s = getComputedStyle(el);
      const textual = el.matches('button, a[href], h1, h2, h3, label, th');
      const clips = s.overflowX === 'hidden' || s.overflow === 'hidden';
      if (textual && clips && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2) {
        problems.push(`${name(el)}: text is clipped (${el.scrollWidth}px of text in a ${el.clientWidth}px box)`);
      }
    }

    const clickable = els.filter((e) => e.matches('button, a[href]'));
    for (let i = 0; i < clickable.length; i++) {
      for (let j = i + 1; j < clickable.length; j++) {
        const a = clickable[i];
        const b = clickable[j];
        if (a.contains(b) || b.contains(a)) continue;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (w > 4 && h > 4) problems.push(`${name(a)} overlaps ${name(b)} by ${Math.round(w)}x${Math.round(h)}px`);
      }
    }
    return [...new Set(problems)];
  });
}

export async function expectGoodLayout(page: Page) {
  const problems = await layoutProblems(page);
  expect(problems, `layout problems on ${new URL(page.url()).pathname}`).toEqual([]);
}

// ------------------------------------------------------------------ screenshots

export function browserKey(info: TestInfo) {
  return info.project.name.startsWith('Microsoft Edge') ? 'edge' : 'firefox';
}

export function sizeKey(page: Page) {
  const v = page.viewportSize();
  return v ? `${v.width}x${v.height}` : 'default';
}

/** Full-page screenshot saved for the paper and attached to the HTML report. */
export async function snap(page: Page, info: TestInfo, name: string) {
  const dir = path.join(SCREENSHOT_DIR, browserKey(info), sizeKey(page));
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${TARGET}-${name}.png`);
  // FireTrack scrolls inside its content panel, not the page, so Playwright's fullPage alone only
  // captures one window. Make the window as tall as the panel's content for the shot, then restore.
  const size = page.viewportSize();
  const needed = await page.evaluate(() => {
    let extra = 0;
    for (const el of document.querySelectorAll('*')) {
      const s = getComputedStyle(el);
      if (['auto', 'scroll'].includes(s.overflowY) && el.clientHeight > 200) extra = Math.max(extra, el.scrollHeight - el.clientHeight);
    }
    return Math.max(document.documentElement.scrollHeight, window.innerHeight + extra);
  });
  if (size && needed > size.height) {
    await page.setViewportSize({ width: size.width, height: Math.min(needed, 12_000) });
    await page.waitForTimeout(300);
  }
  await page.screenshot({ path: file, fullPage: true, animations: 'disabled' });
  if (size && needed > size.height) await page.setViewportSize(size);
  await info.attach(name, { path: file, contentType: 'image/png' });
}
