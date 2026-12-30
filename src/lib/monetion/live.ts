import { experiences } from "@/content/experiences";
import { itineraries } from "@/content/itineraries";
import type { Experience, Itinerary } from "@/content/types";
import { applyLiveExperience, applyLiveItinerary, type LiveExperience, type LiveItinerary } from "./apply";
import { getLiveSite } from "./client";

export async function getLiveItinerary(slug: string): Promise<LiveItinerary | null> {
  const base = itineraries.find((i) => i.slug === slug);
  if (!base) return null;
  return applyLiveItinerary(base, await getLiveSite());
}

export async function listLiveItineraries(): Promise<LiveItinerary[]> {
  const live = await getLiveSite();
  return itineraries.map((i: Itinerary) => applyLiveItinerary(i, live));
}

export async function getLiveExperience(slug: string): Promise<LiveExperience | null> {
  const base = experiences.find((e) => e.slug === slug);
  if (!base) return null;
  return applyLiveExperience(base, await getLiveSite());
}

export async function listLiveExperiences(): Promise<LiveExperience[]> {
  const live = await getLiveSite();
  return experiences.map((e: Experience) => applyLiveExperience(e, live));
}
