import {
  Code2,
  FileText,
  Network,
} from "lucide-react";
import type { FeedItem, FeedItemKind } from "@/lib/types";

/** Source-kind badge config: label, icon, and palette slot per card kind. */
export const KIND_META: Record<
  FeedItemKind,
  { label: string; icon: typeof FileText; text: string; chip: string }
> = {
  paper: {
    label: "AI Research Paper",
    icon: FileText,
    text: "text-primary",
    chip: "bg-primary/15 text-primary border-primary/30",
  },
  repo: {
    label: "Trending GitHub Repo",
    icon: Code2,
    text: "text-secondary",
    chip: "bg-secondary-container/30 text-secondary border-secondary/30",
  },
  architecture: {
    label: "System Architecture",
    icon: Network,
    text: "text-tertiary",
    chip: "bg-tertiary-container/30 text-tertiary border-tertiary/30",
  },
};

export const KIND_OF: Record<FeedItem["source"], FeedItemKind> = {
  arxiv: "paper",
  github: "repo",
  hackernews: "architecture",
};

export const SOURCE_LABEL: Record<FeedItem["source"], string> = {
  arxiv: "arXiv",
  github: "GitHub",
  hackernews: "Hacker News",
};
