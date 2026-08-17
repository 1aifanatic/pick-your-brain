"use client";

import { useEffect, useState } from "react";
import { nanoid } from "nanoid";

const CLIENT_KEY = "pyb:client";

/** Stable per-browser id used to dedupe upvotes (one vote per client per
 *  question) and attribute reactions, without requiring accounts. */
export function getClientId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    let id = window.localStorage.getItem(CLIENT_KEY);
    if (!id) {
      id = nanoid();
      window.localStorage.setItem(CLIENT_KEY, id);
    }
    return id;
  } catch {
    return "anon";
  }
}

/** Hook that yields a stable clientId after hydration (empty string on SSR). */
export function useClientId(): string {
  const [id, setId] = useState("");
  useEffect(() => setId(getClientId()), []);
  return id;
}

export interface RecentHostedRoom {
  code: string;
  title?: string;
  hostToken: string;
  createdAt: string;
}

const HOSTED_ROOMS_KEY = "pyb:hosted_rooms";

export function saveHostedRoom(room: RecentHostedRoom): void {
  if (typeof window === "undefined") return;
  try {
    const list = getHostedRooms();
    const filtered = list.filter((r) => r.code !== room.code);
    const updated = [room, ...filtered].slice(0, 15);
    window.localStorage.setItem(HOSTED_ROOMS_KEY, JSON.stringify(updated));
  } catch {}
}

export function getHostedRooms(): RecentHostedRoom[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HOSTED_ROOMS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RecentHostedRoom[];
  } catch {
    return [];
  }
}

export function removeHostedRoom(code: string): void {
  if (typeof window === "undefined") return;
  try {
    const list = getHostedRooms().filter((r) => r.code !== code);
    window.localStorage.setItem(HOSTED_ROOMS_KEY, JSON.stringify(list));
  } catch {}
}

const HOST_LINK_ACK_KEY = "pyb:host_link_ack";

/** Whether this browser's host has confirmed they saved the host link for a room.
 *  The link is the only credential, so we nag once per room until acknowledged. */
export function isHostLinkAcked(code: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(HOST_LINK_ACK_KEY);
    const codes: string[] = raw ? JSON.parse(raw) : [];
    return codes.includes(code);
  } catch {
    return false;
  }
}

export function ackHostLink(code: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(HOST_LINK_ACK_KEY);
    const codes: string[] = raw ? JSON.parse(raw) : [];
    if (!codes.includes(code)) {
      codes.push(code);
      window.localStorage.setItem(
        HOST_LINK_ACK_KEY,
        JSON.stringify(codes.slice(-50)),
      );
    }
  } catch {}
}

export function trackMyQuestion(roomCode: string, questionId: string): void {
  if (typeof window === "undefined") return;
  try {
    const key = `pyb:my_q:${roomCode}`;
    const raw = window.localStorage.getItem(key);
    const ids: string[] = raw ? JSON.parse(raw) : [];
    if (!ids.includes(questionId)) {
      ids.push(questionId);
      window.localStorage.setItem(key, JSON.stringify(ids));
    }
  } catch {}
}

export function getMyQuestionIds(roomCode: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`pyb:my_q:${roomCode}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function triggerHaptic(duration = 15): void {
  if (typeof window !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(duration);
    } catch {}
  }
}

/** Small typed fetch wrapper for JSON endpoints. */
export async function api<T = unknown>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${text}`);
  }
  return res.json() as Promise<T>;
}

