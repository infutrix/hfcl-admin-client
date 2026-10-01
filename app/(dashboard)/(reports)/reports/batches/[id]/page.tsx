import BatchReportDetail from "@/components/pages/reports/batch-report-detail"

export default async function BatchReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <BatchReportDetail sessionId={id} />
}
