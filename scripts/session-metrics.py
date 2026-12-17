#!/usr/bin/env python3
"""Export per-session token/time metrics from local OpenCode sqlite DB.

Usage:
  python scripts/session-metrics.py --session <id> [--session <id> ...]
  python scripts/session-metrics.py --last 5

Output: Markdown table + JSON summary to stdout.
"""

from __future__ import annotations

import argparse
import json
import os
import sqlite3
from datetime import datetime, timezone


def db_path() -> str:
    return os.path.expanduser("~/.local/share/opencode/opencode.db")


def iso(ms: int | None) -> str:
    if not ms:
        return ""
    return datetime.fromtimestamp(ms / 1000, tz=timezone.utc).astimezone().isoformat(timespec="seconds")


def load_sessions(con: sqlite3.Connection, session_ids: list[str] | None, last: int | None):
    con.row_factory = sqlite3.Row
    cur = con.cursor()
    if session_ids:
        q = f"SELECT id,title,time_created,time_updated FROM session_v2 WHERE id IN ({','.join('?' for _ in session_ids)})"
        cur.execute(q, session_ids)
        rows = {r["id"]: dict(r) for r in cur.fetchall()}
        # preserve requested order
        return [rows[sid] for sid in session_ids if sid in rows]
    cur.execute(
        "SELECT id,title,time_created,time_updated FROM session_v2 ORDER BY time_updated DESC LIMIT ?",
        (last or 10,),
    )
    return [dict(r) for r in cur.fetchall()]


def parse_time(s: str | None) -> int | None:
    if not s:
        return None
    s = s.strip()
    if s.isdigit():
        return int(s)
    dt = datetime.fromisoformat(s)
    if dt.tzinfo is None:
        dt = dt.astimezone()
    return int(dt.timestamp() * 1000)


def session_metrics(con: sqlite3.Connection, session_id: str, after_ms: int | None = None, before_ms: int | None = None) -> dict:
    con.row_factory = sqlite3.Row
    cur = con.cursor()
    cur.execute(
        """
        SELECT type, seq, time_created, time_updated, data
        FROM session_message
        WHERE session_id = ?
        ORDER BY seq ASC
        """,
        (session_id,),
    )
    msgs = [dict(r) for r in cur.fetchall()]
    if after_ms is not None:
        msgs = [m for m in msgs if (m.get('time_created') or 0) >= after_ms]
    if before_ms is not None:
        msgs = [m for m in msgs if (m.get('time_created') or 0) <= before_ms]

    totals = {
        "messages": len(msgs),
        "assistant_messages": 0,
        "input_tokens": 0,
        "output_tokens": 0,
        "reasoning_tokens": 0,
        "cache_read_tokens": 0,
        "cache_write_tokens": 0,
        "total_tokens": 0,
        "cost": 0.0,
    }
    t_first = None
    t_last = None
    for m in msgs:
        t = m.get("time_created")
        if t:
            t_first = t if t_first is None else min(t_first, t)
            t_last = t if t_last is None else max(t_last, t)
        if m["type"] != "assistant":
            continue
        totals["assistant_messages"] += 1
        data = json.loads(m["data"])
        tok = data.get("tokens") or {}
        cache = tok.get("cache") or {}
        inp = int(tok.get("input") or 0)
        out = int(tok.get("output") or 0)
        rea = int(tok.get("reasoning") or 0)
        cr = int(cache.get("read") or 0)
        cw = int(cache.get("write") or 0)
        totals["input_tokens"] += inp
        totals["output_tokens"] += out
        totals["reasoning_tokens"] += rea
        totals["cache_read_tokens"] += cr
        totals["cache_write_tokens"] += cw
        totals["total_tokens"] += inp + out + rea + cr + cw
        try:
            totals["cost"] += float(data.get("cost") or 0)
        except Exception:
            pass
        # prefer assistant completed time if present
        at = ((data.get("time") or {}).get("completed")) or ((data.get("time") or {}).get("created"))
        if at:
            t_last = at if t_last is None else max(t_last, at)

    totals["wall_clock_seconds"] = round((t_last - t_first) / 1000, 1) if t_first and t_last and t_last >= t_first else None
    totals["first_message_at"] = iso(t_first)
    totals["last_message_at"] = iso(t_last)
    return totals


def fmt_int(n: int | None) -> str:
    if n is None:
        return ""
    return f"{n:,}".replace(",", " ")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--session", action="append", dest="sessions", help="session ID (repeatable)")
    ap.add_argument("--last", type=int, help="use last N sessions")
    ap.add_argument("--after", help="only include messages at/after this ISO time or epoch ms")
    ap.add_argument("--before", help="only include messages at/before this ISO time or epoch ms")
    ap.add_argument("--json", action="store_true", help="print JSON only")
    args = ap.parse_args()

    after_ms = parse_time(args.after)
    before_ms = parse_time(args.before)
    con = sqlite3.connect(db_path())
    sessions = load_sessions(con, args.sessions, args.last)
    rows = []
    for s in sessions:
        m = session_metrics(con, s["id"], after_ms=after_ms, before_ms=before_ms)
        rows.append({**s, **m})

    if args.json:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
        return

    print("# Session metrics")
    print()
    print("| Session | Title | Messages | Assistant msgs | Input | Output | Reasoning | Cache read | Cache write | Total tokens | Cost | Wall clock (s) | First msg | Last msg |")
    print("|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|")
    for r in rows:
        title = (r.get("title") or "").replace("|", "\\|")
        print(
            "| {id} | {title} | {messages} | {assistant_messages} | {inp} | {out} | {rea} | {cr} | {cw} | {tot} | {cost:.4f} | {wc} | {first} | {last} |".format(
                id=r["id"],
                title=title,
                messages=r["messages"],
                assistant_messages=r["assistant_messages"],
                inp=fmt_int(r["input_tokens"]),
                out=fmt_int(r["output_tokens"]),
                rea=fmt_int(r["reasoning_tokens"]),
                cr=fmt_int(r["cache_read_tokens"]),
                cw=fmt_int(r["cache_write_tokens"]),
                tot=fmt_int(r["total_tokens"]),
                cost=r["cost"],
                wc=r["wall_clock_seconds"] if r["wall_clock_seconds"] is not None else "",
                first=r["first_message_at"],
                last=r["last_message_at"],
            )
        )

    if rows:
        total = {
            "input_tokens": sum(r["input_tokens"] for r in rows),
            "output_tokens": sum(r["output_tokens"] for r in rows),
            "reasoning_tokens": sum(r["reasoning_tokens"] for r in rows),
            "cache_read_tokens": sum(r["cache_read_tokens"] for r in rows),
            "cache_write_tokens": sum(r["cache_write_tokens"] for r in rows),
            "total_tokens": sum(r["total_tokens"] for r in rows),
            "cost": sum(r["cost"] for r in rows),
            "assistant_messages": sum(r["assistant_messages"] for r in rows),
        }
        print()
        print("## Totals")
        print()
        print("```json")
        print(json.dumps(total, ensure_ascii=False, indent=2))
        print("```")


if __name__ == "__main__":
    main()
