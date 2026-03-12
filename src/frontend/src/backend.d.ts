import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface ConversationEntry {
    originalText: string;
    sourceLang: string;
    translatedText: string;
    targetLang: string;
    timestamp: bigint;
    speaker: string;
}
export interface backendInterface {
    addEntry(speaker: string, originalText: string, translatedText: string, sourceLang: string, targetLang: string): Promise<void>;
    clearEntries(): Promise<void>;
    getEntries(): Promise<Array<ConversationEntry>>;
}
