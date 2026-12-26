package main

import "testing"

func TestOriginHost(t *testing.T) {
	for in, want := range map[string]string{
		"https://skillverse.example": "skillverse.example",
		"http://localhost:3100":      "localhost:3100",
		"localhost:3000":             "localhost:3000",
	} {
		if got := originHost(in); got != want {
			t.Errorf("originHost(%q) = %q, want %q", in, got, want)
		}
	}
}
