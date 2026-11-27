import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ChangePasswordRow } from "@/components/profile/change-password-row";
import { DisplayNameRow } from "@/components/profile/display-name-row";
import { SessionsList } from "@/components/profile/sessions-list";
import { SignOutButton } from "@/components/profile/sign-out-button";
import { ThemeSwitch } from "@/components/theme-switch";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePageUser } from "@/lib/auth/session";
import { listSessions } from "@/lib/data/sessions";
import { describeUserAgent } from "@/lib/user-agent";

// Spec 18. The page has no function to delete the account: a decision of the owner.
export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" />
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent />
      </Suspense>
    </>
  );
}

async function ProfileContent() {
  const { sessionId, user } = await requirePageUser("/profile");
  const sessions = await listSessions(user.id, sessionId);
  // Only the name of the browser and the system goes to the browser.
  const sessionItems = sessions.map((row) => ({
    id: row.id,
    createdAt: row.createdAt,
    device: describeUserAgent(row.userAgent),
    current: row.current,
  }));

  return (
    <>
      <Section id="account-title" title="Account">
        <ul role="list" className="overflow-hidden rounded-card bg-surface">
          <li>
            <DisplayNameRow name={user.name} />
          </li>
          <li className="flex min-h-13 items-center gap-3 px-4">
            <div className="flex min-w-0 flex-1 items-center justify-between gap-3 py-3.5">
              <span className="flex-none">Email</span>
              <span className="truncate text-ink-muted">{user.email}</span>
            </div>
          </li>
        </ul>
      </Section>
      <Section id="appearance-title" title="Appearance">
        <div className="rounded-card bg-surface p-4 lg:p-5">
          <ThemeSwitch labelledBy="appearance-title" />
        </div>
      </Section>
      <Section id="security-title" title="Security">
        <ChangePasswordRow />
      </Section>
      <Section id="sessions-title" title="Sessions">
        <SessionsList sessions={sessionItems} />
      </Section>
      <div className="mt-3">
        <SignOutButton />
      </div>
    </>
  );
}

// A section title of STYLE 11.5 (not a link) and its content.
function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-6 lg:mt-10">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="min-w-0 text-title-2">
          {title}
        </h2>
      </div>
      <div className="mt-2 lg:mt-3">{children}</div>
    </section>
  );
}

function ProfileSkeleton() {
  return (
    <Skeleton
      className="mt-6 grid gap-2 lg:mt-10 lg:gap-3"
      bars={[
        "h-7 w-28 rounded-full",
        "h-26 w-full rounded-card",
        "mt-4 h-7 w-36 rounded-full lg:mt-7",
        "h-17 w-full rounded-card",
      ]}
    />
  );
}
