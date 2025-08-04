"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Activity,
  Clock,
  Zap,
  Settings,
  ChevronDown,
  ChevronRight,
  Circle,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react"

interface HomeAssistantEvent {
  id: string
  timestamp: string
  type: string
  entity_id: string
  old_state: {
    entity_id: string
    state: string
    attributes: {
      id?: string
      last_triggered?: string
      mode?: string
      current?: number
      friendly_name?: string
      [key: string]: any
    }
    last_changed: string
    last_updated: string
    context: {
      id: string
      parent_id?: string | null
      user_id?: string | null
    }
  }
  new_state: {
    entity_id: string
    state: string
    attributes: {
      id?: string
      last_triggered?: string
      mode?: string
      current?: number
      friendly_name?: string
      [key: string]: any
    }
    last_changed: string
    last_updated: string
    context: {
      id: string
      parent_id?: string | null,
      user_id?: string | null,
    }
  }
}


function getEntityIcon(entityId: string) {
  if (!entityId) return Circle // Handle undefined or null entityId
  if (entityId.startsWith("automation.")) return Settings
  if (entityId.startsWith("light.")) return Zap
  if (entityId.startsWith("sensor.")) return Activity
  return Circle
}

function getStateIcon(state: string) {
  switch (state.toLowerCase()) {
    case "on":
      return CheckCircle
    case "off":
      return XCircle
    case "unavailable":
      return AlertCircle
    default:
      return Circle
  }
}

function getStateColor(state: string) {
  switch (state.toLowerCase()) {
    case "on":
      return "text-green-600"
    case "off":
      return "text-gray-500"
    case "unavailable":
      return "text-red-500"
    default:
      return "text-blue-600"
  }
}

function formatTimestamp(timestamp: string) {
  return new Date(timestamp).toLocaleString()
}

function formatRelativeTime(timestamp: string) {
  const now = new Date()
  const eventTime = new Date(timestamp)
  const diffMs = now.getTime() - eventTime.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return "Just now"
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${diffDays}d ago`
}

function StateComparison({ oldState, newState }: { oldState: any; newState: any }) {
  const [expanded, setExpanded] = useState(false)

  if (!oldState || !newState) {
    return null // Or render a fallback message/component
  }

  const changedAttributes = Object.keys(newState.attributes || {}).filter(
    (key) => JSON.stringify(oldState.attributes?.[key]) !== JSON.stringify(newState.attributes?.[key]),
  )

  const stateChanged = oldState.state !== newState.state

  return (
    <div className="space-y-3">
      {stateChanged && (
        <div className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={getStateColor(oldState.state)}>
                {oldState.state}
              </Badge>
              <ChevronRight className="h-4 w-4 text-gray-400" />
              <Badge variant="outline" className={getStateColor(newState.state)}>
                {newState.state}
              </Badge>
            </div>
          </div>
          <span className="text-sm text-amber-700 font-medium">State Changed</span>
        </div>
      )}

      {changedAttributes.length > 0 && (
        <div className="space-y-2">
          <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)} className="h-auto p-2 justify-start">
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            <span className="ml-1 text-sm">
              {changedAttributes.length} attribute{changedAttributes.length !== 1 ? "s" : ""} changed
            </span>
          </Button>

          {expanded && (
            <div className="space-y-2 ml-6">
              {changedAttributes.map((attr) => (
                <div key={attr} className="p-2 bg-blue-50 border border-blue-200 rounded">
                  <div className="font-medium text-sm text-blue-800 mb-1">{attr}</div>
                  <div className="flex items-center gap-2 text-sm">
                    <code className="px-2 py-1 bg-white rounded text-gray-600">
                      {JSON.stringify(oldState.attributes?.[attr])}
                    </code>
                    <ChevronRight className="h-3 w-3 text-gray-400" />
                    <code className="px-2 py-1 bg-white rounded text-gray-800 font-medium">
                      {JSON.stringify(newState.attributes?.[attr])}
                    </code>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function EventDashboard({ events, clearEvents }: { events: HomeAssistantEvent[]; clearEvents: () => void }) {
  const [filter, setFilter] = useState<string>("all")

  const filteredEvents = events.filter((event) => {
    if (filter === "all") return true
    return event.entity_id?.startsWith(filter)
  })

  const entityTypes = Array.from(new Set(events.map((event) => event.entity_id?.split(".")[0]).filter(Boolean)))

  return (
    <div>
      <Card className="rounded-xl shadow-lg border border-gray-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Home Assistant Events
          </CardTitle>
          <div className="flex gap-2 flex-wrap">
            <Button variant={filter === "all" ? "default" : "outline"} size="sm" onClick={() => setFilter("all")}>
              All Events ({events.length})
            </Button>
            {entityTypes.map((type) => (
              <Button
                key={type}
                variant={filter === type ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter(type)}
              >
                {type} ({events.filter((e) => e.entity_id?.startsWith(type)).length})
              </Button>
            ))}
            <Button variant="destructive" size="sm" onClick={clearEvents}>
              Clear Events
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-96">
            <div className="space-y-4">
              {filteredEvents.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No events found</p>
                  <p className="text-sm">Events will appear here when they occur</p>
                </div>
              ) : (
                filteredEvents.map((event) => {
                  const EntityIcon = getEntityIcon(event.entity_id)
                  const StateIcon = getStateIcon(event.new_state?.state || '')

                  return (
                    <Card key={event.new_state?.context?.id || `${event.entity_id}-${event.timestamp}`} className="border-l-4 border-l-blue-500">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <EntityIcon className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900">
                                {event.new_state?.attributes?.friendly_name || event.entity_id}
                              </h3>
                              <p className="text-sm text-gray-500">{event.entity_id}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1 text-sm text-gray-500 mb-1">
                              <Clock className="h-3 w-3" />
                              {formatRelativeTime(event.timestamp)}
                            </div>
                            <Badge variant="secondary" className="text-xs">
                              {event.type}
                            </Badge>
                          </div>
                        </div>

                        <StateComparison oldState={event.old_state} newState={event.new_state} />

                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>Updated: {formatTimestamp(event.new_state?.last_updated)}</span>
                            {event.new_state?.context?.user_id && <span>User: {event.new_state.context.user_id}</span>}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}

