package rooms

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"sync"
	"time"

	"github.com/coder/websocket"
)

type Role string

const (
	RoleApp   Role = "app"
	RoleInfra Role = "infra"
)

type IncomingMessage struct {
	Type    string `json:"type"` // action | chat | tick | diagnosis | start
	Payload string `json:"payload"`
}

type OutgoingMessage struct {
	Type      string `json:"type"`
	Role      Role   `json:"role"`
	Payload   string `json:"payload"`
	Timestamp int64  `json:"timestamp"`
}

type Client struct {
	role       Role
	conn       *websocket.Conn
	send       chan []byte
	msgTimes   []time.Time
	rateMu     sync.Mutex
}

func (c *Client) allowMessage(now time.Time) bool {
	c.rateMu.Lock()
	defer c.rateMu.Unlock()
	cutoff := now.Add(-10 * time.Second)
	kept := c.msgTimes[:0]
	for _, t := range c.msgTimes {
		if t.After(cutoff) {
			kept = append(kept, t)
		}
	}
	if len(kept) >= 20 {
		c.msgTimes = kept
		return false
	}
	c.msgTimes = append(kept, now)
	return true
}

type Room struct {
	ID           string
	InviteToken  string
	ScenarioSlug string
	Seed         int64
	ExpiresAt    time.Time
	mu           sync.RWMutex
	clients      map[Role]*Client
}

type Manager struct {
	mu    sync.RWMutex
	rooms map[string]*Room
}

func NewManager() *Manager {
	m := &Manager{
		rooms: make(map[string]*Room),
	}
	go m.cleanupLoop()
	return m
}

func randomHex(bytesLen int) (string, error) {
	b := make([]byte, bytesLen)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

func (m *Manager) CreateRoom(scenarioSlug string, seed int64) (*Room, error) {
	id, err := randomHex(8)
	if err != nil {
		return nil, err
	}
	token, err := randomHex(16)
	if err != nil {
		return nil, err
	}

	room := &Room{
		ID:           id,
		InviteToken:  token,
		ScenarioSlug: scenarioSlug,
		Seed:         seed,
		ExpiresAt:    time.Now().Add(30 * time.Minute),
		clients:      make(map[Role]*Client),
	}

	m.mu.Lock()
	m.rooms[id] = room
	m.mu.Unlock()
	return room, nil
}

func (m *Manager) JoinRoom(roomID, token string, role Role, conn *websocket.Conn) (*Room, *Client, error) {
	if role != RoleApp && role != RoleInfra {
		return nil, nil, errors.New("invalid role")
	}

	m.mu.RLock()
	room, ok := m.rooms[roomID]
	m.mu.RUnlock()
	if !ok || time.Now().After(room.ExpiresAt) {
		return nil, nil, errors.New("room not found or expired")
	}
	if room.InviteToken != token {
		return nil, nil, errors.New("invalid invite token")
	}

	room.mu.Lock()
	defer room.mu.Unlock()
	if len(room.clients) >= 2 {
		return nil, nil, errors.New("room is full")
	}
	if _, taken := room.clients[role]; taken {
		return nil, nil, errors.New("role already occupied")
	}

	client := &Client{
		role: role,
		conn: conn,
		send: make(chan []byte, 32),
	}
	room.clients[role] = client
	room.ExpiresAt = time.Now().Add(30 * time.Minute)
	return room, client, nil
}

func (m *Manager) LeaveRoom(room *Room, client *Client) {
	room.mu.Lock()
	if current, ok := room.clients[client.role]; ok && current == client {
		delete(room.clients, client.role)
		close(client.send)
	}
	room.mu.Unlock()

	m.Broadcast(room, OutgoingMessage{
		Type:      "player_left",
		Role:      client.role,
		Payload:   string(client.role),
		Timestamp: time.Now().UnixMilli(),
	})
}

func (m *Manager) Broadcast(room *Room, msg OutgoingMessage) {
	raw, err := json.Marshal(msg)
	if err != nil {
		return
	}

	room.mu.RLock()
	defer room.mu.RUnlock()
	room.ExpiresAt = time.Now().Add(30 * time.Minute)
	for _, client := range room.clients {
		select {
		case client.send <- raw:
		default:
		}
	}
}

func (m *Manager) HandleConnection(ctx context.Context, room *Room, client *Client) {
	defer m.LeaveRoom(room, client)

	m.Broadcast(room, OutgoingMessage{
		Type:      "player_joined",
		Role:      client.role,
		Payload:   string(client.role),
		Timestamp: time.Now().UnixMilli(),
	})

	go func() {
		for msg := range client.send {
			writeCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
			err := client.conn.Write(writeCtx, websocket.MessageText, msg)
			cancel()
			if err != nil {
				return
			}
		}
	}()

	client.conn.SetReadLimit(4096)
	for {
		_, data, err := client.conn.Read(ctx)
		if err != nil {
			return
		}
		if !client.allowMessage(time.Now()) {
			continue
		}

		var incoming IncomingMessage
		if err := json.Unmarshal(data, &incoming); err != nil {
			continue
		}

		switch incoming.Type {
		case "chat":
			if len(incoming.Payload) == 0 || len(incoming.Payload) > 280 {
				continue
			}
		case "action", "tick", "start", "diagnosis":
			if len(incoming.Payload) > 256 {
				continue
			}
		default:
			continue
		}

		m.Broadcast(room, OutgoingMessage{
			Type:      incoming.Type,
			Role:      client.role,
			Payload:   incoming.Payload,
			Timestamp: time.Now().UnixMilli(),
		})
	}
}

func (m *Manager) cleanupLoop() {
	ticker := time.NewTicker(1 * time.Minute)
	defer ticker.Stop()
	for range ticker.C {
		now := time.Now()
		m.mu.Lock()
		for id, room := range m.rooms {
			if now.After(room.ExpiresAt) {
				delete(m.rooms, id)
			}
		}
		m.mu.Unlock()
	}
}
