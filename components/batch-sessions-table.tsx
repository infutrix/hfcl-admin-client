import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export type BatchSession = {
  id: string
  batchName: string
  plant: string
  startedAt: string
  operator: string
  status: "Active" | "Completed" | "Failed"
}

type BatchSessionsTableProps = {
  sessions: BatchSession[]
}

export function BatchSessionsTable({ sessions }: BatchSessionsTableProps) {
  const statusStyleMap: Record<BatchSession["status"], string> = {
    Active: "bg-emerald-500/15 text-emerald-700",
    Completed: "bg-sky-500/15 text-sky-700",
    Failed: "bg-rose-500/15 text-rose-700",
  }

  return (
    <Card className="border shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg">Batch Sessions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Session ID</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Plant</TableHead>
                <TableHead>Started At</TableHead>
                <TableHead>Operator</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.length > 0 ? (
                sessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">{session.id}</TableCell>
                    <TableCell>{session.batchName}</TableCell>
                    <TableCell>{session.plant}</TableCell>
                    <TableCell>{session.startedAt}</TableCell>
                    <TableCell>{session.operator}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={statusStyleMap[session.status]}>
                        {session.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No batch sessions available.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
