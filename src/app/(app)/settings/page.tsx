import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { toggleActive } from "@/app/actions";
import { getMember, isManager } from "@/lib/auth";
import { getLookups, getSettings } from "@/lib/data";
import { STATUS_LABEL } from "@/lib/tasks";
import { Avatar, PageHeader } from "@/components/ui";
import { ClientContactForm, ListAddForm, MemberForm, NotifySettingsForm, RulesForm } from "./Forms";
import { RunJobButton } from "../reports/RunJob";
import type { Status } from "@/lib/types";

export const metadata: Metadata = { title: "Settings" };

const STATUS_MEANING: Record<Status, string> = {
  assigned: "Created and given to an owner. Waiting for acknowledgement.",
  acknowledged: "The owner has seen it and accepted it.",
  in_progress: "Work has started. Progress updates go here.",
  blocked: "Can't move forward. A reason is always required.",
  completed: "The owner says it's done. Waiting for VP verification.",
  closed: "Verified and closed by the VP or an admin (per closure settings). Final state.",
  reopened: "Sent back with feedback. Needs acknowledgement again.",
};

function Toggle({ table, id, active, disabled }: { table: string; id: string; active: boolean; disabled?: boolean }) {
  return (
    <form action={toggleActive}>
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="active" value={String(!active)} />
      <button disabled={disabled} className={`text-xs font-semibold ${active ? "text-muted hover:text-red-600" : "text-brand hover:underline"} disabled:opacity-40`}>
        {active ? "Deactivate" : "Reactivate"}
      </button>
    </form>
  );
}

export default async function SettingsPage() {
  const me = await getMember();
  if (!isManager(me.role)) redirect("/dashboard");
  const [settings, lookups] = await Promise.all([getSettings(), getLookups()]);
  const ROLE = { vp: "VP", admin: "Admin", lead: "Team lead", member: "Member" } as const;

  return (
    <>
      <PageHeader eyebrow="Operating rules" title="Settings" sub="The rules the tracker enforces, and the lists it uses." />

      <div className="space-y-6">
        <section className="card p-5">
          <h2 className="text-base font-bold text-navy">Operating rules</h2>
          <p className="mb-4 mt-1 text-xs text-muted">These drive the Overdue and Not acknowledged flags on the dashboard.</p>
          <RulesForm settings={settings} />
        </section>

        <section className="card p-5">
          <h2 className="text-base font-bold text-navy">Notifications and reports</h2>
          <p className="mb-4 mt-1 text-xs text-muted">
            Task updates are emailed to the people involved; blocks, submissions, closures and reopens also go to the team&apos;s Google Chat space.
            Reminders go once per task and stage. The daily report covers the previous day; weekly seller drafts appear under Seller reports every Monday.
          </p>
          <div className="grid gap-5 lg:grid-cols-2">
            <NotifySettingsForm settings={settings} />
            <div className="space-y-3">
              <div className="label">Run now (for testing)</div>
              <div className="flex flex-wrap gap-3">
                <RunJobButton job="daily" label="Send daily report now" />
                <RunJobButton job="reminders" label="Check reminders now" />
                <RunJobButton job="weekly" label="Draft weekly reports now" />
                <RunJobButton job="digest" label="Send digests now" />
                <RunJobButton job="recurring" label="Create today's recurring tasks" />
                <RunJobButton job="calendar" label="Sync task deadlines to Calendar" />
              </div>
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-base font-bold text-navy">Team</h2>
          <p className="mb-4 mt-1 text-xs text-muted">Only people listed here can sign in. Use the Google account they sign in with.</p>
          <MemberForm />
          <div className="mt-5 divide-y divide-line border-t border-line">
            {lookups.team.map((m) => (
              <div key={m.id} className="flex items-center gap-3 py-3">
                <Avatar name={m.full_name} />
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-medium ${m.active ? "text-ink" : "text-faint line-through"}`}>{m.full_name}</div>
                  <div className="truncate text-xs text-muted">{m.email}</div>
                </div>
                <span className="rounded-full bg-ice-dim px-2.5 py-0.5 text-xs font-semibold text-muted">{ROLE[m.role]}</span>
                <Toggle table="team_members" id={m.id} active={m.active} disabled={m.id === me.id} />
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card p-5">
            <h2 className="mb-4 text-base font-bold text-navy">Client accounts</h2>
            <ListAddForm table="clients" placeholder="Client or brand name" />
            <div className="mt-4 divide-y divide-line border-t border-line">
              {lookups.clients.length === 0 && <p className="py-3 text-sm text-muted">No clients yet.</p>}
              {lookups.clients.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-2.5">
                  <span className={`text-sm ${c.active ? "text-ink" : "text-faint line-through"}`}>{c.name}</span>
                  <Toggle table="clients" id={c.id} active={c.active} />
                </div>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 text-base font-bold text-navy">Marketplaces</h2>
            <ListAddForm table="marketplaces" placeholder="Marketplace name" />
            <div className="mt-4 divide-y divide-line border-t border-line">
              {lookups.marketplaces.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2.5">
                  <span className={`text-sm ${m.active ? "text-ink" : "text-faint line-through"}`}>{m.name}</span>
                  <Toggle table="marketplaces" id={m.id} active={m.active} />
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="card p-5">
          <h2 className="text-base font-bold text-navy">Seller contacts for weekly reports</h2>
          <p className="mt-1 text-xs text-muted">Where each account&apos;s weekly update is sent, and the account manager copied on it. You can also change the emails on the report itself before sending.</p>
          <div className="mt-2 divide-y divide-line">
            {lookups.clients.filter((c) => c.active).length === 0 && <p className="py-3 text-sm text-muted">Add client accounts first.</p>}
            {lookups.clients.filter((c) => c.active).map((c) => <ClientContactForm key={c.id} client={c} team={lookups.team.filter((m) => m.active)} />)}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-base font-bold text-navy">Status definitions</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
              <div key={s} className="rounded-lg bg-ice px-4 py-3">
                <dt className="text-sm font-semibold text-navy">{STATUS_LABEL[s]}</dt>
                <dd className="mt-1 text-xs text-muted">{STATUS_MEANING[s]}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-muted">
            Flow: Assigned → Acknowledged → In progress → (Blocked) → Awaiting closure → Closed. Whoever is allowed to close (VP and/or admins, below) can reopen completed or closed work with feedback.
          </p>
        </section>
      </div>
    </>
  );
}
