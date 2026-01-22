"use client";

import { useState, useTransition } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/shadcn/card";
import { Button } from "@/components/shadcn/button";
import { RadioGroup, RadioGroupItem } from "@/components/shadcn/radio-group";
import { Label } from "@/components/shadcn/label";
import { Input } from "@/components/shadcn/input";
import { submitVote } from "@/lib/api/voting";
import { Vote, Loader2, CheckCircle2, AlertCircle, LogIn } from "lucide-react";
import Link from "next/link";
import type { VoteType, SubmitVoteInput } from "@manshya/shared";

export interface PollOption {
  id: string;
  label: string;
}

export interface PollVoteFormProps {
  pollId: string;
  voteType: VoteType;
  options: PollOption[];
  pointsTotal?: number | null;
  isActive: boolean;
  isLoggedIn: boolean;
  existingVote?: {
    choice?: string;
    allocations?: { optionId: string; points: number }[];
  } | null;
  onVoteSuccess?: (counts: Record<string, number>) => void;
}

export function PollVoteForm({
  pollId,
  voteType,
  options,
  pointsTotal = 100,
  isActive,
  isLoggedIn,
  existingVote,
  onVoteSuccess,
}: PollVoteFormProps) {
  const [isPending, startTransition] = useTransition();
  const [selectedOption, setSelectedOption] = useState<string>(
    existingVote?.choice || "",
  );
  const [allocations, setAllocations] = useState<Record<string, number>>(() => {
    if (existingVote?.allocations) {
      return Object.fromEntries(
        existingVote.allocations.map((a) => [a.optionId, a.points]),
      );
    }
    return Object.fromEntries(options.map((o) => [o.id, 0]));
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const totalAllocated = Object.values(allocations).reduce((a, b) => a + b, 0);
  const remainingPoints = (pointsTotal || 100) - totalAllocated;

  const handleAllocationChange = (optionId: string, value: string) => {
    const numValue = parseInt(value) || 0;
    const maxAllowed = remainingPoints + (allocations[optionId] || 0);
    const clampedValue = Math.min(Math.max(0, numValue), maxAllowed);

    setAllocations((prev) => ({
      ...prev,
      [optionId]: clampedValue,
    }));
  };

  const handleSubmit = () => {
    setError(null);
    setSuccess(false);

    let input: SubmitVoteInput;

    if (voteType === "single_choice") {
      if (!selectedOption) {
        setError("الرجاء اختيار أحد الخيارات");
        return;
      }
      input = {
        pollId,
        voteType: "single_choice",
        optionId: selectedOption,
        allocations: undefined,
      };
    } else {
      if (totalAllocated !== pointsTotal) {
        setError(`يجب توزيع جميع النقاط (${pointsTotal} نقطة)`);
        return;
      }
      input = {
        pollId,
        voteType: "points_allocation",
        optionId: undefined,
        allocations: Object.entries(allocations)
          .filter(([_, points]) => points > 0)
          .map(([optionId, points]) => ({ optionId, points })),
      };
    }

    startTransition(async () => {
      try {
        const result = await submitVote(input);
        setSuccess(true);
        onVoteSuccess?.(result.counts);
      } catch (err) {
        setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
      }
    });
  };

  if (!isLoggedIn) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <LogIn className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-4">
            يجب تسجيل الدخول للمشاركة في التصويت
          </p>
          <Link href="/auth">
            <Button>
              <LogIn className="h-4 w-4 ml-2" />
              تسجيل الدخول
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!isActive) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <CheckCircle2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">تم إغلاق هذا التصويت</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Vote className="h-5 w-5 text-primary" />
          {existingVote ? "تعديل التصويت" : "أدلِ بصوتك"}
        </CardTitle>
        {voteType === "points_allocation" && (
          <CardDescription>
            وزّع {pointsTotal} نقطة على الخيارات المتاحة
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {voteType === "single_choice" ? (
          <RadioGroup
            value={selectedOption}
            onValueChange={setSelectedOption}
            className="space-y-3"
          >
            {options.map((option) => (
              <div
                key={option.id}
                className="flex items-center gap-3 p-3 rounded-lg border transition-colors hover:bg-accent/50 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5"
              >
                <RadioGroupItem value={option.id} id={option.id} />
                <Label
                  htmlFor={option.id}
                  className="flex-1 cursor-pointer font-medium"
                >
                  {option.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        ) : (
          <div className="space-y-4">
            {/* Points remaining indicator */}
            <div
              className={`text-center p-3 rounded-lg ${
                remainingPoints === 0
                  ? "bg-primary/10 text-primary"
                  : remainingPoints < 0
                    ? "bg-destructive/10 text-destructive"
                    : "bg-accent"
              }`}
            >
              <span className="font-semibold">{remainingPoints}</span> نقطة
              متبقية
            </div>

            {options.map((option) => (
              <div
                key={option.id}
                className="flex items-center gap-4 p-3 rounded-lg border"
              >
                <Label className="flex-1 font-medium">{option.label}</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    max={pointsTotal || 100}
                    value={allocations[option.id] || 0}
                    onChange={(e) =>
                      handleAllocationChange(option.id, e.target.value)
                    }
                    className="w-20 text-center"
                  />
                  <span className="text-muted-foreground text-sm min-w-10">
                    نقطة
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error/Success messages */}
        {error && (
          <div className="flex items-center gap-2 text-destructive text-sm p-3 rounded-lg bg-destructive/10">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 text-primary text-sm p-3 rounded-lg bg-primary/10">
            <CheckCircle2 className="h-4 w-4" />
            تم تسجيل صوتك بنجاح!
          </div>
        )}

        {/* Submit button */}
        <Button
          onClick={handleSubmit}
          disabled={isPending}
          className="w-full"
          size="lg"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 ml-2 animate-spin" />
              جارٍ التصويت...
            </>
          ) : (
            <>
              <Vote className="h-4 w-4 ml-2" />
              {existingVote ? "تحديث التصويت" : "تصويت"}
            </>
          )}
        </Button>

        {existingVote && (
          <p className="text-center text-sm text-muted-foreground">
            ✓ لقد صوّت سابقًا. يمكنك تغيير اختيارك.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
