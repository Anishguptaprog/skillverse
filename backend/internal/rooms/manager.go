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

// gameEvents change the shared game. The simulation is deterministic, so replaying them in
// order gives every player the same state.
var gameEvents = map[string]bool{
	"start": true, "tick": true, "action": true, "to_diagnosis": true, "diagnosis": true, "reset": true,
}

const (
	// A full game is about 40 events. Past the cap, events are refused for both players alike.
	maxHistory = 300
	// Must hold a full replay plus live messages.
	sendBuffer = 512
	roomTTL    = 30 * time.Minute
)

type IncomingMessage struct {
	Type    string `json:"type"` // chat, or one of gameEvents
	Payload string `json:"payload"`
}

type OutgoingMessage struct {
	Type      string `json:"type"`
	Role      Role   `json:"role"`
	Payload   string `json:"payload"`
	Timestamp int64  `json:"timestamp"`
}

type Client struct {
	role     Role
	conn     *websocket.Conn
	send     chan []byte
	msgTimes []time.Time
	rateMu   sync.Mutex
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
	mu           sync.Mutex // guards the fields below and ExpiresAt
	clients      map[Role]*Client
	history      [][]byte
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
		ExpiresAt:    time.Now().Add(roomTTL),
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
	if !ok {
		return nil, nil, errors.New("room not found or expired")
	}
	if room.InviteToken != token {
		return nil, nil, errors.New("invalid invite token")
	}

	room.mu.Lock()
	defer room.mu.Unlock()
	now := time.Now()
	if now.After(room.ExpiresAt) {
		return nil, nil, errors.New("room not found or expired")
	}
	// A reload or a dropped network can arrive before the old connection is known to be dead.
	if old, taken := room.clients[role]; taken {
		close(old.send)
		go old.conn.Close(websocket.StatusPolicyViolation, "this role was opened somewhere else")
	}

	client := &Client{role: role, conn: conn, send: make(chan []byte, sendBuffer)}
	for _, raw := range room.history {
		client.send <- raw
	}
	for other := range room.clients {
		if other != role {
			client.send <- encode("player_joined", other, string(other))
		}
	}
	room.clients[role] = client
	room.broadcast(encode("player_joined", role, string(role)))
	return room, client, nil
}

func (m *Manager) LeaveRoom(room *Room, client *Client) {
	room.mu.Lock()
	defer room.mu.Unlock()
	if room.clients[client.role] != client {
		return // Already replaced by a newer connection.
	}
	delete(room.clients, client.role)
	close(client.send)
	room.broadcast(encode("player_left", client.role, string(client.role)))
}

func encode(msgType string, role Role, payload string) []byte {
	raw, _ := json.Marshal(OutgoingMessage{ // Strings and an int cannot fail to encode.
		Type: msgType, Role: role, Payload: payload, Timestamp: time.Now().UnixMilli(),
	})
	return raw
}

// broadcast requires room.mu.
func (r *Room) broadcast(raw []byte) {
	r.ExpiresAt = time.Now().Add(roomTTL)
	for _, client := range r.clients {
		select {
		case client.send <- raw:
		default:
			// Skipping an event would leave this player in a different game. Drop the
			// connection instead; rejoining replays everything.
			go client.conn.CloseNow()
		}
	}
}

// Publish sends a player's message to the room and remembers it if it changes the game.
func (r *Room) Publish(role Role, msg IncomingMessage) {
	r.mu.Lock()
	defer r.mu.Unlock()
	raw := encode(msg.Type, role, msg.Payload)
	if gameEvents[msg.Type] {
		if msg.Type == "reset" {
			r.history = nil
		}
		if len(r.history) >= maxHistory {
			return
		}
		r.history = append(r.history, raw)
	}
	r.broadcast(raw)
}

func (m *Manager) HandleConnection(ctx context.Context, room *Room, client *Client) {
	defer m.LeaveRoom(room, client)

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

		switch {
		case incoming.Type == "chat":
			if len(incoming.Payload) == 0 || len(incoming.Payload) > 280 {
				continue
			}
		case gameEvents[incoming.Type]:
			if len(incoming.Payload) > 256 {
				continue
			}
		default:
			continue
		}

		room.Publish(client.role, incoming)
	}
}

func (m *Manager) cleanupLoop() {
	ticker := time.NewTicker(1 * time.Minute)
	defer ticker.Stop()
	for range ticker.C {
		now := time.Now()
		m.mu.Lock()
		for id, room := range m.rooms {
			room.mu.Lock()
			expired := now.After(room.ExpiresAt)
			room.mu.Unlock()
			if expired {
				delete(m.rooms, id)
			}
		}
		m.mu.Unlock()
	}
}
