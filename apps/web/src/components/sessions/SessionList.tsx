"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  filterSessions,
  formatDate,
  formatDuration,
  languageBadge,
  titleOf,
  type SessionFilter,
} from "../../lib/session-text";
import type { Session } from "../../lib/storage";
import { Icon } from "../Icon";
import { ClearButton, NeoButton, NeoCard, NeoChip, Tags } from "../neo";
import { ExportButton, Highlight } from "./shared";

const NO_FILTER = { language: "all", order: "newest" } as const;

const LANGUAGES = [
  ["all", "Toutes"],
  ["fr", "FR"],
  ["mg", "MG"],
] as const;

const ORDERS = [
  ["newest", "Plus récentes"],
  ["oldest", "Plus anciennes"],
] as const;

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="border-b border-ink/15 px-3.5 py-3">
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function SessionList({ sessions }: { sessions: Session[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Omit<SessionFilter, "query">>(NO_FILTER);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  // Until the user opens or closes one, the first is open.
  const [openId, setOpenId] = useState<string | null>();

  const query = search.trim();
  const found = filterSessions(sessions, { ...filter, query });
  const open = openId === undefined ? found[0]?.id : openId;
  const isFiltered = filter.language !== "all" || filter.order !== "newest";

  return (
    <div className="space-y-3.5 p-4">
      <div
        className="relative flex gap-2.5"
        onKeyDown={({ key }) => key === "Escape" && setIsFilterOpen(false)}
      >
        <div className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-xl border-2 border-ink bg-surface px-3 shadow-neo focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
          <Icon name="search" className="size-5 text-muted" />
          <input
            type="search"
            aria-label="Rechercher un mot-clé"
            placeholder="Rechercher un mot-clé..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
          />
          {search && <ClearButton onClick={() => setSearch("")} />}
        </div>
        <NeoButton
          tone={isFilterOpen || isFiltered ? "marker" : "surface"}
          aria-label={isFiltered ? "Filtrer et trier, filtre actif" : "Filtrer et trier"}
          aria-expanded={isFilterOpen}
          aria-controls="session-filter"
          onClick={() => setIsFilterOpen(!isFilterOpen)}
          className="size-12 p-0!"
        >
          <Icon name="filter" className="size-6" />
        </NeoButton>
        <NeoCard
          id="session-filter"
          hidden={!isFilterOpen}
          aria-label="Filtrer et trier"
          className="absolute inset-x-0 top-full z-10 mt-2.5"
        >
          <FilterRow label="Langue">
            {LANGUAGES.map(([language, label]) => (
              <NeoChip
                key={language}
                isActive={filter.language === language}
                onClick={() => setFilter({ ...filter, language })}
              >
                {label}
              </NeoChip>
            ))}
          </FilterRow>
          <FilterRow label="Trier par">
            {ORDERS.map(([order, label]) => (
              <NeoChip
                key={order}
                tone="ink"
                isActive={filter.order === order}
                onClick={() => setFilter({ ...filter, order })}
              >
                {label}
              </NeoChip>
            ))}
          </FilterRow>
          <button
            type="button"
            onClick={() => setFilter(NO_FILTER)}
            className="ml-auto flex min-h-11 items-center gap-1.5 px-3.5 text-sm font-medium text-crimson"
          >
            <Icon name="reset" className="size-4.5" />
            Réinitialiser
          </button>
        </NeoCard>
      </div>

      {sessions.length === 0 && (
        <p>Aucune session. Dans Live, mettez le micro en pause puis touchez « Enregistrer ».</p>
      )}
      {sessions.length > 0 && found.length === 0 && <p>Aucun résultat.</p>}

      {found.map((session) => {
        const { id, createdAt, durationSeconds, bullets, keywords, messages } = session;
        const isOpen = id === open;
        const intro = bullets[0] ?? messages[0]?.text;
        return (
          <NeoCard key={id} aria-label={titleOf(session)} className="overflow-hidden">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : id)}
              className={`flex w-full items-center gap-3 px-3.5 text-left ${isOpen ? "border-b-2 border-ink bg-marker py-3" : "pt-3 pb-2"}`}
            >
              <span className="min-w-0 flex-1 space-y-1.5">
                <span className="block text-[0.9375rem] font-semibold wrap-anywhere">
                  <Highlight text={titleOf(session)} query={query} className="bg-white" /> —{" "}
                  {formatDate(createdAt)}
                </span>
                <span className="flex items-center gap-2 font-sans text-sm text-ink/75">
                  <span className="rounded-md border border-ink/60 px-1.5 text-[0.8125rem]">
                    {languageBadge(session)}
                  </span>
                  {durationSeconds !== undefined && formatDuration(durationSeconds)}
                </span>
                {!isOpen && intro && (
                  <span className="line-clamp-2 font-sans text-sm leading-snug">
                    <Highlight text={intro} query={query} />
                  </span>
                )}
              </span>
              {!isOpen && <Icon name="chevron" className="size-5" />}
            </button>
            {isOpen ? (
              <div className="space-y-3.5 p-3.5">
                {bullets.length > 0 ? (
                  <ul className="list-disc space-y-1.5 pl-5 text-[0.9375rem]">
                    {bullets.map((bullet) => (
                      <li key={bullet}>
                        <Highlight text={bullet} query={query} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="line-clamp-3 text-[0.9375rem]">{intro}</p>
                )}
                <Tags words={keywords} />
                <div className="flex flex-wrap gap-3 text-[0.9375rem]">
                  <NeoButton
                    tone="crimson"
                    className="flex-1"
                    onClick={() => router.push(`/sessions?id=${id}`)}
                  >
                    <Icon name="book" />
                    Relire
                  </NeoButton>
                  <ExportButton session={session} className="flex-1 whitespace-nowrap" />
                </div>
              </div>
            ) : (
              <Tags words={keywords.slice(0, 3)} className="px-3.5 pb-3.5" />
            )}
          </NeoCard>
        );
      })}
    </div>
  );
}
