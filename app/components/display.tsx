"use client"



import React, { useState, useEffect, useRef } from 'react';
import EventDashboard from './event-dashboard';
import { Button } from '@/components/ui/button';

// Types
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

interface HomeAssistantMessage {
  id: number;
  data: any;
  timestamp: string;
}

interface WebSocketMessage {
  type: string;
  id?: number;
  event?: {
    event_type: string;
    data: {
      entity_id?: string;
      [key: string]: any;
    };
  };
  [key: string]: any;
}

interface AuthPayload {
  type: 'auth';
  access_token: string;
}



interface SubscribeEventsPayload {
  id: number;
  type: 'subscribe_events';
  event_type?: string;
}

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

const HomeAssistantClient: React.FC = () => {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [events, setEvents] = useState<HomeAssistantEvent[]>([]);
  const [messages, setMessages] = useState<HomeAssistantMessage[]>([]);
  const [token, setToken] = useState<string>('');
  const [wsUrl, setWsUrl] = useState<string>('ws://homeassistant.local:8123/api/websocket');
  const socketRef = useRef<WebSocket | null>(null);
  const messageIdRef = useRef<number>(1);
  const eventCounterRef = useRef<number>(0);
  const messageCounterRef = useRef<number>(0);

  // Utils
  const send = (payload: AuthPayload | SubscribeEventsPayload | object): void => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(payload));
      console.log('Sent:', payload);
    }
  };

  const authenticate = (): void => {
    send({
      type: "auth",
      access_token: token,
    });
  };

  const subscribeToEvents = (eventType?: string): void => {
    send({
      id: messageIdRef.current++,
      type: "subscribe_events",
      event_type: eventType,
    });
  };

  const connect = (): void => {
    if (!token.trim()) {
      alert('Please enter your Home Assistant token');
      return;
    }

    try {
      setConnectionStatus('connecting');
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = (event: Event): void => {
        console.log("WebSocket connection opened:", event);
        setConnectionStatus('connected');
        authenticate();
      };

      socket.onmessage = (event: MessageEvent): void => {
        const data: WebSocketMessage = JSON.parse(event.data);

        if (data.type === "event" && data.event.event_type !== "call_service") {
          const eventData: HomeAssistantEvent = {
            id: data.id?.toString() || `event-${eventCounterRef.current++}`,
            type: data.event.event_type,
            entity_id: data.event.data.entity_id,
            old_state: data.event.data.old_state,
            new_state: data.event.data.new_state,
            timestamp: new Date().toISOString(),
          };

          setEvents(prev => {
            const newEvents = [eventData, ...prev.filter(e => e.new_state?.context?.id !== eventData.new_state?.context?.id)];
            return newEvents.slice(0, 49); // Keep last 50 unique events
          });

        } else {
          const messageData: HomeAssistantMessage = {
            id: messageCounterRef.current++,
            data: data,
            timestamp: new Date().toLocaleTimeString()
          };

          setMessages(prev => [messageData, ...prev.slice(0, 49)]); // Keep last 50 messages
          console.log("Message", data);

          // Auto-subscribe to events after successful auth
          if (data.type === "auth_ok") {
            subscribeToEvents(); // Subscribe to all events
          }
        }
      };

      socket.onerror = (error: Event): void => {
        console.error("WebSocket error:", error);
        setConnectionStatus('error');
      };

      socket.onclose = (event: CloseEvent): void => {
        console.log("WebSocket connection closed:", event);
        setConnectionStatus('disconnected');
      };

    } catch (error) {
      console.error("Connection error:", error);
      setConnectionStatus('error');
    }
  };

  const disconnect = (): void => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    setConnectionStatus('disconnected');
  };

  const clearEvents = (): void => {
    setEvents([]);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);



  const handleTokenChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setToken(e.target.value);
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setWsUrl(e.target.value);
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-white border border-gray-200 shadow-xl rounded-2xl p-8 space-y-6">
        <h1 className="text-3xl font-semibold text-gray-800">Home Assistant WebSocket Client</h1>

        <div className="space-y-5">
          {/* WebSocket URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">WebSocket URL</label>
            <input
              type="text"
              value={wsUrl}
              onChange={handleUrlChange}
              disabled={connectionStatus === 'connected' || connectionStatus === 'connecting'}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none text-gray-800"
              placeholder="ws://homeassistant.local:8123/api/websocket"
            />
          </div>

          {/* Access Token */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Access Token</label>
            <input
              type="password"
              value={token}
              onChange={handleTokenChange}
              disabled={connectionStatus === 'connected' || connectionStatus === 'connecting'}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none text-gray-800"
              placeholder="Your Home Assistant Long-Lived Access Token"
            />
          </div>

          {/* Status & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-sm font-medium">
              <span className="mr-2 text-gray-600">Status:</span>
              <span
                className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${connectionStatus === 'connected'
                  ? 'bg-green-100 text-green-700'
                  : connectionStatus === 'connecting'
                    ? 'bg-yellow-100 text-yellow-700'
                    : connectionStatus === 'error'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
              >
                {connectionStatus}
              </span>
            </div>

            <div className="flex gap-3">
              {connectionStatus === 'disconnected' || connectionStatus === 'error' ? (
                <button
                  onClick={connect}
                  className="bg-primary hover:bg-primary-dark text-white font-medium px-4 py-2 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  Connect
                </button>
              ) : (
                <Button
                  onClick={disconnect}
                  variant="destructive"
                >
                  Disconnect
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <EventDashboard events={events} clearEvents={clearEvents} />
    </div>
  );
};

export default HomeAssistantClient;
