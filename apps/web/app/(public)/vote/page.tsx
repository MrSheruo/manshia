import { PollCard } from "@/components/voting/PollCard";
import { getAllPolls } from "@/lib/db/polls";
import { Vote, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function VotePage() {
  const polls = await getAllPolls(50);

  // Filter to only show open polls (is_active = true)
  const activePolls = polls.filter((p) => p.is_active);

  return (
    <div className="container mx-auto px-4 py-24 min-h-screen">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center gap-2 text-primary mb-4">
            <Vote className="h-8 w-8" />
          </div>
          <h1 className="text-4xl font-bold mb-4 text-foreground">
            التصويتات العامة
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            شارك برأيك في القضايا المجتمعية الحالية. صوتك يساهم في التغيير.
          </p>
        </div>

        {/* Polls Grid */}
        {activePolls.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {activePolls.map((poll) => (
              <PollCard
                key={poll.id}
                id={poll.id}
                title={poll.title}
                description={poll.description || undefined}
                voteType={poll.vote_type}
                isActive={poll.is_active}
                voteCount={Number(poll.vote_count)}
                creatorName={poll.creator_name}
                createdAt={poll.created_at}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <AlertCircle className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
            <h2 className="text-xl font-semibold text-muted-foreground mb-2">
              لا توجد تصويتات مفتوحة حاليًا
            </h2>
            <p className="text-muted-foreground">
              تحقق مرة أخرى لاحقًا للمشاركة في التصويتات الجديدة.
            </p>
          </div>
        )}

        {/* Closed polls section (if any) */}
        {polls.some((p) => !p.is_active) && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold mb-6 text-foreground">
              التصويتات المغلقة
            </h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 opacity-75">
              {polls
                .filter((p) => !p.is_active)
                .map((poll) => (
                  <PollCard
                    key={poll.id}
                    id={poll.id}
                    title={poll.title}
                    voteType={poll.vote_type}
                    isActive={poll.is_active}
                    voteCount={Number(poll.vote_count)}
                    creatorName={poll.creator_name}
                    createdAt={poll.created_at}
                  />
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
