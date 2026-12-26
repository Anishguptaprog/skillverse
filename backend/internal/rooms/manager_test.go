package rooms

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"
)

type player struct {
	t    *testing.T
	conn *websocket.Conn
}

func startServer(t *testing.T) (*Room, func(role, token string) player) {
	t.Helper()
	m := NewManager()
	room, err := m.CreateRoom("black-friday-meltdown", 1)
	if err != nil {
		t.Fatal(err)
	}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		conn, err := websocket.Accept(w, r, nil)
		if err != nil {
			return
		}
		defer conn.CloseNow()
		q := r.URL.Query()
		rm, client, err := m.JoinRoom(room.ID, q.Get("token"), Role(q.Get("role")), conn)
		if err != nil {
			_ = conn.Close(websocket.StatusPolicyViolation, err.Error())
			return
		}
		m.HandleConnection(r.Context(), rm, client)
	}))
	t.Cleanup(srv.Close)
	return room, func(role, token string) player {
		url := strings.Replace(srv.URL, "http", "ws", 1) + "?role=" + role + "&token=" + token
		conn, _, err := websocket.Dial(context.Background(), url, nil)
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { _ = conn.CloseNow() })
		return player{t, conn}
	}
}

func (p player) send(typ, payload string) {
	p.t.Helper()
	raw, _ := json.Marshal(IncomingMessage{Type: typ, Payload: payload})
	if err := p.conn.Write(context.Background(), websocket.MessageText, raw); err != nil {
		p.t.Fatal(err)
	}
}

// expect reads messages in order and fails unless they are exactly "type:payload".
func (p player) expect(want ...string) {
	p.t.Helper()
	for _, w := range want {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		_, raw, err := p.conn.Read(ctx)
		cancel()
		if err != nil {
			p.t.Fatalf("waiting for %q: %v", w, err)
		}
		var msg OutgoingMessage
		if err := json.Unmarshal(raw, &msg); err != nil {
			p.t.Fatal(err)
		}
		if got := msg.Type + ":" + msg.Payload; got != w {
			p.t.Fatalf("got %q, want %q", got, w)
		}
	}
}

func TestSecondPlayerLearnsWhoIsAlreadyThere(t *testing.T) {
	room, join := startServer(t)
	app := join("app", room.InviteToken)
	app.expect("player_joined:app")
	infra := join("infra", room.InviteToken)
	infra.expect("player_joined:app", "player_joined:infra")
	app.expect("player_joined:infra")
}

func TestLateJoinerReceivesTheGameSoFar(t *testing.T) {
	room, join := startServer(t)
	app := join("app", room.InviteToken)
	app.send("start", "")
	app.send("chat", "hello")
	app.send("action", "inspect-app-logs")
	app.send("to_diagnosis", "")
	app.expect("player_joined:app", "start:", "chat:hello", "action:inspect-app-logs", "to_diagnosis:")
	join("infra", room.InviteToken).expect(
		"start:", "action:inspect-app-logs", "to_diagnosis:", "player_joined:app", "player_joined:infra",
	)
}

func TestResetForgetsTheOldGame(t *testing.T) {
	room, join := startServer(t)
	app := join("app", room.InviteToken)
	app.send("start", "")
	app.send("reset", "retry-storm:7")
	app.expect("player_joined:app", "start:", "reset:retry-storm:7")
	join("infra", room.InviteToken).expect("reset:retry-storm:7", "player_joined:app")
}

func TestReconnectingPlayerReplacesTheirOldConnection(t *testing.T) {
	room, join := startServer(t)
	old := join("app", room.InviteToken)
	old.expect("player_joined:app")
	infra := join("infra", room.InviteToken)
	infra.expect("player_joined:app", "player_joined:infra")
	again := join("app", room.InviteToken)
	again.expect("player_joined:infra", "player_joined:app")
	// The old connection closing must not announce that the player left.
	infra.expect("player_joined:app")
	again.send("start", "")
	infra.expect("start:")
}

func TestLeavingIsAnnounced(t *testing.T) {
	room, join := startServer(t)
	app := join("app", room.InviteToken)
	infra := join("infra", room.InviteToken)
	app.expect("player_joined:app", "player_joined:infra")
	_ = infra.conn.Close(websocket.StatusNormalClosure, "")
	app.expect("player_left:infra")
}

func TestWrongTokenIsRefusedWithAReason(t *testing.T) {
	_, join := startServer(t)
	_, _, err := join("app", "wrong").conn.Read(context.Background())
	if websocket.CloseStatus(err) != websocket.StatusPolicyViolation || !strings.Contains(err.Error(), "invalid invite token") {
		t.Fatalf("got %v", err)
	}
}
