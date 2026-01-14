import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
export function StatsCard({
  title,
  data,
  footer,
}: {
  title: string;
  data: string;
  footer?: string;
}) {
  return (
    <Card className="py-2 gap-1">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold">{data}</p>
      </CardContent>
      {footer && (
        <CardFooter>
          <p className="text-xs text-muted-foreground">{footer}</p>
        </CardFooter>
      )}
    </Card>
  );
}
