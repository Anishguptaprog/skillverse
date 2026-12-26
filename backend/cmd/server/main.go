package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/coder/websocket"
	"github.com/skillverse/backend/internal/rooms"
)

type createRoomRequest struct {
	ScenarioSlug string `json:"scenarioSlug"`
	Seed         int64  `json:"seed"`
}

type createRoomResponse struct {
	RoomID       string `json:"roomId"`
	InviteToken  string `json:"inviteToken"`
	ScenarioSlug string `json:"scenarioSlug"`
	Seed         int64  `json:"seed"`
}

// originHost strips the scheme: the websocket library matches origins by host only.
func originHost(origin string) string {
	if _, host, ok := strings.Cut(origin, "://"); ok {
		return host
	}
	return origin
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	allowedOrigin := os.Getenv("ALLOWED_ORIGIN")
	if allowedOrigin == "" {
		allowedOrigin = "http://localhost:3000"
	}

	manager := rooms.NewManager()
	mux := http.NewServeMux()

	withCORS := func(next http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Access-Control-Allow-Origin", allowedOrigin)
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			next(w, r)
		}
	}

	mux.HandleFunc("/healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"ok":true}`))
	})

	mux.HandleFunc("/api/rooms", withCORS(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		var req createRoomRequest
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&req); err != nil {
			http.Error(w, "invalid request body", http.StatusBadRequest)
			return
		}
		if req.ScenarioSlug == "" {
			req.ScenarioSlug = "black-friday-meltdown"
		}
		if req.Seed == 0 {
			req.Seed = time.Now().Unix() % 1000000
		}

		room, err := manager.CreateRoom(req.ScenarioSlug, req.Seed)
		if err != nil {
			http.Error(w, "failed to create room", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(createRoomResponse{
			RoomID:       room.ID,
			InviteToken:  room.InviteToken,
			ScenarioSlug: room.ScenarioSlug,
			Seed:         room.Seed,
		})
	}))

	mux.HandleFunc("/ws", func(w http.ResponseWriter, r *http.Request) {
		roomID := r.URL.Query().Get("room")
		token := r.URL.Query().Get("token")
		role := rooms.Role(r.URL.Query().Get("role"))

		conn, err := websocket.Accept(w, r, &websocket.AcceptOptions{
			OriginPatterns: []string{originHost(allowedOrigin), "127.0.0.1:3000", "localhost:3000"},
		})
		if err != nil {
			return
		}
		defer conn.CloseNow()

		room, client, err := manager.JoinRoom(roomID, token, role, conn)
		if err != nil {
			_ = conn.Close(websocket.StatusPolicyViolation, err.Error())
			return
		}

		manager.HandleConnection(r.Context(), room, client)
	})

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}

	log.Printf("SkillVerse Go Co-op Server listening on :%s", port)
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
