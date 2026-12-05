import { apiFetch } from "./api";
import { getToken } from "./auth";

export type RoadmapStatus = "PLANNED" | "IN_PROGRESS" | "DONE" | "PAUSED";
export type RoadmapPriority = "LOW" | "MEDIUM" | "HIGH";
export type RoadmapItem = {
  id: string;
  title: string;
  description: string;
  status: RoadmapStatus;
  priority: RoadmapPriority;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
};

function authToken() {
  const token = getToken();
  if (!token) throw new Error("Sign in with a moderator or admin account to use the roadmap.");
  return token;
}

export async function getRoadmapItems() {
  const result = await apiFetch<{ status: string; items: RoadmapItem[] }>("/admin/roadmap", { token: authToken() });
  return result.items;
}

export async function createRoadmapItem(input: { title: string; description: string; priority: RoadmapPriority }) {
  const result = await apiFetch<{ status: string; item: RoadmapItem }>("/admin/roadmap", { method: "POST", body: input, token: authToken() });
  return result.item;
}

export async function updateRoadmapItem(id: string, input: Partial<Pick<RoadmapItem, "title" | "description" | "status" | "priority">>) {
  const result = await apiFetch<{ status: string; item: RoadmapItem }>(`/admin/roadmap/${encodeURIComponent(id)}`, { method: "PATCH", body: input, token: authToken() });
  return result.item;
}
