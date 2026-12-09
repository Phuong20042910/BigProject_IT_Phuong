import type { Language } from "@/lib/types";
import { apiFetch } from "../client";

export interface ProgrammingLanguageOption {
  languageCode: Language;
  languageName: string;
  fileExtension: string;
  version: string;
  timeMultiplier: number;
  memoryBonusMb: number;
  technicalNote: string;
}

export const languagesApi = {
  listActive: () => apiFetch<ProgrammingLanguageOption[]>("/api/v1/admin/programming-languages"),
};
