"use client";

import { useEffect, useState } from "react";
import { api, fmtUsd, fmtDate } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/app/app-shell";
import { Card, StatCard, Badge, Spinner, EmptyState, Pager, btnGhost } from "@/components/app/ui";

function TreeNode({ node }: { node: any }) {
  const [open, setOpen] = useState(true);
  const active = (node.activeInvested ?? 0) > 0;
  const kids = node.children ?? [];

  return (
    <li>
      <div className="mb-2 inline-flex items-center gap-3 rounded-xl border border-[#1C2C50] bg-[#0A1226]/70 px-4 py-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1255FF]/20 text-[10px] font-bold text-[#7FA8FF]">
          L{node.level}
        </span>
        <div>
          <p className="flex items-center gap-1.5 text-sm font-medium text-[#E8EDFA]">
            {node.name}
            {active && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" title="Active investor" />}
          </p>
          <p className="text-[10px] text-[#5F7099]">
            {node.referralCode} · {node.activeDirects ?? 0}/{node.directs ?? 0} active directs
            {(node.invested ?? 0) > 0 && ` · invested ${fmtUsd(node.invested)}`}
          </p>
        </div>
        <Badge value={node.status} />
        {kids.length > 0 && (
          <button
            onClick={() => setOpen(!open)}
            className="ml-1 rounded-lg border border-[#24406E] px-2 py-0.5 text-[10px] text-[#7FA8FF] hover:bg-[#1255FF]/10"
          >
            {open ? "−" : `+${kids.length}`}
          </button>
        )}
      </div>
      {open && kids.length > 0 && (
        <ul className="ml-6 space-y-2 border-l border-[#24406E] pl-4">
          {kids.map((c: any) => (
            <TreeNode key={c.id} node={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function TeamPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [commStats, setCommStats] = useState<any>(null);
  const [tree, setTree] = useState<any>(null);
  const [direct, setDirect] = useState<any[]>([]);
  const [level, setLevel] = useState<number | null>(null);
  const [levelUsers, setLevelUsers] = useState<any[]>([]);
  const [levelTotal, setLevelTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.referralStats().then((r) => setStats(r.data)).catch(() => {});
    api.commissionStats().then((r) => setCommStats(r.data)).catch(() => {});
    api.referralTree().then((r) => setTree(r.data.tree)).catch(() => {});
  }, []);

  useEffect(() => {
    if (level === null) {
      api.referrals(page, 10).then((r) => {
        setDirect(r.data.referrals);
        setLevelTotal(r.data.levelInvestmentTotal ?? 0);
        setTotalPages(r.data.totalPages || 1);
      }).catch(() => {});
    } else {
      api.referralsByLevel(level, page, 10).then((r) => {
        setLevelUsers(r.data.referrals);
        setLevelTotal(r.data.levelInvestmentTotal ?? 0);
        setTotalPages(r.data.totalPages || 1);
      }).catch(() => {});
    }
  }, [level, page]);

  const listShown = level === null ? direct : levelUsers;

  return (
    <>
      <PageHeader title="Team" sub="Your referral network across 20 levels" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Active directs"
          value={`${stats?.activeDirects ?? "—"} / ${stats?.directReferrals ?? "—"}`}
        />
        <StatCard label="Total team" value={stats?.totalTeamSize ?? "—"} accent />
        <StatCard label="Direct income" value={fmtUsd(commStats?.totalDirectIncome)} />
        <StatCard label="Level income" value={fmtUsd(commStats?.totalLevelIncome)} />
      </div>

      {/* Share link — the main action on this page */}
      <Card title="Invite & earn" className="mt-6">
        <div className="flex flex-wrap items-center gap-3">
          <code className="break-all rounded-xl border border-[#24406E] bg-[#0A1226] px-4 py-2.5 font-mono text-xs text-[#7FA8FF]">
            {typeof window !== "undefined"
              ? `${window.location.origin}/register?ref=${user?.referralCode}`
              : `…/register?ref=${user?.referralCode}`}
          </code>
          <button
            className={btnGhost}
            onClick={() => {
              navigator.clipboard?.writeText(
                `${window.location.origin}/register?ref=${user?.referralCode}`
              );
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied!" : "Copy link"}
          </button>
        </div>
        <p className="mt-2 text-xs text-[#5F7099]">5% on every direct referral&apos;s investment + level income up to 20 levels.</p>
      </Card>

      {/* Level unlock progress */}
      {stats?.levelUnlocks && (
        <Card
          title="Level income"
          subtitle={`${stats.unlockedLevels}/20 levels unlocked`}
          className="mt-6"
        >
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-10">
            {stats.levelUnlocks.map((l: any) => (
              <div
                key={l.level}
                title={l.unlocked ? `${l.members} member(s) at this level` : (l.lockReason ?? "Locked")}
                className={`rounded-xl border px-3 py-2.5 text-center ${
                  l.unlocked
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-[#1C2C50] bg-[#0A1226]/60 opacity-60"
                }`}
              >
                <p className={`text-[10px] font-bold uppercase tracking-wider ${l.unlocked ? "text-emerald-300" : "text-[#5F7099]"}`}>
                  L{l.level}
                </p>
                <p className={`ticker-numeric text-sm font-semibold ${l.unlocked ? "text-[#E8EDFA]" : "text-[#5F7099]"}`}>
                  {l.percent}%
                </p>
                <p className="text-[9px] text-[#5F7099]">
                  {l.requiredDirects} directs
                </p>
              </div>
            ))}
          </div>
          {(() => {
            const next = stats.levelUnlocks.find((l: any) => !l.unlocked);
            return next?.lockReason ? (
              <p className="mt-3 text-xs text-amber-300/90">
                To unlock L{next.level}: {next.lockReason}
              </p>
            ) : null;
          })()}
          <details className="mt-3 text-[10px] text-[#5F7099]">
            <summary className="cursor-pointer hover:text-[#8FA3CC]">How level income works</summary>
            <p className="mt-1 rounded-lg border border-[#1C2C50] bg-[#0A1226]/60 px-3 py-2 text-[11px] leading-relaxed text-[#8FA3CC]">
              You earn a % of your downline&apos;s daily ROI up to 20 levels. Levels unlock by
              YOUR OWN active directs: L1–L5 need 2/4/6/8/10 directs, then +1 per level
              (L6=11 … L20=25). &quot;Active&quot; means the referral holds a live investment.
            </p>
          </details>
        </Card>
      )}

      <Card
        title="Referral tree"
        subtitle="Click − / + to expand a branch"
        className="mt-6"
      >
        {!tree ? (
          <Spinner />
        ) : !tree.children?.length ? (
          <EmptyState
            title="No downline yet"
            hint="Share your referral code — your team will grow here level by level"
          />
        ) : (
          <div className="max-h-[560px] overflow-auto pr-2">
            <div className="mb-2 inline-flex items-center gap-3 rounded-xl border border-[#1255FF]/50 bg-[#1255FF]/10 px-4 py-2">
              <p className="text-sm font-semibold text-[#7FA8FF]">{tree.name} (you)</p>
            </div>
            <ul className="ml-2 space-y-2">
              {tree.children.map((c: any) => (
                <TreeNode key={c.id} node={c} />
              ))}
            </ul>
          </div>
        )}
      </Card>

      <div className="mt-6">
        <Card
          title="Members"
          action={
            <div className="flex items-center gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8FA3CC]">
                Team business{" "}
                <span className="ticker-numeric ml-1 text-sm font-bold normal-case text-[#7FA8FF]">
                  {fmtUsd(stats?.teamBusiness ?? 0)}
                </span>
              </p>
              <select
                className="rounded-lg border border-[#24406E] bg-[#0A1226] px-3 py-1.5 text-xs text-[#9FB8EE]"
                value={level === null ? "" : level}
                onChange={(e) => {
                  setLevel(e.target.value === "" ? null : Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value="">Direct</option>
                {Array.from({ length: 20 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    Level {i + 1}
                  </option>
                ))}
              </select>
            </div>
          }
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1C2C50] bg-[#0A1226]/60 px-4 py-2.5">
            <p className="text-xs text-[#8FA3CC]">
              Total invested {level === null ? "by your directs" : `at level ${level}`}
              <span className="ticker-numeric ml-2 font-semibold text-emerald-300">{fmtUsd(levelTotal)}</span>
            </p>
          </div>
          {listShown.length === 0 ? (
            <EmptyState
              title="No members at this level yet"
              hint="Share your referral code to grow your team"
            />
          ) : (
            <ul className="divide-y divide-[#16233F]">
              {listShown.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#E8EDFA]">{u.name}</p>
                    <p className="truncate text-xs text-[#5F7099]">
                      {u.referralCode} · joined {fmtDate(u.createdAt)}
                      {(u.invested ?? 0) > 0 && ` · invested ${fmtUsd(u.invested)}`}
                    </p>
                    {(u.teamInvested ?? 0) > 0 && (
                      <p className="truncate text-[11px] text-[#7FA8FF]">
                        Team business {fmtUsd(u.teamInvested)}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {(u.invested ?? 0) > 0 && (
                      <span className="ticker-numeric text-xs font-semibold text-emerald-300">
                        {fmtUsd(u.invested)}
                      </span>
                    )}
                    <Badge value={u.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pager page={page} totalPages={totalPages} onPage={setPage} />
        </Card>
      </div>

    </>
  );
}
