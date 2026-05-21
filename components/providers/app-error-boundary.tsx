"use client"

import { Component, type ErrorInfo, type ReactNode } from "react"
import { Button } from "@/components/ui/button"

type AppErrorBoundaryProps = {
  children: ReactNode
  title?: string
}

type AppErrorBoundaryState = {
  hasError: boolean
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    hasError: false,
  }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("AppErrorBoundary caught an error", { error, errorInfo })
  }

  private handleReset = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="mx-auto my-8 w-full max-w-2xl rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
        <h2 className="text-lg font-semibold text-destructive">
          {this.props.title ?? "Something went wrong in this section."}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Please retry. If this keeps happening, refresh the page.
        </p>
        {/* <div className="mt-4">
          <Button type="button" variant="outline" onClick={this.handleReset}>
            Retry
          </Button>
        </div> */}
      </div>
    )
  }
}
